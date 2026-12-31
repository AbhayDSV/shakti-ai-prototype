import { Fragment, useEffect, useRef, useState } from 'react'
import { LayoutDashboard, MessageCircle, Users, ScanSearch, BadgeCheck, ClipboardCheck, Calculator, FileCheck2, Handshake, CalendarClock, Bell, Smartphone, RotateCcw, Menu, X, ArrowRight, Search } from 'lucide-react'
import { actions, nextStep, useStore } from './store'
import { go, useRoute } from './router'
import { openPhone, setDock, useDock } from './components/dock'
import { Avatar, Btn, Plate, Stepper } from './components/ui'
import logo from './assets/sakthi-logo.png'
import Phone from './components/Phone'
import { ago } from './lib/format'
import Overview from './pages/Overview'
import WhatsApp from './pages/WhatsApp'
import Leads from './pages/Leads'
import Verification from './pages/Verification'
import Credit from './pages/Credit'
import Inspection from './pages/Inspection'
import Valuation from './pages/Valuation'
import Approvals from './pages/Approvals'
import { approverOf, roundOf } from './lib/approval'
import { officerOf } from './data/officers'
import Deals from './pages/Deals'
import Emi from './pages/Emi'
import Customer from './pages/Customer'

const n = (s, st) => s.apps.filter((a) => st.includes(a.status)).length
const NAV = [
  ['', 'Overview', LayoutDashboard, Overview],
  ['whatsapp', 'WhatsApp Assistant', MessageCircle, WhatsApp, null, 'Customers'], ['leads', 'Lead Management', Users, Leads],
  ['verification', 'Document Verification', ScanSearch, Verification, (s) => n(s, ['New Lead', 'Document Verification']), 'Assessment'],
  ['credit', 'Credit Officer', BadgeCheck, Credit, (s) => n(s, ['Pending Credit Review', 'Final Decision Pending', 'Loan Offer Rejected'])],
  ['inspection', 'Vehicle Inspection', ClipboardCheck, Inspection, (s) => n(s, ['Inspection Pending'])], ['valuation', 'Loan Valuation', Calculator, Valuation],
  ['approvals', 'Loan Approvals', FileCheck2, Approvals, (s) => n(s, ['Approval Pending'])],
  ['deals', 'Deal Management', Handshake, Deals, null, 'Loans'], ['emi', 'EMI and Payments', CalendarClock, Emi],
]
/** Whose desk the presenter is looking at. */
const signer = (a) => { const o = officerOf((a && (approverOf(a) || roundOf(a).at(-1)?.officer)) || 'Meenakshi Sundaram'); return [o.name, o.role] }
const userFor = (page, a) => page === 'approvals' ? signer(a) : page === 'credit' ? [a?.creditOfficer || 'Priya Raman', 'Credit officer'] : page === 'inspection' ? [a?.inspection?.officer || 'Murugan Velu', 'Investigating officer'] : ['deals', 'emi'].includes(page) ? ['Sanjay Iyer', 'Loan servicing'] : ['Anand Pillai', 'Branch operations']

