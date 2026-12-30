import { useState } from 'react'
import { AlarmClock, BellRing, CalendarClock, Wallet } from 'lucide-react'
import { actions, useStore } from '../store'
import { Avatar, Btn, Card, Kpi, PageHead, Plate, Status } from '../components/ui'
import { Columns } from '../components/Charts'
import { ago, fmtDate, inr, inrShort } from '../lib/format'
import { go } from '../router'
import { openPhone } from '../components/dock'

export const dueState = (a) => { const left = (a.deal.nextDue - Date.now()) / 864e5; return left < 0 ? 'Overdue' : left <= 20 ? 'Due soon' : 'Upcoming' }

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`

export default function Emi() {
  const s = useStore(), [f, setF] = useState('')
  const live = s.apps.filter((a) => a.deal?.loanStatus === 'Active').sort((a, b) => a.deal.nextDue - b.deal.nextDue)
  const rows = live.filter((a) => !f || a.offer.frequency === f)
  const pays = live.flatMap((a) => a.deal.payments.map((p) => ({ ...p, a }))).sort((x, y) => y.at - x.at)
  const sum = (l) => l.reduce((t, a) => t + a.offer.emi, 0), late = live.filter((a) => dueState(a) === 'Overdue'), soon = live.filter((a) => dueState(a) === 'Due soon')
  const now = new Date()
  const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1); return { label: d.toLocaleDateString('en-IN', { month: 'short' }), value: pays.filter((p) => { const x = new Date(p.at); return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear() }).reduce((t, p) => t + p.amount, 0), soft: i < 5 } })
  return (
    <>
      <PageHead title="EMI and Payment Tracking" sub="Send reminders on WhatsApp and see payments as they arrive"><Btn icon={BellRing} disabled={!late.length} onClick={() => late.forEach((a) => actions.remind(a.id))}>Remind all overdue ({late.length})</Btn></PageHead>
      <div className="kpi-row three"><Kpi icon={AlarmClock} tone="red" label="Overdue" value={inr(sum(late))} note={plural(late.length, 'loan')} /><Kpi icon={CalendarClock} tone="gold" label="Due in the next 20 days" value={inr(sum(soon))} note={plural(soon.length, 'loan')} /><Kpi icon={Wallet} tone="green" label="Collected so far" value={inr(pays.reduce((t, p) => t + p.amount, 0))} note={plural(pays.length, 'payment')} /></div>
      <Card title="EMI schedule" flush action={<select value={f} onChange={(e) => setF(e.target.value)} aria-label="Payment frequency"><option value="">Monthly and quarterly</option><option>Monthly</option><option>Quarterly</option></select>}>
        <div className="scroll"><table className="tbl"><thead><tr><th>Customer</th><th>Vehicle</th><th className="num">EMI</th><th>Payment</th><th>Next due</th><th>Status</th><th>Last reminder</th><th /></tr></thead><tbody>{rows.map((a) => <tr key={a.id}><td><div className="who"><Avatar name={a.customer.name} size={34} /><span><a href={`#/deals/${a.id}`}>{a.customer.name}</a><small>{a.deal.id}</small></span></div></td><td><Plate no={a.vehicle.regNo} /></td><td className="num">{inr(a.offer.emi)}</td><td>{a.offer.frequency}</td><td>{fmtDate(a.deal.nextDue)}</td><td><Status s={dueState(a)} /></td><td>{a.deal.reminders[0] ? ago(a.deal.reminders[0].at) : 'Not sent'}</td><td><Btn icon={BellRing} onClick={() => { actions.remind(a.id); openPhone(a) }}>Send reminder</Btn></td></tr>)}</tbody></table></div></Card>
      <div className="grid2">
        <Card title="Collected each month"><Columns rows={months} format={inrShort} label="EMI collected each month" /></Card>
        <Card title="Latest payments" flush><ul className="rows feed">{pays.slice(0, 6).map((p) => <li key={p.ref}><button type="button" onClick={() => go(`/deals/${p.a.id}`)}><Avatar name={p.a.customer.name} size={34} /><span><b>{p.a.customer.name}</b><small>{p.mode}, receipt {p.ref}</small></span><span className="right"><b>{inr(p.amount)}</b><small>{fmtDate(p.at)}</small></span></button></li>)}</ul></Card>
      </div>
    </>
  )
}
