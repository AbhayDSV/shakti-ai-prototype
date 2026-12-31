import { useEffect, useState } from 'react'
import { Download, Eye, FileText, Loader2 } from 'lucide-react'
import { downloadLetter, letterFile, makeLetter } from '../lib/letter'
import { Btn, Modal } from './ui'

const useLetter = (app) => {
  const [l, setL] = useState(null), key = `${app.id}-${app.deal.letter.at}`
  useEffect(() => { let on = true; makeLetter(app).then((x) => on && setL(x), () => on && setL({ failed: true })); return () => { on = false } }, [key]) // eslint-disable-line
  return l
}
const LetterView = ({ app, image, onClose }) => (
  <Modal wide title="Loan letter" onClose={onClose}><div className="letter-v"><img src={image} alt={`Loan sanction letter for ${app.customer.name}`} /><div className="row end"><Btn kind="primary" icon={Download} onClick={() => downloadLetter(app)}>Download PDF</Btn></div></div></Modal>
)

/** In the WhatsApp chat. */
export function LetterBubble({ app, onOpen, label }) {
  const l = useLetter(app)
  return (
    <div className="wa-letter">
      <button type="button" className="wa-letter-p" aria-label="Open the loan letter" disabled={!l?.image} onClick={() => onOpen(l.image)}>{l?.image ? <img src={l.image} alt="" /> : l?.failed ? <span>The letter could not be prepared.</span> : <Loader2 className="spin" size={22} />}</button>
      <div className="wa-doc-f"><FileText size={18} /><span><b>{letterFile(app)}</b><small>PDF, 1 page{l?.size ? `, ${l.size}` : ''}</small></span></div>
      <button type="button" className="wa-letter-d" disabled={!l?.image} onClick={() => downloadLetter(app)}><Download size={16} />{label}</button>
    </div>
  )
}
/** On the deal page, for staff. */
export function LetterLine({ app, children }) {
  const l = useLetter(app), [open, setOpen] = useState(false)
  return <div className="letter-l">{l?.image && <img src={l.image} alt="" />}<div>{children}<div className="row"><Btn icon={Eye} disabled={!l?.image} onClick={() => setOpen(true)}>View letter</Btn><Btn icon={Download} disabled={!l?.image} onClick={() => downloadLetter(app)}>Download PDF</Btn></div></div>{open && <LetterView app={app} image={l.image} onClose={() => setOpen(false)} />}</div>
}
export { LetterView }
