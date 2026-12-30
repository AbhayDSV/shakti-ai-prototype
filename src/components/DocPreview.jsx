import { Car, IdCard, Landmark, ShieldCheck, FileText, CreditCard } from 'lucide-react'
import { fmtDate, inr } from '../lib/format'

const HEAD = {
  pan: ['Income tax identity card', '#cfe0f2', IdCard], aadhaar: ['Resident identity card', '#f7ead7', CreditCard], rc: ['Vehicle registration certificate', '#dff0e2', Car],
  dl: ['Driving licence', '#e9e2f5', IdCard], bank: ['Account statement, 6 months', '#eef1f6', Landmark], insurance: ['Commercial vehicle insurance', '#e0eef0', ShieldCheck],
}
const rows = (k, x) => ({
  pan: () => [['Name', x.name], ['Account number', x.number], ['Date of birth', x.dob]],
  aadhaar: () => [['Name', x.name], ['Number', x.number], ['Date of birth', x.dob], ['Address', x.address]],
  rc: () => [['Registration', x.regNo], ['Owner', x.owner], ['Model', x.model], ['Mfg. year', x.year], ['Chassis no.', x.chassis], ['Engine no.', x.engine]],
  dl: () => [['Name', x.name], ['Licence no.', x.number], ['Class', x.cls], ['Valid to', fmtDate(x.validTill)]],
  bank: () => [['Account holder', x.name], ['Bank', x.bank], ['Account', x.account], ['Average credits', inr(x.avgCredit)], ['Average balance', inr(x.avgBalance)], ['Bounces', x.bounces]],
  insurance: () => [['Policy no.', x.policy], ['Vehicle', x.regNo], ['Insurer', x.insurer], ['Valid to', fmtDate(x.validTill)]],
})[k]()

/** A stylised specimen, or the customer's own image when one was uploaded. */
export default function DocPreview({ k, data, image, mini }) {
  if (image && mini) return <img className="doc-img mini" src={image} alt="Uploaded document" />
  const [title, tint, I] = HEAD[k] || ['Document', '#eee', FileText]
  const all = rows(k, data)
  const paper = (
    <div className={`doc ${mini ? 'mini' : ''}`} style={{ '--tint': tint }}>
      <div className="doc-t"><I size={mini ? 13 : 18} />{title}</div>
      <div className="doc-c">
        {['pan', 'aadhaar', 'dl'].includes(k) && <div className="doc-face"><svg viewBox="0 0 40 48"><circle cx="20" cy="17" r="9" /><path d="M3 48c0-14 7-19 17-19s17 5 17 19z" /></svg></div>}
        <dl>{(mini ? all.slice(0, 3) : all).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      </div>
      <span className="doc-s">Specimen</span>
    </div>
  )
  return image ? <div><img className="doc-img" src={image} alt="Uploaded document" /><p className="note">Text reading is simulated for uploaded files. The values below are demo data.</p>{paper}</div> : paper
}
