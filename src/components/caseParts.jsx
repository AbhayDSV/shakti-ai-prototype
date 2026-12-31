import { useState } from 'react'
import { Car, Eye, FileX2, Gauge, Lightbulb, ListChecks, Scale, ShieldAlert, ShieldCheck, Sparkles, TriangleAlert, UserRound } from 'lucide-react'
import { DOCS, docName, PARTS } from '../lib/engine'
import { fmtDate, fmtDateTime, fmtMobile, inr, inrShort } from '../lib/format'
import { Avatar, Btn, Card, KV, Modal, Plate, Result, RiskMeter, Status } from './ui'
import DocPreview from './DocPreview'
import { Findings, ValueInsight, VehiclePhoto } from './InspectionAI'
import { PHOTO_SLOTS } from '../lib/inspectAI'

export const CaseHead = ({ app }) => {
  const r = app.verification?.report
  return (
    <section className="case">
      <div className="case-top"><Avatar name={app.customer.name} size={54} /><div><div className="row"><h1>{app.customer.name}</h1><Status s={app.status} /></div><p>{app.id}, {fmtMobile(app.customer.mobile)}, {app.customer.city}</p></div><Plate no={app.vehicle.regNo} lg /></div>
      <dl className="facts">{[['Loan requested', inr(app.requestedAmount)], ['Vehicle', app.vehicle.model], ['Applied', fmtDate(app.createdAt)], ['Risk score', r ? `${r.riskScore} of 100` : 'Not ready'], ['Credit officer', app.creditOfficer]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </section>
  )
}

export const CustomerInfo = ({ app }) => {
  const c = app.customer, v = app.vehicle
  return (
    <div className="grid2">
      <Card title={<><UserRound size={18} />Customer</>}><KV items={[['Full name', c.name], ['Mobile', fmtMobile(c.mobile)], ['Location', c.city], ['Monthly income', inr(c.income)], ['Existing EMIs', inr(c.existingEmi)], ['PAN', app.docs.pan ? app.extracted.pan.number : 'Not received'], ['Aadhaar', app.docs.aadhaar ? app.extracted.aadhaar.number : 'Not received'], ['Consent', app.consent ? `Given ${fmtDateTime(app.consent.at)}, ${app.consent.by === 'Button' ? 'by button' : 'by typed reply'} on WhatsApp` : 'Not recorded'], ['Bureau score', app.verification?.report ? `${app.extracted.bureau.score} (simulated)` : 'After verification']]} /></Card>
      <Card title={<><Car size={18} />Vehicle, as told by the customer</>}><KV items={[['Registration', <Plate key="p" no={v.regNo} />], ['Type', v.type], ['Make and model', v.model], ['Manufacturing year', v.year], ['Ownership', v.ownership], ['Kilometres', v.kms.toLocaleString('en-IN')], ['Loan requested', inr(app.requestedAmount)]]} /></Card>
      {app.clarifications.length > 0 && <Card title="Clarifications from the customer" className="span2">{app.clarifications.map((q, i) => <div className="qa" key={i}><p>{q.question}</p><b>“{q.reply}”</b><small>{fmtDateTime(q.at)}</small></div>)}</Card>}
    </div>
  )
}

export function DocGrid({ app }) {
  const [open, setOpen] = useState(null)
  return (
    <>
      <div className="doc-grid">{DOCS.map((d) => {
        const doc = app.docs[d.key], r = app.verification?.report?.docs.find((x) => x.key === d.key)
        return doc ? (
          <button type="button" key={d.key} className="doc-card" onClick={() => setOpen(d.key)}>
            <DocPreview k={d.key} data={app.extracted[d.key]} image={doc.image} mini />
            <div><b>{d.name}</b><small>{doc.file}, {doc.size}</small>{r ? <Result r={r.result} /> : <span className="muted">Not checked yet</span>}</div><Eye size={16} />
          </button>
        ) : <div key={d.key} className="doc-card missing"><FileX2 size={22} /><div><b>{d.name}</b><small>Not received</small></div></div>
      })}</div>
      {open && <Modal title={docName(open)} onClose={() => setOpen(null)}><DocPreview k={open} data={app.extracted[open]} image={app.docs[open].image} /></Modal>}
    </>
  )
}

export function Report({ app }) {
  const r = app.verification.report
  return (
    <div className="stack">
      <div className="grid3w">
        <section className={`verdict ${r.overall}`}><span className="ico">{r.overall === 'verified' ? <ShieldCheck size={24} /> : <ShieldAlert size={24} />}</span><div><Result r={r.overall} /><h2>{r.summary}</h2><small>Completed {fmtDateTime(r.completedAt)}</small></div></section>
        <Card title="Risk score"><RiskMeter score={r.riskScore} band={r.riskBand} /></Card>
        <Card title="Checks"><div className="counts">{['verified', 'warning', 'failed'].map((k) => <div key={k}><strong>{r.checks.filter((c) => c.result === k).length}</strong><Result r={k} /></div>)}</div></Card>
      </div>
      <Card title="Cross-checks" sub="The same fact compared across the customer’s answers, documents and a dummy Parivahan-style registry." flush>
        <div className="scroll"><table className="tbl checks"><thead><tr><th>Field</th><th>What each source says</th><th>Result</th><th>Finding</th></tr></thead>
          <tbody>{r.checks.map((c) => <tr key={c.field}><td><b>{c.field}</b><small>{c.group}</small></td><td><div className="src">{c.sources.map(([s, v]) => <span key={s} className={c.result !== 'verified' && c.sources.length > 1 && String(v) !== String(c.sources.at(-1)[1]) ? 'off' : ''}><small>{s}</small>{v}</span>)}</div></td><td><Result r={c.result} /></td><td>{c.note}</td></tr>)}</tbody></table></div>
      </Card>
      <Card title="Document by document" flush>
        <div className="scroll"><table className="tbl"><thead><tr><th>Document</th><th>Extracted information</th><th>Result</th><th>Issues</th></tr></thead>
          <tbody>{r.docs.map((d) => <tr key={d.key}><td><b>{docName(d.key)}</b></td><td><div className="src">{d.extracted.map(([k, v]) => <span key={k}><small>{k}</small>{v}</span>)}</div></td><td><Result r={d.result} /></td><td>{d.issues.length ? d.issues.map((i) => <p key={i}>{i}</p>) : 'None'}</td></tr>)}
            {r.missing.map((k) => <tr key={k}><td><b>{docName(k)}</b></td><td className="muted">Nothing to read</td><td><span className="result bad"><FileX2 size={15} />Missing</span></td><td>Not submitted by the customer.</td></tr>)}</tbody></table></div>
      </Card>
      <div className="grid3">
        <Card title={<><ShieldAlert size={17} />Risk indicators</>}>{r.risks.length ? <ul className="list">{r.risks.map((x) => <li key={x.text}><em className={`tag ${x.level === 'High' ? 'bad' : 'warn'}`}>{x.level}</em>{x.text}</li>)}</ul> : <p>No risk indicators found.</p>}</Card>
        <Card title={<><Lightbulb size={17} />AI observations</>}><ul className="list dot">{r.observations.map((x) => <li key={x}>{x}</li>)}</ul></Card>
        <Card title={<><ListChecks size={17} />Recommended actions</>}><ul className="list dot">{[...new Set(r.actions)].map((x) => <li key={x}>{x}</li>)}</ul></Card>
      </div>
    </div>
  )
}

const RT = { Excellent: 'good', Good: 'good', Fair: 'warn', Poor: 'bad' }
export function InspectionReport({ app }) {
  const i = app.inspection, f = i.form, stamp = `${f.regNo}  ${fmtDate(i.submittedAt)}`
  return (
    <div className="grid2">
      <Card title="Vehicle found on site" sub={`${i.officer}, ${fmtDateTime(i.submittedAt)}`}><KV items={[['Registration', <Plate key="p" no={f.regNo} />], ['Model', f.model], ['Year on chassis plate', f.year], ['Category', f.category], ['Odometer', `${f.kms.toLocaleString('en-IN')} km`], ['Accident history', f.accident + (f.accidentNote ? `: ${f.accidentNote}` : '')]]} /></Card>
      <Card title="Condition ratings"><ul className="ratings">{[...PARTS, ['overall', 'Overall condition']].map(([k, l]) => <li key={k}><span>{l}{f.observations[k] && <small>{f.observations[k]}</small>}</span><em className={`tag ${RT[f.ratings[k]]}`}>{f.ratings[k]}</em></li>)}</ul></Card>
      <Card title="Photographs" className="span2"><div className="photos">{PHOTO_SLOTS.filter(([k]) => f.photos[k]).map(([k, l]) => <figure key={k}><VehiclePhoto value={f.photos[k]} view={k} stamp={stamp} /><figcaption>{l}{f.captions?.[k] && <small>{f.captions[k]}</small>}</figcaption></figure>)}</div>{f.description && <p className="remark pre"><b>Officer’s description:</b> {f.description}</p>}{f.remarks && <p className="remark"><b>Officer’s remarks:</b> {f.remarks}</p>}</Card>
      {f.ai && <Card title={<><Sparkles size={18} />AI inspection report</>} className="span2 ai-card"><Findings form={f} stamp={stamp} /></Card>}
    </div>
  )
}

export function Breakdown({ v }) {
  const max = v.base * 1.08
  const rows = [{ label: 'Market value before inspection', detail: `${v.age} years old`, amount: v.base, total: true }, ...v.adj, { label: 'Estimated current market value', amount: v.value, total: true }]
  let run = 0
  return (
    <div className="bridge">{rows.map((r) => {
      const from = r.total ? 0 : Math.min(run, run + r.amount), w = Math.abs(r.amount)
      run = r.total ? r.amount : run + r.amount
      return <div key={r.label} className={r.total ? 'tot' : ''} title={`${r.label}: ${inr(r.amount)}`}><span>{r.label}<small>{r.detail}</small></span><div><i className={r.total ? '' : r.amount < 0 ? 'neg' : 'pos'} style={{ left: `${(from / max) * 100}%`, width: `${Math.max(0.4, (w / max) * 100)}%` }} /></div><b>{r.total ? inr(r.amount) : r.amount === 0 ? 'No change' : `${r.amount > 0 ? '+' : '−'}${inr(Math.abs(r.amount))}`}</b></div>
    })}</div>
  )
}
export function Scenarios({ v, value, onPick }) {
  return (
    <div className="scen">{v.scenarios.map((s) => {
      const El = onPick ? 'button' : 'div'
      return (
        <El key={s.key} type={onPick ? 'button' : undefined} className={`scen-c ${value === s.key ? 'on' : ''}`} onClick={onPick ? () => onPick(s) : undefined} aria-pressed={onPick ? value === s.key : undefined}>
          <header><span className={`ico ${s.key}`}>{s.key === 'safe' ? <ShieldCheck size={19} /> : s.key === 'medium' ? <Scale size={19} /> : <TriangleAlert size={19} />}</span><b>{s.name} scenario</b>{v.recommended === s.key && <em>AI suggests</em>}</header>
          <small>{{ safe: 'Safe to lend', medium: 'Can extend up to', worst: 'Maximum we can push' }[s.key]}</small><strong>{inr(s.amount)}</strong><div className="ltv"><div><i style={{ width: `${Math.min(100, s.ltv * 100)}%` }} /></div><small>{Math.round(s.ltv * 100)}% of vehicle value</small></div><p className="muted">EMI about <b>{inr(s.emi)}</b> for {v.tenure} months</p>
          <p>{s.why}</p><dl>{s.inputs.map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
        </El>
      )
    })}</div>
  )
}
export const ValuationView = ({ app }) => {
  const v = app.valuation.result
  return (
    <div className="stack">
      <Scenarios v={v} />
      <ValueInsight app={app} />
      <div className="grid2">
        <Card title={<><Gauge size={18} />How the vehicle value was reached</>}><Breakdown v={v} /></Card>
        <Card title="Customer factors"><KV items={[['Bureau score', `${v.score} (simulated)`], ['Loan-to-value cap', `${Math.round(v.ltv * 100)}%`], ['Existing EMIs', `${inr(app.customer.existingEmi)} a month`], ['Share of income already used', `${Math.round(v.foir * 100)}%`], ['Suggested interest', `${v.rate}% a year`], ['Suggested tenure', `${v.tenure} months`]]} />
          <p className="callout">AI suggests the <b>{v.scenarios.find((s) => s.key === v.recommended).name}</b> scenario. {v.reason}</p></Card>
      </div>
      <p className="note">Demonstration calculations only. These are not Sakthi Finance underwriting rules.</p>
    </div>
  )
}
export { inrShort, Btn }
