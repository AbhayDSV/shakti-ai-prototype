import { useEffect } from 'react'
import { ArrowLeft, BellRing, Banknote, FileText, Handshake, Wallet } from 'lucide-react'
import { actions, useStore } from '../store'
import { Avatar, Btn, Card, Empty, Kpi, KV, PageHead, Plate, Ring, Status, Timeline } from '../components/ui'
import { outstandingAfter, periodsOf } from '../lib/engine'
import { fmtDate, fmtDateTime, fmtMobile, inr, inrShort } from '../lib/format'
import { LetterLine } from '../components/Letter'
import { go } from '../router'
import { openPhone } from '../components/dock'

const CHECKS = [['agreement', 'Loan agreement signed'], ['hypothecation', 'Hypothecation added to the RC'], ['insurance', 'Insurance endorsed to Sakthi Finance'], ['mandate', 'Auto-debit mandate registered']]

export default function Deals({ id }) {
  const s = useStore(), deals = s.apps.filter((a) => a.deal).sort((a, b) => b.deal.acceptedAt - a.deal.acceptedAt), app = deals.find((a) => a.id === id)
  if (app) return <Deal app={app} />
  const live = deals.filter((a) => a.deal.disbursedAt), left = live.reduce((t, a) => t + outstandingAfter(a.offer, a.deal.payments.length), 0)
  return (
    <>
      <PageHead title="Deal Management" sub="Loans the customer has accepted" />
      <div className="kpi-row three"><Kpi icon={Handshake} label="Deals" value={deals.length} note={`${deals.length - live.length} waiting for disbursement`} /><Kpi icon={Banknote} tone="green" label="Disbursed" value={inrShort(live.reduce((t, a) => t + a.offer.amount, 0))} note={`${live.length} loans`} /><Kpi icon={Wallet} tone="gold" label="Outstanding" value={inrShort(left)} note="Principal still to be repaid" /></div>
      <Card flush><div className="scroll"><table className="tbl hover"><thead><tr><th>Deal</th><th>Customer</th><th>Vehicle</th><th className="num">Loan amount</th><th className="num">EMI</th><th>Paid</th><th>Next due</th><th>Loan status</th></tr></thead>
        <tbody>{deals.map((a) => { const total = periodsOf(a.offer.tenure, a.offer.frequency); return <tr key={a.id} onClick={() => go(`/deals/${a.id}`)}><td><a href={`#/deals/${a.id}`} onClick={(e) => e.stopPropagation()}>{a.deal.id}</a></td><td><div className="who"><Avatar name={a.customer.name} size={34} /><span><b>{a.customer.name}</b><small>{fmtMobile(a.customer.mobile)}</small></span></div></td><td><Plate no={a.vehicle.regNo} /></td><td className="num">{inr(a.offer.amount)}</td><td className="num">{inr(a.offer.emi)}<small>{a.offer.frequency}</small></td><td><div className="paidmini"><div><i style={{ width: `${(a.deal.payments.length / total) * 100}%` }} /></div><small>{a.deal.payments.length} of {total}</small></div></td><td>{fmtDate(a.deal.nextDue)}</td><td><Status s={a.deal.loanStatus} /></td></tr> })}</tbody></table></div></Card>
    </>
  )
}

function Deal({ app }) {
  const d = app.deal, o = app.offer, total = periodsOf(o.tenure, o.frequency), paid = d.payments.length
  useEffect(() => { actions.focus(app.id) }, [app.id])
  return (
    <>
      <Btn icon={ArrowLeft} kind="link" onClick={() => go('/deals')}>All deals</Btn>
      <section className="loan">
        <div className="loan-a"><div className="row"><h1>{app.customer.name}</h1><Status s={d.loanStatus} /></div><p>Deal {d.id}, from lead <a href={`#/leads/${app.id}`}>{app.id}</a></p><div className="row"><Plate no={app.vehicle.regNo} lg /><span>{app.vehicle.model}</span></div>
          {d.loanStatus === 'Active' && <Btn kind="accent" icon={BellRing} onClick={() => { actions.remind(app.id); openPhone(app) }}>Send EMI reminder</Btn>}</div>
        <dl>{[['Loan amount', inr(o.amount)], ['Outstanding', d.disbursedAt ? inr(outstandingAfter(o, paid)) : 'Not disbursed'], [o.frequency === 'Quarterly' ? 'Quarterly instalment' : 'Monthly EMI', inr(o.emi)], ['Next due', d.nextDue ? fmtDate(d.nextDue) : d.loanStatus === 'Closed' ? 'Fully paid' : 'After disbursement']].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <Ring pct={(paid / total) * 100}><strong>{paid}</strong><small>of {total} paid</small></Ring>
      </section>
      {d.loanStatus === 'Documentation' && <Card title="Final documents" sub={d.letter ? 'All documents are cleared' : 'Tick each item as it is cleared, or complete them all at once for the demo'} className={d.letter ? '' : 'decide'}><ul className="ticks">{CHECKS.map(([k, l]) => <li key={k}><label><input type="checkbox" checked={d.checklist[k]} disabled={!!d.letter} onChange={() => actions.toggleCheck(app.id, k)} />{l}</label></li>)}</ul>
        {!d.letter && <div className="row end"><Btn kind="primary" icon={FileText} onClick={() => { actions.sendLetter(app.id); openPhone(app) }}>{Object.values(d.checklist).every(Boolean) ? 'Send loan letter on WhatsApp' : 'Complete all and send loan letter'}</Btn></div>}</Card>}
      {d.letter && <Card title="Loan letter" sub={`${d.letter.no}, sent on WhatsApp ${fmtDateTime(d.letter.at)}`} className={d.disbursedAt ? '' : 'decide'}><LetterLine app={app}><p>{d.disbursedAt ? 'The customer received this letter before the loan was disbursed.' : 'The customer can open and download the letter in the chat. The loan can now be disbursed.'}</p></LetterLine>
        {!d.disbursedAt && <div className="row end"><Btn kind="primary" icon={Banknote} onClick={() => actions.disburse(app.id)}>Disburse {inr(o.amount)}</Btn></div>}</Card>}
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
