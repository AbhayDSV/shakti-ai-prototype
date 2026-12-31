import { useEffect, useRef, useState } from 'react'
import { Camera, ClipboardCheck, Send, TriangleAlert, Wand2, X } from 'lucide-react'
import { actions, useStore } from '../store'
import { Btn, Card, Empty, Field, PageHead, Plate, Status } from '../components/ui'
import { InspectionReport } from '../components/caseParts'
import { Assistant, VehiclePhoto } from '../components/InspectionAI'
import { analyse, PHOTO_FINDINGS, PHOTO_SLOTS, photoQuality, signature } from '../lib/inspectAI'
import { useSign } from '../components/Approval'
import { readFile } from '../components/Phone'
import { PARTS, RATINGS, VEHICLE_TYPES } from '../lib/engine'
import { fmtDate, fmtMobile } from '../lib/format'
import { Queue } from './Verification'
import { go } from '../router'

const ALL = [...PARTS, ['overall', 'Overall vehicle condition', 'Your view of the vehicle as a whole']]
const Rate = ({ value, onChange, label, options = RATINGS }) => <div className="seg" role="radiogroup" aria-label={label}>{options.map((o) => <button type="button" role="radio" aria-checked={value === o} key={o} className={value === o ? `on r-${o}` : ''} onClick={() => onChange(o)}>{o}</button>)}</div>

// Keeps a half-filled form while the officer looks at another page.
const drafts = new Map()

function Form({ app }) {
  const v = app.vehicle, i = app.inspection
  const draft = `${app.id}-${i.assignedAt}`
  const [f, setF] = useState(() => drafts.get(draft) || { regNo: v.regNo, model: v.model, year: '', category: v.type, kms: '', ratings: {}, observations: {}, accident: '', accidentNote: '', photos: {}, captions: {}, quality: {}, description: '', ai: null, checks: {}, dismissed: {}, remarks: '' })
  useEffect(() => { drafts.set(draft, f) }, [draft, f])
  const [sign, signBox] = useSign()
  const [tried, setTried] = useState(false)
  const file = useRef(null), slot = useRef(null)
  const set = (p) => setF((x) => ({ ...x, ...(typeof p === 'function' ? p(x) : p) }))
  const clean = { captions: {}, quality: {}, ai: null, checks: {}, dismissed: {} }
  const photo = (k, v, q) => set((x) => { const n = { photos: { ...x.photos }, captions: { ...x.captions }, quality: { ...x.quality } }; Object.values(n).forEach((o) => delete o[k]); if (v) n.photos[k] = v; if (q) n.quality[k] = q; return n })
  const sample = () => set({ ...clean, description: '', year: app.extracted.rc.year, kms: v.kms + 1200, ratings: { engine: 'Good', chassis: 'Good', body: 'Good', tyres: 'Fair', brakes: 'Good', transmission: 'Good', overall: 'Good' }, observations: { engine: 'Starts from cold. No smoke or oil leak.', tyres: 'Two rear tyres need replacement within three months.' }, accident: 'Minor', accidentNote: 'Front bumper replaced. No structural repair.', photos: { front: 'sample', side: 'sample', engine: 'sample', odometer: 'sample' }, remarks: `Chassis plate confirms ${app.extracted.rc.year}. The vehicle is in regular commercial use.` })
  // The officer's ratings are kinder than the evidence, so the AI has something to point out.
  const problem = () => set({ ...clean, year: app.extracted.rc.year, kms: v.kms + 1200, ratings: { engine: 'Fair', chassis: 'Good', body: 'Fair', tyres: 'Fair', brakes: 'Good', transmission: 'Good', overall: 'Fair' }, observations: { engine: 'Oil leakage near the sump.', body: 'Dent on the front panel.' }, accident: 'Minor', accidentNote: 'Owner says the front bumper was hit last year.', photos: { front: 'damage', side: 'sample', engine: 'damage', odometer: 'sample', tyre: 'damage', chassis: 'damage' }, description: 'Engine condition is poor. Unusual knocking noise when idling. Black smoke on acceleration.', remarks: '' })
  const missing = [(!f.year || f.year < 2000 || f.year > new Date().getFullYear()) && 'year on the chassis plate', !(f.kms > 0) && 'kilometres', ...ALL.filter(([k]) => !f.ratings[k]).map(([, l]) => l.toLowerCase()), !f.accident && 'accident history', Object.keys(f.photos).length === 0 && 'at least one photo'].filter(Boolean)
  const stamp = `${f.regNo}  ${fmtDate(Date.now())}`
  const submit = () => { setTried(true); if (missing.length) return; sign({ officer: i.officer, action: 'Submit inspection report', detail: `${f.regNo}, going to ${app.creditOfficer}`, run: (auth) => { drafts.delete(draft); actions.submitInspection(app.id, { ...f, ai: f.ai && f.ai.sig !== signature(f) ? analyse(f) : f.ai, year: +f.year, kms: +f.kms }, auth) } }) }
  return (
    <div className="stack inspect">
      <Card title="Visit details" action={<div className="row"><Btn icon={Wand2} onClick={sample}>Fill with sample data</Btn><Btn icon={TriangleAlert} onClick={problem}>Fill with a problem vehicle</Btn></div>}>
        <div className="visit"><Plate no={v.regNo} lg /><div><b>{app.customer.name}</b><p>{fmtMobile(app.customer.mobile)}, {app.customer.city}</p><p>Visit on {fmtDate(i.visitDate)}. Assigned by {app.creditOfficer}.</p></div></div>
        {i.note && <p className="callout">Note from the credit officer: {i.note}</p>}
        {v.year !== app.extracted.rc.year && <p className="callout warn">Check the year. The customer said {v.year}, the RC says {app.extracted.rc.year}.</p>}
      </Card>
      <Card title="1. Vehicle information"><div className="form cols">
        <Field label="Registration number"><input value={f.regNo} onChange={(e) => set({ regNo: e.target.value })} /></Field><Field label="Vehicle model"><input value={f.model} onChange={(e) => set({ model: e.target.value })} /></Field>
        <Field label="Year on chassis plate"><input type="number" value={f.year} onChange={(e) => set({ year: e.target.value })} placeholder="YYYY" /></Field>
        <Field label="Vehicle category"><select value={f.category} onChange={(e) => set({ category: e.target.value })}>{VEHICLE_TYPES.map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Current kilometres"><input type="number" value={f.kms} onChange={(e) => set({ kms: e.target.value })} placeholder="From the odometer" /></Field></div></Card>
      <Card title="2. Physical inspection"><ul className="insp">{ALL.map(([k, l, h]) => <li key={k} className={tried && !f.ratings[k] ? 'miss' : ''}><div><b>{l}</b><small>{h}</small></div><Rate label={l} value={f.ratings[k]} onChange={(r) => set({ ratings: { ...f.ratings, [k]: r } })} /><input aria-label={`${l} observation`} placeholder="Observation (optional)" value={f.observations[k] || ''} onChange={(e) => set({ observations: { ...f.observations, [k]: e.target.value } })} /></li>)}
        <li className={tried && !f.accident ? 'miss' : ''}><div><b>Accident history</b><small>Repainting, new panels, straightened chassis</small></div><Rate label="Accident history" options={['None', 'Minor', 'Major']} value={f.accident} onChange={(a) => set({ accident: a })} /><input aria-label="Accident details" placeholder="Details" value={f.accidentNote} onChange={(e) => set({ accidentNote: e.target.value })} /></li></ul></Card>
      <Card title="3. Photographs" sub="At least one is needed. Close-up photos help the AI assistant."><div className="photos">{PHOTO_SLOTS.map(([k, l]) => <figure key={k}>{f.photos[k] ? <><VehiclePhoto value={f.photos[k]} view={k} stamp={stamp} /><button type="button" className="icon-btn" aria-label={`Remove ${l} photo`} onClick={() => photo(k)}><X size={15} /></button></> : <div className="slot"><Camera size={20} /><button type="button" onClick={() => { slot.current = k; file.current.click() }}>Upload</button><button type="button" onClick={() => photo(k, 'sample')}>Use sample</button>{PHOTO_FINDINGS[k] && <button type="button" onClick={() => photo(k, 'damage')}>Use damaged sample</button>}</div>}<figcaption>{l}</figcaption>{f.photos[k] && <input aria-label={`Caption for ${l} photo`} placeholder="Add a caption" value={f.captions[k] || ''} onChange={(e) => set((x) => ({ captions: { ...x.captions, [k]: e.target.value } }))} />}</figure>)}</div>
        <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const x = e.target.files[0]; const k = slot.current; e.target.value = ''; if (!x) return; const r = await readFile(x); if (r.image) photo(k, r.image, await photoQuality(r.image)) }} /></Card>
      <Assistant f={f} set={set} stamp={stamp} />
      <Card title="5. Remarks"><Field label="Inspection remarks"><textarea rows="3" value={f.remarks} onChange={(e) => set({ remarks: e.target.value })} /></Field>
        {tried && missing.length > 0 && <p className="callout bad">Still needed: {missing.join(', ')}.</p>}
        <div className="row end"><Btn kind="primary" icon={Send} onClick={submit}>Submit inspection report</Btn></div></Card>
      {signBox}
    </div>
  )
}

