/* Line-art stand-ins for real photographs and scans. */
export function TruckPhoto({ view = 'side', stamp }) {
  return (
    <svg viewBox="0 0 240 160" className="photo" role="img" aria-label={`Sample vehicle photo, ${view} view`}>
      <rect width="240" height="160" fill="#cfdbe6" /><rect y="112" width="240" height="48" fill="#8d8a83" /><rect y="104" width="240" height="10" fill="#a9b39a" />
      {view === 'side' && <g>
        <rect x="26" y="48" width="126" height="58" fill="#b8472f" /><g stroke="#8f3422" strokeWidth="2">{[44, 62, 80, 98, 116, 134].map((x) => <line key={x} x1={x} x2={x} y1="48" y2="106" />)}</g>
        <path d="M156 106V58h34l16 24v24z" fill="#e9a922" /><path d="M164 64h22l11 18h-33z" fill="#2f4456" /><rect x="22" y="104" width="186" height="7" fill="#2b2f36" />
        {[50, 76, 126, 184].map((x) => <g key={x}><circle cx={x} cy="116" r="12" fill="#20242a" /><circle cx={x} cy="116" r="5" fill="#9aa3ad" /></g>)}</g>}
      {view === 'front' && <g>
        <rect x="70" y="30" width="100" height="84" rx="5" fill="#e9a922" /><rect x="80" y="42" width="80" height="30" fill="#2f4456" /><rect x="88" y="80" width="64" height="14" fill="#6d5515" />
        <circle cx="82" cy="100" r="6" fill="#fff6d6" /><circle cx="158" cy="100" r="6" fill="#fff6d6" /><rect x="66" y="108" width="108" height="10" fill="#2b2f36" /><rect x="98" y="99" width="44" height="9" fill="#ffd21f" stroke="#222" />
        <rect x="72" y="118" width="18" height="16" fill="#20242a" /><rect x="150" y="118" width="18" height="16" fill="#20242a" /></g>}
      {view === 'engine' && <g><rect width="240" height="160" fill="#33383f" /><rect x="54" y="52" width="128" height="70" rx="4" fill="#77808a" />{[66, 88, 110, 132, 154].map((x) => <rect key={x} x={x} y="38" width="15" height="22" fill="#a8b0b8" />)}<circle cx="72" cy="104" r="17" fill="#22262b" /><circle cx="130" cy="98" r="11" fill="#22262b" /><path d="M72 87L130 87M72 121L130 109" stroke="#111" strokeWidth="4" /><path d="M182 70h30v40" fill="none" stroke="#b8472f" strokeWidth="8" /></g>}
      {view === 'odometer' && <g><rect width="240" height="160" fill="#1b2026" /><circle cx="120" cy="82" r="60" fill="#0e1216" stroke="#5c6671" strokeWidth="4" />{Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.8 + i * 0.14); return <line key={i} x1={120 + 48 * Math.cos(a)} y1={82 + 48 * Math.sin(a)} x2={120 + 55 * Math.cos(a)} y2={82 + 55 * Math.sin(a)} stroke="#e7ecf1" strokeWidth="2" /> })}<line x1="120" y1="82" x2="86" y2="98" stroke="#e5532d" strokeWidth="3" /><rect x="88" y="104" width="64" height="16" fill="#d9e4d2" /><text x="120" y="116" fontSize="12" textAnchor="middle" fontFamily="monospace" fill="#111">6 4 2 1 0 0</text></g>}
      {stamp && <><rect y="144" width="240" height="16" fill="#000" opacity=".55" /><text x="8" y="155" fontSize="9" fill="#fff">{stamp}</text></>}
    </svg>
  )
}

export const Logo = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="#f5b81c" /><path d="M21 7h-7.5L8.5 16.5h6L12 25 23.5 13.5H17z" fill="#10264f" /></svg>
)
