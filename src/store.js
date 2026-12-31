/* One shared store for every module. Persists to localStorage and syncs across tabs,
   so the customer phone can be open in one window and the dashboard in another. */
import { useSyncExternalStore } from 'react'
import { seedState, newThread } from './data/seed'
import { CREDIT_OFFICERS } from './data/officers'
import { approverOf, CHECK_MS, checkingOf, previousOf, record, signOff } from './lib/approval'
import { firstDueFor } from './lib/letter'
import { checkDecision } from './lib/anomaly'
import { DOCS, docName, simulateExtraction, buildReport, runValuation, inferType, emiOf, addMonths, periodsOf } from './lib/engine'
import * as bot from './lib/bot'
import { docLabel, questionFor, reasonIn } from './lib/i18n'
import { inr } from './lib/format'
import { conclude } from './lib/inspectAI'

const KEY = 'shakti-demo'
const load = () => {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 5) return s } catch { /* start fresh */ }
  return seedState()
}
let state = load()
const listeners = new Set()
const emit = () => listeners.forEach((l) => l())
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)) }
  catch { console.warn('Browser storage is full. The demo continues in memory only.') }
}
window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { state = JSON.parse(e.newValue); emit() } })

export const useStore = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state)
export const getState = () => state

const helper = (o, name, fn) => Object.defineProperty(o, name, { value: fn, enumerable: false })
function act(fn) {
  const d = structuredClone(state)
  helper(d, 'log', (app, actor, text) => app.timeline.push({ at: Date.now(), actor, text }))
  helper(d, 'notify', (n) => { d.notifications.unshift({ id: `n${++d.seq}`, at: Date.now(), read: false, ...n }); d.notifications.length = Math.min(d.notifications.length, 40) })
  helper(d, 'createApp', (t) => createApp(d, t))
  helper(d, 'customerAccepts', (a, t) => customerAccepts(d, a, t))
  helper(d, 'customerRejects', (a) => customerRejects(d, a))
  helper(d, 'docAdded', (a, k) => docAdded(d, a, k))
  const out = fn(d)
  state = d
  save(); emit()
  return out
}
const A = (d, id) => d.apps.find((a) => a.id === id)
const T = (d, id) => d.threads.find((t) => t.id === id)
const thr = (d, a) => T(d, a.threadId)
const firstName = (a) => a.customer.name.split(' ')[0]

