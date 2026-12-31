import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, BadgeCheck, MoreVertical, Phone as Call, Paperclip, Mic, SendHorizontal, FileText, Check, CheckCheck, Upload, ShieldCheck, Smartphone, Building2, CreditCard, Play, Loader2, CheckCircle2, X } from 'lucide-react'
import { actions, useStore } from '../store'
import { DOCS, docName } from '../lib/engine'
import { suggestions } from '../lib/bot'
import { OPENERS, LANG_NAME, LETTER_BTN } from '../lib/i18n'
import { fmtTime, fmtDate, inr } from '../lib/format'
import { Modal, useNow } from './ui'
import { Logo } from './art'
import DocPreview from './DocPreview'
import { LetterBubble, LetterView } from './Letter'

const rich = (s) => s.split(/(\*[^*\n]+\*)/).map((p, i) => (/^\*.+\*$/.test(p) ? <b key={i}>{p.slice(1, -1)}</b> : p))

const shrink = (file) => new Promise((res) => {
  if (!file.type.startsWith('image/')) return res(null)
  const img = new Image(), url = URL.createObjectURL(file)
  img.onload = () => { const k = Math.min(1, 700 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.7)) }
  img.onerror = () => { URL.revokeObjectURL(url); res(null) }
  img.src = url
})
export const readFile = async (f) => ({ name: f.name, size: f.size > 1e6 ? `${(f.size / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`, image: await shrink(f) })

function DocBubble({ m, onOpen }) {
  const now = useNow(120, Date.now() - m.uploadedAt < 1900)
  const pct = Math.min(100, Math.round(((now - m.uploadedAt) / 1600) * 100))
  return (
    <button type="button" className="wa-doc" onClick={() => pct >= 100 && onOpen(m)}>
      <div className="wa-doc-p"><DocPreview k={m.doc.key} data={m.data} image={m.doc.image} mini />{pct < 100 && <div className="wa-up"><Loader2 className="spin" size={22} />{pct}%</div>}</div>
      <div className="wa-doc-f"><FileText size={18} /><span><b>{m.doc.file}</b><small>{pct < 100 ? `Uploading, ${pct}%` : m.doc.size}</small></span></div>
      {pct < 100 && <i className="wa-bar" style={{ width: `${pct}%` }} />}
    </button>
  )
}

const METHODS = [['UPI', 'Any UPI app', Smartphone], ['Debit card', 'Visa, Mastercard, RuPay', CreditCard], ['Net banking', 'All major banks', Building2]]
function PaySheet({ m, tid, onClose }) {
  const [mode, setMode] = useState('UPI'), [stage, setStage] = useState('pick')
  useEffect(() => {
    if (stage === 'busy') { const t = setTimeout(() => { actions.pay(tid, mode, m.id); setStage('done') }, 1900); return () => clearTimeout(t) }
    if (stage === 'done') { const t = setTimeout(onClose, 1700); return () => clearTimeout(t) }
  }, [stage]) // eslint-disable-line
  return (
    <div className="pay">
      <header><button type="button" onClick={onClose} aria-label="Close payment"><X size={18} /></button><Logo size={24} /><span><b>Sakthi Finance</b><small>EMI payment, demo only</small></span></header>
      {stage === 'pick' && <><div className="pay-amt"><small>Amount to pay</small><strong>{inr(m.amount)}</strong><span>{m.dealId}, due {fmtDate(m.due)}</span></div>
        <div className="pay-m">{METHODS.map(([k, s, I]) => <label key={k} className={mode === k ? 'on' : ''}><input type="radio" name="pm" checked={mode === k} onChange={() => setMode(k)} /><I size={20} /><span><b>{k}</b><small>{s}</small></span></label>)}</div>
        <button type="button" className="pay-go" onClick={() => setStage('busy')}>Pay {inr(m.amount)}</button><p><ShieldCheck size={14} />Simulated. No money moves.</p></>}
      {stage === 'busy' && <div className="pay-s"><Loader2 className="spin" size={44} /><b>Processing payment</b><small>Do not close this screen</small></div>}
      {stage === 'done' && <div className="pay-s ok"><CheckCircle2 size={56} /><b>Payment successful</b><small>{inr(m.amount)} by {mode}</small></div>}
    </div>
  )
}

