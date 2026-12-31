/* The loan letter: drawn on a canvas, so the preview and the PDF are always the same page and
   names in any script print correctly. Marked as a demo so it cannot pass as a real sanction. */
import logoUrl from '../assets/sakthi-logo.png'
import { roundOf } from './approval'
import { addMonths, firstDueDate, periodsOf } from './engine'
import { fmtLongDate, inr } from './format'

const W = 1240, H = 1754, SCALE = 1.5, L = 96, R = W - 96
const FONT = "'Public Sans Variable','Noto Sans Tamil','Noto Sans Devanagari',system-ui,sans-serif"

export const firstDueFor = (offer) => (offer.frequency === 'Quarterly' ? addMonths(firstDueDate(), 2) : firstDueDate())
export const letterFile = (app) => `Sakthi_Finance_Loan_Letter_${app.deal.id}.pdf`

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
/** 690000 → "Six Lakh Ninety Thousand" */
export const inWords = (n) => {
  if (n >= 1e7) return `${inWords(Math.floor(n / 1e7))} Crore ${inWords(n % 1e7)}`.trim()
  if (n >= 1e5) return `${inWords(Math.floor(n / 1e5))} Lakh ${inWords(n % 1e5)}`.trim()
  if (n >= 1000) return `${inWords(Math.floor(n / 1000))} Thousand ${inWords(n % 1000)}`.trim()
  if (n >= 100) return `${ONES[Math.floor(n / 100)]} Hundred ${inWords(n % 100)}`.trim()
  return n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim()
}

const loadImage = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })

async function draw(app) {
  const o = app.offer, d = app.deal, v = app.extracted.rc, total = periodsOf(o.tenure, o.frequency), quarterly = o.frequency === 'Quarterly'
  const logo = await loadImage(logoUrl)
  await Promise.all([400, 600, 700].map((w) => document.fonts.load(`${w} 20px 'Public Sans Variable'`))).catch(() => {})
  const c = document.createElement('canvas'); c.width = W * SCALE; c.height = H * SCALE
  const x = c.getContext('2d'); x.scale(SCALE, SCALE); x.imageSmoothingQuality = 'high'; x.textBaseline = 'alphabetic'
  const font = (size, weight = 400, color = '#252525') => { x.font = `${weight} ${size}px ${FONT}`; x.fillStyle = color }
  const text = (s, px, y, align = 'left') => { x.textAlign = align; x.fillText(s, px, y); x.textAlign = 'left' }
  const para = (s, px, y, width, line) => { let row = ''; s.split(' ').forEach((w) => { if (row && x.measureText(`${row} ${w}`).width > width) { x.fillText(row, px, y); y += line; row = w } else row = row ? `${row} ${w}` : w }); x.fillText(row, px, y); return y + line }

  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H)
  x.fillStyle = '#262425'; x.fillRect(0, 0, W, 158); x.fillStyle = '#fb4513'; x.fillRect(0, 158, W, 7)
  x.drawImage(logo, L, 40, 360, 360 * (logo.height / logo.width))
  font(27, 700, '#fff'); text('Loan Sanction Letter', R, 78, 'right'); font(19, 400, '#d9d5d6'); text('Commercial vehicle loan', R, 110, 'right')

  let y = 218
  font(20, 600); text(`Letter no. ${d.letter.no}`, L, y); text(fmtLongDate(d.letter.at), R, y, 'right')
  y += 48; font(20, 400, '#545154'); text('To', L, y); y += 31; font(23, 700); text(app.customer.name, L, y); y += 30
  font(20, 400, '#545154'); text(app.customer.city, L, y); text(`Application ${app.id}, deal ${d.id}`, R, y, 'right')
  y += 50; font(21, 700); text(`Subject: Loan of ${inr(o.amount)} for vehicle ${app.vehicle.regNo}`, L, y)
  y += 44; font(20); text(`Dear ${app.customer.name},`, L, y); y += 36
  y = para('We are pleased to tell you that your loan is approved. Your documents have been checked and cleared, and the loan is ready to be released on the terms below.', L, y, R - L, 31) + 14

  const rows = [
    ['Loan amount', `${inr(o.amount)} (Rupees ${inWords(o.amount)} Only)`], ['Interest rate', `${o.rate}% a year`], ['Loan period', `${o.tenure} months`],
    [quarterly ? 'Quarterly instalment' : 'Monthly EMI', `${inr(o.emi)}, ${total} instalments`], ['First instalment due', fmtLongDate(d.letter.firstDue)], ['Processing fee', inr(o.fee)],
    ['Total interest', inr(o.emi * total - o.amount)], ['Total to repay', inr(o.emi * total)], ['Vehicle', `${v.model}, ${v.year}, ${app.vehicle.regNo}`], ['Chassis number', v.chassis], ['Security', 'Hypothecation of the vehicle to Sakthi Finance'],
  ]
  rows.forEach(([k, val], i) => {
    x.fillStyle = i % 2 ? '#fff' : '#faf5f2'; x.fillRect(L, y, R - L, 43)
    font(19, 400, '#545154'); text(k, L + 18, y + 28); font(19, 650); text(val, L + 300, y + 28); y += 43
  })
  x.strokeStyle = '#e0d9d6'; x.strokeRect(L, y - 43 * rows.length, R - L, 43 * rows.length)

  y += 48; font(21, 700); text('Terms', L, y); y += 34
  ;['Please pay each instalment on or before its due date. Late payment can lead to extra charges, as set out in the loan agreement.', 'Keep the vehicle insured until the loan is repaid, with Sakthi Finance named in the policy.', 'Do not sell or transfer the vehicle before the loan is closed and the hypothecation is removed from the RC.', 'This letter should be read with your signed loan agreement. If the two differ, the agreement applies.']
    .forEach((t, i) => { font(18.5, 400, '#3a383a'); text(`${i + 1}.`, L, y); y = para(t, L + 30, y, R - L - 30, 27) + 7 })

  const by = roundOf(app).filter((e) => e.action === 'Approved').at(-1)
  y += 40; font(20); text('For Sakthi Finance Limited', L, y)
  if (by) { y += 40; font(22, 700); text(by.officer, L, y); y += 27; font(18, 400, '#545154'); text(by.role, L, y); y += 26; text(`Approved electronically on ${fmtLongDate(by.at)}. Reference ${by.auth.ref}`, L, y) }
  x.fillStyle = '#e0d9d6'; x.fillRect(L, H - 88, R - L, 1.5)
  font(17, 600, '#a3123f'); text('Prototype document with dummy data. This is not a valid loan sanction.', W / 2, H - 52, 'center')
  // Last, so it stays visible over the table.
  x.save(); x.translate(W / 2, H / 2 + 60); x.rotate(-0.6); font(230, 700, '#2525250d'); text('DEMO', 0, 80, 'center'); x.restore()
  return c
}

