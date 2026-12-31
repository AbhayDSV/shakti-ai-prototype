/* Simulated AI engines. Everything here is deterministic demo logic – it is NOT
   Sakthi Finance underwriting policy and it calls no external service. */
import { inr, fmtDate } from './format'

export const DOCS = [
  { key: 'pan', name: 'PAN Card', required: true },
  { key: 'aadhaar', name: 'Aadhaar Card', required: true },
  { key: 'rc', name: 'Registration Certificate (RC)', required: true },
  { key: 'dl', name: 'Driving Licence', required: false },
  { key: 'bank', name: 'Bank Statement (6 months)', required: false },
  { key: 'insurance', name: 'Vehicle Insurance', required: false },
]
export const docName = (k) => DOCS.find((d) => d.key === k)?.name || k

export const VEHICLE_TYPES = ['HCV Truck', 'ICV Truck', 'LCV', 'Tipper', 'Tractor Trailer', 'Bus']
export const RATINGS = ['Excellent', 'Good', 'Fair', 'Poor']
export const PARTS = [
  ['engine', 'Engine condition', 'Cold start, smoke, oil leaks, unusual noise'],
  ['chassis', 'Chassis condition', 'Cracks, weld marks, rust, chassis number legible'],
  ['body', 'Body condition', 'Cabin, load body, dents, paint, glass'],
  ['tyres', 'Tyre condition', 'Tread depth, retreads, uneven wear'],
  ['brakes', 'Brake condition', 'Air pressure build-up, lining, pull'],
  ['transmission', 'Transmission condition', 'Clutch, gear engagement, propeller shaft'],
]

export const inferType = (model = '') => {
  const m = model.toLowerCase()
  if (/bus|coach|starbus|viking/.test(m)) return 'Bus'
  if (/tipper|\.k\b|dumper/.test(m)) return 'Tipper'
  if (/trailer|tractor|4018|4923|5530|signa/.test(m)) return 'Tractor Trailer'
  if (/ace|dost|pickup|pick-up|bolero|407|intra/.test(m)) return 'LCV'
  if (/11\.|1109|1110|1112|1015|1215|1415|pro 30/.test(m)) return 'ICV Truck'
  return 'HCV Truck'
}

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
const digits = (seed, n) => {
  let h = hash(seed), out = ''
  while (out.length < n) { h = (h * 1103515245 + 12345) >>> 0; out += (h >>> 8) % 10 }
  return out
}
const monthsFromNow = (m) => { const d = new Date(); d.setMonth(d.getMonth() + m); return d.getTime() }

/** What the "OCR" reads from each document, for a given demo scenario. */
export function simulateExtraction(draft, scenario = 'mismatch') {
  const typed = draft.name.trim().replace(/\s+/g, ' ')
  const words = typed.split(' ')
  let panName = typed, aadhaarName = typed, rcOwner = typed
  let rcYear = draft.year
  if (scenario === 'mismatch') {
    if (words.length >= 3) aadhaarName = words.slice(0, -1).join(' ')
    else panName = `${typed} Patel`
    rcOwner = panName
    rcYear = Math.min(draft.year + 1, new Date().getFullYear())
  }
  if (scenario === 'risk') {
    panName = `${words[0]} ${words.length > 1 ? words.at(-1)[0] : 'K'} Yadav`
    rcOwner = 'Balaji Roadways Pvt Ltd'
    rcYear = Math.max(draft.year - 2, 2004)
  }
  const s = draft.regNo + typed
  const risk = scenario === 'risk'
  const dob = `${10 + (hash(s) % 18)}/0${1 + (hash(s) % 9)}/19${76 + (hash(s) % 16)}`
  const serial = draft.ownership === 'First owner' ? 1 : draft.ownership === 'Third owner or more' ? 3 : 2
  const chassis = 'MAT' + digits(s + 'c', 14)
  const engine = 'E' + digits(s + 'e', 9)
  return {
    pan: { name: panName, number: `${(words[0].slice(0, 3) + 'XXX').slice(0, 3).toUpperCase()}P${panName.split(' ').at(-1)[0].toUpperCase()}${digits(s + 'p', 4)}K`, dob },
    aadhaar: { name: aadhaarName, number: `XXXX XXXX ${digits(s + 'a', 4)}`, dob, address: draft.city || 'Coimbatore, Tamil Nadu' },
    rc: { owner: rcOwner, regNo: draft.regNo, model: draft.model, year: rcYear, chassis, engine, fuel: 'Diesel', serial },
    dl: { name: aadhaarName, number: `${draft.regNo.slice(0, 2)}${draft.regNo.slice(3, 5)} 20${digits(s + 'd', 9)}`, cls: 'TRANS / HMV', validTill: monthsFromNow(risk ? -3 : 31) },
    bank: { name: typed, bank: 'Indian Overseas Bank', account: `XXXXXX${digits(s + 'b', 4)}`, avgCredit: Math.round((draft.income * (risk ? 0.58 : 0.97)) / 100) * 100, avgBalance: Math.round((draft.income * (risk ? 0.06 : 0.42)) / 100) * 100, bounces: risk ? 4 : 0 },
    insurance: { policy: `CV/${digits(s + 'i', 8)}`, regNo: draft.regNo, validTill: monthsFromNow(risk ? -1 : 7), insurer: 'National General (demo)' },
    registry: {
      owner: rcOwner, regNo: draft.regNo, model: draft.model, year: rcYear, chassis, engine, serial,
      fitnessUpto: monthsFromNow(risk ? -2 : 9), taxUpto: monthsFromNow(risk ? -4 : 5),
      permit: risk ? 'Expired' : 'National Permit – Active',
      hypothecation: risk ? 'Active – another financier' : 'None', blacklist: 'No',
    },
    bureau: { score: { clean: 768, mismatch: 718, risk: 604 }[scenario] + (hash(s) % 9), enquiries: risk ? 7 : 1, dpd: risk ? '62 days (last 12 months)' : 'None' },
  }
}

