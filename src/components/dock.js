import { useSyncExternalStore } from 'react'
import { actions } from '../store'
let open = false
const ls = new Set()
export const setDock = (v) => { open = v; ls.forEach((l) => l()) }
export const useDock = () => useSyncExternalStore((l) => (ls.add(l), () => ls.delete(l)), () => open)
/** Shows the customer's phone beside whatever page the presenter is on. */
export const openPhone = (app) => { if (app) actions.focus(app.id); if (app) actions.selectThread(app.threadId); setDock(true) }
