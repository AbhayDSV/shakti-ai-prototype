import { useSyncExternalStore } from 'react'
const path = () => window.location.hash.replace(/^#/, '') || '/'
export const useRoute = () => {
  const p = useSyncExternalStore((l) => (window.addEventListener('hashchange', l), () => window.removeEventListener('hashchange', l)), path)
  const [, page = '', id = null] = p.split('/')
  return { page, id }
}
export const go = (to) => { window.location.hash = to }
