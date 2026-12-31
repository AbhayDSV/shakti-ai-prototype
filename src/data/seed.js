/* Dummy portfolio. Dates are relative to today so the demo never looks stale. All people are fictional. */
import { DOCS, simulateExtraction, buildReport, runValuation, inferType, emiOf, firstDueDate, addMonths } from '../lib/engine'
import { P } from '../lib/i18n'
import { analyse } from '../lib/inspectAI'
import { record, signOff } from '../lib/approval'
import { APPROVERS, CREDIT_OFFICERS, INSPECTORS } from './officers'


const DAY = 864e5
const inrText = (n) => `₹${n.toLocaleString('en-IN')}`
const own2 = 'Second owner', own1 = 'First owner', own3 = 'Third owner or more'
const G = { engine: 'Good', chassis: 'Good', body: 'Good', tyres: 'Fair', brakes: 'Good', transmission: 'Good', overall: 'Good' }

const SPECS = [
  { n: 'Lakshmi Narayanan', m: '9000011208', r: 'TN 33 AZ 1120', v: 'Ashok Leyland Dost Plus', y: 2020, o: own1, k: 148000, a: 450000, i: 62000, e: 0, c: 'Erode, Tamil Nadu', l: 'ta', s: 'clean', d: 0.2, st: 'New Lead', docs: ['pan', 'aadhaar', 'rc'] },
  { n: 'Devendra Prasad Sahu', m: '9000034417', r: 'CG 04 MP 3441', v: 'Tata 2518 Tipper', y: 2017, o: own2, k: 372000, a: 1050000, i: 125000, e: 15000, c: 'Raipur, Chhattisgarh', l: 'hin', s: 'mismatch', d: 0.6, st: 'Document Verification', docs: ['pan', 'aadhaar', 'rc', 'dl'] },
  { n: 'Joseph Mathew', m: '9000058823', r: 'KL 07 CP 5882', v: 'Eicher Pro 3015', y: 2019, o: own1, k: 264000, a: 800000, i: 115000, e: 9000, c: 'Kochi, Kerala', l: 'en', s: 'clean', d: 1, st: 'Verification Completed' },
  { n: 'Ramesh Babu Naidu', m: '9000062290', r: 'AP 16 TC 6229', v: 'Ashok Leyland 3118', y: 2016, o: own2, k: 610000, a: 900000, i: 118000, e: 14000, c: 'Vijayawada, Andhra Pradesh', l: 'en', s: 'mismatch', d: 1.6, st: 'Pending Credit Review' },
  { n: 'Suresh Kumar', m: '9000047756', r: 'RJ 14 GH 4775', v: 'Tata LPT 1613', y: 2013, o: own3, k: 890000, a: 700000, i: 70000, e: 22000, c: 'Jaipur, Rajasthan', l: 'hin', s: 'risk', d: 2.1, st: 'Pending Credit Review' },
  { n: 'Gurmeet Kaur Dhillon', m: '9000019935', r: 'PB 10 HK 1993', v: 'Tata Signa 4018', y: 2019, o: own1, k: 455000, a: 1600000, i: 210000, e: 28000, c: 'Ludhiana, Punjab', l: 'en', s: 'clean', d: 3.2, st: 'Inspection Pending' },
  { n: 'Velmurugan Selvaraj', m: '9000027741', r: 'TN 58 BK 2774', v: 'Ashok Leyland 2518', y: 2015, o: own2, k: 702000, a: 750000, i: 92000, e: 8000, c: 'Madurai, Tamil Nadu', l: 'ta', s: 'mismatch', d: 4.5, st: 'Final Decision Pending', f: { ...G, body: 'Fair' }, acc: 'Minor', ph: { front: 'damage', engine: 'damage' }, desc: 'Oil leakage near the sump. Engine starts from cold.', chk: { 'oilLeak-0': 'Problem', 'oilLeak-1': 'OK' } },
  { n: 'Farhan Qureshi', m: '9000083362', r: 'UP 32 LN 8336', v: 'Eicher Pro 1110', y: 2020, o: own1, k: 198000, a: 850000, i: 98000, e: 6000, c: 'Lucknow, Uttar Pradesh', l: 'hin', s: 'clean', d: 6, st: 'Customer Decision Pending', f: { ...G, engine: 'Excellent', tyres: 'Good' }, acc: 'None' },
  { n: 'Prakash Gowda', m: '9000075518', r: 'KA 05 MJ 7551', v: 'Tata Ace Gold', y: 2018, o: own2, k: 176000, a: 350000, i: 48000, e: 4000, c: 'Mysuru, Karnataka', l: 'en', s: 'clean', d: 9, st: 'Loan Offer Rejected', f: { ...G, tyres: 'Poor' }, acc: 'Minor' },
  { n: 'Dinesh Yadav', m: '9000090146', r: 'HR 55 AB 9014', v: 'Tata LPT 2518', y: 2012, o: own3, k: 1040000, a: 900000, i: 65000, e: 24000, c: 'Gurugram, Haryana', l: 'hin', s: 'risk', d: 11, st: 'Application Rejected' },
  { n: 'Anitha Krishnan', m: '9000014472', r: 'TN 09 CV 1447', v: 'Tata Starbus Ultra', y: 2019, o: own1, k: 330000, a: 1100000, i: 165000, e: 20000, c: 'Chennai, Tamil Nadu', l: 'ta', s: 'clean', d: 160, st: 'Deal Converted', f: { ...G, tyres: 'Good' }, acc: 'None', paid: 4 },
  { n: 'Balwinder Singh Gill', m: '9000066601', r: 'PB 65 AR 6660', v: 'Ashok Leyland 4923', y: 2018, o: own2, k: 540000, a: 1400000, i: 190000, e: 25000, c: 'Mohali, Punjab', l: 'en', s: 'mismatch', d: 215, st: 'Deal Converted', f: G, acc: 'None', paid: 2, q: true },
  { n: 'Rajendra Patil', m: '9000031129', r: 'MH 09 FL 3112', v: 'Tata Ultra 1112', y: 2018, o: own2, k: 305000, a: 700000, i: 88000, e: 7000, c: 'Kolhapur, Maharashtra', l: 'hin', s: 'clean', d: 130, st: 'Deal Converted', f: G, acc: 'Minor', paid: 2, late: true },
  { n: 'Mohammed Irfan', m: '9000052284', r: 'TS 08 UE 5228', v: 'BharatBenz 2823 Tipper', y: 2020, o: own1, k: 240000, a: 1500000, i: 200000, e: 30000, c: 'Hyderabad, Telangana', l: 'en', s: 'clean', d: 7, st: 'Deal Converted', f: { ...G, engine: 'Excellent' }, acc: 'None', docsStage: true },
  { n: 'Selvi Arumugam', m: '9000041873', r: 'TN 66 CK 4187', v: 'Eicher Pro 3015', y: 2019, o: own1, k: 252000, a: 850000, i: 120000, e: 10000, c: 'Salem, Tamil Nadu', l: 'ta', s: 'clean', d: 3, st: 'Approval Pending', f: { ...G, tyres: 'Good' }, acc: 'None', signed: ['Good repayment capacity and clean documents.'] },
  { n: 'Manoj Tiwari', m: '9000073096', r: 'MP 09 HG 7309', v: 'Tata LPT 2518', y: 2016, o: own2, k: 585000, a: 900000, i: 110000, e: 24000, c: 'Indore, Madhya Pradesh', l: 'hin', s: 'risk', d: 4, st: 'Approval Pending', pick: 'worst', f: { ...G, tyres: 'Fair' }, acc: 'Minor', ph: { front: 'damage', engine: 'damage', chassis: 'damage' }, desc: 'Oil leakage near the sump. Unusual engine noise.', signed: ['', 'Known customer of the branch.'] },
]

