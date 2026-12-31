/* Dummy record of past loan decisions, used by the anomaly check. Always generated the same way. */
import { APPROVERS, CREDIT_OFFICERS } from './officers'

let seed = 20261
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const norm = (mean, sd) => mean + sd * (rnd() + rnd() + rnd() + rnd() - 2) * 1.73
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/** Risk factors that apply to one application. Used for past cases and for live ones. */
export const factorsOf = (p) => [
  p.fails > 0 && 'Failed document checks', p.score < 650 && 'Low bureau score', p.highRisk >= 2 && 'High-risk inspection findings',
  p.foir > 0.4 && 'High existing EMIs', p.accident === 'Major' && 'Major accident', p.ltv > 0.72 && 'High loan amount for the vehicle', p.age > 11 && 'Old vehicle',
].filter(Boolean)

const risk = (p) => p.fails * 0.9 + Math.max(0, (680 - p.score) / 45) + Math.max(0, p.highRisk - 1) * 0.65 + Math.max(0, p.foir - 0.38) * 9 + (p.accident === 'Major' ? 0.9 : 0) + (p.ltv > 0.72 ? 0.7 : 0) + (p.age > 11 ? 0.4 : 0)
// How much risk each officer has usually accepted, and how often they went to the upper limit.
const HABIT = { 'Priya Raman': [1.1, 0.04], 'Karthik Subramanian': [1.6, 0.12], 'Neha Kulkarni': [1.3, 0.06], 'Meenakshi Sundaram': [1.3, 0], 'Vikram Desai': [1.5, 0], 'Thomas Varghese': [1.7, 0] }

export const HISTORY = [...CREDIT_OFFICERS, ...APPROVERS].flatMap((officer, o) => Array.from({ length: 60 }, (_, i) => {
  const kind = i % 3 // clean, mixed and weak applications in equal numbers
  const worst = rnd() < HABIT[officer][1]
  const p = {
    officer, score: Math.round(clamp(norm([762, 712, 618][kind], 20), 560, 820)), foir: clamp(norm([0.13, 0.17, 0.25][kind], 0.07), 0, 0.65), age: Math.round(clamp(norm([6, 9, 12][kind], 2.5), 1, 18)),
    fails: kind === 2 ? 1 + Math.floor(rnd() * 5) : 0, highRisk: rnd() < [0.35, 0.4, 0.5][kind] ? 1 + Math.floor(rnd() * 6) : 0, accident: rnd() < 0.07 ? 'Major' : rnd() < 0.5 ? 'Minor' : 'None',
    ltv: clamp(worst ? norm(0.76, 0.015) : norm(0.62, 0.035), 0.45, 0.82), scenario: worst ? 'worst' : rnd() < 0.3 ? 'safe' : 'medium',
  }
  p.valueRatio = clamp(norm(1 - p.highRisk * 0.03 - (p.accident === 'Major' ? 0.13 : 0), 0.04), 0.5, 1.12)
  p.result = risk(p) > HABIT[officer][0] !== rnd() < 0.03 ? 'Rejected' : 'Approved'
  p.reason = p.result === 'Rejected' ? factorsOf(p)[0] || 'Income does not support the loan' : ''
  p.daysAgo = Math.round(40 + rnd() * 660)
  p.no = 3001 + o * 60 + i
  return p
}))
