import { useStore, actions } from '../store'
import Phone from '../components/Phone'
import { Logo } from '../components/art'

/** Stand-alone customer view. Open it beside the dashboard; both windows share the same data. */
export default function Customer() {
  const s = useStore()
  return (
    <div className="cust">
      <div className="cust-bar"><Logo size={28} /><span>Customer phone preview</span>
        <select value={s.threadId} onChange={(e) => actions.selectThread(e.target.value)} aria-label="Customer">{s.threads.map((t) => <option key={t.id} value={t.id}>{t.name || 'New customer'}</option>)}</select>
        <button type="button" onClick={() => actions.newEnquiry()}>New enquiry</button></div>
      <Phone threadId={s.threadId} />
    </div>
  )
}