/* ---------- workflow transitions ---------- */
function createApp(d, t) {
  const x = t.bot.draft, id = `SFL-${new Date().getFullYear()}-${d.leadSeq++}`
  const app = {
    id, threadId: t.id, lang: t.lang, createdAt: Date.now(), status: 'New Lead', autoAt: Date.now() + 3500, scenario: d.scenario,
    customer: { name: x.name, mobile: x.mobile, city: 'Coimbatore, Tamil Nadu', income: x.income, existingEmi: x.emi },
    vehicle: { regNo: x.regNo, model: x.model, year: x.year, ownership: x.ownership, kms: x.kms, type: inferType(x.model) },
    requestedAmount: x.amount, docs: x.docs, consent: x.consent, creditOfficer: CREDIT_OFFICERS[d.leadSeq % 3],
    extracted: simulateExtraction(bot.extractable(x), d.scenario),
    verification: null, creditReview: null, inspection: null, valuation: null, offer: null, decision: null, deal: null, approval: null, returned: null, audit: [], followUps: [], clarifications: [], timeline: [],
  }
  d.apps.unshift(app)
  d.focusId = id; t.appId = id
  t.bot = { mode: 'idle', step: null, doc: null, skipped: [], draft: { docs: {} } }
  app.timeline.push({ at: x.consent.at, actor: 'Customer', text: 'Gave consent to use personal details' })
  d.log(app, 'WhatsApp AI', 'Lead created from WhatsApp enquiry')
  d.notify({ to: 'Lead desk', text: `New lead from WhatsApp: ${x.name}, ${inr(x.amount)}.`, appId: id, route: `/leads/${id}` })
  bot.say(d, t, 'created', [id])
}
function startVerification(d, a) {
  a.status = 'Document Verification'; a.autoAt = null
  a.verification = { startedAt: Date.now(), report: null }
  d.log(a, 'AI engine', 'Document verification started')
}
function finishVerification(d, a) {
  a.verification.report = buildReport(a)
  a.status = 'Verification Completed'; a.forwardAt = Date.now() + 5000
  d.log(a, 'AI engine', `Verification report ready. Risk score ${a.verification.report.riskScore} of 100`)
  d.notify({ to: 'Lead desk', text: `AI verification finished for ${a.customer.name}: ${a.verification.report.risks.length} point(s) to review.`, appId: a.id, route: `/verification/${a.id}` })
}
function forwardToCredit(d, a) {
  a.status = 'Pending Credit Review'; a.forwardAt = null
  d.log(a, 'AI engine', `Sent to credit officer ${a.creditOfficer}`)
  d.notify({ to: a.creditOfficer, text: `${a.customer.name} is ready for your credit review.`, appId: a.id, route: `/credit/${a.id}` })
  bot.say(d, thr(d, a), 'docsDone', [firstName(a)])
}
function docAdded(d, a, k) {
  if (a.verification?.report) {
    a.verification.report = buildReport(a)
    d.log(a, 'AI engine', `Report updated after ${docName(k)} was received`)
  }
  d.notify({ to: a.creditOfficer, text: `${a.customer.name} sent a document: ${docName(k)}.`, appId: a.id, route: `/verification/${a.id}` })
}
function sendOffer(d, a) {
  a.status = 'Customer Decision Pending'; a.sendAt = null
  bot.say(d, thr(d, a), 'offer', [firstName(a), a.offer], ['accept', 'reject'])
  d.log(a, 'WhatsApp AI', 'Loan offer sent to the customer')
}
// The case first goes through the AI check. The next officer is told when it ends.
function passOn(d, a, e) {
  a.approval.checkAt = Date.now() + CHECK_MS
  d.log(a, 'AI engine', `Checking ${e.officer}’s decision against past records`)
}
function finishCheck(d, a) {
  const e = checkingOf(a), odd = e.ai.level !== 'None'
  a.approval.checkAt = null
  d.log(a, 'AI engine', e.ai.level === 'None' ? `No unusual pattern in ${e.officer}’s decision` : `Unusual pattern in ${e.officer}’s decision: ${e.ai.findings[0].title}`)
  if (!a.approval.level) {
    if (odd) d.notify({ to: 'Internal audit', text: `Unusual final approval by ${e.officer} for ${a.customer.name}.`, appId: a.id, route: `/approvals/${a.id}` })
    return d.notify({ to: a.creditOfficer, text: `All approvals are done for ${a.customer.name}. The offer is going out.`, appId: a.id, route: `/approvals/${a.id}` })
  }
  d.notify({ to: e.to, text: `${a.customer.name}, ${inr(a.offer.amount)}, needs your approval.${odd ? ' The AI found something unusual.' : ''}`, appId: a.id, route: `/approvals/${a.id}` })
}
function customerAccepts(d, a, t) {
  const id = `DL-${d.dealSeq++}`
  a.status = 'Deal Converted'; a.decision = { result: 'accepted', at: Date.now() }
  a.deal = { id, acceptedAt: Date.now(), loanStatus: 'Documentation', checklist: { agreement: false, hypothecation: false, insurance: false, mandate: false }, disbursedAt: null, payments: [], nextDue: null, reminders: [] }
  d.log(a, 'Customer', 'Accepted the loan offer'); d.log(a, 'System', `Converted to deal ${id}`)
  d.notify({ to: a.creditOfficer, text: `${a.customer.name} accepted the offer of ${inr(a.offer.amount)}. Deal ${id} is open.`, appId: a.id, route: `/deals/${a.id}` })
  bot.say(d, t, 'accepted', [id])
}
function customerRejects(d, a) {
  a.status = 'Loan Offer Rejected'; a.decision = { result: 'rejected', at: Date.now(), reason: null }
  d.log(a, 'Customer', 'Rejected the loan offer')
  d.notify({ to: a.creditOfficer, text: `${a.customer.name} rejected the loan offer. Follow up.`, appId: a.id, route: `/credit/${a.id}` })
}

