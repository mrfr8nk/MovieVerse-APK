import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { MovieItem } from './api'
import { createStore } from './store'
import { settings } from './settings'

const native = Capacitor.isNativePlatform()
const meta = createStore('mv_notify_v1', { asked: false })
const BASE_ID = 4000
const SLOTS = 14                      // upcoming notifications kept scheduled
const TEMPLATES = [
  (t: string) => `🔥 Trending right now: ${t}`,
  (t: string) => `🍿 Movie night? ${t} is waiting for you`,
  (t: string) => `✨ Fresh pick: ${t}`,
  (t: string) => `🎬 Don't miss ${t}`,
  (t: string) => `⭐ Everyone is watching ${t}`,
]

export async function ensurePermission(): Promise<boolean> {
  if (!native) return false
  try {
    let p = await LocalNotifications.checkPermissions()
    if (p.display !== 'granted') p = await LocalNotifications.requestPermissions()
    if (p.display === 'granted') {
      await LocalNotifications.createChannel({ id: 'discover', name: 'Discover', description: 'Trending and new titles', importance: 3, visibility: 1 })
    }
    return p.display === 'granted'
  } catch { return false }
}

/** Keeps the next two weeks of "go watch this" nudges scheduled (12:30 and 19:30 daily) using fresh titles. */
export async function scheduleFeed(items: MovieItem[]) {
  if (!native || !settings.get().notifications || items.length === 0) return
  if (!(await ensurePermission())) return
  try {
    const pending = await LocalNotifications.getPending()
    const mine = pending.notifications.filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 100)
    if (mine.length) await LocalNotifications.cancel({ notifications: mine.map((n) => ({ id: n.id })) })
    const pool = items.filter((x) => x.cover?.url).slice(0, 30)
    const now = Date.now()
    const out: Parameters<typeof LocalNotifications.schedule>[0]['notifications'] = []
    for (let d = 0; out.length < SLOTS && d < 14; d++) {
      for (const [h, m] of [[12, 30], [19, 30]] as const) {
        const at = new Date(); at.setDate(at.getDate() + d); at.setHours(h, m, 0, 0)
        if (at.getTime() <= now + 60_000 || out.length >= SLOTS) continue
        const it = pool[(out.length * 3 + d) % pool.length]
        out.push({
          id: BASE_ID + out.length, title: 'MovieVerse', body: TEMPLATES[out.length % TEMPLATES.length](it.title),
          schedule: { at, allowWhileIdle: true }, channelId: 'discover', smallIcon: 'ic_stat_icon', extra: { id: it.subjectId },
        })
      }
    }
    if (out.length) await LocalNotifications.schedule({ notifications: out })
  } catch { /* best effort */ }
}

export async function cancelFeed() {
  if (!native) return
  try {
    const pending = await LocalNotifications.getPending()
    const mine = pending.notifications.filter((n) => n.id >= BASE_ID && n.id < BASE_ID + 100)
    if (mine.length) await LocalNotifications.cancel({ notifications: mine.map((n) => ({ id: n.id })) })
  } catch { /* ignore */ }
}

export async function testNotification(title?: string) {
  if (!(await ensurePermission())) return false
  await LocalNotifications.schedule({ notifications: [{ id: BASE_ID + 99, title: 'MovieVerse', body: title ? `🔥 Trending right now: ${title}` : '🎬 Notifications are on — we\'ll tell you what\'s hot.', schedule: { at: new Date(Date.now() + 3000) }, channelId: 'discover', smallIcon: 'ic_stat_icon' }] })
  return true
}

export const askedOnce = () => meta.get().asked
export const markAsked = () => meta.set({ asked: true })

export function onNotificationTap(go: (id: string) => void) {
  if (!native) return
  LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
    const id = (e.notification.extra as { id?: string } | undefined)?.id
    if (id) go(id)
  })
}
