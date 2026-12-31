/* Approval levels and the audit trail. */
import { APPROVERS, officerOf } from '../data/officers'
import { checkDecision } from './anomaly'
import { inrShort } from './format'

export const THIRD_LEVEL_FROM = 1000000
/** How long the AI check runs on screen after a case is passed on. */
export const CHECK_MS = 8000
/** The decision being checked right now. Its result stays hidden until the check ends. */
export const checkingOf = (app) => (app.approval?.checkAt ? app.audit.at(-1) : null)
/** Everything signed since the credit officer's latest recommendation. */
export const roundOf = (app) => { const l = app.audit || [], i = l.findLastIndex((e) => e.action === 'Recommended'); return i < 0 ? [] : l.slice(i) }
export const approverOf = (app) => (app.status === 'Approval Pending' ? APPROVERS[app.approval.level - 1] : null)
/** The officer just before the current approver. A case that is sent back goes to them. */
export const previousOf = (app) => (app.approval?.level > 1 ? APPROVERS[app.approval.level - 2] : app.creditOfficer)
/** Where each officer stands in this round. Sending a case back reopens the earlier decision. */
export const standingOf = (app) => {
  const order = [app.creditOfficer, ...APPROVERS], done = {}, sent = {}
  roundOf(app).forEach((e) => {
    if (e.action !== 'Sent back') { done[e.officer] = e; delete sent[e.officer]; return }
    order.slice(order.indexOf(e.to)).forEach((n) => { delete done[n] })
    sent[e.officer] = e; delete sent[e.to]
  })
  return { done, sent }
}
/** Why the Chief Credit Officer must also approve. An empty list means two levels are enough. */
export const thirdLevelReasons = (app) => {
  const o = app.offer, v = app.valuation?.result
  if (!o || !v) return []
  return [o.amount >= THIRD_LEVEL_FROM && `the loan is ${inrShort(THIRD_LEVEL_FROM)} or more`, o.amount > Math.max(...v.scenarios.map((s) => s.amount)) && 'the amount is above the worst-case limit', roundOf(app).some((e) => e.ai?.level === 'High') && 'the AI found a highly unusual decision'].filter(Boolean)
}

/** Adds one signed entry. Past entries are never edited. */
export function record(app, { officer, action, comment = '', auth, to = null, ai = null, at = Date.now(), amount = null, scenario = null }) {
  const { role, emp } = officerOf(officer)
  const e = { no: (app.audit ||= []).length + 1, at, officer, role, emp, action, amount, scenario, comment: comment.trim(), to, auth, ai }
  app.audit.push(e)
  return e
}
/** Signs the credit officer's recommendation or a senior approval, runs the AI check and finds who is next. */
export function signOff(app, { officer, comment, auth, at }) {
  const level = APPROVERS.indexOf(officer) + 1, { amount, scenario } = app.offer
  const ai = checkDecision(app, { officer, result: 'Approved', amount, scenario, comment, earlier: level ? roundOf(app) : [] })
  const e = record(app, { officer, action: level ? 'Approved' : 'Recommended', comment, auth, ai, at, amount, scenario })
  const next = level < 2 ? level + 1 : level === 2 && thirdLevelReasons(app).length ? 3 : null
  app.approval = { level: next, at: e.at }
  e.to = next ? APPROVERS[next - 1] : 'Customer'
  return e
}
