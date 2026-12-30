import { useEffect, useState } from 'react'
import { ArrowLeft, Search, SearchX } from 'lucide-react'
import { actions, useStore, STATUSES } from '../store'
import { Btn, Card, Empty, PageHead, Plate, Status, Stepper, Tabs, Timeline } from '../components/ui'
import { CaseHead, CustomerInfo, DocGrid, InspectionReport, Report, ValuationView } from '../components/caseParts'
import { VEHICLE_TYPES } from '../lib/engine'
import { fmtDate, fmtMobile, inr } from '../lib/format'
import { go } from '../router'

export default function Leads({ id }) {
  const s = useStore(), app = s.apps.find((a) => a.id === id)
  return app ? <Lead app={app} key={app.id} /> : <List s={s} />
}

function List({ s }) {
  const [q, setQ] = useState(''), [st, setSt] = useState(''), [vt, setVt] = useState('')
  const rows = s.apps.filter((a) => (!st || a.status === st) && (!vt || a.vehicle.type === vt) && `${a.id} ${a.customer.name} ${a.customer.mobile} ${a.vehicle.regNo} ${a.vehicle.regNo.replace(/ /g, '')}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.createdAt - a.createdAt)
  return (
    <>
      <PageHead title="Lead Management" sub="Every application that came in through WhatsApp" />
      <Card flush>
        <div className="filters">
          <div className="search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile, lead ID or vehicle" aria-label="Search leads" /></div>
          <select value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status"><option value="">All statuses</option>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
          <select value={vt} onChange={(e) => setVt(e.target.value)} aria-label="Vehicle type"><option value="">All vehicle types</option>{VEHICLE_TYPES.map((x) => <option key={x}>{x}</option>)}</select>
          <span className="muted">{rows.length} of {s.apps.length}</span>
        </div>
        {rows.length ? <div className="scroll"><table className="tbl hover"><thead><tr><th>Lead ID</th><th>Customer</th><th>Vehicle</th><th>Type</th><th className="num">Requested</th><th>Applied</th><th>Status</th><th>Credit officer</th></tr></thead>
          <tbody>{rows.map((a) => <tr key={a.id} onClick={() => go(`/leads/${a.id}`)}><td><a href={`#/leads/${a.id}`} onClick={(e) => e.stopPropagation()}>{a.id}</a></td><td><b>{a.customer.name}</b><small>{fmtMobile(a.customer.mobile)}</small></td><td><Plate no={a.vehicle.regNo} /></td><td>{a.vehicle.type}</td><td className="num">{inr(a.requestedAmount)}</td><td>{fmtDate(a.createdAt)}</td><td><Status s={a.status} /></td><td>{a.creditOfficer}</td></tr>)}</tbody></table></div>
          : <Empty icon={SearchX} title="No leads match">Try a different name or clear the filters.</Empty>}
      </Card>
    </>
  )
}

function Lead({ app }) {
  const [tab, setTab] = useState('info')
  useEffect(() => { actions.focus(app.id) }, [app.id])
  const tabs = [['info', 'Details'], ['docs', 'Documents', Object.keys(app.docs).length], app.verification?.report && ['report', 'AI report'], app.inspection?.form && ['insp', 'Inspection'], app.valuation?.result && ['val', 'Valuation'], ['time', 'Timeline', app.timeline.length]].filter(Boolean)
  return (
    <>
      <Btn icon={ArrowLeft} kind="link" onClick={() => go('/leads')}>All leads</Btn>
      <CaseHead app={app} /><Card><Stepper app={app} /></Card>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'info' && <CustomerInfo app={app} />}{tab === 'docs' && <DocGrid app={app} />}{tab === 'report' && <Report app={app} />}
      {tab === 'insp' && <InspectionReport app={app} />}{tab === 'val' && <ValuationView app={app} />}{tab === 'time' && <Card><Timeline app={app} /></Card>}
    </>
  )
}
