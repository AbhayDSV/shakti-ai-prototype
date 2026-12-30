import { useEffect } from 'react'
import { ArrowLeft, BellRing, Banknote } from 'lucide-react'
import { actions, useStore } from '../store'
import { Btn, Card, Empty, KV, PageHead, Plate, Status, Stepper, Timeline } from '../components/ui'
import { outstandingAfter, periodsOf } from '../lib/engine'
import { fmtDate, fmtMobile, inr } from '../lib/format'
import { go } from '../router'
import { openPhone } from '../components/dock'

const CHECKS = [['agreement', 'Loan agreement signed'], ['hypothecation', 'Hypothecation added to the RC'], ['insurance', 'Insurance endorsed to Shakti Finance'], ['mandate', 'Auto-debit mandate registered']]

export default function Deals({ id }) {
  const s = useStore(), deals = s.apps.filter((a) => a.deal).sort((a, b) => b.deal.acceptedAt - a.deal.acceptedAt), app = deals.find((a) => a.id === id)
  if (app) return <Deal app={app} />
  return (
    <>
      <PageHead title="Deal Management" sub="Loans the customer has accepted" />
      <Card flush><div className="scroll"><table className="tbl hover"><thead><tr><th>Deal</th><th>Customer</th><th>Vehicle</th><th className="num">Loan amount</th><th className="num">EMI</th><th>Paid</th><th>Next due</th><th>Loan status</th></tr></thead>
        <tbody>{deals.map((a) => { const total = periodsOf(a.offer.tenure, a.offer.frequency); return <tr key={a.id} onClick={() => go(`/deals/${a.id}`)}><td><a href={`#/deals/${a.id}`} onClick={(e) => e.stopPropagation()}>{a.deal.id}</a></td><td><b>{a.customer.name}</b><small>{fmtMobile(a.customer.mobile)}</small></td><td><Plate no={a.vehicle.regNo} /></td><td className="num">{inr(a.offer.amount)}</td><td className="num">{inr(a.offer.emi)}<small>{a.offer.frequency}</small></td><td>{a.deal.payments.length} of {total}</td><td>{fmtDate(a.deal.nextDue)}</td><td><Status s={a.deal.loanStatus} /></td></tr> })}</tbody></table></div></Card>
    </>
  )
}

function Deal({ app }) {
  const d = app.deal, o = app.offer, total = periodsOf(o.tenure, o.frequency), paid = d.payments.length
  useEffect(() => { actions.focus(app.id) }, [app.id])
  return (
    <>
      <Btn icon={ArrowLeft} kind="link" onClick={() => go('/deals')}>All deals</Btn>
      <div className="case-head"><div><div className="row"><h1>{app.customer.name}</h1><Status s={d.loanStatus} /></div><p>Deal {d.id}, from lead <a href={`#/leads/${app.id}`}>{app.id}</a>, accepted {fmtDate(d.acceptedAt)}</p></div><div className="case-r"><Plate no={app.vehicle.regNo} lg />{d.loanStatus === 'Active' && <Btn kind="primary" icon={BellRing} onClick={() => { actions.remind(app.id); openPhone(app) }}>Send EMI reminder</Btn>}</div></div>
      <Card><Stepper app={app} /></Card>
      {d.loanStatus === 'Documentation' && <Card title="Final documents and disbursement" sub="Tick each item as it is done, or complete them all at once for the demo" className="decide"><ul className="ticks">{CHECKS.map(([k, l]) => <li key={k}><label><input type="checkbox" checked={d.checklist[k]} onChange={() => actions.toggleCheck(app.id, k)} />{l}</label></li>)}</ul><div className="row end"><Btn kind="primary" icon={Banknote} onClick={() => actions.disburse(app.id)}>{Object.values(d.checklist).every(Boolean) ? `Disburse ${inr(o.amount)}` : `Complete all and disburse ${inr(o.amount)}`}</Btn></div></Card>}
      <div className="grid2">
        <Card title="Loan"><KV items={[['Approved amount', inr(o.amount)], ['Interest', `${o.rate}% a year`], ['Tenure', `${o.tenure} months`], [o.frequency === 'Quarterly' ? 'Instalment' : 'EMI', inr(o.emi)], ['Payment', o.frequency], ['Next due', d.nextDue ? fmtDate(d.nextDue) : d.loanStatus === 'Closed' ? 'Fully paid' : 'After disbursement'], ['Outstanding', d.disbursedAt ? inr(outstandingAfter(o, paid)) : 'Not disbursed'], ['Disbursed on', d.disbursedAt ? fmtDate(d.disbursedAt) : 'Pending']]} />
          <div className="paidbar"><div className="progress"><i style={{ width: `${(paid / total) * 100}%` }} /></div><small>{paid} of {total} instalments paid</small></div></Card>
        <Card title="Customer and vehicle"><KV items={[['Mobile', fmtMobile(app.customer.mobile)], ['Location', app.customer.city], ['Vehicle', app.vehicle.model], ['Year', app.extracted.rc.year], ['Type', app.vehicle.type], ['Value at inspection', inr(app.valuation.result.value)], ['Credit officer', app.creditOfficer], ['Inspected by', app.inspection.officer]]} /></Card>
        <Card title="Payment history" flush>{paid ? <div className="scroll"><table className="tbl"><thead><tr><th>No.</th><th>Due</th><th>Paid</th><th className="num">Amount</th><th>Mode</th><th>Receipt</th></tr></thead><tbody>{[...d.payments].reverse().map((p) => <tr key={p.ref}><td>{p.no}</td><td>{fmtDate(p.dueDate)}</td><td>{fmtDate(p.at)}</td><td className="num">{inr(p.amount)}</td><td>{p.mode}</td><td>{p.ref}</td></tr>)}</tbody></table></div> : <Empty icon={Banknote} title="No payments yet">Payments made on WhatsApp appear here.</Empty>}</Card>
        <Card title="Timeline"><Timeline app={app} /></Card>
      </div>
    </>
  )
}
