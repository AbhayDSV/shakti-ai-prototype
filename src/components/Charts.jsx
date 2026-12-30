import { useState } from 'react'

/** Horizontal bars, one hue: magnitude by category. */
export function HBars({ rows, format = (v) => v, onPick }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="hbars">{rows.map((r) => (
      <button type="button" key={r.label} title={`${r.label}: ${format(r.value)}${r.note ? `, ${r.note}` : ''}`} onClick={() => onPick?.(r)}>
        <span>{r.label}</span><div><i style={{ width: `${(r.value / max) * 100}%` }} /></div><b>{format(r.value)}</b>
      </button>
    ))}</div>
  )
}

/** Vertical columns with hover detail. The last column is direct-labelled. */
export function Columns({ rows, format, label }) {
  const [hot, setHot] = useState(null)
  const W = 520, H = 210, B = 26, L = 46, max = niceMax(Math.max(...rows.map((r) => r.value)))
  const slot = (W - L) / rows.length, w = Math.min(34, slot * 0.55), y = (v) => H - B - (v / max) * (H - B - 22)
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${rows.map((r) => `${r.label} ${format(r.value)}`).join(', ')}`}>
        {[0, 0.5, 1].map((t) => <g key={t}><line x1={L} x2={W} y1={y(max * t)} y2={y(max * t)} className="grid" /><text x={L - 8} y={y(max * t) + 4} textAnchor="end">{format(max * t)}</text></g>)}
        {rows.map((r, i) => {
          const x = L + slot * i + (slot - w) / 2, top = y(r.value), h = H - B - top
          return (
            <g key={r.label} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)}>
              <rect x={L + slot * i} y={0} width={slot} height={H} fill="transparent" />
              {h > 0 && <path d={`M${x},${H - B}V${top + 4}q0,-4 4,-4h${w - 8}q4,0 4,4V${H - B}z`} className={`col ${hot != null && hot !== i ? 'dim' : ''} ${r.soft ? 'soft' : ''}`} />}
              <text x={x + w / 2} y={H - 8} textAnchor="middle">{r.label}</text>
              {(hot === i || (hot == null && i === rows.length - 1)) && <text x={x + w / 2} y={top - 7} textAnchor="middle" className="val">{format(r.value)}</text>}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
const niceMax = (n) => { const p = 10 ** Math.floor(Math.log10(n || 1)); return [1, 2, 4, 5, 6, 8, 10].map((m) => m * p).find((m) => m >= n) }