/* ---------- actions used by the UI ---------- */
export const actions = {
  sendText: (tid, text, extra) => act((d) => bot.handleText(d, T(d, tid), text, extra)),
  press: (tid, mid, bid) => act((d) => bot.handleButton(d, T(d, tid), mid, bid)),
  upload: (tid, key, file) => act((d) => bot.handleUpload(d, T(d, tid), key, file)),
  autoFill: (tid) => act((d) => bot.autoFill(d, T(d, tid))),
  setScenario: (s) => act((d) => { d.scenario = s }),
  selectThread: (id) => act((d) => { d.threadId = id }),
  newEnquiry: () => act((d) => {
    const blank = d.threads.find((t) => !t.messages.length)
    const t = blank || newThread(`t${++d.seq}`, d.persona++)
    if (!blank) d.threads.unshift(t)
    d.threadId = t.id; d.focusId = null
    return t.id
  }),
  focus: (id) => { if (state.focusId !== id) act((d) => { d.focusId = id; const a = A(d, id); if (a) d.threadId = a.threadId }) },
  readAll: () => act((d) => d.notifications.forEach((n) => { n.read = true })),
  reset: () => act((d) => { const s = seedState(); Object.keys(d).forEach((k) => delete d[k]); Object.assign(d, s) }),

  runVerification: (id) => act((d) => startVerification(d, A(d, id))),
  forward: (id) => act((d) => forwardToCredit(d, A(d, id))),
  requestDocs: (id) => act((d) => {
    const a = A(d, id), t = thr(d, a)
    a.verification.report.missing.forEach((k) => bot.say(d, t, 'askDoc', [docLabel(t.lang, k)], undefined, { ask: k }))
    d.log(a, a.creditOfficer, 'Asked the customer for missing documents')
  }),
  clarify: (id) => act((d) => {
    // The officer's record stays in English; the customer is asked in their own language.
    const a = A(d, id), t = thr(d, a), question = questionFor('en', a)
    t.bot = { ...t.bot, mode: 'clarify', question }
    bot.say(d, t, 'clarify', [questionFor(t.lang, a)])
    d.log(a, a.creditOfficer, `Asked the customer: “${question}”`)
  }),
  // Every hand-over between officers needs `auth`, the result of the signing step.
  approveInspection: (id, { officer, visitDate, note }, auth) => auth && act((d) => {
    const a = A(d, id)
    record(a, { officer: a.creditOfficer, action: 'Assigned inspection', comment: note, auth, to: officer })
    a.creditReview = { decision: 'approved', by: a.creditOfficer, at: Date.now(), remarks: note }
    a.inspection = { officer, assignedAt: Date.now(), visitDate, note, form: null }
    a.status = 'Inspection Pending'
    d.log(a, a.creditOfficer, `Approved for inspection. Assigned to ${officer}`)
    d.notify({ to: officer, text: `New inspection: ${a.vehicle.regNo}, ${a.vehicle.model}.`, appId: id, route: `/inspection/${id}` })
    bot.say(d, thr(d, a), 'inspect', [officer, a.vehicle.regNo])
  }),
  rejectApp: (id, reason, remarks, auth) => auth && act((d) => {
    const a = A(d, id), by = approverOf(a) || a.creditOfficer, amount = a.valuation ? a.offer?.amount || a.valuation.result.scenarios[1].amount : null
    const ai = checkDecision(a, { officer: by, result: 'Rejected', amount, comment: remarks })
    record(a, { officer: by, action: 'Rejected', comment: remarks ? `${reason}. ${remarks}` : reason, auth, amount: approverOf(a) ? amount : null, to: 'Customer', ai })
    if (ai.level !== 'None') d.notify({ to: 'Internal audit', text: `Unusual rejection by ${by} for ${a.customer.name}.`, appId: id, route: `/approvals/${id}` })
    a.creditReview = { ...(a.creditReview || {}), decision: 'rejected', by, at: Date.now(), reason, remarks }
    a.status = 'Application Rejected'; a.returned = null
    d.log(a, by, `Rejected: ${reason}`)
    bot.say(d, thr(d, a), 'rejected', [firstName(a), reasonIn(thr(d, a).lang, reason)])
  }),
  submitInspection: (id, form, auth) => auth && act((d) => {
    const a = A(d, id)
    record(a, { officer: a.inspection.officer, action: 'Submitted inspection', comment: form.remarks, auth, to: a.creditOfficer })
    a.inspection.form = form; a.inspection.submittedAt = Date.now()
    a.valuation = { startedAt: Date.now(), result: null }
    a.status = 'AI Valuation'
    d.log(a, a.inspection.officer, 'Vehicle inspection report submitted')
    if (form.ai) { const c = conclude(form); d.log(a, 'AI engine', `Inspection findings attached: ${c.risks.length} possible issue(s), ${c.high} high risk`) }
    d.notify({ to: a.creditOfficer, text: `Inspection report is in for ${a.vehicle.regNo}. AI valuation is running.`, appId: id, route: `/valuation/${id}` })
  }),
  recommend: (id, o, auth) => auth && act((d) => {
    const a = A(d, id)
    a.offer = { ...o, emi: emiOf(o.amount, o.rate, o.tenure, o.frequency), fee: Math.round(o.amount * 0.015), by: a.creditOfficer, at: Date.now(), regNo: a.vehicle.regNo }
    a.decision = null; a.returned = null
    const e = signOff(a, { officer: a.creditOfficer, comment: o.remarks, auth })
    a.status = 'Approval Pending'
    d.log(a, a.creditOfficer, `Recommended ${inr(o.amount)} at ${o.rate}% for ${o.tenure} months`)
    passOn(d, a, e)
  }),
  approve: (id, comment, auth) => auth && act((d) => {
    const a = A(d, id), officer = approverOf(a)
    if (!officer || checkingOf(a)) return
    const e = signOff(a, { officer, comment, auth })
    a.returned = null
    d.log(a, officer, 'Approved the loan')
    passOn(d, a, e)
    if (!a.approval.level) { a.status = 'Loan Offer Generated'; a.sendAt = a.approval.checkAt + 2500 }
  }),
  sendBack: (id, comment, auth) => auth && act((d) => {
    const a = A(d, id), officer = approverOf(a)
    if (!officer || checkingOf(a)) return
    const to = previousOf(a), level = a.approval.level - 1
    record(a, { officer, action: 'Sent back', comment, auth, to, amount: a.offer.amount, scenario: a.offer.scenario })
    // One step back only: a senior officer checks again, or the credit officer revises the amount.
    a.returned = { by: officer, to, comment, at: Date.now() }
    a.approval = level ? { level, at: Date.now() } : null
    a.status = level ? 'Approval Pending' : 'Final Decision Pending'
    d.log(a, officer, `Sent back to ${to} for further verification: ${comment}`)
    d.notify({ to, text: `${officer} sent back ${a.customer.name}’s loan for further verification.`, appId: id, route: `/${level ? 'approvals' : 'credit'}/${id}` })
  }),
  followUp: (id, kind, note) => act((d) => {
    const a = A(d, id)
    a.followUps.unshift({ at: Date.now(), kind, note, by: a.creditOfficer })
    d.log(a, a.creditOfficer, `${kind}: ${note}`)
    if (kind === 'WhatsApp message') bot.say(d, thr(d, a), 'followUp', [firstName(a)])
  }),
  reviseOffer: (id) => act((d) => {
    const a = A(d, id)
    a.status = 'Final Decision Pending'
    d.log(a, a.creditOfficer, 'Reopened the case to prepare a revised offer')
    bot.say(d, thr(d, a), 'revise')
  }),
  toggleCheck: (id, k) => act((d) => { const a = A(d, id); a.deal.checklist[k] = !a.deal.checklist[k] }),
  // The letter goes out once every document is cleared, and always before the money is released.
  sendLetter: (id) => act((d) => {
    const a = A(d, id), dl = a.deal
    if (dl.letter || dl.loanStatus !== 'Documentation') return
    Object.keys(dl.checklist).forEach((k) => { dl.checklist[k] = true })
    dl.letter = { no: `LL-${dl.id.replace(/\D/g, '')}`, at: Date.now(), firstDue: firstDueFor(a.offer) }
    d.focusId = id; d.threadId = a.threadId
    d.log(a, 'Operations', 'Final documents cleared')
    d.log(a, 'WhatsApp AI', `Loan letter ${dl.letter.no} sent to the customer`)
    bot.say(d, thr(d, a), 'letter', [firstName(a), a.offer.amount], undefined, { type: 'letter' })
  }),
  disburse: (id) => act((d) => {
    const a = A(d, id), dl = a.deal
    if (!dl.letter || dl.disbursedAt) return
    dl.loanStatus = 'Active'; dl.disbursedAt = Date.now()
    // Keep the date printed in the letter unless it has come too close.
    dl.nextDue = dl.letter.firstDue - Date.now() > 5 * 864e5 ? dl.letter.firstDue : firstDueFor(a.offer)
    d.log(a, 'Operations', `Loan disbursed: ${inr(a.offer.amount)}`)
    bot.say(d, thr(d, a), 'disbursed', [a.offer.amount, dl.nextDue, a.offer.emi])
  }),
  remind: (id) => act((d) => {
    const a = A(d, id), dl = a.deal
    dl.reminders.unshift({ at: Date.now(), due: dl.nextDue })
    d.focusId = id; d.threadId = a.threadId
    bot.say(d, thr(d, a), 'remind', [firstName(a), a.offer.emi, dl.nextDue], bot.EMI_BTNS)
    d.log(a, 'WhatsApp AI', `EMI reminder sent for ${inr(a.offer.emi)}`)
  }),
  pay: (tid, mode, msgId) => act((d) => {
    const t = T(d, tid), a = bot.appOf(d, t), dl = a.deal
    const m = t.messages.find((x) => x.id === msgId)
    if (!m || m.paid || dl.nextDue !== m.due) return
    m.paid = true
    const total = periodsOf(a.offer.tenure, a.offer.frequency), ref = `SFR${900000 + (++d.seq)}`
    dl.payments.push({ no: dl.payments.length + 1, dueDate: dl.nextDue, at: Date.now(), amount: a.offer.emi, mode, ref })
    dl.nextDue = dl.payments.length >= total ? null : addMonths(dl.nextDue, a.offer.frequency === 'Quarterly' ? 3 : 1)
    if (!dl.nextDue) dl.loanStatus = 'Closed'
    d.log(a, 'Customer', `Paid ${inr(a.offer.emi)} by ${mode}. Receipt ${ref}`)
    d.notify({ to: 'Collections', text: `${a.customer.name} paid ${inr(a.offer.emi)}.`, appId: a.id, route: `/deals/${a.id}` })
    bot.say(d, t, 'paid', [a.offer.emi, ref, dl.nextDue], undefined, {}, 500)
  }),
}

