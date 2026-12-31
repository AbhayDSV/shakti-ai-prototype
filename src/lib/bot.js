/* The simulated WhatsApp agent. Pure functions over a mutable state draft `d`. */
import { P, detectLang, docLabel, FOLLOWUPS, OPENERS } from './i18n'
import { DOCS, simulateExtraction, inferType, outstandingAfter, periodsOf } from './engine'
import { normaliseReg, parseMoney } from './format'

export const STEPS = ['name', 'mobile', 'regNo', 'model', 'year', 'ownership', 'kms', 'amount', 'income', 'emi']
export const STEP_LABEL = { name: 'Full name', mobile: 'Mobile number', regNo: 'Registration number', model: 'Make and model', year: 'Manufacturing year', ownership: 'Ownership', kms: 'Kilometres driven', amount: 'Loan needed', income: 'Monthly income', emi: 'Existing EMIs' }

const PERSONAS = {
  base: [
    { name: 'Abhay Singh', mobile: '9000045210', regNo: 'TN 37 BX 4521', model: 'Tata LPT 2518', year: '2015', ownership: 'own2', kms: '640000', amount: '8 lakh', income: '95000', emi: '12000' },
    { name: 'Harish Chandra Verma', mobile: '9000071834', regNo: 'KA 01 AH 7183', model: 'Ashok Leyland 1920 Tipper', year: '2018', ownership: 'own2', kms: '410000', amount: '12 lakh', income: '140000', emi: '18000' },
    { name: 'Meena Deshpande', mobile: '9000026647', regNo: 'MH 12 QG 2664', model: 'Eicher Pro 3015', year: '2019', ownership: 'own1', kms: '285000', amount: '7.5 lakh', income: '110000', emi: '0' },
  ],
  ta: { name: 'Senthil Kumar Rajan', mobile: '9000038815', regNo: 'TN 38 CD 8815', model: 'Ashok Leyland 2518', year: '2016', ownership: 'own2', kms: '590000', amount: '8.5 lakh', income: '105000', emi: '10000' },
}
export const personaFor = (t) => (t.lang === 'ta' ? PERSONAS.ta : PERSONAS.base[t.persona % PERSONAS.base.length])

const OWN = { own1: 'First owner', own2: 'Second owner', own3: 'Third owner or more' }
const MENU = ['apply', 'status', 'emi', 'eligibility', 'documents', 'rates', 'support']

const nid = (d, p = 'm') => `${p}${++d.seq}`
export const appOf = (d, t) => d.apps.find((a) => a.id === t.appId)

export function pushMsg(d, t, msg) {
  t.messages.push({ id: nid(d), at: Date.now(), ...msg })
  t.updatedAt = Date.now()
}
/** Bot messages are queued with a due time, so the phone can show "typing…" and a reload loses nothing. */
export function queueBot(d, t, text, extra = {}, delay = 1100) {
  const last = t.queue.at(-1)?.dueAt || 0
  t.queue.push({ dueAt: Math.max(last, Date.now()) + delay, msg: { from: 'bot', type: 'text', text, ...extra } })
}
export function flushQueue(d, t, all = false) {
  let moved = false
  while (t.queue.length && (all || t.queue[0].dueAt <= Date.now())) { pushMsg(d, t, t.queue.shift().msg); moved = true }
  return moved
}
export const say = (d, t, key, args = [], btns, extra = {}, delay) =>
  queueBot(d, t, P[t.lang][key](...args), { ...(btns ? { buttons: btns.map((id) => ({ id, label: P[t.lang].btn[id] })) } : {}), ...extra }, delay)

