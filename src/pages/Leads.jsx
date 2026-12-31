import { useEffect, useState } from 'react'
import { ArrowLeft, Columns3, List as ListIcon, Search, SearchX } from 'lucide-react'
import { actions, useStore, STATUSES } from '../store'
import { Avatar, Btn, Card, Empty, PageHead, Plate, Status, Tabs, Timeline } from '../components/ui'
import { CaseHead, CustomerInfo, DocGrid, InspectionReport, Report, ValuationView } from '../components/caseParts'
import { AuditTrail } from '../components/Approval'
import { VEHICLE_TYPES } from '../lib/engine'
import { ago, fmtDate, fmtMobile, inr, inrShort } from '../lib/format'
import { go } from '../router'

export default function Leads({ id }) {
  const s = useStore(), app = s.apps.find((a) => a.id === id)
  return app ? <Lead app={app} key={app.id} /> : <List s={s} />
}

const LANES = [['Verification', ['New Lead', 'Document Verification', 'Verification Completed']], ['Credit review', ['Pending Credit Review']], ['Inspection', ['Inspection Pending']], ['Final decision', ['AI Valuation', 'Final Decision Pending']], ['Approval', ['Approval Pending']], ['With customer', ['Loan Offer Generated', 'Customer Decision Pending']], ['Deals', ['Deal Converted']], ['Rejected', ['Loan Offer Rejected', 'Application Rejected']]]
const Board = ({ rows }) => (
  <div className="board">{LANES.map(([name, st]) => { const l = rows.filter((a) => st.includes(a.status)); return (
    <section key={name}><header><b>{name}</b><em>{l.length}</em><small>{inrShort(l.reduce((t, a) => t + a.requestedAmount, 0))}</small></header>
      {l.map((a) => <button type="button" key={a.id} onClick={() => go(`/leads/${a.id}`)}><span className="row"><Avatar name={a.customer.name} size={32} /><span><b>{a.customer.name}</b><small>{a.vehicle.model}</small></span></span><strong>{inr(a.requestedAmount)}</strong><span className="row"><Plate no={a.vehicle.regNo} /><small>{ago(a.createdAt)}</small></span><Status s={a.status} /></button>)}
      {!l.length && <p>No applications</p>}</section>) })}</div>
)

function List({ s }) {
  const [view, setView] = useState('list')
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [vt, setVt] = useState('')
  const rows = s.apps.filter((a) => (!st || a.status === st) && (!vt || a.vehicle.type === vt) && `${a.id} ${a.customer.name} ${a.customer.mobile} ${a.vehicle.regNo} ${a.vehicle.regNo.replace(/ /g, '')}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.createdAt - a.createdAt)
  return (
    <>
      <PageHead title="Lead Management" sub="Every application that came in through WhatsApp"><div className="toggle" role="group" aria-label="View">{[['list', 'List', ListIcon], ['board', 'Board', Columns3]].map(([k, l, I]) => <button type="button" key={k} aria-pressed={view === k} onClick={() => setView(k)}><I size={16} />{l}</button>)}</div></PageHead>
      <Card flush>
        <div className="filters">
          <div className="search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile, lead ID or vehicle" aria-label="Search leads" /></div>
          <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="">All statuses</option>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
          <select value={vt} onChange={(e) => setVt(e.target.value)} aria-label="Vehicle type"><option value="">All vehicle types</option>{VEHICLE_TYPES.map((x) => <option key={x}>{x}</option>)}</select>
          <span className="muted">{rows.length} of {s.apps.length}</span>
        </div>
        {!rows.length ? <Empty icon={SearchX} title="No leads match">Try a different name or clear the filters.</Empty> : view === 'board' ? <Board rows={rows} /> : <div className="scroll"><table className="tbl hover leads"><thead><tr><th>Lead ID</th><th>Customer</th><th>Vehicle</th><th className="num">Requested</th><th>Applied</th><th>Status</th><th>Credit officer</th></tr></thead>
          <tbody>{rows.map((a) => <tr key={a.id} onClick={() => go(`/leads/${a.id}`)}><td><a href={`#/leads/${a.id}`} onClick={(e) => e.stopPropagation()}>{a.id}</a></td><td><div className="who"><Avatar name={a.customer.name} size={34} /><span><b>{a.customer.name}</b><small>{fmtMobile(a.customer.mobile)}</small></span></div></td><td><Plate no={a.vehicle.regNo} /><small>{a.vehicle.type}</small></td><td className="num">{inr(a.requestedAmount)}</td><td>{fmtDate(a.createdAt)}</td><td><Status s={a.status} /></td><td>{a.creditOfficer}</td></tr>)}</tbody></table></div>}
      </Card>
    </>
  )
}

function Lead({ app }) {
  const [tab, setTab] = useState('info')
  useEffect(() => { actions.focus(app.id) }, [app.id])
  const tabs = [['info', 'Details'], ['docs', 'Documents', Object.keys(app.docs).length], app.verification?.report && ['report', 'AI report'], app.inspection?.form && ['insp', 'Inspection'], app.valuation?.result && ['val', 'Valuation'], app.audit?.length > 0 && ['audit', 'Audit trail', app.audit.length], ['time', 'Timeline', app.timeline.length]].filter(Boolean)
  return (
    <>
      <Btn icon={ArrowLeft} kind="link" onClick={() => go('/leads')}>All leads</Btn>
      <CaseHead app={app} />
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'info' && <CustomerInfo app={app} />}{tab === 'docs' && <DocGrid app={app} />}{tab === 'report' && <Report app={app} />}
      {tab === 'insp' && <InspectionReport app={app} />}{tab === 'val' && <ValuationView app={app} />}{tab === 'audit' && <AuditTrail app={app} />}{tab === 'time' && <Card><Timeline app={app} /></Card>}
    </>
  )
}
