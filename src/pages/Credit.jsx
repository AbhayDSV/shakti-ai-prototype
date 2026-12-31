import { useEffect, useState } from 'react'
import { CheckCircle2, Clock, PhoneCall, MessageCircle, RefreshCw, Send, UserCheck, XCircle } from 'lucide-react'
import { actions, useStore } from '../store'
import { APPROVERS, CREDIT_OFFICERS, INSPECTORS } from '../data/officers'
import { approverOf, checkingOf } from '../lib/approval'
import { AuditTrail, RejectForm, useSign } from '../components/Approval'
import { Btn, Card, Field, PageHead, Status, Tabs, Timeline } from '../components/ui'
import { CaseHead, CustomerInfo, DocGrid, InspectionReport, Report, Scenarios, ValuationView } from '../components/caseParts'
import { InsightNote } from '../components/InspectionAI'
import { Queue } from './Verification'
import { emiOf } from '../lib/engine'
import { fmtDate, fmtDateTime, inr } from '../lib/format'
import { go } from '../router'
import { openPhone } from '../components/dock'

const GROUPS = [['todo', 'My action', ['Pending Credit Review', 'Final Decision Pending', 'Loan Offer Rejected']], ['wait', 'Waiting', ['Verification Completed', 'Inspection Pending', 'AI Valuation', 'Approval Pending', 'Loan Offer Generated', 'Customer Decision Pending']], ['done', 'Closed', ['Deal Converted', 'Application Rejected']]]
const iso = (t) => new Date(t - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)

