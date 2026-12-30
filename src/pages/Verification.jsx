import { useEffect, useState } from 'react'
import { Check, Loader2, MessageCircleQuestion, FileQuestion, ScanSearch, Send, Circle } from 'lucide-react'
import { actions, useStore, VERIFY_STEP, verifyDuration } from '../store'
import { Avatar, Btn, Card, Empty, PageHead, Plate, Result, useNow } from '../components/ui'
import { CaseHead, DocGrid, Report } from '../components/caseParts'
import { docName } from '../lib/engine'
import { go } from '../router'

export const Queue = ({ apps, current, to, meta, empty }) => (
  <Card title={`Cases (${apps.length})`} flush className="queue">{apps.length ? <ul className="rows">{apps.map((a) => <li key={a.id}><button type="button" className={a.id === current ? 'on' : ''} onClick={() => go(`${to}/${a.id}`)}><Avatar name={a.customer.name} size={36} /><span><b>{a.customer.name}</b><small>{a.id}</small><span className="q-m"><Plate no={a.vehicle.regNo} />{meta(a)}</span></span></button></li>)}</ul> : <p className="pad muted">{empty}</p>}</Card>
)

function Running({ app }) {
  const now = useNow(150), n = Math.floor((now - app.verification.startedAt) / VERIFY_STEP)
  const steps = [...Object.keys(app.docs).map((k) => `Reading ${docName(k)}`), 'Looking up the vehicle in the dummy registry', 'Comparing all sources']
  const pct = Math.min(100, ((now - app.verification.startedAt) / verifyDuration(app)) * 100)
  return (
    <Card title="AI verification is running" sub="Reads each document, then compares every fact across sources">
      <div className="progress"><i style={{ width: `${pct}%` }} /></div>
      <ul className="steps">{steps.map((x, i) => <li key={x} className={i < n ? 'done' : i === n ? 'now' : ''}>{i < n ? <Check size={17} /> : i === n ? <Loader2 size={17} className="spin" /> : <Circle size={17} />}{x}</li>)}</ul>
    </Card>
  )
}

export default function Verification({ id }) {
  const s = useStore()
  const list = s.apps.filter((a) => !a.deal && a.status !== 'Application Rejected')
  const app = s.apps.find((a) => a.id === id) || s.apps.find((a) => a.id === s.focusId) || list[0]
  const [asked, setAsked] = useState(null)
  useEffect(() => { if (id) actions.focus(id) }, [id])
  const r = app?.verification?.report
  return (
    <>
      <PageHead title="AI Document Verification" sub="Each document is read and cross-checked. Results are simulated." />
      <div className="split">
        <Queue apps={list} current={app?.id} to="/verification" empty="No cases." meta={(a) => (a.verification?.report ? <Result r={a.verification.report.overall} /> : <span className="muted">{a.verification ? 'Running' : 'Not run'}</span>)} />
        {app && <div className="stack">
          <CaseHead app={app} />
          {r && <div className="actionbar">
            {app.status === 'Verification Completed' && <><span>{app.forwardAt ? `Going to ${app.creditOfficer} automatically…` : `Ready for ${app.creditOfficer}.`}</span><Btn kind="primary" icon={Send} onClick={() => actions.forward(app.id)}>Send to credit officer</Btn></>}
            {app.status === 'Pending Credit Review' && <><span>Sent to {app.creditOfficer} for review.</span><Btn kind="primary" onClick={() => go(`/credit/${app.id}`)}>Open credit review</Btn></>}
            {r.overall !== 'verified' && r.checks.some((c) => c.result !== 'verified') && <Btn icon={MessageCircleQuestion} disabled={asked === app.id} onClick={() => { actions.clarify(app.id); setAsked(app.id) }}>{asked === app.id ? 'Asked on WhatsApp' : 'Ask customer on WhatsApp'}</Btn>}
            {r.missing.length > 0 && <Btn icon={FileQuestion} onClick={() => actions.requestDocs(app.id)}>Request missing documents</Btn>}
          </div>}
          {app.status === 'Document Verification' && app.verification ? <Running app={app} />
            : r ? <Report app={app} />
            : <><Card><Empty icon={ScanSearch} title={app.autoAt ? 'Starting in a moment' : 'Verification has not run yet'}>{app.autoAt ? 'The AI picks up new leads automatically.' : `${Object.keys(app.docs).length} documents have been received.`}</Empty>{!app.autoAt && <div className="center"><Btn kind="primary" icon={ScanSearch} onClick={() => actions.runVerification(app.id)}>Run AI verification</Btn></div>}</Card><DocGrid app={app} /></>}
        </div>}
      </div>
    </>
  )
}
