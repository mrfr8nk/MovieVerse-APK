import { useSyncExternalStore } from 'react'

/** Tiny persisted store (localStorage) with React hook. */
export function createStore<T extends object>(key: string, initial: T) {
  let state: T = initial
  try {
    const raw = localStorage.getItem(key)
    if (raw) state = { ...initial, ...JSON.parse(raw) }
  } catch { /* ignore */ }
  const subs = new Set<() => void>()
  const get = () => state
  const set = (patch: Partial<T> | ((s: T) => Partial<T>)) => {
    state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
    try { localStorage.setItem(key, JSON.stringify(state)) } catch { /* ignore */ }
    subs.forEach((f) => f())
  }
  const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
  const use = () => useSyncExternalStore(subscribe, get, get)
  return { get, set, use }
}