/* ---------- background ticker: bot replies and AI processing are driven by timestamps ---------- */
export const VERIFY_STEP = 1100
export const VALUATION_MS = 6000
export const verifyDuration = (a) => (Object.keys(a.docs).length + 2) * VERIFY_STEP
const due = (t) => t && t <= Date.now()
const jobs = (s) => ({
  threads: s.threads.filter((t) => t.queue.length && t.queue[0].dueAt <= Date.now()).map((t) => t.id),
  start: s.apps.filter((a) => a.status === 'New Lead' && due(a.autoAt)).map((a) => a.id),
  finish: s.apps.filter((a) => a.status === 'Document Verification' && a.verification && due(a.verification.startedAt + verifyDuration(a))).map((a) => a.id),
  forward: s.apps.filter((a) => a.status === 'Verification Completed' && due(a.forwardAt)).map((a) => a.id),
  value: s.apps.filter((a) => a.status === 'AI Valuation' && due(a.valuation.startedAt + VALUATION_MS)).map((a) => a.id),
  check: s.apps.filter((a) => due(a.approval?.checkAt)).map((a) => a.id),
  offer: s.apps.filter((a) => a.status === 'Loan Offer Generated' && due(a.sendAt)).map((a) => a.id),
})
setInterval(() => {
  const j = jobs(state)
  if (!Object.values(j).some((x) => x.length)) return
  act((d) => {
    j.threads.forEach((id) => bot.flushQueue(d, T(d, id)))
    j.start.forEach((id) => startVerification(d, A(d, id)))
    j.finish.forEach((id) => finishVerification(d, A(d, id)))
    j.forward.forEach((id) => forwardToCredit(d, A(d, id)))
    j.value.forEach((id) => {
      const a = A(d, id)
      a.valuation.result = runValuation(a); a.status = 'Final Decision Pending'
      d.log(a, 'AI engine', 'Three loan scenarios generated')
      d.notify({ to: a.creditOfficer, text: `Loan scenarios are ready for ${a.customer.name}. Choose the final amount.`, appId: id, route: `/credit/${id}` })
    })
    j.check.forEach((id) => finishCheck(d, A(d, id)))
    j.offer.forEach((id) => sendOffer(d, A(d, id)))
  })
}, 250)

