import { useEffect, useRef, useState } from 'react'
import { BrainCircuit, Check, CheckCircle2, Circle, Loader2, ShieldCheck, TriangleAlert, XCircle } from 'lucide-react'
import { actions } from '../store'
import { APPROVERS, officerOf } from '../data/officers'
import { CHECK_MS, checkingOf, roundOf, standingOf, thirdLevelReasons, approverOf } from '../lib/approval'
import { REASONS } from '../lib/i18n'
import { fmtDate, fmtDateTime, inr } from '../lib/format'
import { Avatar, Btn, Card, Empty, Field, Modal, useNow } from './ui'

/* ---------- Signing ---------- */
const MAX_TRIES = 3, LOCK_MS = 30000, OTP_MS = 120000
const tries = new Map() // wrong attempts per officer, kept even if the dialog is closed
const newRef = () => `AUTH-${[...crypto.getRandomValues(new Uint8Array(4))].map((b) => b.toString(16).padStart(2, '0')).join('').toUpperCase()}`
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0')

function Pad({ onInk }) {
  const ref = useRef(null), pen = useRef(null), length = useRef(0)
  const at = (e) => { const r = ref.current.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 420, ((e.clientY - r.top) / r.height) * 150] }
  const move = (e) => {
    if (!pen.current) return
    const [x, y] = at(e), c = ref.current.getContext('2d')
    c.lineWidth = 2.4; c.lineCap = 'round'; c.strokeStyle = '#1b2a55'
    c.beginPath(); c.moveTo(...pen.current); c.lineTo(x, y); c.stroke()
    length.current += Math.hypot(x - pen.current[0], y - pen.current[1]); pen.current = [x, y]
  }
  const stop = () => { if (!pen.current) return; pen.current = null; if (length.current > 60) onInk(ref.current.toDataURL('image/png')) }
  const clear = () => { ref.current.getContext('2d').clearRect(0, 0, 420, 150); length.current = 0; onInk(null) }
  return <div><canvas ref={ref} width="420" height="150" aria-label="Draw your signature" onPointerDown={(e) => { ref.current.setPointerCapture(e.pointerId); pen.current = at(e) }} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} /><Btn kind="link" onClick={clear}>Clear signature</Btn></div>
}

function SignBox({ req, onClose }) {
  const o = officerOf(req.officer), t = tries.get(o.name) || { n: 0, until: 0 }
  const [method, setMethod] = useState('Approval PIN'), [value, setValue] = useState(''), [ink, setInk] = useState(null), [otp, setOtp] = useState(null), [err, setErr] = useState(''), [now, setNow] = useState(Date.now())
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(i) }, [])
  const locked = t.until > now, isOtp = method === 'OTP', isInk = method === 'Digital signature', expired = isOtp && otp && now > otp.until
  const right = isOtp ? otp?.code : o.pin
  const pick = (m) => { setMethod(m); setValue(''); setErr(''); setInk(null); if (m === 'OTP' && (!otp || now > otp.until)) setOtp({ code: newCode(), until: Date.now() + OTP_MS }) }
  const submit = (e) => {
    e?.preventDefault()
    if (locked || expired || (isInk ? !ink : !value)) return
    if (!isInk && value !== right) {
      const n = t.n + 1, lock = n % MAX_TRIES === 0
      tries.set(o.name, { n, until: lock ? Date.now() + LOCK_MS : 0 })
      setValue(''); setNow(Date.now())
      return setErr(lock ? '' : `That ${isOtp ? 'code' : 'PIN'} is not correct. ${MAX_TRIES - (n % MAX_TRIES)} ${MAX_TRIES - (n % MAX_TRIES) === 1 ? 'try' : 'tries'} left.`)
    }
    tries.delete(o.name)
    onClose()
    req.run({ method, ref: newRef(), at: Date.now(), failed: t.n, detail: isInk ? 'Signed on screen' : isOtp ? `Code sent to mobile ending ${o.mobile}` : 'PIN matched', ...(isInk ? { signature: ink } : {}) })
  }
  return (
    <Modal title="Sign this decision" onClose={onClose}>
      <form className="sign" onSubmit={submit}>
        <div><b>{req.action}</b><p className="muted">{req.detail}</p></div>
        <div className="sign-who"><Avatar name={o.name} size={40} /><span><b>{o.name}</b><small>{o.role}, employee {o.emp}</small></span></div>
        <div className="seg" role="radiogroup" aria-label="How to sign">{['Approval PIN', 'OTP', 'Digital signature'].map((m) => <button type="button" role="radio" aria-checked={method === m} key={m} className={method === m ? 'on' : ''} onClick={() => pick(m)}>{m}</button>)}</div>
        {isInk ? <Pad onInk={setInk} /> : <>
          <Field label={isOtp ? `6-digit code sent to the mobile ending ${o.mobile}` : '4-digit approval PIN'}><input key={method} className="code" type={isOtp ? 'text' : 'password'} inputMode="numeric" autoComplete="off" autoFocus maxLength={isOtp ? 6 : 4} disabled={locked} value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))} /></Field>
          {!locked && !expired && <p className="demo"><span>{isOtp ? 'Demo SMS' : 'Demo PIN'}: <b>{right}</b></span><button type="button" onClick={() => setValue(right)}>Fill in</button></p>}</>}
        {expired && <p className="callout warn">The code has expired. <Btn kind="link" onClick={() => { setOtp({ code: newCode(), until: Date.now() + OTP_MS }); setValue('') }}>Send a new code</Btn></p>}
        {locked ? <p className="callout bad" role="alert">Too many wrong tries. Try again in {Math.ceil((t.until - now) / 1000)} seconds.</p> : err && <p className="callout bad" role="alert">{err}</p>}
        <div className="row end"><Btn onClick={onClose}>Cancel</Btn><button className="btn primary" disabled={locked || expired || (isInk ? !ink : value.length !== right?.length)}><ShieldCheck size={16} />Confirm and sign</button></div>
      </form>
    </Modal>
  )
}
/** const [sign, signBox] = useSign(); sign({ officer, action, detail, run: (auth) => … }) */
export function useSign() {
  const [req, setReq] = useState(null)
  return [setReq, req && <SignBox req={req} onClose={() => setReq(null)} />]
}