function FirstReview({ app }) {
  const [rej, setRej] = useState(false), [officer, setOfficer] = useState(INSPECTORS[0]), [date, setDate] = useState(iso(Date.now() + 864e5)), [note, setNote] = useState(''), [sign, signBox] = useSign()
  const r = app.verification.report
  return (
    <Card title="Your decision" sub={r.summary} className={`decide ${r.overall}`}>
      {rej ? <RejectForm app={app} onCancel={() => setRej(false)} /> : <div className="form cols">
        <Field label="Investigating officer"><select value={officer} onChange={(e) => setOfficer(e.target.value)}>{INSPECTORS.map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Visit date"><input type="date" value={date} min={iso(Date.now())} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Note for the officer (optional)"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Confirm the year on the chassis plate" /></Field>
        <div className="row end"><Btn icon={XCircle} onClick={() => setRej(true)}>Reject</Btn><Btn kind="primary" icon={UserCheck} disabled={!date} onClick={() => sign({ officer: app.creditOfficer, action: 'Assign vehicle inspection', detail: `${app.vehicle.regNo}, going to ${officer}`, run: (auth) => actions.approveInspection(app.id, { officer, visitDate: new Date(date).getTime(), note }, auth) })}>Approve and assign inspection</Btn></div>
      </div>}
      {signBox}
    </Card>
  )
}

function FinalDecision({ app }) {
  const v = app.valuation.result, start = v.scenarios.find((s) => s.key === (app.offer?.scenario || v.recommended))
  const [pick, setPick] = useState(start.key), [amount, setAmount] = useState(app.offer?.amount || start.amount), [rate, setRate] = useState(app.offer?.rate || v.rate), [tenure, setTenure] = useState(app.offer?.tenure || v.tenure), [freq, setFreq] = useState(app.offer?.frequency || 'Monthly'), [remarks, setRemarks] = useState(''), [sign, signBox] = useSign(), [rej, setRej] = useState(false)
  const max = Math.max(...v.scenarios.map((s) => s.amount)), chosen = v.scenarios.find((s) => s.key === pick)
  const over = amount > max, changed = amount !== chosen.amount, ok = amount >= 50000 && rate >= 8 && rate <= 30 && (!over || remarks.trim())
  if (rej) return <Card title="Reject application" className="decide"><RejectForm app={app} onCancel={() => setRej(false)} /></Card>
  return (
    <Card title={app.decision?.result === 'rejected' ? 'Prepare a revised offer' : 'Recommend the loan amount'} sub={`Estimated vehicle value ${inr(v.value)}. ${v.reason}`} className="decide">
      {app.returned && <p className="callout warn returned"><b>{app.returned.by} sent this back to you for further verification:</b> {app.returned.comment}</p>}
      <Scenarios v={v} value={pick} onPick={(s) => { setPick(s.key); setAmount(s.amount) }} />
      <InsightNote app={app} />
      <div className="form cols4">
        <Field label="Final amount (₹)" hint={changed ? `Changed from ${inr(chosen.amount)}` : `As per ${chosen.name} scenario`}><input type="number" step="10000" min="50000" value={amount || ''} onChange={(e) => setAmount(+e.target.value)} /></Field>
        <Field label="Interest (% a year)"><input type="number" step="0.25" min="8" max="30" value={rate || ''} onChange={(e) => setRate(+e.target.value)} /></Field>
        <Field label="Tenure"><select value={tenure} onChange={(e) => setTenure(+e.target.value)}>{[12, 24, 36, 48].map((x) => <option key={x} value={x}>{x} months</option>)}</select></Field>
        <Field label="Payment"><select value={freq} onChange={(e) => setFreq(e.target.value)}><option>Monthly</option><option>Quarterly</option></select></Field>
      </div>
      {over && <p className="callout warn">This is above the worst-case limit of {inr(max)}. Add remarks to explain why.</p>}
      {!over && pick === 'worst' && <p className="callout warn">This is the most we can push for this case. There is no safety margin if the vehicle value or income falls.</p>}
      <div className="form cols2"><Field label={over ? 'Remarks for the approvers (required)' : 'Remarks for the approvers (optional)'}><input value={remarks} onChange={(e) => setRemarks(e.target.value)} /></Field>
        <div className="emi-box"><span>{freq === 'Monthly' ? 'Monthly EMI' : 'Quarterly instalment'}</span><strong>{ok || over ? inr(emiOf(amount || 0, rate || 1, tenure, freq)) : '–'}</strong><small>{Math.round((amount / v.value) * 100)}% of vehicle value</small></div></div>
      <div className="row end"><Btn icon={XCircle} onClick={() => setRej(true)}>Reject</Btn><Btn kind="primary" icon={Send} disabled={!ok} onClick={() => sign({ officer: app.creditOfficer, action: `Recommend ${inr(amount)}`, detail: `${app.customer.name}, going to ${APPROVERS[0]} for approval`, run: (auth) => { actions.recommend(app.id, { amount, rate, tenure, frequency: freq, scenario: pick, remarks }, auth); go(`/approvals/${app.id}`) } })}>Sign and send for approval</Btn></div>
      {signBox}
    </Card>
  )
}

function FollowUp({ app }) {
  const [note, setNote] = useState('')
  return (
    <Card title="The customer rejected the offer" sub={app.decision.reason ? `Reason given: ${app.decision.reason}` : 'No reason given yet'} className="decide failed">
      <div className="form"><Field label="Call notes"><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did the customer say?" /></Field>
        <div className="row"><Btn icon={PhoneCall} disabled={!note.trim()} onClick={() => { actions.followUp(app.id, 'Phone call', note.trim()); setNote('') }}>Save call</Btn><Btn icon={MessageCircle} onClick={() => actions.followUp(app.id, 'WhatsApp message', 'Asked for a good time to call')}>Send WhatsApp message</Btn><Btn kind="primary" icon={RefreshCw} onClick={() => actions.reviseOffer(app.id)}>Prepare revised offer</Btn></div></div>
      {app.followUps.length > 0 && <ul className="list dot">{app.followUps.map((f, i) => <li key={i}><b>{f.kind}:</b> {f.note} <small className="muted">{fmtDateTime(f.at)}</small></li>)}</ul>}
    </Card>
  )
}

function Decision({ app }) {
  const s = app.status, note = (I, title, text, btn, tone = '') => <div className={`actionbar ${tone}`}><I size={20} /><span><b>{title}</b> {text}</span>{btn}</div>
  if (s === 'Pending Credit Review') return <FirstReview app={app} />
  if (s === 'Final Decision Pending') return <FinalDecision app={app} key={app.offer?.at || 'first'} />
  if (s === 'Loan Offer Rejected') return <FollowUp app={app} />
  if (s === 'Inspection Pending') return note(Clock, 'Waiting for inspection.', `${app.inspection.officer} visits on ${fmtDate(app.inspection.visitDate)}.`, <Btn onClick={() => go(`/inspection/${app.id}`)}>Open inspection</Btn>)
  if (s === 'AI Valuation') return note(Clock, 'AI valuation is running.', 'Three scenarios will appear here in a few seconds.', <Btn onClick={() => go(`/valuation/${app.id}`)}>Watch</Btn>)
  if (checkingOf(app)) return note(Clock, 'AI check is running.', `The decision by ${checkingOf(app).officer} is being compared with past records.`, <Btn onClick={() => go(`/approvals/${app.id}`)}>Watch</Btn>)
  if (s === 'Approval Pending') return note(Clock, 'Waiting for approval.', `${inr(app.offer.amount)} is with ${approverOf(app)}, level ${app.approval.level}.`, <Btn onClick={() => go(`/approvals/${app.id}`)}>Open approval</Btn>)
  if (s === 'Loan Offer Generated') return note(Send, 'Sending the offer.', `${inr(app.offer.amount)} at ${app.offer.rate}% for ${app.offer.tenure} months.`)
  if (s === 'Customer Decision Pending') return note(Clock, 'Offer is with the customer.', `${inr(app.offer.amount)}, EMI ${inr(app.offer.emi)}.`, <Btn kind="primary" onClick={() => openPhone(app)}>Open customer phone</Btn>)
  if (s === 'Deal Converted') return note(CheckCircle2, 'The customer accepted.', `Deal ${app.deal.id} for ${inr(app.offer.amount)}. ${app.deal.loanStatus === 'Documentation' ? 'Ready for final documents and disbursement.' : 'Loan disbursed.'}`, <Btn kind="primary" onClick={() => go(`/deals/${app.id}`)}>Open deal</Btn>, 'good')
  if (s === 'Application Rejected') return note(XCircle, 'Rejected.', app.creditReview.reason, null, 'bad')
  return note(Clock, 'Verification is not finished.', 'The case reaches you once the AI report is ready.')
}

export default function Credit({ id }) {
  const s = useStore()
  const [who, setWho] = useState('')
  const pool = s.apps.filter((a) => !who || a.creditOfficer === who)
  const wanted = s.apps.find((a) => a.id === id) || s.apps.find((a) => a.id === s.focusId && a.verification?.report)
  const groupOf = (a) => GROUPS.find((g) => g[2].includes(a?.status))?.[0]
  const [grp, setGrp] = useState(groupOf(wanted) || 'todo'), [tab, setTab] = useState('info')
  const list = pool.filter((a) => GROUPS.find((g) => g[0] === grp)[2].includes(a.status))
  const app = wanted || list[0]
  useEffect(() => { if (id) actions.focus(id) }, [id])
  const st = app?.status
  useEffect(() => { const g = groupOf(app); if (g) setGrp(g) }, [app?.id, st]) // eslint-disable-line
  useEffect(() => { setTab(st === 'Pending Credit Review' ? 'report' : 'info') }, [app?.id]) // eslint-disable-line
  const tabs = app && [['info', 'Customer and vehicle'], ['docs', 'Documents', Object.keys(app.docs).length], app.verification?.report && ['report', 'AI report'], app.inspection?.form && ['insp', 'Inspection'], app.valuation?.result && ['val', 'Valuation'], app.audit?.length > 0 && ['audit', 'Audit trail', app.audit.length], ['time', 'Timeline']].filter(Boolean)
  const active = tabs?.some((t) => t[0] === tab) ? tab : 'info'
  return (
    <>
      <PageHead title="Credit Officer Dashboard" sub="Review applications, assign inspections and recommend the loan amount"><Field label=""><select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Credit officer"><option value="">All credit officers</option>{CREDIT_OFFICERS.map((x) => <option key={x}>{x}</option>)}</select></Field></PageHead>
      <div className="split">
        <div className="stack-s"><Tabs value={grp} onChange={setGrp} tabs={GROUPS.map(([k, l, st2]) => [k, l, pool.filter((a) => st2.includes(a.status)).length])} />
          <Queue apps={list} current={app?.id} to="/credit" empty="Nothing here right now." meta={(a) => <Status s={a.status} />} /></div>
        {app && <div className="stack"><CaseHead app={app} /><Decision app={app} /><Tabs tabs={tabs} value={active} onChange={setTab} />
          {active === 'info' && <CustomerInfo app={app} />}{active === 'docs' && <DocGrid app={app} />}{active === 'report' && <Report app={app} />}{active === 'insp' && <InspectionReport app={app} />}{active === 'val' && <ValuationView app={app} />}{active === 'audit' && <AuditTrail app={app} />}{active === 'time' && <Card><Timeline app={app} /></Card>}</div>}
      </div>
    </>
  )
}