/* ---------- derived helpers ---------- */
export const STATUSES = ['New Lead', 'Document Verification', 'Verification Completed', 'Pending Credit Review', 'Inspection Pending', 'AI Valuation', 'Final Decision Pending', 'Approval Pending', 'Loan Offer Generated', 'Customer Decision Pending', 'Deal Converted', 'Loan Offer Rejected', 'Application Rejected']

export const STAGES = ['Enquiry', 'Lead', 'AI check', 'Credit review', 'Inspection', 'Valuation', 'Final decision', 'Approval', 'Offer', 'Deal', 'EMI']
export const stageIndex = (a) => {
  if (!a) return 0
  if (a.deal) return a.deal.loanStatus === 'Documentation' ? 9 : 10
  return { 'New Lead': 1, 'Document Verification': 2, 'Verification Completed': 2, 'Pending Credit Review': 3, 'Inspection Pending': 4, 'AI Valuation': 5, 'Final Decision Pending': 6, 'Approval Pending': 7, 'Loan Offer Generated': 8, 'Customer Decision Pending': 8, 'Loan Offer Rejected': 8, 'Application Rejected': a.approval ? 7 : a.valuation ? 6 : 3 }[a.status]
}
export const nextStep = (a) => {
  if (!a) return { text: 'Start with a customer enquiry on WhatsApp.', cta: 'Open WhatsApp', to: '/whatsapp' }
  const id = a.id, checking = checkingOf(a)
  if (checking) return { text: `The AI is checking ${checking.officer}’s decision before the case moves on.`, cta: 'Watch AI check', to: `/approvals/${id}` }
  if (a.deal) {
    if (a.deal.loanStatus === 'Documentation') return { text: a.deal.letter ? 'The loan letter is with the customer. Disburse the loan.' : 'Complete the final documents and send the loan letter.', cta: 'Open deal', to: `/deals/${id}` }
    if (a.deal.loanStatus === 'Closed') return { text: 'The loan is fully paid.', cta: 'View deal', to: `/deals/${id}` }
    return a.deal.reminders.length > a.deal.payments.filter((p) => p.at > a.deal.reminders.at(-1)?.at).length
      ? { text: 'An EMI reminder is with the customer. Pay it on the phone.', cta: 'Open customer phone', to: 'phone' }
      : { text: 'Send an EMI reminder on WhatsApp.', cta: 'Open EMI tracking', to: '/emi' }
  }
  return {
    'New Lead': { text: a.autoAt ? 'The lead is in the system. AI verification starts in a moment.' : 'Run AI verification on this lead.', cta: 'Watch verification', to: `/verification/${id}` },
    'Document Verification': { text: a.verification ? 'The AI is reading the documents.' : 'Waiting for documents. Run verification when ready.', cta: 'Watch verification', to: `/verification/${id}` },
    'Verification Completed': { text: 'The report is ready and goes to the credit officer next.', cta: 'View report', to: `/verification/${id}` },
    'Pending Credit Review': { text: `${a.creditOfficer} should review and assign an inspection.`, cta: 'Open credit review', to: `/credit/${id}` },
    'Inspection Pending': { text: `${a.inspection?.officer} should inspect the vehicle.`, cta: 'Open inspection', to: `/inspection/${id}` },
    'AI Valuation': { text: 'The AI is calculating three loan scenarios.', cta: 'Watch valuation', to: `/valuation/${id}` },
    'Final Decision Pending': { text: `${a.creditOfficer} should choose the final loan amount.`, cta: 'Open decision', to: `/credit/${id}` },
    'Approval Pending': { text: a.returned ? `${approverOf(a)} should check again. ${a.returned.by} sent it back.` : `${approverOf(a)} should review and sign (level ${a.approval?.level}).`, cta: 'Open approval', to: `/approvals/${id}` },
    'Loan Offer Generated': { text: 'The offer is going out on WhatsApp.', cta: 'Open customer phone', to: 'phone' },
    'Customer Decision Pending': { text: 'The customer should accept or reject the offer.', cta: 'Open customer phone', to: 'phone' },
    'Loan Offer Rejected': { text: 'Follow up with the customer or revise the offer.', cta: 'Open follow-up', to: `/credit/${id}` },
    'Application Rejected': { text: 'This application is closed.', cta: 'View lead', to: `/leads/${id}` },
  }[a.status]
}
export { DOCS }