export function RejectForm({ app, onCancel }) {
  const [reason, setReason] = useState(REASONS[0].en), [note, setNote] = useState(''), [sign, signBox] = useSign()
  return <div className="form"><Field label="Reason for rejection" hint="The customer sees this on WhatsApp"><select value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS.map((r) => <option key={r.en}>{r.en}</option>)}</select></Field><Field label="Internal remarks (optional)"><input value={note} onChange={(e) => setNote(e.target.value)} /></Field><div className="row"><Btn kind="danger" icon={XCircle} onClick={() => sign({ officer: approverOf(app) || app.creditOfficer, action: 'Reject application', detail: `${app.customer.name}: ${reason}`, run: (auth) => actions.rejectApp(app.id, reason, note, auth) })}>Reject application</Btn><Btn onClick={onCancel}>Cancel</Btn></div>{signBox}</div>
}

/* ---------- Approval path ---------- */
export function ApprovalPath({ app }) {
  const checking = checkingOf(app), { done, sent } = standingOf(app), why = thirdLevelReasons(app), closed = Object.values(done).some((e) => e.action === 'Rejected')
  const order = [app.creditOfficer, ...APPROVERS], current = checking ? null : approverOf(app) || (app.returned && app.status === 'Final Decision Pending' ? app.creditOfficer : null)
  return (
    <ol className="path">{order.map((name, i) => {
      const e = done[name], back = sent[name], next = checking && !e && order.indexOf(checking.officer) + 1 === i, now = current === name, off = !e && !now && !back && !next && (closed || (i === 3 && !why.length && !checking))
      return (
        <li key={name} className={now ? 'now' : off ? 'off' : ''}>
          <em className={`tag ${e ? (e.action === 'Rejected' ? 'bad' : 'good') : now || back ? 'warn' : 'info'}`}>{e ? e.action : now ? (app.returned ? 'Checking again' : 'Reviewing now') : back && !next ? 'Sent back' : next ? 'After the AI check' : off ? (closed ? 'Not reached' : 'Not needed') : 'Waiting'}</em>
          <b>{name}</b><small>{i ? `Level ${i}, ` : ''}{officerOf(name).role}</small>
          {(e || (back && !now)) && <small>{fmtDateTime((e || back).at)}</small>}
          {back && !now && !next && <small>Waiting for {current || back.to}</small>}
          {i === 3 && !e && !closed && <small>{why.length && !checking ? `Needed because ${why.join(' and ')}.` : 'Only for large or unusual loans.'}</small>}
        </li>
      )
    })}</ol>
  )
}