const editDistance = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

export function compareNames(a, b) {
  const A = a.toLowerCase().split(/\s+/), B = b.toLowerCase().split(/\s+/)
  if (A.join(' ') === B.join(' ')) return { result: 'verified', note: 'Names match exactly.' }
  const [long, short] = A.length >= B.length ? [A, B] : [B, A]
  if (short.every((w) => long.includes(w))) {
    const extra = long.filter((w) => !short.includes(w)).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
    return { result: 'warning', note: `“${extra}” appears in one name only. Likely the same person; needs a manual check.` }
  }
  if (editDistance(A.join(' '), B.join(' ')) <= 2) return { result: 'warning', note: 'Small spelling difference between the two names.' }
  return { result: 'failed', note: 'The names belong to different people or entities.' }
}

export function buildReport(app) {
  const x = app.extracted, c = app.customer, v = app.vehicle
  const has = (k) => !!app.docs[k]
  const checks = [], risks = [], observations = [], actions = []
  const add = (group, field, sources, result, note) => checks.push({ group, field, sources, result, note })

  if (has('pan') && has('aadhaar')) {
    const n = compareNames(x.pan.name, x.aadhaar.name)
    add('Identity', 'Customer name', [['PAN', x.pan.name], ['Aadhaar', x.aadhaar.name]], n.result, n.note)
    add('Identity', 'Date of birth', [['PAN', x.pan.dob], ['Aadhaar', x.aadhaar.dob]], 'verified', 'Dates match.')
  }
  if (has('rc')) {
    const own = compareNames(x.rc.owner, has('pan') ? x.pan.name : c.name)
    add('Vehicle', 'Registered owner', [['PAN', x.pan.name], ['RC', x.rc.owner], ['Vehicle registry', x.registry.owner]], own.result,
      own.result === 'verified' ? 'The applicant is the registered owner.' : own.result === 'failed' ? 'The vehicle is registered to someone else. A sale agreement or NOC is needed.' : own.note)
    const same = v.year === x.rc.year
    const gap = Math.abs(v.year - x.rc.year)
    add('Vehicle', 'Manufacturing year', [['Customer said', v.year], ['RC', x.rc.year], ['Vehicle registry', x.registry.year]], same ? 'verified' : gap > 1 ? 'failed' : 'warning',
      same ? 'All sources agree.' : `Customer said ${v.year}, but the RC and registry show ${x.rc.year}. Valuation will use ${x.rc.year}.`)
    add('Vehicle', 'Registration number', [['Customer said', v.regNo], ['RC', x.rc.regNo], ['Vehicle registry', x.registry.regNo]], 'verified', 'All sources agree.')
    add('Vehicle', 'Existing hypothecation', [['Vehicle registry', x.registry.hypothecation]], x.registry.hypothecation === 'None' ? 'verified' : 'failed',
      x.registry.hypothecation === 'None' ? 'No existing loan is recorded on the vehicle.' : 'Another financier holds a charge on this vehicle.')
    const fit = x.registry.fitnessUpto > Date.now()
    add('Vehicle', 'Fitness certificate', [['Vehicle registry', `Valid to ${fmtDate(x.registry.fitnessUpto)}`]], fit ? 'verified' : 'failed', fit ? 'Fitness is current.' : 'The fitness certificate has expired.')
  }
  if (has('bank')) {
    const ok = x.bank.avgCredit >= c.income * 0.85
    add('Financial', 'Monthly income', [['Customer said', inr(c.income)], ['Bank average credits', inr(x.bank.avgCredit)]], ok ? 'verified' : 'warning',
      ok ? 'Bank credits support the stated income.' : 'Bank credits are well below the stated income.')
  }

  const worst = (fields) => {
    const r = checks.filter((k) => fields.includes(k.field)).map((k) => k.result)
    return r.includes('failed') ? 'failed' : r.includes('warning') ? 'warning' : 'verified'
  }
  const mism = (fields) => checks.filter((k) => fields.includes(k.field) && k.result !== 'verified').map((k) => k.note)
  const docs = []
  if (has('pan')) docs.push({ key: 'pan', extracted: [['Name', x.pan.name], ['PAN', x.pan.number], ['Date of birth', x.pan.dob]], result: worst(['Customer name']), issues: mism(['Customer name']) })
  if (has('aadhaar')) docs.push({ key: 'aadhaar', extracted: [['Name', x.aadhaar.name], ['Aadhaar', x.aadhaar.number], ['Address', x.aadhaar.address]], result: worst(['Customer name']), issues: mism(['Customer name']) })
  if (has('rc')) docs.push({ key: 'rc', extracted: [['Owner', x.rc.owner], ['Model', x.rc.model], ['Year', x.rc.year], ['Chassis no.', x.rc.chassis]], result: worst(['Registered owner', 'Manufacturing year', 'Existing hypothecation', 'Fitness certificate']), issues: mism(['Registered owner', 'Manufacturing year', 'Existing hypothecation', 'Fitness certificate']) })
  if (has('dl')) { const ok = x.dl.validTill > Date.now(); docs.push({ key: 'dl', extracted: [['Name', x.dl.name], ['Class', x.dl.cls], ['Valid to', fmtDate(x.dl.validTill)]], result: ok ? 'verified' : 'failed', issues: ok ? [] : ['The licence has expired.'] }) }
  if (has('bank')) { const w = worst(['Monthly income']); docs.push({ key: 'bank', extracted: [['Bank', x.bank.bank], ['Average credits', inr(x.bank.avgCredit)], ['Average balance', inr(x.bank.avgBalance)], ['Cheque bounces', x.bank.bounces]], result: x.bank.bounces > 2 ? 'failed' : w, issues: [...mism(['Monthly income']), ...(x.bank.bounces > 2 ? [`${x.bank.bounces} cheque bounces in six months.`] : [])] }) }
  if (has('insurance')) { const ok = x.insurance.validTill > Date.now(); docs.push({ key: 'insurance', extracted: [['Policy', x.insurance.policy], ['Vehicle', x.insurance.regNo], ['Valid to', fmtDate(x.insurance.validTill)]], result: ok ? 'verified' : 'failed', issues: ok ? [] : ['The policy has expired.'] }) }

  const missing = DOCS.filter((d) => !has(d.key)).map((d) => d.key)
  const failed = docs.filter((d) => d.result === 'failed').length + checks.filter((k) => k.result === 'failed').length
  const warnings = checks.filter((k) => k.result === 'warning').length

  checks.filter((k) => k.result !== 'verified').forEach((k) => risks.push({ level: k.result === 'failed' ? 'High' : 'Medium', text: `${k.field}: ${k.note}` }))
  docs.filter((d) => ['dl', 'insurance', 'bank'].includes(d.key) && d.result === 'failed').forEach((d) => risks.push({ level: 'High', text: `${docName(d.key)}: ${d.issues.at(-1)}` }))
  missing.forEach((k) => risks.push({ level: DOCS.find((d) => d.key === k).required ? 'High' : 'Medium', text: `${docName(k)} has not been submitted.` }))
  if (x.bureau.score < 650) risks.push({ level: 'High', text: `Bureau score is ${x.bureau.score}, with past delays of ${x.bureau.dpd}.` })

  observations.push(`${docs.length} of ${DOCS.length} documents were read. ${checks.filter((k) => k.result === 'verified').length} of ${checks.length} cross-checks passed.`)
  if (has('rc')) observations.push(x.registry.hypothecation === 'None' ? 'The vehicle is free of any existing charge, so a new hypothecation can be registered.' : 'The vehicle cannot be offered as security until the existing charge is released.')
  observations.push(`Bureau score is ${x.bureau.score} (simulated) with ${x.bureau.enquiries} recent loan ${x.bureau.enquiries === 1 ? 'enquiry' : 'enquiries'}.`)

  checks.filter((k) => k.result !== 'verified').forEach((k) => {
    if (k.field === 'Customer name') actions.push('Get a name declaration or affidavit that links the PAN and Aadhaar names.')
    if (k.field === 'Registered owner' && k.result === 'failed') actions.push('Collect the sale agreement and a no-objection letter from the registered owner.')
    if (k.field === 'Manufacturing year') actions.push('Confirm the manufacturing year from the chassis plate during inspection.')
    if (k.field === 'Existing hypothecation') actions.push('Obtain a loan closure letter and Form 35 from the current financier.')
    if (k.field === 'Fitness certificate') actions.push('Ask for a renewed fitness certificate before disbursement.')
    if (k.field === 'Monthly income') actions.push('Ask for trip sheets or an income tax return to support the stated income.')
  })
  if (missing.length) actions.push(`Collect the missing documents: ${missing.map(docName).join(', ')}.`)
  if (!actions.length) actions.push('No open points. The application can move to vehicle inspection.')

  const overall = failed ? 'failed' : warnings || missing.length ? 'warning' : 'verified'
  const riskScore = Math.min(96, 12 + warnings * 13 + failed * 11 + missing.length * 6 + Math.max(0, Math.round((740 - x.bureau.score) / 6)))
  return {
    completedAt: Date.now(), docs, checks, missing, risks, observations, actions, overall, riskScore,
    riskBand: riskScore < 30 ? 'Low' : riskScore < 60 ? 'Moderate' : 'High',
    summary: overall === 'verified' ? 'All checks passed. Suitable to proceed to inspection.'
      : overall === 'warning' ? 'Can proceed to inspection once the open points below are noted.'
      : 'Serious issues found. Resolve them before spending on an inspection.',
  }
}

