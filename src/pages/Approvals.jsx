import { useEffect, useState } from 'react'
import { BadgeCheck, CheckCircle2, FileCheck2, Undo2, XCircle } from 'lucide-react'
import { actions, useStore } from '../store'
import { Btn, Card, Empty, Field, KV, PageHead, Status, Tabs } from '../components/ui'
import { CaseHead, InspectionReport, Report, ValuationView } from '../components/caseParts'
import { AnomalyCard, ApprovalPath, CheckRunning, AuditTrail, RejectForm, useSign } from '../components/Approval'
import { approverOf, checkingOf, previousOf, roundOf } from '../lib/approval'
import { APPROVERS, officerOf } from '../data/officers'
import { inr } from '../lib/format'
import { go } from '../router'
import { Queue } from './Verification'

function Review({ app }) {
  const me = approverOf(app), o = app.offer, v = app.valuation.result, last = roundOf(app).findLast((e) => e.ai), back = app.returned, prev = previousOf(app)
  const [note, setNote] = useState(''), [rej, setRej] = useState(false), [sign, signBox] = useSign()
  const odd = last.ai.level === 'High' && last.officer !== me, must = odd || !!back, ask = (action, run) => sign({ officer: me, action, detail: `${app.customer.name}, ${inr(o.amount)}`, run })
  return (
    <Card className="decide" title={`Your decision, ${me}`} sub={`${officerOf(me).role}, approval level ${app.approval.level}`}>
      {rej ? <RejectForm app={app} onCancel={() => setRej(false)} /> : <>
        {back && <p className="callout warn returned"><b>{back.by} sent this back to you for further verification:</b> {back.comment}</p>}
        <KV cols={4} items={[['Recommended amount', inr(o.amount)], ['Scenario', v.scenarios.find((s) => s.key === o.scenario)?.name], ['Share of vehicle value', `${Math.round((o.amount / v.value) * 100)}%`], ['EMI', `${inr(o.emi)}, ${o.frequency.toLowerCase()}`], ['Interest', `${o.rate}% a year`], ['Tenure', `${o.tenure} months`], ['Recommended by', o.by], ['Remarks', o.remarks || 'None']]} />
        <div className="form" style={{ marginTop: 18 }}><Field label={must ? 'Your comments (required)' : 'Your comments (required only to send back)'} hint={back ? `Tell ${back.by} what you checked. If you cannot confirm it, send the case back to ${prev}.` : odd ? `The AI marked ${last.officer}’s decision as highly unusual. Explain why you agree, or send it back.` : undefined}><textarea rows="2" value={note} onChange={(e) => setNote(e.target.value)} /></Field></div>
        <div className="row end"><Btn icon={XCircle} onClick={() => setRej(true)}>Reject</Btn><Btn icon={Undo2} disabled={!note.trim()} onClick={() => ask(`Send back to ${prev} for further verification`, (auth) => actions.sendBack(app.id, note.trim(), auth))}>Send back to {prev}</Btn><Btn kind="primary" icon={BadgeCheck} disabled={must && !note.trim()} onClick={() => ask('Approve this loan', (auth) => actions.approve(app.id, note.trim(), auth))}>Approve and sign</Btn></div>
      </>}
      {signBox}
    </Card>
  )
}

const unusual = (a) => roundOf(a).findLast((e) => e.ai)?.ai.level === 'High'

export default function Approvals({ id }) {
  const s = useStore(), all = s.apps.filter((a) => roundOf(a).length || a.id === id), open = all.filter((a) => a.status === 'Approval Pending')
  const list = [...open, ...all.filter((a) => a.status !== 'Approval Pending')], app = all.find((a) => a.id === id) || all.find((a) => a.id === s.focusId) || list[0]
  const [tab, setTab] = useState('audit')
  useEffect(() => { if (id) actions.focus(id) }, [id])
  const tabs = app && [['audit', 'Audit trail', app.audit?.length || 0], app.valuation?.result && ['val', 'Valuation'], app.inspection?.form && ['insp', 'Inspection'], app.verification?.report && ['report', 'Document report']].filter(Boolean), active = tabs?.some((t) => t[0] === tab) ? tab : 'audit'
  return (
    <>
      <PageHead title="Loan Approvals" sub={`Every loan is reviewed by ${APPROVERS.length - 1} senior officers, and by a third if it is large or unusual`} />
      <div className="split">
        <Queue apps={list} current={app?.id} to="/approvals" empty="No loans to approve." meta={(a) => (checkingOf(a) ? <span className="tag info">AI checking</span> : a.status === 'Approval Pending' ? <span className={`tag ${unusual(a) ? 'bad' : 'warn'}`}>Level {a.approval.level}{a.returned ? ', sent back' : unusual(a) ? ', unusual' : ''}</span> : <Status s={a.status} />)} />
        {!app ? <Card><Empty icon={FileCheck2} title="No loans to approve">Loans appear here when a credit officer recommends an amount.</Empty></Card> : <div className="stack">
          <CaseHead app={app} />
          {roundOf(app).length > 0 && <Card title="Approval path"><ApprovalPath app={app} /></Card>}
          {app.status !== 'Approval Pending' && app.approval && !app.approval.level && !checkingOf(app) && <div className="actionbar good"><CheckCircle2 size={20} /><span><b>All approvals are done.</b> {inr(app.offer.amount)} was approved.</span></div>}
          {checkingOf(app) && <CheckRunning app={app} key={app.audit.length} />}
          <AnomalyCard app={app} />
          {app.status === 'Approval Pending' && !checkingOf(app) && <Review app={app} key={app.audit.length} />}
          {app.status === 'Final Decision Pending' && app.returned && <div className="actionbar"><Undo2 size={20} /><span><b>With {app.creditOfficer} for further verification.</b> {app.returned.by} wrote: {app.returned.comment}</span><Btn kind="primary" onClick={() => go(`/credit/${app.id}`)}>Open credit review</Btn></div>}
          <Tabs tabs={tabs} value={active} onChange={setTab} />
          {active === 'audit' && <AuditTrail app={app} />}{active === 'val' && <ValuationView app={app} />}{active === 'insp' && <InspectionReport app={app} />}{active === 'report' && <Report app={app} />}
        </div>}
      </div>
    </>
  )
}
