import { useEffect, useRef, useState } from 'react'
import { Check, ClipboardList, Eye, Loader2, Plus, RotateCcw, ScanSearch, ShieldAlert, Sparkles, Undo2, WalletCards, Compass } from 'lucide-react'
import { analyse, canAnalyse, conclude, issueOf, signature, slotName, valueInsight } from '../lib/inspectAI'
import { inr } from '../lib/format'
import { Btn, Card, Field } from './ui'
import { TruckPhoto } from './art'

export const VehiclePhoto = ({ value, view, stamp, marks = [] }) => (
  <div className="vphoto">{value === 'sample' || value === 'damage' ? <TruckPhoto view={view} damaged={value === 'damage'} stamp={stamp} /> : <img src={value} alt={`${slotName(view)} view`} />}
    {marks.map((m, i) => <i key={i} style={{ left: `${m.x}%`, top: `${m.y}%` }}>{i + 1}</i>)}</div>
)
const TONE = { High: 'bad', Medium: 'warn', Low: 'info' }
const STATUS = { Confirmed: 'Confirmed by check', Limited: 'Checks were OK', 'To check': 'Not checked yet' }
const range = ([a, b]) => (b === 0 ? 'No repair cost' : a === b ? `About ${inr(a)}` : `${inr(a)} to ${inr(b)}`)
const QUALITY = { dark: 'The photo is too dark. Take it again in better light.', bright: 'The photo is too bright. Take it again out of direct sun.', blurred: 'The photo is blurred. Hold the phone still and take it again.' }
const Part = ({ n, icon: I, title, sub, children }) => <section className="ai-part"><header><I size={18} /><div><h3>{n}. {title}</h3>{sub && <p>{sub}</p>}</div></header>{children}</section>

/** The five AI outputs. With `on` handlers it is the officer's working view; without, a read-only report. */
export function Findings({ form: f, on, stamp }) {
  const { ai } = f, c = conclude(f), n = c.risks.length
  return (
    <div className="ai-out">
      <p className={`ai-sum ${c.high ? 'bad' : n ? 'warn' : 'good'}`}><b>{n === 0 ? 'No problems found in the photos and notes.' : `${n} possible ${n === 1 ? 'issue' : 'issues'} found, ${c.high} high risk.`}</b> {c.checks.length > 0 && `${c.done} of ${c.checks.length} recommended checks done.`}</p>

      <Part n={1} icon={Eye} title="AI observations" sub="What the AI found in the photos and in the officer’s words">
        {ai.photos.length > 0 && <div className="ai-photos">{ai.photos.map((p) => f.photos[p.slot] && <figure key={p.slot}><VehiclePhoto value={f.photos[p.slot]} view={p.slot} stamp={stamp} marks={p.marks} />
          <figcaption><b>{slotName(p.slot)}</b>{p.marks.length > 0 ? <ol>{p.marks.map((m) => <li key={m.text}>{m.text}</li>)}</ol>
            : p.kind === 'sample' ? <small>No visible damage</small>
            : <small>{QUALITY[p.quality] || (p.quality ? 'The photo is clear.' : 'Photo quality could not be checked.')} Damage in your own photos is not detected in this prototype. {f.captions?.[p.slot] ? 'Your caption was used.' : 'Add a caption to describe it.'}</small>}</figcaption></figure>)}</div>}
        {ai.notes.length > 0 && <ul className="list dot">{ai.notes.map((x, i) => <li key={i}><b>{issueOf(x.issue).title}.</b> {x.src}: “{x.quote}”</li>)}</ul>}
        {!ai.notes.length && <p className="muted">No defects are described in the notes.</p>}
      </Part>

      <Part n={2} icon={Compass} title="Smart suggestions" sub="More areas to inspect before leaving the vehicle">
        {ai.suggestions.length ? <ul className="ai-rows">{ai.suggestions.map((s) => <li key={s.area}><div><b>{s.area}</b><p>{s.text}</p></div>{on && <Btn icon={Plus} onClick={() => on.note(s.area)}>Add note</Btn>}</li>)}</ul> : <p className="muted">All main areas are covered.</p>}
      </Part>

      <Part n={3} icon={ShieldAlert} title="Risk identification" sub="Mechanical and structural issues that can affect the value">
        {n ? <ul className="ai-rows">{c.risks.map((r) => <li key={r.key}><em className={`tag ${TONE[r.level]}`}>{r.level}</em><div><b>{r.title}</b><p>{r.why}</p><small>{STATUS[r.status]}. Repair: {range(r.cost)}. Found in: {r.sources.join('; ')}.</small></div>{on && <Btn onClick={() => on.dismiss(r.key, true)}>Not correct</Btn>}</li>)}</ul> : <p className="muted">No risks to show.</p>}
        {c.dismissed.length > 0 && <p className="ai-dis">Marked as not correct by the officer: {c.dismissed.join(', ')}.{on && <Btn kind="link" icon={Undo2} onClick={on.restore}>Bring back</Btn>}</p>}
      </Part>

      <Part n={4} icon={ClipboardList} title="Inspection guidance" sub={on ? 'Do these checks and mark the result. The risks above update as you go.' : 'Recommended checks and the officer’s results'}>
        {c.checks.length ? <ul className="ai-rows">{c.checks.map((k) => { const v = f.checks?.[k.id]; return <li key={k.id}><div><b className="plain">{k.text}</b><small>For: {k.issue}</small></div>
          {on ? <div className="seg" role="radiogroup" aria-label={k.text}>{['OK', 'Problem'].map((o) => <button type="button" role="radio" aria-checked={v === o} key={o} className={v === o ? `on ${o === 'Problem' ? 'r-Poor' : ''}` : ''} onClick={() => on.check(k.id, v === o ? null : o)}>{o}</button>)}</div>
            : <em className={`tag ${v === 'OK' ? 'good' : v ? 'bad' : 'info'}`}>{v || 'Not done'}</em>}</li> })}</ul> : <p className="muted">No extra checks needed for the findings so far.</p>}
      </Part>

      <Part n={5} icon={WalletCards} title="Valuation support" sub="Goes to the valuation team with the report">
        <div className="ai-val"><div><small>Likely repair cost</small><strong>{c.repair[1] ? range(c.repair) : 'None found'}</strong></div>
          <div><small>Ratings to look at again</small><strong>{c.gaps.length || 'None'}</strong></div></div>
        {c.gaps.length > 0 && <ul className="ai-rows">{c.gaps.map((g) => <li key={g.part}><div><b>{g.label}</b><p>{g.officer ? `The officer rated it ${g.officer}.` : 'Not rated yet.'} The findings point to {g.ai}.</p></div>{on && <Btn icon={Check} onClick={() => on.rate(g.part, g.ai)}>Change to {g.ai}</Btn>}</li>)}</ul>}
        {on && <p className="note">Ratings change only when you choose to change them.</p>}
      </Part>
      <p className="note">Simulated AI with dummy repair costs. The officer’s own inspection is final.</p>
    </div>
  )
}