/* ---------- Loan maths ---------- */
export const periodsOf = (tenure, freq) => (freq === 'Quarterly' ? tenure / 3 : tenure)
export const emiOf = (amount, rate, tenure, freq = 'Monthly') => {
  const n = periodsOf(tenure, freq), r = rate / 100 / (freq === 'Quarterly' ? 4 : 12)
  return Math.round((amount * r * (1 + r) ** n) / ((1 + r) ** n - 1))
}
export const outstandingAfter = (offer, paid) => {
  const n = periodsOf(offer.tenure, offer.frequency), r = offer.rate / 100 / (offer.frequency === 'Quarterly' ? 4 : 12)
  return Math.max(0, Math.round((offer.amount * ((1 + r) ** n - (1 + r) ** paid)) / ((1 + r) ** n - 1)))
}
const principalFor = (emi, rate, tenure) => { const r = rate / 1200; return Math.max(0, (emi * (1 - (1 + r) ** -tenure)) / r) }

/** First due date: the next 15th that is at least ten days away. */
export const firstDueDate = (from = Date.now()) => {
  const d = new Date(from); d.setHours(10, 0, 0, 0); d.setDate(15)
  while (d.getTime() - from < 10 * 864e5) d.setMonth(d.getMonth() + 1)
  return d.getTime()
}
export const addMonths = (t, m) => { const d = new Date(t); d.setMonth(d.getMonth() + m); return d.getTime() }