/* ---------- AI anomaly check ---------- */
const VERDICT = { None: 'Nothing unusual', Medium: 'Unusual points to review', High: 'Highly unusual decision' }
const share = (n) => (n == null ? '–' : `${Math.round(n * 100)}%`)
export function Anomaly({ entry: e, open }) {
  const a = e.ai, I = a.level === 'None' ? CheckCircle2 : TriangleAlert
  return (
    <div className="anom">
      <div className={`anom-h ${a.level}`}><I size={20} /><div><b>{VERDICT[a.level]}: {e.officer} {e.action.toLowerCase()} {e.amount ? inr(e.amount) : 'this application'}</b><p>{a.summary}</p></div></div>
      {a.findings.length > 0 && <ul className="list">{a.findings.map((f) => <li key={f.title}><em className={`tag ${f.level === 'High' ? 'bad' : 'warn'}`}>{f.level}</em><div><b>{f.title}</b>{f.text}</div></li>)}</ul>}
      {a.cases.length > 0 && <details open={open && a.level !== 'None'}><summary>Compare with {a.cases.length} most similar past {a.cases.length === 1 ? 'case' : 'cases'}</summary>
        <div className="scroll"><table className="tbl"><thead><tr><th>Application</th><th>Decision</th><th className="num">Match</th><th className="num">Score</th><th className="num">EMI share</th><th className="num">Loan share</th><th className="num">Failed checks</th><th className="num">High risks</th></tr></thead><tbody>
          <tr className="this"><td>This one</td><td>{e.action}</td><td className="num">–</td><td className="num">{a.now.score}</td><td className="num">{share(a.now.foir)}</td><td className="num">{share(a.now.ltv)}</td><td className="num">{a.now.fails}</td><td className="num">{a.now.highRisk}</td></tr>
          {a.cases.map((c) => <tr key={c.id}><td><b>{c.id}</b><small>{fmtDate(c.at)}</small></td><td><em className={`tag ${c.result === 'Approved' ? 'good' : 'bad'}`}>{c.result}</em>{c.reason && <small>{c.reason}</small>}</td><td className="num">{share(c.match)}</td><td className="num">{c.score}</td><td className="num">{share(c.foir)}</td><td className="num">{share(c.ltv)}</td><td className="num">{c.fails}</td><td className="num">{c.highRisk}</td></tr>)}</tbody></table></div><p className="note">EMI share is existing EMIs as a share of income. Loan share is the loan as a share of the vehicle value.</p></details>}
    </div>
  )
}
/** Shown for a few seconds after a case is passed on. Every figure comes from the real check result. */
export function CheckRunning({ app }) {
  const e = checkingOf(app), a = e.ai, now = useNow(120), first = e.officer.split(' ')[0], senior = APPROVERS.includes(e.officer)
  const top = useRef(null)
  // Bring the check into view, after the page's own scroll to the top.
  useEffect(() => { const t = setTimeout(() => top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); return () => clearTimeout(t) }, [])
  const split = (yes, all) => { const same = e.action === 'Rejected' ? all - yes : yes; return `${same} approved, ${all - same} rejected` }
  const warned = roundOf(app).filter((x) => x.officer !== e.officer && x.ai?.level === 'High').length
  const steps = [
    [`Opening ${e.officer}’s past record`, `${a.compared} past loan decisions found`],
    ['Finding similar applications', a.similar ? `${a.similar} close matches on bureau score, EMIs, document checks and inspection` : 'No close match found'],
    [`Checking what ${first} decided in those cases`, a.similar ? split(a.same, a.similar) : 'No clear pattern to compare with'],
    ['Comparing with other officers', a.others ? `${a.others} similar cases: ${split(a.othersSame, a.others)}` : 'No similar cases by other officers'],
    senior ? ['Reading the comment and earlier AI warnings', `${e.comment ? 'Comment added' : 'No comment'}, ${warned || 'no'} earlier ${warned === 1 ? 'warning' : 'warnings'}`]
      : ['Checking the loan amount and vehicle value', `${inr(e.amount)} is ${share(a.now.ltv)} of the vehicle value`],
    ['Preparing the result', ''],
  ]
  const done = Math.max(0, Math.min(1, (now - (app.approval.checkAt - CHECK_MS)) / CHECK_MS)), n = Math.min(steps.length - 1, Math.floor(done * steps.length))
  // Matching cases appear one by one while the AI looks for them.
  const cases = a.cases.slice(0, Math.max(0, Math.floor((done * steps.length - 1) * 4)))
  return (
    <div ref={top} className="check-top"><Card className="checking" title={<><BrainCircuit size={18} />AI is checking {e.officer}’s decision</>} sub={`${e.action} ${inr(e.amount)}. The case moves on when the check is done.`}>
      <div className="progress"><i style={{ width: `${done * 100}%` }} /></div>
      <div className="check-g">
        <ul className="steps" aria-live="polite">{steps.map(([t, r], i) => <li key={t} className={i < n ? 'done' : i === n ? 'now' : ''}>{i < n ? <Check size={17} /> : i === n ? <Loader2 size={17} className="spin" /> : <Circle size={17} />}<span>{t}{i < n && r && <small>{r}</small>}</span></li>)}</ul>
        <div className="hits"><b>{first}’s similar past cases</b>{cases.length ? <ul>{cases.map((c) => <li key={c.id}><span><b>{c.id}</b><small>{fmtDate(c.at)}, {share(c.match)} match</small></span>{n >= 2 ? <em className={`tag ${c.result === 'Approved' ? 'good' : 'bad'}`}>{c.result}</em> : <em className="tag info">Reading</em>}</li>)}</ul> : <p className="muted">{n < 2 ? `Searching ${a.compared} records…` : 'No close match found.'}</p>}</div>
      </div>
    </Card></div>
  )
}
export function AnomalyCard({ app }) {
  const checking = checkingOf(app), l = roundOf(app).filter((e) => e.ai && e !== checking).reverse()
  if (!l.length) return null
  return <Card title={<><BrainCircuit size={18} />{checking ? 'Earlier AI checks' : 'AI anomaly check'}</>} sub={`Each decision is compared with that officer’s ${l[0].ai.compared} past decisions and with other officers. The newest is first.`}>{l.map((e, i) => <Anomaly key={e.no} entry={e} open={i === 0 && !checking} />)}<p className="note" style={{ marginTop: 16 }}>Simulated check on dummy past decisions. It points out unusual decisions; it does not decide.</p></Card>
}

