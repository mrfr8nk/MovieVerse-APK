import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { settings } from './settings'

const native = Capacitor.isNativePlatform()
const on = () => settings.get().haptics

export function tick() {            // light selection tick
  if (!on()) return
  if (native) Haptics.selectionStart().then(() => Haptics.selectionChanged()).then(() => Haptics.selectionEnd()).catch(() => {})
  else navigator.vibrate?.(8)
}
export function impact(style: 'light' | 'medium' | 'heavy' = 'light') {
  if (!on()) return
  const map = { light: ImpactStyle.Light, medium: ImpactStyle.Medium, heavy: ImpactStyle.Heavy }
  if (native) Haptics.impact({ style: map[style] }).catch(() => {})
  else navigator.vibrate?.(style === 'light' ? 10 : style === 'medium' ? 18 : 30)
}
export function success() {
  if (!on()) return
  if (native) Haptics.notification({ type: NotificationType.Success }).catch(() => {})
  else navigator.vibrate?.([12, 40, 12])
}

/** Light feedback on real taps only (click fires after a tap, never while scrolling or swiping). */
export function installGlobalHaptics() {
  document.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement | null)?.closest('button, a, [role="button"], [data-tap]')
    if (el && !el.hasAttribute('data-no-haptic')) tick()
  }, { passive: true })
}