const QUICK = ['Engine condition is poor', 'Oil leakage near the engine', 'Unusual engine noise', 'Black smoke', 'Damaged parts', 'Worn tyres', 'Air leak in the brakes', 'Chassis has rust', 'Gear slipping']
const STEPS = ['Looking at the photos', 'Reading your description and notes', 'Matching signs with known faults', 'Preparing checks and suggestions']

export function Assistant({ f, set, stamp }) {
  const [step, setStep] = useState(-1), box = useRef(null), out = useRef(null)
  const running = step >= 0, stale = f.ai && f.ai.sig !== signature(f), can = canAnalyse(f)
  useEffect(() => {
    if (!running) return
    const t = setTimeout(() => {
      if (step < STEPS.length - 1) return setStep(step + 1)
      set((x) => ({ ai: analyse(x) })); setStep(-1)
      setTimeout(() => out.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    }, 650)
    return () => clearTimeout(t)
  }, [step]) // eslint-disable-line
  const append = (text) => set((x) => ({ description: x.description.trim() ? `${x.description.trimEnd()}\n${text}` : text }))
  const on = {
    note: (area) => { append(`${area}: `); setTimeout(() => { const b = box.current; b.focus(); b.setSelectionRange(b.value.length, b.value.length) }, 0) },
    dismiss: (k) => set((x) => ({ dismissed: { ...x.dismissed, [k]: true } })),
    restore: () => set({ dismissed: {} }),
    check: (id, v) => set((x) => ({ checks: { ...x.checks, [id]: v } })),
    rate: (part, v) => set((x) => ({ ratings: { ...x.ratings, [part]: v } })),
  }
  return (
    <Card className="ai-card" title={<><Sparkles size={18} />4. AI inspection assistant</>} sub="Optional. Describe the vehicle, then let the AI point out what to look at next.">
      <Field label="Describe the vehicle’s condition" hint="Write what you see, hear or smell. The AI also reads the notes and photos above."><textarea ref={box} rows="4" value={f.description} onChange={(e) => set({ description: e.target.value })} placeholder="Engine condition is poor. Oil leakage near the sump. Unusual noise when idling." /></Field>
      <div className="ai-quick" aria-label="Quick phrases">{QUICK.map((q) => <button type="button" key={q} disabled={f.description.includes(q)} onClick={() => append(`${q}.`)}><Plus size={13} />{q}</button>)}</div>
      {stale && !running && <p className="callout warn">You changed the notes or photos after the last analysis. Run it again to update the results.</p>}
      <div className="row end">{!can && <small>Add a photo or a description first.</small>}<Btn kind={f.ai && !stale ? 'ghost' : 'accent'} icon={f.ai ? RotateCcw : ScanSearch} disabled={!can || running} onClick={() => setStep(0)}>{f.ai ? 'Analyse again' : 'Analyse with AI'}</Btn></div>
      {running && <ul className="steps" role="status">{STEPS.map((x, i) => <li key={x} className={i < step ? 'done' : i === step ? 'now' : ''}>{i < step ? <Check size={17} /> : <Loader2 size={17} className={i === step ? 'spin' : ''} />}{x}</li>)}</ul>}
      <div ref={out}>{f.ai && !running && <Findings form={f} on={on} stamp={stamp} />}</div>
    </Card>
  )
}

/** Shown to the valuation team and the credit officer beside the three scenarios. */
export function ValueInsight({ app }) {
  if (!app.inspection.form.ai) return null
  const x = valueInsight(app), v = app.valuation.result, drop = x.value - x.aiValue
  return (
    <Card title={<><Sparkles size={18} />AI insights from the inspection</>} sub={`${x.risks.length} possible ${x.risks.length === 1 ? 'issue' : 'issues'}, ${x.high} high risk. ${x.done} of ${x.checks.length} checks done.`}>
      <div className="ai-val three"><div><small>Value with the officer’s ratings</small><strong>{inr(x.value)}</strong></div><div className={drop ? 'low' : ''}><small>Value if the AI’s ratings are used</small><strong>{inr(x.aiValue)}</strong>{drop > 0 && <small>{inr(drop)} lower</small>}</div><div><small>Likely repair cost</small><strong>{x.repair[1] ? range(x.repair) : 'None found'}</strong></div></div>
      {drop > 0 ? <>
        <p className="callout warn">The vehicle may be valued too high. {x.gaps.map((g) => `${g.label}: the officer rated it ${g.officer}, the findings point to ${g.ai}`).join('. ')}.</p>
        <div className="scroll ai-tbl"><table className="tbl"><thead><tr><th>Scenario</th><th className="num">Loan amount</th><th className="num">Share of value now</th><th className="num">Share of the lower value</th></tr></thead><tbody>{v.scenarios.map((s) => <tr key={s.key}><td><b>{s.name}</b></td><td className="num">{inr(s.amount)}</td><td className="num">{Math.round((s.amount / x.value) * 100)}%</td><td className="num">{Math.round((s.amount / x.aiValue) * 100)}%</td></tr>)}</tbody></table></div></>
        : <p className="callout">{x.risks.length ? 'The officer’s ratings already reflect these findings.' : 'The AI found no problems in the photos and notes.'}</p>}
      {x.risks.length > 0 && <ul className="list ai-list">{x.risks.slice(0, 5).map((r) => <li key={r.key}><em className={`tag ${TONE[r.level]}`}>{r.level}</em><b>{r.title}</b> <small>{STATUS[r.status]}</small></li>)}</ul>}
      <p className="note">These insights do not change the scenarios. The repair cost is not deducted from the value.</p>
    </Card>
  )
}
export const InsightNote = ({ app }) => {
  if (!app.inspection.form.ai) return null
  const x = valueInsight(app)
  if (!x.high && x.aiValue === x.value) return null
  return <p className="callout warn">Inspection AI: {x.high} high-risk {x.high === 1 ? 'issue' : 'issues'}, likely repairs {range(x.repair).toLowerCase()}.{x.aiValue < x.value && ` With the AI’s ratings the vehicle would be worth ${inr(x.aiValue)}.`} See the Valuation tab.</p>
}
