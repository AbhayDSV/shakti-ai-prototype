/* Simulated anomaly check. Compares one officer's decision with a dummy history of past decisions
   and reports what is unusual. It never blocks or changes a decision. */
import { factorsOf, HISTORY } from '../data/history'
import { APPROVERS } from '../data/officers'
import { conclude, valueInsight } from './inspectAI'
import { inr } from './format'

const DAY = 864e5
const pct = (n) => `${Math.round(n * 100)}%`
const mean = (l) => l.reduce((s, x) => s + x, 0) / l.length
const spread = (l) => { const m = mean(l); return Math.sqrt(mean(l.map((x) => (x - m) ** 2))) }

/** The facts about a live application that past cases can be compared on. */
export function profileOf(app, amount) {
  const v = app.valuation?.result, f = app.inspection?.form, x = app.extracted, rep = app.verification.report
  return {
    score: x.bureau.score, foir: app.customer.existingEmi / app.customer.income, age: Math.max(0, new Date().getFullYear() - (f?.year || x.rc.year)),
    fails: rep.checks.filter((c) => c.result === 'failed').length, highRisk: f?.ai ? conclude(f).high : 0, accident: f?.accident || 'None',
    ltv: v && amount ? amount / v.value : null, valueRatio: v ? v.value / v.base : null,
  }
}
const WEIGHT = [['score', 150, 0.25], ['fails', 2, 0.22], ['highRisk', 3, 0.2], ['foir', 0.35, 0.13], ['age', 10, 0.1], ['ltv', 0.4, 0.05]]
// Three failed checks are as serious as five, and the same goes for inspection findings.
const level = (k, v) => (k === 'fails' || k === 'highRisk' ? Math.min(v, 3) : v)
const match = (a, b, skip) => {
  let sum = 0, total = 0
  WEIGHT.forEach(([k, range, w]) => { if (k === skip || a[k] == null) return; sum += Math.min(1, Math.abs(level(k, a[k]) - level(k, b[k])) / range) * w; total += w })
  return 1 - sum / total
}
const nearest = (p, list, n, skip) => list.map((h) => ({ ...h, match: match(p, h, skip) })).filter((h) => h.match >= 0.76).sort((a, b) => b.match - a.match).slice(0, n)

/** result is 'Approved' or 'Rejected'. A recommendation counts as an approval. */
export function checkDecision(app, { officer, result, amount, scenario, comment = '', earlier = [] }) {
  const senior = APPROVERS.includes(officer), p = profileOf(app, amount), v = app.valuation?.result, first = officer.split(' ')[0]
  const own = HISTORY.filter((h) => h.officer === officer), group = HISTORY.filter((h) => APPROVERS.includes(h.officer) === senior)
  const mine = nearest(p, own, 8), others = nearest(p, group.filter((h) => h.officer !== officer), 12)
  const findings = [], add = (level, title, text) => findings.push({ level, title, text })
  const other = result === 'Approved' ? 'Rejected' : 'Approved', verb = (r) => r.toLowerCase()
  const against = mine.filter((h) => h.result === other)

  if (mine.length >= 4 && against.length / mine.length >= 0.65) {
    const reasons = factorsOf(p).filter((f) => against.some((h) => factorsOf(h).includes(f)))
    add(against.length / mine.length >= 0.8 ? 'High' : 'Medium', `Goes against ${first}’s own past decisions`, `${first} ${verb(other)} ${against.length} of ${mine.length} similar applications before, but ${verb(result)} this one.${other === 'Rejected' && reasons.length ? ` Risk factors in common: ${reasons.join(', ').toLowerCase()}.` : ''}`)
  }
  if (mine.length < 4 && result === 'Approved') add('Medium', 'Few similar past cases', `${first} has decided ${mine.length || 'no'} similar ${mine.length === 1 ? 'application' : 'applications'} before, so this decision cannot be compared with a clear pattern. Review it with extra care.`)
  const peer = others.filter((h) => h.result === other)
  if (others.length >= 6 && peer.length / others.length >= 0.75) add('Medium', senior ? 'Differs from other senior officers' : 'Differs from other credit officers', `Other officers ${verb(other)} ${peer.length} of ${others.length} similar applications.`)

  if (!senior && result === 'Approved' && v) {
    const like = nearest(p, group.filter((h) => h.result === 'Approved'), 20, 'ltv'), usual = (like.length >= 6 ? like : group.filter((h) => h.result === 'Approved')).map((h) => h.ltv), m = mean(usual)
    const top = Math.max(...v.scenarios.map((s) => s.amount))
    if (amount > top) add('High', 'Above the worst-case limit', `${inr(amount)} is ${inr(amount - top)} more than the most the valuation supports.`)
    else if (p.ltv > m + Math.max(0.08, 2 * spread(usual))) add('Medium', 'Loan amount is higher than usual', `This loan is ${pct(p.ltv)} of the vehicle value. Similar approved loans averaged ${pct(m)}, which would be about ${inr(Math.round((m * v.value) / 10000) * 10000)} here.`)
    const worst = own.filter((h) => h.scenario === 'worst').length
    if (scenario === 'worst' && worst / own.length < 0.2) add('Medium', 'Unusual choice of scenario', `${first} chose the Worst-Case scenario in only ${worst} of ${own.length} past applications.`)
    const ratios = (like.length >= 6 ? like : group).map((h) => h.valueRatio), r = mean(ratios)
    if (p.valueRatio > r + Math.max(0.12, 2 * spread(ratios))) add('Medium', 'Vehicle value is higher than usual', `The vehicle kept ${pct(p.valueRatio)} of its market value after inspection. Similar vehicles kept ${pct(r)} on average.`)
    if (app.inspection.form.ai) {
      const x = valueInsight(app)
      if (x.aiValue < x.value * 0.95) add('Medium', 'Inspection findings do not match the ratings', `With the AI’s ratings the vehicle would be worth ${inr(x.aiValue)} instead of ${inr(x.value)}.`)
      if (x.high && !comment.trim()) add('Medium', 'No comment on the inspection risks', `The inspection has ${x.high} high-risk ${x.high === 1 ? 'finding' : 'findings'}, and the officer did not explain why the loan is still acceptable.`)
    }
  }
  if (senior && result === 'Approved') {
    const flagged = [...new Set(earlier.filter((e) => e.ai?.level === 'High' && e.officer !== officer).map((e) => e.officer))]
    if (flagged.length) add('Medium', 'Approved after an AI warning', `The decision by ${flagged.join(' and ')} was already marked as highly unusual. ${first}’s comment: “${comment.trim() || 'none'}”`)
  }
  findings.sort((a, b) => (a.level === 'High' ? 0 : 1) - (b.level === 'High' ? 0 : 1))
  const same = mine.length - against.length
  return {
    level: findings.some((f) => f.level === 'High') ? 'High' : findings.length ? 'Medium' : 'None', findings, factors: factorsOf(p),
    compared: own.length, similar: mine.length, same, others: others.length, othersSame: others.length - peer.length, summary: mine.length < 4 ? `There is no clear past pattern for ${first} on applications like this.` : `${first} ${verb(result)} ${same} of ${mine.length} similar applications before.`,
    now: { score: p.score, foir: p.foir, ltv: p.ltv, fails: p.fails, highRisk: p.highRisk },
    cases: mine.slice(0, 5).map((h) => { const at = Date.now() - h.daysAgo * DAY; return { id: `SFL-${new Date(at).getFullYear()}-${h.no}`, at, match: h.match, score: h.score, foir: h.foir, ltv: h.ltv, fails: h.fails, highRisk: h.highRisk, result: h.result, reason: h.reason } }),
  }
}