/* ---------- Audit trail ---------- */
const AI_TAG = { None: ['good', 'Nothing unusual'], Medium: ['warn', 'Unusual points'], High: ['bad', 'Highly unusual'] }
export function AuditTrail({ app }) {
  const l = [...(app.audit || [])].reverse()
  return (
    <Card title="Audit trail" sub="Every signed decision, newest first. Entries cannot be edited in the app." flush>
      {!l.length ? <Empty icon={ShieldCheck} title="Nothing signed yet">Signed decisions appear here.</Empty> : <div className="scroll"><table className="tbl audit"><thead><tr><th>Date and time</th><th>Officer</th><th>Decision</th><th>Comments</th><th>Signed with</th></tr></thead><tbody>{l.map((e) => <tr key={e.no}>
        <td>{fmtDateTime(e.at)}</td><td><b>{e.officer}</b><small>{e.role}</small><small>Employee {e.emp}</small></td><td><b>{e.action}</b>{e.amount && <small>{inr(e.amount)}</small>}{e.to && <small>Sent to {e.to}</small>}{e.ai && (e === checkingOf(app) ? <em className="tag info">AI: checking</em> : <em className={`tag ${AI_TAG[e.ai.level][0]}`}>AI: {AI_TAG[e.ai.level][1].toLowerCase()}</em>)}</td><td>{e.comment || <span className="muted">No comment</span>}</td>
        <td><b>{e.auth.method}</b><small>{e.auth.detail}</small><small className="ref">{e.auth.ref}</small>{e.auth.failed > 0 && <small>{e.auth.failed} wrong {e.auth.failed === 1 ? 'try' : 'tries'} before signing</small>}{e.auth.signature && <img src={e.auth.signature} alt={`Signature of ${e.officer}`} />}</td></tr>)}</tbody></table></div>}
    </Card>
  )
}
