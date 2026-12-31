import { useEffect, useState } from 'react'
import { CheckCircle2, AlertTriangle, XCircle, X, Check } from 'lucide-react'
import { fmtDateTime } from '../lib/format'
import { STAGES, stageIndex } from '../store'

export const useNow = (ms, on = true) => {
  const [now, set] = useState(Date.now())
  useEffect(() => { if (!on) return; const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t) }, [ms, on])
  return now
}

/** Indian commercial vehicles carry black-on-yellow plates; used wherever a registration number appears. */
export const Plate = ({ no, lg }) => <span className={`plate ${lg ? 'plate-lg' : ''}`}>{no}</span>

const TONE = {
  'New Lead': 'info', 'Document Verification': 'info', 'Verification Completed': 'info', 'Pending Credit Review': 'warn', 'Inspection Pending': 'warn',
  'AI Valuation': 'info', 'Final Decision Pending': 'warn', 'Approval Pending': 'warn', 'Loan Offer Generated': 'info', 'Customer Decision Pending': 'warn', 'Deal Converted': 'good',
  'Loan Offer Rejected': 'bad', 'Application Rejected': 'bad', Active: 'good', Documentation: 'warn', Closed: 'info', Overdue: 'bad', 'Due soon': 'warn', Upcoming: 'info',
}
export const Status = ({ s }) => <span className={`status ${TONE[s] || 'info'}`}><i />{s}</span>

const RES = { verified: ['good', 'Verified', CheckCircle2], warning: ['warn', 'Warning', AlertTriangle], failed: ['bad', 'Failed', XCircle] }
export const Result = ({ r }) => { const [t, l, I] = RES[r]; return <span className={`result ${t}`}><I size={15} />{l}</span> }

export const Card = ({ title, sub, action, children, className = '', flush }) => (
  <section className={`card ${className}`}>
    {title && <header className="card-h"><div><h2>{title}</h2>{sub && <p>{sub}</p>}</div>{action}</header>}
    <div className={flush ? '' : 'card-b'}>{children}</div>
  </section>
)
export const PageHead = ({ title, sub, children }) => (
  <div className="page-head"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="row">{children}</div>}</div>
)
export const KV = ({ items, cols = 2 }) => (
  <dl className="kv" style={{ '--cols': cols }}>{items.filter(Boolean).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v ?? '–'}</dd></div>)}</dl>
)
export const Btn = ({ kind = 'ghost', icon: I, children, ...p }) => <button type="button" className={`btn ${kind}`} {...p}>{I && <I size={16} />}{children}</button>
export const Field = ({ label, hint, children }) => <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
export const Tabs = ({ tabs, value, onChange }) => (
  <div className="tabs" role="tablist">{tabs.map(([k, l, n]) => <button type="button" role="tab" aria-selected={value === k} key={k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{l}{n != null && <em>{n}</em>}</button>)}</div>
)
export const Empty = ({ icon: I, title, children }) => <div className="empty">{I && <I size={26} />}<b>{title}</b><p>{children}</p></div>

export function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onClose])
  return (
    <div className="scrim" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose} autoFocus><X size={18} /></button></header>
        <div className="modal-b">{children}</div>
      </div>
    </div>
  )
}

export function Stepper({ app }) {
  const at = stageIndex(app), dead = app && /Rejected/.test(app.status)
  return (
    <ol className="stepper" aria-label="Application progress">
      {STAGES.map((s, i) => (
        <li key={s} className={i < at ? 'done' : i === at ? (dead ? 'dead' : 'now') : ''} aria-current={i === at ? 'step' : undefined}>
          <span>{i < at ? <Check size={11} strokeWidth={3.5} /> : dead && i === at ? <X size={11} strokeWidth={3.5} /> : null}</span>{s}
        </li>
      ))}
    </ol>
  )
}
export const Timeline = ({ app }) => (
  <ol className="timeline">{[...app.timeline].reverse().map((e, i) => <li key={i}><b>{e.text}</b><span>{e.actor}, {fmtDateTime(e.at)}</span></li>)}</ol>
)
const initials = (n) => (n || '?').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
export const Avatar = ({ name, size = 38 }) => <span className={`avatar a${[...(name || '')].reduce((t, c) => t + c.charCodeAt(0), 0) % 4}`} style={{ '--s': `${size}px` }} aria-hidden="true">{initials(name)}</span>

export const Kpi = ({ icon: I, tone = 'blue', label, value, note, onClick }) => {
  const El = onClick ? 'button' : 'div'
  return <El type={onClick ? 'button' : undefined} className="kpi" onClick={onClick}><span className={`ico ${tone}`}><I size={21} /></span><span className="kpi-t"><span>{label}</span><strong>{value}</strong><small>{note}</small></span></El>
}
/** Progress ring, one hue. */
export const Ring = ({ pct, children, size = 104 }) => (
  <div className="ring" style={{ width: size, height: size }}><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" /><circle cx="50" cy="50" r="43" className="v" pathLength="100" strokeDasharray={`${pct} 100`} style={pct ? undefined : { display: 'none' }} /></svg><div>{children}</div></div>
)
export const RiskMeter = ({ score, band }) => {
  const tone = band === 'Low' ? 'good' : band === 'Moderate' ? 'warn' : 'bad'
  return (
    <div className="gauge" role="img" aria-label={`Risk score ${score} of 100, ${band} risk`}>
      <svg viewBox="0 0 120 68"><path d="M12 60a48 48 0 0 1 96 0" /><path d="M12 60a48 48 0 0 1 96 0" className={tone} pathLength="100" strokeDasharray={`${score} 100`} /></svg>
      <div><strong>{score}</strong><small>of 100</small></div><em className={`status ${tone}`}><i />{band} risk</em>
    </div>
  )
}