export default function Phone({ threadId, compact }) {
  const s = useStore()
  const t = s.threads.find((x) => x.id === threadId) || s.threads[0]
  const [text, setText] = useState(''), [sheet, setSheet] = useState(null), [view, setView] = useState(null), [letter, setLetter] = useState(null), [pay, setPay] = useState(null)
  const body = useRef(null), fileRef = useRef(null), pickKey = useRef(null)
  const app = s.apps.find((a) => a.id === t.appId)
  const typing = t.queue.length > 0
  const shown = useRef(null)
  useEffect(() => {
    // Jump straight to the latest message when a chat opens, then scroll smoothly as it grows.
    const el = body.current
    el.scrollTo({ top: el.scrollHeight, behavior: shown.current === t.id ? 'smooth' : 'instant' })
    shown.current = t.id
  }, [t.messages.length, typing, t.id])
  useEffect(() => { setSheet(null); setPay(null); setLetter(null); setText('') }, [t.id])

  const send = (v = text) => { if (!v.trim()) return; actions.sendText(t.id, v.trim()); setText('') }
  const canUpload = t.bot.mode === 'docs' || t.bot.mode === 'review' || (t.bot.mode === 'idle' && app)
  const have = t.bot.mode === 'docs' || t.bot.mode === 'review' ? t.bot.draft.docs : app?.docs || {}
  const sample = (k) => { setSheet(null); actions.upload(t.id, k) }
  const own = (k) => { pickKey.current = k; fileRef.current.click() }
  const chips = typing ? [] : suggestions(t)
  const lastAsk = !typing && t.bot.mode === 'docs' ? t.bot.doc : null
  let day = ''

  return (
    <div className={`phone ${compact ? 'compact' : ''}`}>
      <div className="wa">
        <div className="wa-status"><span>{fmtTime(Date.now())}</span><span>5G ▮▮▮ 86%</span></div>
        <header className="wa-h">
          <ArrowLeft size={20} /><div className="wa-av"><Logo size={36} /></div>
          <div><b>Sakthi Finance AI Assistant <BadgeCheck size={15} /></b><small>{typing ? 'typing…' : 'Official business account'}</small></div>
          <Call size={18} /><MoreVertical size={18} />
        </header>
        <div className="wa-b" ref={body} aria-live="polite">
          <p className="wa-note">Messages in this demo are simulated. Sakthi Finance never asks for your OTP or PIN.</p>
          {t.messages.map((m) => {
            const d = fmtDate(m.at), sep = d !== day; day = d
            return (
              <div key={m.id}>
                {sep && <div className="wa-day">{d === fmtDate(Date.now()) ? 'Today' : d}</div>}
                <div className={`wa-m ${m.from} ${Date.now() - m.at < 1200 ? 'new' : ''}`}>
                  <div className="wa-bub">
                    {m.type === 'letter' && app?.deal?.letter && <LetterBubble app={app} onOpen={setLetter} label={LETTER_BTN[t.lang]} />}
                    {m.type === 'doc' && <DocBubble m={m} onOpen={setView} />}
                    {m.voice && <div className="wa-voice"><Play size={18} fill="currentColor" /><i>{Array.from({ length: 26 }, (_, i) => <u key={i} style={{ height: 4 + ((i * 7) % 13) }} />)}</i><small>0:0{m.voice}</small></div>}
                    {m.text && <p>{m.voice && <small className="wa-tr">Transcribed by AI</small>}{rich(m.text)}</p>}
                    {m.type === 'paylink' && <button type="button" className="wa-link" disabled={m.paid || app?.deal?.nextDue !== m.due} onClick={() => setPay(m)}><span><b>Pay {inr(m.amount)}</b><small>pay.sakthifinance.example/{m.dealId}</small></span>{m.paid ? 'Paid' : 'Open'}</button>}
                    <time>{fmtTime(m.at)}{m.from === 'customer' && (Date.now() - m.at < 700 ? <Check size={14} /> : <CheckCheck size={14} className="read" />)}</time>
                  </div>
                  {m.buttons && <div className="wa-btns">{m.buttons.map((b) => <button type="button" key={b.id} disabled={!!m.answered} className={m.answered === b.id ? 'picked' : ''} onClick={() => actions.press(t.id, m.id, b.id)}>{b.label}</button>)}</div>}
                </div>
              </div>
            )
          })}
          {typing && <div className="wa-m bot"><div className="wa-bub wa-typing" aria-label="Assistant is typing"><i /><i /><i /></div></div>}
          {lastAsk && <div className="wa-quick"><button type="button" onClick={() => sample(lastAsk)}><FileText size={15} />Send sample {docName(lastAsk).replace(/ \(.*/, '')}</button><button type="button" onClick={() => own(lastAsk)}><Upload size={15} />Choose a file</button></div>}
        </div>
        {chips.length > 0 && <div className="wa-chips" aria-label="Suggested replies for the demo">{chips.map((c) => <button type="button" key={c} onClick={() => send(c)}>{c}</button>)}</div>}
        {sheet === 'attach' && <div className="wa-sheet"><b>Send a document</b>{canUpload ? DOCS.map((x) => <div key={x.key}><span>{x.name}{have[x.key] && <Check size={14} />}</span><button type="button" disabled={!!have[x.key]} onClick={() => sample(x.key)}>Sample</button><button type="button" disabled={!!have[x.key]} onClick={() => { setSheet(null); own(x.key) }}>File</button></div>) : <p>Documents can be sent once the assistant asks for them.</p>}</div>}
        {sheet === 'mic' && <div className="wa-sheet"><b>Send a voice note</b>{OPENERS.map((o, i) => <button type="button" className="wa-vn" key={o.lang} onClick={() => { setSheet(null); actions.sendText(t.id, o.text, { voice: 3 + (i % 3) }) }}><Mic size={16} /><span>{LANG_NAME[o.lang]}<small>{o.text}</small></span></button>)}</div>}
        <form className="wa-i" onSubmit={(e) => { e.preventDefault(); send() }}>
          <div><input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message" aria-label="Type a message" /><button type="button" aria-label="Attach a document" onClick={() => setSheet(sheet === 'attach' ? null : 'attach')}><Paperclip size={19} /></button></div>
          {text.trim() ? <button className="wa-send" aria-label="Send"><SendHorizontal size={19} /></button> : <button type="button" className="wa-send" aria-label="Send a voice note" onClick={() => setSheet(sheet === 'mic' ? null : 'mic')}><Mic size={19} /></button>}
        </form>
        <input ref={fileRef} type="file" accept="image/*,.pdf" hidden onChange={async (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) actions.upload(t.id, pickKey.current, await readFile(f)) }} />
        {pay && <PaySheet m={pay} tid={t.id} onClose={() => setPay(null)} />}
      </div>
      {letter && app?.deal?.letter && <LetterView app={app} image={letter} onClose={() => setLetter(null)} />}
      {view && <Modal title={docName(view.doc.key)} onClose={() => setView(null)}><DocPreview k={view.doc.key} data={view.data} image={view.doc.image} /></Modal>}
    </div>
  )
}