/** A one-page A4 PDF that holds the page as a JPEG. */
function pdfOf(jpeg, w, h) {
  const enc = new TextEncoder(), parts = [], at = []
  let size = 0
  const put = (p) => { const b = typeof p === 'string' ? enc.encode(p) : p; parts.push(b); size += b.length }
  const obj = (n, head, stream) => { at[n] = size; put(`${n} 0 obj\n${head}\n`); if (stream) { put('stream\n'); put(stream); put('\nendstream\n') } put('endobj\n') }
  const page = enc.encode('q 595.28 0 0 841.89 0 0 cm /P Do Q')
  put('%PDF-1.4\n')
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /P 4 0 R >> >> /Contents 5 0 R >>')
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg)
  obj(5, `<< /Length ${page.length} >>`, page)
  obj(6, '<< /Title (Loan Sanction Letter) /Creator (Sakthi Finance prototype) >>')
  const xref = size
  put(`xref\n0 7\n0000000000 65535 f \n${[1, 2, 3, 4, 5, 6].map((n) => `${String(at[n]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  return new Blob(parts, { type: 'application/pdf' })
}

const made = new Map()
/** { image, pdf, size } for the customer's letter. Drawn once and then reused. */
export function makeLetter(app) {
  const key = `${app.id}-${app.deal.letter.at}`
  if (!made.has(key)) made.set(key, (async () => {
    const c = await draw(app), blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.92))
    const pdf = pdfOf(new Uint8Array(await blob.arrayBuffer()), c.width, c.height)
    return { image: URL.createObjectURL(blob), pdf: URL.createObjectURL(pdf), size: `${Math.round(pdf.size / 1024)} KB` }
  })().catch((e) => { made.delete(key); throw e }))
  return made.get(key)
}
export async function downloadLetter(app) {
  const { pdf } = await makeLetter(app), a = document.createElement('a')
  a.href = pdf; a.download = letterFile(app); document.body.append(a); a.click(); a.remove()
}