/* ---------- Valuation ---------- */
const NEW_PRICE = { 'HCV Truck': 2800000, 'ICV Truck': 1900000, LCV: 1050000, Tipper: 3400000, 'Tractor Trailer': 3600000, Bus: 3000000 }
const ENGINE = { Excellent: 0.04, Good: 0, Fair: -0.07, Poor: -0.18 }
const PHYS = { Excellent: 3, Good: 0, Fair: -4, Poor: -11 }
const ACCIDENT = { None: 0, Minor: -0.04, Major: -0.15 }
const round10k = (n) => Math.max(0, Math.floor(n / 10000) * 10000)

export function runValuation(app) {
  const f = app.inspection.form, x = app.extracted, c = app.customer, rep = app.verification.report
  const age = Math.max(0, new Date().getFullYear() - f.year)
  const base = Math.round((NEW_PRICE[f.category] || NEW_PRICE['HCV Truck']) * 0.915 ** age)
  const phys = ['chassis', 'body', 'tyres', 'brakes', 'transmission'].reduce((s, k) => s + PHYS[f.ratings[k]], 0) / 100 / 1.6
  const expected = Math.max(1, age) * 70000
  const kmPct = Math.max(-0.08, Math.min(0.05, ((expected - f.kms) / expected) * 0.14))
  const adj = [
    { label: 'Engine condition', detail: f.ratings.engine, pct: ENGINE[f.ratings.engine] },
    { label: 'Physical condition', detail: `Overall ${f.ratings.overall}`, pct: phys },
    { label: 'Kilometres driven', detail: `${f.kms.toLocaleString('en-IN')} km against ${expected.toLocaleString('en-IN')} km typical`, pct: kmPct },
    { label: 'Accident history', detail: f.accident, pct: ACCIDENT[f.accident] },
  ].map((a) => ({ ...a, amount: Math.round((base * a.pct) / 1000) * 1000 }))
  const value = base + adj.reduce((s, a) => s + a.amount, 0)

  const score = x.bureau.score
  const warns = rep.checks.filter((k) => k.result === 'warning').length, fails = rep.checks.filter((k) => k.result === 'failed').length
  const ltv = Math.max(0.4, (score >= 750 ? 0.78 : score >= 700 ? 0.75 : score >= 650 ? 0.67 : 0.56) - warns * 0.01 - fails * 0.04)
  const rate = (score >= 750 ? 13 : score >= 700 ? 14 : score >= 650 ? 15.5 : 17.5) + (age > 10 ? 0.5 : 0)
  const tenure = age > 12 ? 24 : 36

  const scenario = (key, name, haircut, ltvCut, incomeCut, intro) => {
    const secured = value * (1 - haircut) * (ltv - ltvCut)
    const capacityEmi = Math.max(0, c.income * (1 - incomeCut) * 0.5 - c.existingEmi)
    const capacity = principalFor(capacityEmi, rate, tenure)
    const raw = Math.min(secured, capacity, app.requestedAmount)
    const amount = round10k(raw)
    const limit = raw === app.requestedAmount ? 'the amount the customer requested' : raw === capacity ? 'what the customer can repay each month' : 'the value of the vehicle'
    return {
      key, name, amount, limit, ltv: amount / value, emi: emiOf(amount || 1, rate, tenure),
      why: `${intro} The amount is limited by ${limit}.`,
      inputs: [
        ['Vehicle value used', inr(value * (1 - haircut))],
        ['Loan-to-value cap', `${Math.round((ltv - ltvCut) * 100)}%`],
        ['Security supports up to', inr(secured)],
        ['Repayment supports up to', inr(capacity)],
      ],
    }
  }
  const scenarios = [
    // Rising order: what we can lend safely, how far we can extend, and the most we can push.
    scenario('safe', 'Safe', 0.18, 0.12, 0.2, 'We can lend this comfortably. It stays covered even if the vehicle sells 18% below value and income drops 20%.'),
    scenario('medium', 'Medium', 0.06, 0.05, 0.1, 'We can extend up to this. It still leaves room for a 6% fall in vehicle value and 10% lower income.'),
    scenario('worst', 'Worst-Case', 0, 0, 0, 'The most we can push. It leaves no margin and works only if the vehicle value and income hold exactly as reported.'),
  ]
  // The upper limit is never suggested automatically; going that far is the credit officer's call.
  const recommended = fails || score < 650 ? 'safe' : 'medium'
  return {
    completedAt: Date.now(), age, base, adj, value, ltv, rate, tenure, score, scenarios, recommended,
    foir: c.existingEmi / c.income,
    reason: recommended === 'safe' ? 'Failed checks or a weak bureau score mean we should stay at the safe amount.'
      : warns ? 'The profile is acceptable, so we can extend beyond the safe amount, but open document points leave no case for pushing to the limit.'
      : 'Clean documents and a good bureau score support extending beyond the safe amount.',
  }
}
