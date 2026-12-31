import { Fragment } from 'react'
import { Check, ExternalLink, FastForward, MessageCirclePlus } from 'lucide-react'
import { actions, useStore } from '../store'
import Phone from '../components/Phone'
import { Btn, Card, PageHead, Plate, Status } from '../components/ui'
import { STEPS, STEP_LABEL } from '../lib/bot'
import { DOCS } from '../lib/engine'
import { LANG_NAME } from '../lib/i18n'
import { ago, inr } from '../lib/format'
import { go } from '../router'

const INTENT = { apply: 'Wants a loan', agree: 'Gives consent', disagree: 'Refuses consent', status: 'Asks for status', emi: 'Asks about EMI', documents: 'Asks for documents', eligibility: 'Asks about eligibility', rates: 'Asks about interest', support: 'Wants a person', greet: 'Greeting', create: 'Submits application', accept: 'Accepts offer', reject: 'Rejects offer', pay: 'Wants to pay EMI', due: 'Asks for due date', details: 'Asks for loan details' }
const show = (k, v) => (v == null ? null : ['amount', 'income', 'emi'].includes(k) ? inr(v) : k === 'kms' ? v.toLocaleString('en-IN') : k === 'regNo' ? <Plate no={v} /> : v)
export const SCENARIOS = [['mismatch', 'Small mismatches', 'PAN and Aadhaar names differ, and the RC shows a newer year'], ['clean', 'Clean documents', 'Everything matches'], ['risk', 'High risk', 'Another owner, an existing loan and expired papers']]

export default function WhatsApp() {
  const s = useStore(), t = s.threads.find((x) => x.id === s.threadId) || s.threads[0]
  const app = s.apps.find((a) => a.id === t.appId), b = t.bot, live = ['collect', 'consent', 'docs', 'review'].includes(b.mode)
  const draft = b.draft, last = t.trace
  const pick = (id) => { actions.selectThread(id); const th = s.threads.find((x) => x.id === id); if (th.appId) actions.focus(th.appId) }
  return (
    <>
      <PageHead title="WhatsApp AI Assistant" sub="The customer’s phone on the left, and what the AI understands on the right">
        <Btn icon={ExternalLink} onClick={() => window.open('#/customer', '_blank')}>Open phone in a new window</Btn>
        <Btn kind="primary" icon={MessageCirclePlus} onClick={() => actions.newEnquiry()}>New enquiry</Btn>
      </PageHead>
      <div className="wa-page">
        <Card title="Conversations" flush className="convos"><ul className="rows">{[...s.threads].sort((x, y) => y.updatedAt - x.updatedAt).map((x) => { const m = x.messages.at(-1); return <li key={x.id}><button type="button" className={x.id === t.id ? 'on' : ''} onClick={() => pick(x.id)}><span className="ava">{(x.name || 'N').slice(0, 1)}</span><span><b>{x.name || 'New customer'}</b><small>{m ? (m.text || m.doc?.file || '').replace(/\*/g, '').split('\n')[0] : 'No messages yet'}</small></span><time>{m ? ago(m.at) : ''}</time></button></li> })}</ul></Card>
        <Phone threadId={t.id} />
        <div className="stack">
          <Card title="What the AI understands">
            <dl className="kv" style={{ '--cols': 2 }}>
              <div><dt>Language detected</dt><dd>{t.messages.length ? LANG_NAME[t.lang] : 'Waiting for a message'}</dd></div>
              <div><dt>Customer’s intent</dt><dd>{last ? INTENT[last.intent] || (live ? 'Answers a question' : 'Not clear yet') : '–'}</dd></div>
            </dl>
            {live && <ul className="capture">
              {STEPS.map((k) => { const now = b.step === k && b.mode === 'collect'; return <Fragment key={k}><li className={draft[k] != null ? 'got' : now ? 'now' : ''}><span>{STEP_LABEL[k]}</span><b>{show(k, draft[k]) || (now ? 'Asking now' : '')}</b></li>
                {k === 'mobile' && <li className={draft.consent ? 'got' : b.mode === 'consent' ? 'now' : ''}><span>Consent</span><b>{draft.consent ? 'Given' : b.mode === 'consent' ? 'Asking now' : ''}</b></li>}</Fragment> })}
              {DOCS.map((d) => <li key={d.key} className={draft.docs[d.key] ? 'got' : b.doc === d.key ? 'now' : ''}><span>{d.name}</span><b>{draft.docs[d.key] ? <Check size={16} /> : b.doc === d.key ? 'Asking now' : b.skipped.includes(d.key) ? 'Will send later' : ''}</b></li>)}
            </ul>}
            {!live && app && <div className="linked"><p>This chat is linked to a lead.</p><div className="row"><b>{app.id}</b><Status s={app.status} /></div><Btn onClick={() => go(`/leads/${app.id}`)}>Open lead</Btn></div>}
          </Card>
          <Card title="Presenter controls" sub="Not visible to customers">
            <fieldset className="opts"><legend>Documents the customer will send</legend>{SCENARIOS.map(([k, l, n]) => <label key={k} className={s.scenario === k ? 'on' : ''}><input type="radio" name="sc" checked={s.scenario === k} onChange={() => actions.setScenario(k)} /><span><b>{l}</b><small>{n}</small></span></label>)}</fieldset>
            <Btn icon={FastForward} onClick={() => actions.autoFill(t.id)} disabled={b.mode === 'review' || !!t.appId}>Fill in the rest of the enquiry</Btn>
          </Card>
        </div>
      </div>
    </>
  )
}
