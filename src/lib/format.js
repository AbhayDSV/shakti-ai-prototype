export const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN')

export const inrShort = (n) => {
  if (n >= 1e7) return '₹' + (n / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' Cr'
  if (n >= 1e5) return '₹' + (n / 1e5).toFixed(2).replace(/\.?0+$/, '') + ' L'
  return inr(n)
}

export const fmtDate = (t) =>
  t ? new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '\u00a0') : '–'

export const fmtLongDate = (t) =>
  new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

export const fmtTime = (t) =>
  new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })

export const fmtDateTime = (t) => (t ? `${fmtDate(t)}, ${fmtTime(t)}` : '–')

export const fmtMobile = (m) => (m ? `+91 ${m.slice(0, 5)} ${m.slice(5)}` : '–')

export const ago = (t) => {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m} min ago`
  if (m < 1440) return `${Math.round(m / 60)} h ago`
  return `${Math.round(m / 1440)} d ago`
}

export const normaliseReg = (s) => {
  const m = s.toUpperCase().replace(/[^A-Z0-9]/g, '').match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{4})$/)
  return m ? [m[1], m[2].padStart(2, '0'), m[3], m[4]].filter(Boolean).join(' ') : null
}

/** Understands "8 lakh", "8,00,000", "8.5L", "8 लाख", "8 லட்சம்", "95 hazaar". */
export const parseMoney = (s) => {
  const t = s.toLowerCase().replace(/[,₹]/g, '')
  const m = t.match(/(\d+(?:\.\d+)?)/)
  if (!m) return null
  const n = parseFloat(m[1])
  const rest = t.slice(m.index + m[1].length)
  if (/^\s*(crore|cr\b|करोड़)/.test(rest)) return Math.round(n * 1e7)
  if (/^\s*(lakh|lac|l\b|लाख|லட்ச)/.test(rest)) return Math.round(n * 1e5)
  if (/^\s*(hazaa?r|thousand|k\b|हज़ार|हजार|ஆயிர)/.test(rest)) return Math.round(n * 1e3)
  return Math.round(n)
}
