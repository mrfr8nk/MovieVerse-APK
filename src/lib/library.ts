import type { MovieItem } from './api'
import { createStore } from './store'

export interface Progress { id: string; time: number; duration: number; season: number; episode: number; at: number }

const saved = createStore<{ items: MovieItem[] }>('mv_saved_v1', { items: [] })
const history = createStore<{ items: Record<string, Progress>; titles: Record<string, MovieItem> }>('mv_history_v1', { items: {}, titles: {} })

export const useSaved = saved.use
export const isSaved = (id: string) => saved.get().items.some((m) => m.subjectId === id)
export function toggleSaved(m: MovieItem): boolean {
  const has = isSaved(m.subjectId)
  saved.set((s) => ({ items: has ? s.items.filter((x) => x.subjectId !== m.subjectId) : [slim(m), ...s.items] }))
  return !has
}
export const clearSaved = () => saved.set({ items: [] })

const slim = (m: MovieItem): MovieItem => ({
  subjectId: m.subjectId, subjectType: m.subjectType, title: m.title, description: '', releaseDate: m.releaseDate,
  duration: m.duration, genre: m.genre, cover: m.cover ? { url: m.cover.url } : undefined, imdbRatingValue: m.imdbRatingValue,
})

export const useHistory = history.use
export const getProgress = (id: string) => history.get().items[id]
export function saveProgress(m: MovieItem, time: number, duration: number, season: number, episode: number) {
  if (!duration || time < 5) return
  const done = time / duration > 0.95
  history.set((s) => {
    const items = { ...s.items }; const titles = { ...s.titles }
    if (done) { delete items[m.subjectId] } else {
      items[m.subjectId] = { id: m.subjectId, time, duration, season, episode, at: Date.now() }
      titles[m.subjectId] = slim(m)
    }
    return { items, titles }
  })
}
export const clearHistory = () => history.set({ items: {}, titles: {} })
export function continueWatching(h: { items: Record<string, Progress>; titles: Record<string, MovieItem> }) {
  return Object.values(h.items).sort((a, b) => b.at - a.at).map((p) => ({ p, m: h.titles[p.id] })).filter((x) => x.m)
}