export default function Inspection({ id }) {
  const s = useStore()
  const all = s.apps.filter((a) => a.inspection), open = all.filter((a) => a.status === 'Inspection Pending')
  const list = [...open, ...all.filter((a) => a.inspection.form)]
  const app = all.find((a) => a.id === id) || all.find((a) => a.id === s.focusId) || list[0]
  useEffect(() => { if (id) actions.focus(id) }, [id])
  return (
    <>
      <PageHead title="Vehicle Inspection" sub="For investigating officers in the field" />
      <div className="split">
        <Queue apps={list} current={app?.id} to="/inspection" empty="No inspections assigned." meta={(a) => <span className={`tag ${a.inspection.form ? 'good' : 'warn'}`}>{a.inspection.form ? 'Submitted' : 'To inspect'}</span>} />
        {!app ? <Card><Empty icon={ClipboardCheck} title="No inspections yet">Cases appear here when a credit officer assigns them.</Empty></Card>
          : app.status === 'Inspection Pending' ? <Form app={app} key={app.id} />
          : app.inspection.form ? <div className="stack"><div className="actionbar good"><ClipboardCheck size={20} /><span><b>Report submitted for {app.customer.name}.</b> {app.status === 'AI Valuation' ? 'The AI is working out the loan amount.' : 'The loan valuation is ready.'}</span><Btn kind="primary" onClick={() => go(`/valuation/${app.id}`)}>View valuation</Btn></div><InspectionReport app={app} /></div>
          : <Card><Status s={app.status} /></Card>}
      </div>
    </>
  )
}