const INTENTS = [
  ['emi', /\bemis?\b|\bkist|\bdue\b|instal?lment|payment|\bpay\b|किस्त|ईएमआई|भुगतान|தவணை|இஎம்ஐ|thavanai/i],
  ['status', /status|\bupdate\b|kahan tak|स्थिति|स्टेटस|நிலை/i],
  ['documents', /document|dastavez|papers?\b|kagaz|दस्तावेज|कागज|ஆவண/i],
  ['eligibility', /eligib|yogya|patrata|पात्र|தகுதி|how much loan|kitna loan/i],
  ['rates', /interest|\brates?\b|byaj|ब्याज|வட்டி|\bvatti/i],
  ['support', /support|\bagent\b|human|\bcall\b|complaint|baat kar|सहायता|शिकायत|உதவி|புகார்/i],
  ['apply', /loan|finance|apply|लोन|ऋण|கடன்|லோன்|kadan/i],
  ['greet', /^\s*(hi|hello|hey|namaste|namaskar|vanakkam|नमस्ते|வணக்கம்|good (morning|afternoon|evening))\b|नमस्ते|வணக்கம்/i],
]
export const detectIntent = (s) => INTENTS.find(([, r]) => r.test(s))?.[0] || null

const parsers = {
  name: (s) => (/^[\p{L}\p{M}.\s']{3,60}$/u.test(s.trim()) ? s.trim().replace(/\s+/g, ' ') : null),
  mobile: (s) => { const n = s.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''); return /^[6-9]\d{9}$/.test(n) ? n : null },
  regNo: normaliseReg,
  model: (s) => (s.trim().length >= 3 && /[a-z]/i.test(s) ? s.trim() : null),
  year: (s) => { const y = +(s.match(/\b(20\d{2})\b/)?.[1] || 0); return y >= 2005 && y <= new Date().getFullYear() ? y : null },
  ownership: (s) => (/first|pehla|पहला|முதல்|\b1/i.test(s) ? OWN.own1 : /second|doosra|dusra|दूसरा|இரண்டா|\b2/i.test(s) ? OWN.own2 : /third|teesra|तीसरा|மூன்றா|\b3/i.test(s) ? OWN.own3 : null),
  kms: (s) => { const n = parseMoney(s); return n >= 1000 && n < 3000000 ? n : null },
  amount: (s) => { const n = parseMoney(s); return n >= 50000 && n <= 5000000 ? n : null },
  income: (s) => { const n = parseMoney(s); return n >= 5000 && n <= 5000000 ? n : null },
  emi: (s) => (/^\s*(no|none|nahi|nil|koi nahi|नहीं|இல்லை)/i.test(s) ? 0 : parseMoney(s)),
}

const askStep = (d, t) => {
  const k = t.bot.step
  say(d, t, k, k === 'mobile' ? [t.bot.draft.name.split(' ')[0]] : [], k === 'ownership' ? ['own1', 'own2', 'own3'] : undefined)
}
/* Consent comes right after the name and mobile number. Vehicle, income and documents are asked for only once the customer agrees. */
const CONSENT = ['agree', 'disagree']
const NO = /\b(disagree|(do not|don'?t|not) (agree|consent|accept)|(sehmat|manzoor|agree) (nahi|nahin))\b|सहमत नहीं|मंज़?ूर नहीं|சம்மதிக்கவில்லை|சம்மதம் இல்லை|^\s*(no|nope|nahi|nahin|नहीं|இல்லை)[\s.!]*$/i
const YES = /^\s*(yes|ok|okay|haan|han|ha|ji|हाँ|हां|जी|ஆம்|சரி)([\s,]+(ji|जी))?[\s.!]*$|^\s*((yes|ok|okay|haan|ji|हाँ|हां|जी|ஆம்)[\s,]+(ji[\s,]+|जी[\s,]+)?)?(i (agree|consent|accept)|agreed?|(main |mai |mujhe )?(sehmat|manzoor)( hoon| hu| hai)?|(मैं )?सहमत( हूँ| हूं)?|(मुझे )?मंज़?ूर( है)?|(நான் )?சம்மதிக்கிறேன்|சம்மதம்)[\s.!।]*$/i
const askConsent = (d, t) => { t.bot.mode = 'consent'; say(d, t, 'consent', [t.bot.draft.name.split(' ')[0]], CONSENT) }
function settleConsent(d, t, agreed, by) {
  t.messages.forEach((m) => { if (!m.answered && m.buttons?.some((b) => b.id === 'agree')) m.answered = agreed ? 'agree' : 'disagree' })
  if (!agreed) {
    t.bot = { mode: 'idle', step: null, doc: null, skipped: [], draft: { docs: {} } }
    if (!t.appId) t.name = t.mobile = null
    return say(d, t, 'consentNo', [], ['apply'])
  }
  t.bot.draft.consent = { at: Date.now(), by, lang: t.lang }
  say(d, t, 'consentOk')
  if (t.bot.step) { t.bot.mode = 'collect'; return askStep(d, t) }
  t.bot.mode = 'docs'
  askDoc(d, t)
}
const nextDoc = (t) => DOCS.find((x) => !t.bot.draft.docs[x.key] && !t.bot.skipped.includes(x.key))
const askDoc = (d, t, delay) => {
  const next = nextDoc(t)
  if (next) {
    t.bot.doc = next.key
    say(d, t, 'askDoc', [docLabel(t.lang, next.key)], next.required ? undefined : ['skip'], { ask: next.key }, delay)
  } else {
    t.bot.mode = 'review'; t.bot.doc = null
    const x = t.bot.draft
    say(d, t, 'summary', [{ ...x, docCount: Object.keys(x.docs).length }], ['create'])
  }
}

function startApply(d, t) {
  t.bot = { mode: 'collect', step: 'name', doc: null, skipped: [], draft: { docs: {} } }
  say(d, t, 'start'); askStep(d, t)
}

const STAGE = {
  'New Lead': 'verify', 'Document Verification': 'verify', 'Verification Completed': 'verify', 'Pending Credit Review': 'credit',
  'Inspection Pending': 'inspect', 'AI Valuation': 'final', 'Final Decision Pending': 'final', 'Approval Pending': 'final', 'Loan Offer Generated': 'final',
  'Customer Decision Pending': 'offer', 'Deal Converted': 'deal', 'Application Rejected': 'rejected', 'Loan Offer Rejected': 'declined',
}
const EMI_BTNS = ['pay', 'due', 'details', 'support']

function answer(d, t, intent) {
  const app = appOf(d, t), deal = app?.deal, live = deal?.loanStatus === 'Active'
  if (intent === 'apply') return startApply(d, t)
  if (intent === 'greet') return say(d, t, 'welcome', [], MENU)
  if (intent === 'status') return app ? say(d, t, 'status', [app.id, P[t.lang].st[live ? 'active' : STAGE[app.status]]], live ? ['due', 'details'] : undefined) : say(d, t, 'noApp', [], ['apply'])
  if (intent === 'emi' || intent === 'due') return live ? say(d, t, 'dueInfo', [app.offer.emi, deal.nextDue], ['pay', 'details', 'support']) : say(d, t, 'noEmi')
  if (intent === 'details') {
    if (!deal) return say(d, t, 'noEmi')
    const o = app.offer
    return say(d, t, 'loanInfo', [{ id: deal.id, regNo: app.vehicle.regNo, ...o, paid: deal.payments.length, total: periodsOf(o.tenure, o.frequency), outstanding: outstandingAfter(o, deal.payments.length), due: deal.nextDue }], live ? ['pay', 'due', 'support'] : undefined)
  }
  if (intent === 'support') { d.notify({ to: 'Support', text: `${t.name} asked for a call back on WhatsApp.`, appId: app?.id, route: app ? `/leads/${app.id}` : '/whatsapp' }); return say(d, t, 'support') }
  if (['eligibility', 'documents', 'rates'].includes(intent)) return say(d, t, intent, [], t.bot.mode === 'idle' ? ['apply'] : undefined)
  return say(d, t, 'fallback', [], MENU)
}

export function handleText(d, t, text, extra = {}) {
  const lang = detectLang(text), intent = detectIntent(text)
  const first = !t.messages.some((m) => m.from === 'customer')
  if (lang) t.lang = lang
  pushMsg(d, t, { from: 'customer', type: 'text', text, ...extra, detected: lang })
  t.trace = { lang: t.lang, intent, heard: text }
  const b = t.bot

  if (b.mode === 'clarify') {
    const app = appOf(d, t)
    app?.clarifications.push({ at: Date.now(), question: b.question, reply: text })
    app && d.log(app, 'Customer', `Replied to clarification: “${text}”`)
    app && d.notify({ to: app.creditOfficer, text: `${t.name} replied to your clarification request.`, appId: app.id, route: `/credit/${app.id}` })
    t.bot = { ...b, mode: 'idle' }
    return say(d, t, 'clarified')
  }
  if (b.mode === 'reason') return recordReason(d, t, text)
  if (b.mode === 'consent') {
    if (NO.test(text)) return settleConsent(d, t, false, 'Typed reply')
    if (YES.test(text)) return settleConsent(d, t, true, 'Typed reply')
    if (intent && !['greet', 'apply'].includes(intent)) answer(d, t, intent)
    return say(d, t, 'consentAgain', [], CONSENT)
  }
  if (b.mode === 'collect') {
    const v = parsers[b.step](text)
    const isQuestion = /\?|？/.test(text) || (b.step === 'name' && intent && intent !== 'greet')
    if (v == null || isQuestion) {
      if (intent && !['greet', 'apply'].includes(intent)) { answer(d, t, intent); return askStep(d, t) }
      return queueBot(d, t, P[t.lang].bad[b.step])
    }
    return acceptStep(d, t, v)
  }
  if (b.mode === 'docs') {
    if (intent && !['greet', 'apply'].includes(intent)) answer(d, t, intent)
    return askDoc(d, t)
  }
  if (b.mode === 'review' && !intent) return say(d, t, 'summary', [{ ...b.draft, docCount: Object.keys(b.draft.docs).length }], ['create'])
  if (first && !intent) return answer(d, t, 'greet')
  return answer(d, t, intent)
}

function acceptStep(d, t, v) {
  const b = t.bot, i = STEPS.indexOf(b.step)
  b.draft[b.step] = v
  if (b.step === 'name') t.name = v
  if (b.step === 'mobile') t.mobile = v
  if (i < STEPS.length - 1) { b.step = STEPS[i + 1]; b.step === 'regNo' && !b.draft.consent ? askConsent(d, t) : askStep(d, t) }
  else { b.step = null; b.mode = 'docs'; say(d, t, 'docsIntro'); askDoc(d, t) }
}

export function handleUpload(d, t, key, file = {}) {
  const app = appOf(d, t), collecting = t.bot.mode === 'docs'
  const known = collecting || (t.bot.mode === 'review' && t.bot.draft.regNo)
  if (!known && !app) return
  const at = Date.now()
  const source = known ? extractable(t.bot.draft) : null
  const data = known ? simulateExtraction(source, d.scenario)[key] : app.extracted[key]
  const doc = { key, file: file.name || `${key}_${(t.name || 'customer').split(' ')[0].toLowerCase()}.${key === 'bank' ? 'pdf' : 'jpg'}`, size: file.size || `${(1.1 + key.length * 0.23).toFixed(1)} MB`, image: file.image || null, at }
  pushMsg(d, t, { from: 'customer', type: 'doc', doc, data, uploadedAt: at })
  if (known) {
    t.bot.draft.docs[key] = doc
    say(d, t, 'gotDoc', [docLabel(t.lang, key)], undefined, {}, 2300)
    askDoc(d, t, 900)
  } else {
    app.docs[key] = doc
    d.log(app, 'Customer', `Uploaded ${DOCS.find((x) => x.key === key).name} on WhatsApp`)
    d.docAdded(app, key)
    say(d, t, 'lateDoc', [docLabel(t.lang, key)], undefined, {}, 2300)
  }
}
export const extractable = (x) => ({ name: x.name, regNo: x.regNo, model: x.model, year: x.year, ownership: x.ownership, income: x.income })

function recordReason(d, t, text) {
  const app = appOf(d, t)
  t.bot = { ...t.bot, mode: 'idle' }
  if (app?.decision) { app.decision.reason = text; d.log(app, 'Customer', `Gave the reason: “${text}”`) }
  say(d, t, 'rejectDone')
}

export function handleButton(d, t, msgId, btnId) {
  const m = t.messages.find((x) => x.id === msgId)
  if (!m || m.answered) return
  const app = appOf(d, t)
  if ((btnId === 'accept' || btnId === 'reject') && app?.status !== 'Customer Decision Pending') return
  if (CONSENT.includes(btnId) && t.bot.mode !== 'consent') return
  m.answered = btnId
  pushMsg(d, t, { from: 'customer', type: 'text', text: m.buttons.find((b) => b.id === btnId).label, viaButton: true })
  t.trace = { lang: t.lang, intent: btnId, heard: null }
  if (OWN[btnId]) return t.bot.step === 'ownership' ? acceptStep(d, t, OWN[btnId]) : undefined
  if (btnId === 'skip') {
    if (t.bot.mode !== 'docs') return
    t.bot.skipped.push(t.bot.doc); say(d, t, 'later', [docLabel(t.lang, t.bot.doc)]); return askDoc(d, t)
  }
  if (CONSENT.includes(btnId)) return settleConsent(d, t, btnId === 'agree', 'Button')
  // An enquiry that was saved before the consent step existed is asked now.
  if (btnId === 'create') return t.bot.mode !== 'review' ? undefined : t.bot.draft.consent ? d.createApp(t) : askConsent(d, t)
  if (btnId === 'accept') return d.customerAccepts(app, t)
  if (btnId === 'reject') { d.customerRejects(app, t); t.bot.mode = 'reason'; return say(d, t, 'whyReject', [], ['rr_amount', 'rr_rate', 'rr_other']) }
  if (btnId.startsWith('rr_')) return recordReason(d, t, P.en.btn[btnId])
  if (btnId === 'pay') return app?.deal?.loanStatus === 'Active' ? say(d, t, 'payLink', [app.offer.emi], undefined, { type: 'paylink', amount: app.offer.emi, due: app.deal.nextDue, dealId: app.deal.id }) : say(d, t, 'noEmi')
  return answer(d, t, btnId)
}

export function suggestions(t) {
  const b = t.bot
  if (!t.messages.length) return OPENERS.map((o) => o.text)
  if (b.mode === 'collect') {
    const v = personaFor(t)[b.step]
    return b.step === 'ownership' ? [] : [v]
  }
  if (b.mode === 'clarify') return [t.lang === 'ta' ? 'இரண்டும் என் பெயர்தான். RC-யில் உள்ள ஆண்டு சரி.' : t.lang === 'en' ? 'Both names are mine. The year on the RC is correct.' : t.lang === 'hi' ? 'दोनों नाम मेरे ही हैं। आरसी वाला साल सही है।' : 'Dono naam mere hi hain. RC wala saal sahi hai.']
  if (b.mode === 'idle') return FOLLOWUPS[t.lang]
  return []
}

/** Presenter shortcut: plays the rest of the enquiry instantly, up to the summary. */
export function autoFill(d, t) {
  if (['idle', 'clarify', 'reason'].includes(t.bot.mode)) handleText(d, t, OPENERS.find((o) => o.lang === t.lang)?.text || OPENERS[0].text)
  flushQueue(d, t, true)
  let guard = 0
  while (['collect', 'consent', 'docs'].includes(t.bot.mode) && guard++ < 40) {
    if (t.bot.mode === 'consent') handleButton(d, t, t.messages.findLast((m) => m.buttons && !m.answered).id, 'agree')
    else if (t.bot.mode === 'collect') {
      if (t.bot.step === 'ownership') handleButton(d, t, t.messages.findLast((m) => m.buttons && !m.answered).id, personaFor(t).ownership)
      else handleText(d, t, personaFor(t)[t.bot.step])
    } else handleUpload(d, t, nextDoc(t).key)
    flushQueue(d, t, true)
  }
}
export { MENU, EMI_BTNS, inferType }
