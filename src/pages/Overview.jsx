import { AlarmClock, ArrowRight, Banknote, ChevronRight, FolderOpen, MessageCirclePlus, UserCheck } from 'lucide-react'
import { actions, useStore, nextStep } from '../store'
import { Avatar, Btn, Card, Kpi, Plate, Result, Status } from '../components/ui'
import { Columns } from '../components/Charts'
import HeroArt from '../components/HeroArt'
import { ago, inrShort } from '../lib/format'
import { go } from '../router'
import { dueState } from './Emi'

const STAGE_ROWS = [
  ['Verification', ['New Lead', 'Document Verification', 'Verification Completed'], '/verification'], ['Credit review', ['Pending Credit Review'], '/credit'], ['Inspection', ['Inspection Pending'], '/inspection'],
  ['Final decision', ['AI Valuation', 'Final Decision Pending'], '/credit'], ['Approval', ['Approval Pending'], '/approvals'], ['With customer', ['Loan Offer Generated', 'Customer Decision Pending'], '/leads'], ['Deals', ['Deal Converted'], '/deals'],
]
const HISTORY = [6800000, 7900000, 7200000, 9100000, 8600000]
const n = (x, w) => `${x} ${w}${x === 1 ? '' : 's'}`

export default function Overview() {
  const s = useStore(), apps = s.apps
  const open = apps.filter((a) => !a.deal && !/Rejected/.test(a.status)), asked = open.reduce((t, a) => t + a.requestedAmount, 0)
  const active = apps.filter((a) => a.deal?.loanStatus === 'Active'), overdue = active.filter((a) => dueState(a) === 'Overdue')
  const credit = apps.filter((a) => ['Pending Credit Review', 'Final Decision Pending'].includes(a.status))
  const now = new Date()
  const thisMonth = active.filter((a) => { const d = new Date(a.deal.disbursedAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() }).reduce((t, a) => t + a.offer.amount, 0)
  const months = [...HISTORY.map((value, i) => ({ value, d: new Date(now.getFullYear(), now.getMonth() - 5 + i, 1) })), { value: 6400000 + thisMonth, d: now }].map((m, i, l) => ({ label: m.d.toLocaleDateString('en-IN', { month: 'short' }), value: m.value, soft: i < l.length - 1 }))
  const waiting = open.filter((a) => ['Pending Credit Review', 'Inspection Pending', 'Final Decision Pending', 'Approval Pending', 'Customer Decision Pending'].includes(a.status)).slice(0, 5)
  const feed = apps.flatMap((a) => a.timeline.map((e) => ({ ...e, a }))).sort((x, y) => y.at - x.at).slice(0, 6)
  const reports = apps.filter((a) => a.verification?.report).map((a) => a.verification.report.overall)
  const res = ['verified', 'warning', 'failed'].map((k) => [k, reports.filter((r) => r === k).length])
  return (
    <>
      <section className="hero">
        <div><h1>{inrShort(asked)} in {n(open.length, 'open application')}</h1>
          <p>{n(credit.length, 'case')} waiting for a credit officer and {n(overdue.length, 'overdue EMI')} to follow up today.</p>
          <div className="row"><Btn kind="accent" icon={MessageCirclePlus} onClick={() => { actions.newEnquiry(); go('/whatsapp') }}>Start a new enquiry</Btn><Btn kind="glass" onClick={() => go('/credit')}>Review credit cases<ArrowRight size={16} /></Btn></div></div>
        <HeroArt />
      </section>
      <div className="kpi-row">
        <Kpi icon={FolderOpen} label="Open applications" value={open.length} note={`${inrShort(asked)} requested`} onClick={() => go('/leads')} />
        <Kpi icon={UserCheck} tone="gold" label="Credit decisions due" value={credit.length} note="First review or final amount" onClick={() => go('/credit')} />
        <Kpi icon={Banknote} tone="green" label="Active loans" value={active.length} note={`${inrShort(active.reduce((t, a) => t + a.offer.amount, 0))} disbursed`} onClick={() => go('/deals')} />
        <Kpi icon={AlarmClock} tone="red" label="Overdue EMIs" value={overdue.length} note={overdue.length ? `${inrShort(overdue.reduce((t, a) => t + a.offer.emi, 0))} to collect` : 'All payments on time'} onClick={() => go('/emi')} />
      </div>
      <Card title="Loan pipeline" sub="Where every application stands right now" flush>
        <div className="pipe">{STAGE_ROWS.map(([label, st, to]) => { const l = apps.filter((a) => st.includes(a.status)); return <button type="button" key={label} onClick={() => go(to)}><span>{label}</span><strong>{l.length}</strong><small>{inrShort(l.reduce((t, a) => t + (a.offer?.amount || a.requestedAmount), 0))}</small><ChevronRight size={18} /></button> })}</div>
      </Card>
      <div className="grid-wide">
        <Card title="Disbursed each month" sub="Dummy history, plus loans disbursed in this demo"><Columns rows={months} format={(v) => inrShort(v)} label="Amount disbursed each month" /></Card>
        <Card title="AI document checks" sub={`${n(reports.length, 'application')} verified by the AI`}>
          <div className="segbar">{res.filter(([, c]) => c).map(([k, c]) => <i key={k} className={k} style={{ flex: c }} title={`${k}: ${c}`} />)}</div>
          <ul className="segkey">{res.map(([k, c]) => <li key={k}><Result r={k} /><b>{c}</b><small>{Math.round((c / Math.max(1, reports.length)) * 100)}%</small></li>)}</ul>
          <Btn onClick={() => go('/verification')}>Open verification<ArrowRight size={16} /></Btn>
        </Card>
      </div>
      <div className="grid-wide">
        <Card title="Needs action" flush><ul className="rows">{waiting.map((a) => { const x = nextStep(a); return <li key={a.id}><button type="button" onClick={() => go(x.to === 'phone' ? `/leads/${a.id}` : x.to)}><Avatar name={a.customer.name} /><span><b>{a.customer.name}</b><small>{x.text}</small></span><Plate no={a.vehicle.regNo} /><Status s={a.status} /></button></li> })}</ul></Card>
        <Card title="Recent activity"><ol className="timeline">{feed.map((e, i) => <li key={i}><a href={`#/leads/${e.a.id}`}>{e.text}</a><span>{e.a.customer.name}, {ago(e.at)}</span></li>)}</ol></Card>
      </div>
    </>
  )
}
