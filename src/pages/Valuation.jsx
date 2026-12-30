import { useEffect } from 'react'
import { Calculator, Check, Circle, Loader2 } from 'lucide-react'
import { actions, useStore, VALUATION_MS } from '../store'
import { Btn, Card, Empty, PageHead, useNow } from '../components/ui'
import { CaseHead, ValuationView } from '../components/caseParts'
import { Queue } from './Verification'
import { inrShort } from '../lib/format'
import { go } from '../router'

const STEPS = ['Estimating market value from model and age', 'Adjusting for engine and physical condition', 'Adjusting for kilometres and accident history', 'Checking credit profile and existing EMIs', 'Building three loan scenarios']
function Running({ app }) {
  const now = useNow(150), p = (now - app.valuation.startedAt) / VALUATION_MS, n = Math.floor(p * STEPS.length)
  return <Card title="AI valuation is running" sub="Uses the inspection report, documents and customer profile"><div className="progress"><i style={{ width: `${Math.min(100, p * 100)}%` }} /></div><ul className="steps">{STEPS.map((x, i) => <li key={x} className={i < n ? 'done' : i === n ? 'now' : ''}>{i < n ? <Check size={17} /> : i === n ? <Loader2 size={17} className="spin" /> : <Circle size={17} />}{x}</li>)}</ul></Card>
}
export default function Valuation({ id }) {
  const s = useStore(), list = s.apps.filter((a) => a.valuation)
  const app = list.find((a) => a.id === id) || list.find((a) => a.id === s.focusId) || list[0]
  useEffect(() => { if (id) actions.focus(id) }, [id])
  return (
    <>
      <PageHead title="AI Loan Valuation" sub="Vehicle value and three loan scenarios, based on dummy parameters" />
      <div className="split">
        <Queue apps={list} current={app?.id} to="/valuation" empty="No valuations yet." meta={(a) => <b className="tnum">{a.valuation.result ? inrShort(a.valuation.result.value) : 'Running'}</b>} />
        {app ? <div className="stack"><CaseHead app={app} />
          {app.status === 'Final Decision Pending' && <div className="actionbar"><span><b>Sent to {app.creditOfficer}</b> for the final decision.</span><Btn kind="primary" onClick={() => go(`/credit/${app.id}`)}>Open final decision</Btn></div>}
          {app.valuation.result ? <ValuationView app={app} /> : <Running app={app} />}</div>
          : <Card><Empty icon={Calculator} title="No valuations yet">A valuation starts when an inspection report is submitted.</Empty></Card>}
      </div>
    </>
  )
}
