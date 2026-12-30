import icon from '../assets/sakthi-icon.png'

/** Loaded truck on a highway at dusk. Decorative. */
export default function HeroArt() {
  const wheel = (x) => <g key={x}><circle cx={x} cy="196" r="17" fill="#111" /><circle cx={x} cy="196" r="9" fill="#a5a1a3" /><circle cx={x} cy="196" r="3.5" fill="#111" /></g>
  return (
    <svg viewBox="0 0 520 240" className="hero-art" aria-hidden="true">
      <circle cx="404" cy="74" r="38" fill="#fb4513" opacity=".95" />
      <path d="M0 176c50-46 96-58 146-28s84 6 136-34 98-34 140 2 66 34 98 22v80H0z" fill="#4a4648" />
      <path d="M0 196c70-34 128-30 190-10s120 8 178-12 104-14 152 4v40H0z" fill="#3a3738" />
      <rect y="206" width="520" height="34" fill="#161516" /><path d="M10 226h500" stroke="#fb4513" strokeWidth="3" strokeDasharray="30 22" />
      <g>
        <path d="M112 92h212v92H112z" fill="#f4f2f1" /><path d="M112 92h212v14H112z" fill="#fb4513" />
        {[138, 164, 190, 216, 242, 268, 294].map((x) => <path key={x} d={`M${x} 112v66`} stroke="#d6d2d0" strokeWidth="3" />)}
        <image href={icon} x="190" y="116" width="58" height="58" />
        <path d="M332 184V112q0-8 8-8h42q7 0 10 6l18 36q4 7 4 14v24z" fill="#fb4513" />
        <path d="M352 114h27q4 0 6 4l14 28h-47z" fill="#2b2a2b" /><path d="M356 118h12l-10 24h-2z" fill="#9a9698" opacity=".6" />
        <path d="M342 152h14" stroke="#9c2705" strokeWidth="3" strokeLinecap="round" /><rect x="404" y="164" width="11" height="9" rx="2" fill="#fff6d2" />
        <path d="M415 166l58-9v26l-58-8z" fill="#fff6d2" opacity=".18" /><rect x="104" y="184" width="312" height="8" rx="2" fill="#111" />
        {[144, 186, 292, 376].map(wheel)}
      </g>
    </svg>
  )
}
