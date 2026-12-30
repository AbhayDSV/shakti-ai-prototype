import { ArrowRight } from 'lucide-react'
import { useStore, nextStep } from '../store'
import { Card, PageHead, Plate, Status } from '../components/ui'
import { HBars, Columns } from '../components/Charts'
import { ago, inrShort } from '../lib/format'
import { go } from '../router'
import { dueState } from './Emi'

const STAGE_ROWS = [
  ['New and in verification', ['New Lead', 'Document Verification', 'Verification Completed']], ['Credit review', ['Pending Credit Review']], ['Vehicle inspection', ['Inspection Pending']],
  ['Valuation and final decision', ['AI Valuation', 'Final Decision Pending']], ['With the customer', ['Loan Offer Generated', 'Customer Decision Pending']], ['Converted to deal', ['Deal Converted']], ['Rejected', ['Loan Offer Rejected', 'Application Rejected']],
]
const HISTORY = [6800000, 7900000, 7200000, 9100000, 8600000]

export default function Overview() {
  const s = useStore(), apps = s.apps
  const open = apps.filter((a) => !a.deal && !/Rejected/.test(a.status))
  const deals = apps.filter((a) => a.deal), active = deals.filter((a) => a.deal.loanStatus === 'Active')
  const overdue = active.filter((a) => dueState(a) === 'Overdue')
  const now = new Date()
  const thisMonth = active.filter((a) => { const d = new Date(a.deal.disbursedAt); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() }).reduce((t, a) => t + a.offer.amount, 0)
  const months = [...HISTORY.map((value, i) => ({ value, d: new Date(now.getFullYear(), now.getMonth() - 5 + i, 1) })), { value: 6400000 + thisMonth, d: now }].map((m) => ({ label: m.d.toLocaleDateString('en-IN', { month: 'short' }), value: m.value }))
  const waiting = open.filter((a) => ['Pending Credit Review', 'Inspection Pending', 'Final Decision Pending', 'Customer Decision Pending'].includes(a.status)).slice(0, 5)
  const feed = apps.flatMap((a) => a.timeline.map((e) => ({ ...e, a }))).sort((x, y) => y.at - x.at).slice(0, 7)
  const kpis = [
    ['Open applications', open.length, `${inrShort(open.reduce((t, a) => t + a.requestedAmount, 0))} requested`, '/leads'],
    ['Waiting for a credit officer', apps.filter((a) => ['Pending Credit Review', 'Final Decision Pending'].includes(a.status)).length, 'First review or final amount', '/credit'],
    ['Active loans', active.length, `${inrShort(active.reduce((t, a) => t + a.offer.amount, 0))} disbursed`, '/deals'],
    ['Overdue EMIs', overdue.length, overdue.length ? `${inrShort(overdue.reduce((t, a) => t + a.offer.emi, 0))} to collect` : 'All payments on time', '/emi'],
  ]
  return (
    <>
      <PageHead title="Overview" sub="Used commercial vehicle loans across all branches" />
      <div className="kpis">{kpis.map(([l, v, n, to]) => <button type="button" key={l} onClick={() => go(to)}><span>{l}</span><strong>{v}</strong><small>{n}</small></button>)}</div>
      <div className="grid2">
        <Card title="Applications by stage" sub="Select a stage to see its leads"><HBars onPick={() => go('/leads')} rows={STAGE_ROWS.map(([label, st]) => ({ label, value: apps.filter((a) => st.includes(a.status)).length }))} /></Card>
        <Card title="Disbursed each month" sub="Dummy history, plus loans disbursed in this demo"><Columns rows={months} format={(v) => inrShort(v)} label="Amount disbursed each month" /></Card>
        <Card title="Needs action" flush><ul className="rows">{waiting.map((a) => { const n = nextStep(a); return <li key={a.id}><button type="button" onClick={() => go(n.to === 'phone' ? `/leads/${a.id}` : n.to)}><Plate no={a.vehicle.regNo} /><span><b>{a.customer.name}</b><small>{n.text}</small></span><Status s={a.status} /><ArrowRight size={16} /></button></li> })}</ul></Card>
        <Card title="Recent activity" flush><ul className="rows feed">{feed.map((e, i) => <li key={i}><button type="button" onClick={() => go(`/leads/${e.a.id}`)}><span><b>{e.text}</b><small>{e.a.customer.name}, {e.actor}</small></span><time>{ago(e.at)}</time></button></li>)}</ul></Card>
      </div>
    </>
  )
}