const ORDER = ['New Lead', 'Document Verification', 'Verification Completed', 'Pending Credit Review', 'Inspection Pending', 'Final Decision Pending', 'Customer Decision Pending', 'Deal Converted']
const reached = (st) => (st === 'Application Rejected' ? 3 : st === 'Approval Pending' ? 5 : st === 'Loan Offer Rejected' ? 6 : ORDER.indexOf(st))

function build(p, idx, now) {
  const created = now - p.d * DAY, level = reached(p.st), span = Math.min(p.d, 6) * DAY
  const at = (frac) => Math.round(created + span * frac)
  const id = `SFL-${new Date(created).getFullYear()}-${String(p.d > 100 ? 40 + idx : 1201 - idx).padStart(4, '0')}`
  const threadId = `t-seed-${idx}`
  const customer = { name: p.n, mobile: p.m, city: p.c, income: p.i, existingEmi: p.e }
  const vehicle = { regNo: p.r, model: p.v, year: p.y, ownership: p.o, kms: p.k, type: inferType(p.v) }
  const keys = p.docs || DOCS.map((x) => x.key)
  const docs = Object.fromEntries(keys.map((k, i) => [k, { key: k, file: `${k}_${p.n.split(' ')[0].toLowerCase()}.${k === 'bank' ? 'pdf' : 'jpg'}`, size: `${(1.1 + i * 0.3).toFixed(1)} MB`, image: null, at: created - (8 - i) * 60000 }]))
  const co = CREDIT_OFFICERS[idx % 3], io = INSPECTORS[idx % 3]
  const app = {
    id, threadId, lang: p.l, createdAt: created, status: p.st, customer, vehicle, requestedAmount: p.a, docs, consent: { at: created - 9.5 * 60000, by: 'Button', lang: p.l }, creditOfficer: co, scenario: p.s,
    extracted: simulateExtraction({ name: p.n, regNo: p.r, model: p.v, year: p.y, ownership: p.o, income: p.i, city: p.c }, p.s),
    verification: null, creditReview: null, inspection: null, valuation: null, offer: null, decision: null, deal: null, followUps: [], clarifications: [], timeline: [],
  }
  const log = (t, actor, text) => app.timeline.push({ at: t, actor, text })
  const pack = P[p.l], first = p.n.split(' ')[0], msgs = []
  const auth = (t, i) => ({ method: ['Approval PIN', 'OTP'][i % 2], ref: `AUTH-${(((idx + 3) * 7919 + Math.round((t - created) / 60000) * 104729 + 0x5a3c9171) >>> 0).toString(16).toUpperCase().padStart(8, '0')}`, at: t, failed: 0, detail: ['PIN matched', 'Code matched'][i % 2] })
  const msg = (t, from, text, extra = {}) => msgs.push({ id: `s${idx}-${msgs.length}`, at: t, from, type: 'text', text, ...extra })
  const withBtns = (ids) => ({ buttons: ids.map((b) => ({ id: b, label: pack.btn[b] })) })

  msg(created - 12 * 60000, 'customer', { en: 'I want a loan for my used vehicle.', hin: 'Mujhe apni gaadi par loan chahiye.', ta: 'எனக்கு வண்டி கடன் வேண்டும்.' }[p.l])
  msg(created - 12 * 60000 + 5000, 'bot', pack.start())
  msg(created - 10 * 60000, 'bot', pack.consent(first), { ...withBtns(['agree', 'disagree']), answered: 'agree' })
  msg(app.consent.at, 'customer', pack.btn.agree)
  log(app.consent.at, 'Customer', 'Gave consent to use personal details')
  keys.forEach((k) => msg(docs[k].at, 'customer', '', { type: 'doc', doc: docs[k], data: app.extracted[k], uploadedAt: docs[k].at }))
  msg(created, 'bot', pack.created(id))
  log(created, 'WhatsApp AI', 'Lead created from WhatsApp enquiry')

  if (level >= 1) log(at(0.03), 'AI engine', 'Document verification started')
  if (level >= 2) {
    app.verification = { startedAt: at(0.03), report: { ...buildReport(app), completedAt: at(0.05) } }
    log(at(0.05), 'AI engine', `Verification report ready. Risk score ${app.verification.report.riskScore} of 100`)
  }
  if (level >= 3) { log(at(0.07), 'AI engine', `Sent to credit officer ${co}`); msg(at(0.07), 'bot', pack.docsDone(first)) }
  if (p.st === 'Application Rejected') {
    const reason = 'Existing loan on the vehicle and expired fitness certificate'
    app.creditReview = { decision: 'rejected', by: co, at: at(0.3), reason, remarks: 'Advised to close the current loan first.' }
    record(app, { officer: co, action: 'Rejected', comment: `${reason}. Advised to close the current loan first.`, auth: auth(at(0.3), 0), at: at(0.3), to: 'Customer' })
    log(at(0.3), co, `Rejected: ${reason}`); msg(at(0.3), 'bot', pack.rejected(first, reason))
  }
  if (level >= 4) {
    app.creditReview = { decision: 'approved', by: co, at: at(0.25), remarks: 'Profile acceptable. Proceed to inspection.' }
    app.inspection = { officer: io, assignedAt: at(0.25), visitDate: at(0.25) + 2 * DAY, note: '', form: null }
    record(app, { officer: co, action: 'Assigned inspection', comment: app.creditReview.remarks, auth: auth(at(0.25), 0), at: at(0.25), to: io })
    log(at(0.25), co, `Approved for inspection. Assigned to ${io}`); msg(at(0.25), 'bot', pack.inspect(io, p.r))
  }
  if (level >= 5) {
    app.inspection.form = { regNo: p.r, model: p.v, year: app.extracted.rc.year, category: vehicle.type, kms: p.k + 2100, ratings: p.f, accident: p.acc, accidentNote: p.acc === 'Minor' ? 'Front bumper replaced, no structural repair.' : '', observations: p.f.tyres === 'Good' ? {} : { tyres: 'Two rear tyres need replacement within three months.' }, photos: { front: 'sample', side: 'sample', engine: 'sample', odometer: 'sample', ...p.ph }, captions: {}, quality: {}, description: p.desc || '', checks: p.chk || {}, dismissed: {}, remarks: 'Vehicle is in regular commercial use and was started from cold without trouble.' }
    app.inspection.form.ai = analyse(app.inspection.form)
    app.inspection.submittedAt = at(0.55)
    app.valuation = { startedAt: at(0.55), result: { ...runValuation(app), completedAt: at(0.56) } }
    record(app, { officer: io, action: 'Submitted inspection', comment: app.inspection.form.remarks, auth: auth(at(0.55), 1), at: at(0.55), to: co })
    log(at(0.55), io, 'Vehicle inspection report submitted'); log(at(0.56), 'AI engine', 'Three loan scenarios generated')
  }
  if (level >= 6 || p.st === 'Approval Pending') {
    const val = app.valuation.result, sc = val.scenarios.find((s) => s.key === (p.pick || val.recommended))
    const frequency = p.q ? 'Quarterly' : 'Monthly'
    app.offer = { amount: sc.amount, scenario: sc.key, rate: val.rate, tenure: val.tenure, frequency, emi: emiOf(sc.amount, val.rate, val.tenure, frequency), fee: Math.round(sc.amount * 0.015), remarks: p.signed ? p.signed[0] : 'In line with the AI recommendation.', by: co, at: at(0.6), regNo: p.r }
    const notes = p.signed || [app.offer.remarks, 'Checked and agreed.', 'Checked and agreed.', 'Checked and agreed.']
    for (let i = 0; i < notes.length && (i === 0 || app.approval.level); i++) {
      const who = i ? APPROVERS[app.approval.level - 1] : co, t = at(0.6 + i * 0.045)
      signOff(app, { officer: who, comment: notes[i], auth: auth(t, i), at: t })
      log(t, who, i ? 'Approved the loan' : `Recommended ${inrText(sc.amount)} for approval`)
    }
  }
  if (level >= 6) {
    log(at(0.75), 'WhatsApp AI', 'Loan offer sent to the customer')
    msg(at(0.75), 'bot', pack.offer(first, app.offer), { ...withBtns(['accept', 'reject']), answered: p.st === 'Customer Decision Pending' ? null : p.st === 'Deal Converted' ? 'accept' : 'reject' })
  }
  if (p.st === 'Loan Offer Rejected') {
    app.decision = { result: 'rejected', at: at(0.9), reason: 'Amount is too low' }
    log(at(0.9), 'Customer', 'Rejected the loan offer: “Amount is too low”'); msg(at(0.9), 'customer', pack.btn.reject); msg(at(0.9) + 9000, 'bot', pack.rejectDone())
  }
  if (p.st === 'Deal Converted') {
    const acc = at(0.9), dealId = `DL-${String(5200 + idx * 7)}`
    app.decision = { result: 'accepted', at: acc }
    app.deal = { id: dealId, acceptedAt: acc, loanStatus: p.docsStage ? 'Documentation' : 'Active', checklist: { agreement: !p.docsStage, hypothecation: !p.docsStage, insurance: !p.docsStage, mandate: !p.docsStage }, disbursedAt: null, payments: [], nextDue: null, reminders: [] }
    log(acc, 'Customer', 'Accepted the loan offer'); log(acc, 'System', `Converted to deal ${dealId}`)
    msg(acc, 'customer', pack.btn.accept); msg(acc + 4000, 'bot', pack.accepted(dealId))
    if (!p.docsStage) {
      const step = p.q ? 3 : 1
      app.deal.disbursedAt = acc + 3 * DAY
      // Work back from the next due date so the paid history always lines up with today.
      const next = p.late ? addMonths(firstDueDate(now), -1) : firstDueDate(now)
      app.deal.nextDue = p.late && next > now ? addMonths(next, -1) : next
      for (let i = p.paid; i > 0; i--) {
        const due = addMonths(app.deal.nextDue, -i * step)
        app.deal.payments.push({ no: p.paid - i + 1, dueDate: due, at: due - (i % 3) * DAY + 3600e3, amount: app.offer.emi, mode: ['UPI', 'Net banking', 'NACH auto-debit'][i % 3], ref: `SFR${884100 + idx * 13 + i}` })
      }
      app.deal.letter = { no: `LL-${dealId.slice(3)}`, at: acc + 2.5 * DAY, firstDue: app.deal.payments[0].dueDate }
      log(app.deal.letter.at, 'WhatsApp AI', `Loan letter ${app.deal.letter.no} sent to the customer`)
      msg(app.deal.letter.at, 'bot', pack.letter(first, app.offer.amount), { type: 'letter' })
      log(app.deal.disbursedAt, 'Operations', 'Loan disbursed')
      msg(app.deal.disbursedAt, 'bot', pack.disbursed(app.offer.amount, app.deal.payments[0].dueDate, app.offer.emi))
    }
  }
  app.timeline.sort((a, b) => a.at - b.at)
  const thread = { id: threadId, name: p.n, mobile: p.m, lang: p.l, appId: id, persona: 0, messages: msgs.sort((a, b) => a.at - b.at), queue: [], updatedAt: msgs.at(-1).at, unread: 0, trace: null, bot: { mode: p.st === 'Loan Offer Rejected' ? 'idle' : 'idle', step: null, doc: null, skipped: [], draft: { docs: {} } } }
  return { app, thread }
}

export const newThread = (id, persona = 0) => ({ id, name: null, mobile: null, lang: 'hin', appId: null, persona, messages: [], queue: [], updatedAt: Date.now(), trace: null, bot: { mode: 'idle', step: null, doc: null, skipped: [], draft: { docs: {} } } })

export function seedState() {
  const now = Date.now()
  const built = SPECS.map((p, i) => build(p, i, now))
  return {
    v: 5, seq: 1000, leadSeq: 1248, dealSeq: 5311, scenario: 'mismatch', focusId: null, threadId: 't-live-1', persona: 1,
    apps: built.map((b) => b.app),
    threads: [newThread('t-live-1', 0), ...built.map((b) => b.thread)],
    notifications: [
      { id: 'n1', at: now - 40 * 60000, to: 'Priya Raman', text: 'Suresh Kumar has failed checks. Review before inspection.', route: '/verification', read: false },
      { id: 'n2', at: now - 5 * 3600e3, to: 'Collections', text: 'Rajendra Patil has an overdue EMI.', route: '/emi', read: true },
    ],
  }
}