function Finder({ apps }) {
  const [q, setQ] = useState('')
  const hits = q.trim() ? apps.filter((a) => `${a.customer.name} ${a.id} ${a.vehicle.regNo} ${a.vehicle.regNo.replace(/ /g, '')} ${a.customer.mobile}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : []
  const pick = (a) => { setQ(''); go(`/leads/${a.id}`) }
  return (
    <form className="finder" onSubmit={(e) => { e.preventDefault(); if (hits[0]) pick(hits[0]) }}><Search size={17} /><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setQ('')} placeholder="Find a customer, vehicle or lead" aria-label="Find a customer, vehicle or lead" />
      {q.trim() && <div className="finder-p">{hits.length ? <ul className="rows">{hits.map((a) => <li key={a.id}><button type="button" onClick={() => pick(a)}><Avatar name={a.customer.name} size={34} /><span><b>{a.customer.name}</b><small>{a.id}</small></span><Plate no={a.vehicle.regNo} /></button></li>)}</ul> : <p className="pad muted">No match found.</p>}</div>}</form>
  )
}

function Toasts({ list }) {
  const seen = useRef(new Set(list.map((x) => x.id))), [show, setShow] = useState([])
  useEffect(() => {
    const fresh = list.filter((x) => !seen.current.has(x.id) && Date.now() - x.at < 5000)
    list.forEach((x) => seen.current.add(x.id))
    if (!fresh.length) return
    setShow((s) => [...fresh, ...s].slice(0, 3))
    fresh.forEach((f) => setTimeout(() => setShow((s) => s.filter((x) => x.id !== f.id)), 6500))
  }, [list])
  return <div className="toasts" role="status">{show.map((x) => <button type="button" key={x.id} onClick={() => { go(x.route); setShow((s) => s.filter((y) => y.id !== x.id)) }}><small>For {x.to}</small>{x.text}</button>)}</div>
}

export default function App() {
  const s = useStore(), { page, id } = useRoute(), dock = useDock()
  const [menu, setMenu] = useState(false), [bell, setBell] = useState(false), [ask, setAsk] = useState(false)
  useEffect(() => { setMenu(false); setBell(false); document.querySelector('.main')?.scrollTo(0, 0) }, [page, id])
  if (page === 'customer') return <Customer />
  const Page = (NAV.find((x) => x[0] === page) || NAV[0])[3]
  const focus = s.apps.find((a) => a.id === s.focusId), step = nextStep(focus), unread = s.notifications.filter((x) => !x.read).length
  const user = userFor(page, focus)
  const showDock = dock && page !== 'whatsapp'
  return (
    <div className={`app ${showDock ? 'docked' : ''}`}>
      <aside className={`side ${menu ? 'open' : ''}`}>
        <div className="brand"><img src={logo} alt="Sakthi Finance, since 1955" width="200" height="43" /><small>Commercial vehicle loan portal</small></div>
        <nav>{NAV.map(([k, l, I, , badge, group]) => { const b = badge?.(s); return <Fragment key={k}>{group && <h3>{group}</h3>}<a href={`#/${k}`} className={page === k ? 'on' : ''} aria-current={page === k ? 'page' : undefined}><I size={18} />{l}{b > 0 && <em>{b}</em>}</a></Fragment> })}</nav>
        <div className="side-f">{ask ? <div><p>Clear all demo activity and start again?</p><div className="row"><button type="button" onClick={() => { actions.reset(); setAsk(false); setDock(false); go('/') }}>Yes, reset</button><button type="button" onClick={() => setAsk(false)}>Cancel</button></div></div> : <button type="button" onClick={() => setAsk(true)}><RotateCcw size={15} />Reset demo</button>}<small>Prototype with dummy data</small></div>
      </aside>
      {menu && <div className="veil" onClick={() => setMenu(false)} />}
      <div className="body">
        <header className="top">
          <button type="button" className="icon-btn burger" aria-label="Menu" onClick={() => setMenu(true)}><Menu size={20} /></button>
          <Finder apps={s.apps} />
          {page !== 'whatsapp' && <button type="button" className={`icon-btn ${dock ? 'on' : ''}`} aria-label="Show customer phone" title="Customer phone" onClick={() => setDock(!dock)}><Smartphone size={19} /></button>}
          <div className="bell"><button type="button" className="icon-btn" aria-label={`Notifications, ${unread} unread`} onClick={() => { setBell(!bell); if (!bell && unread) actions.readAll() }}><Bell size={19} />{unread > 0 && <em>{unread}</em>}</button>
            {bell && <div className="bell-p"><b>Notifications</b><ul className="rows">{s.notifications.map((x) => <li key={x.id}><button type="button" onClick={() => { go(x.route); setBell(false) }}><span><b>{x.text}</b><small>For {x.to}, {ago(x.at)}</small></span></button></li>)}</ul></div>}</div>
          <div className="user"><Avatar name={user[0]} size={38} /><span><b>{user[0]}</b><small>{user[1]}</small></span></div>
        </header>
        <main className="main">
          {(focus || !['', 'whatsapp'].includes(page)) && <section className={`guide ${focus && page !== 'whatsapp' ? '' : 'slim'}`} aria-label="Demo guide">
            {focus && page !== 'whatsapp' && <Stepper app={focus} />}
            <div>{focus && <><Plate no={focus.vehicle.regNo} /><b className="guide-n">{focus.customer.name}</b></>}<p><b>Next:</b> {step.text}</p>
              {step.to !== `/${page}${id ? `/${id}` : ''}` && <Btn kind="accent" onClick={() => (step.to === 'phone' ? openPhone(focus) : go(step.to))}>{step.cta}<ArrowRight size={15} /></Btn>}</div>
          </section>}
          <Page id={id} />
        </main>
      </div>
      {showDock && <aside className="dock" aria-label="Customer phone"><div className="dock-h"><b>{s.threads.find((t) => t.id === s.threadId)?.name || 'New customer'}’s phone</b><button type="button" className="icon-btn" aria-label="Close phone" onClick={() => setDock(false)}><X size={18} /></button></div><Phone threadId={s.threadId} compact /></aside>}
      <Toasts list={s.notifications} />
    </div>
  )
}
