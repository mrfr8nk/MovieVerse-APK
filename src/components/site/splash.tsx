import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Play } from 'lucide-react'
import { tick, impact } from '@/lib/haptics'
import { site } from '@/site'

let shown = false

/** Launch splash: orb + letter-by-letter reveal with a haptic tick per letter. */
export function Splash({ onDone }: { onDone: () => void }) {
  const [visible, setVisible] = useState(!shown)
  const letters = site.name.split('')

  useEffect(() => {
    if (shown) { onDone(); return }
    shown = true
    const timers: number[] = []
    letters.forEach((_, i) => timers.push(window.setTimeout(tick, 650 + i * 85)))
    timers.push(window.setTimeout(() => impact('medium'), 650 + letters.length * 85 + 80))
    timers.push(window.setTimeout(() => setVisible(false), 2700))
    return () => timers.forEach(clearTimeout)
  }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence onExitComplete={onDone}>
      {visible && (
        <motion.div key="splash" className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-canvas"
          exit={{ opacity: 0, scale: 1.06, filter: 'blur(14px)' }} transition={{ duration: 0.55, ease: 'easeInOut' }}>
          <div className="ambient"><div className="orb orb-a" /><div className="orb orb-b" /><div className="orb orb-c" /></div>

          <motion.div initial={{ scale: 0.4, opacity: 0, rotate: -40 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 14 }} className="relative z-10">
            <motion.span className="absolute -inset-4 rounded-full border border-brand/50"
              animate={{ scale: [1, 1.35], opacity: [0.7, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }} />
            <span className="glass glass-tint flex h-24 w-24 items-center justify-center rounded-full">
              <Play className="ml-1 h-10 w-10 fill-white text-white" />
            </span>
          </motion.div>

          <h1 className="relative z-10 mt-8 flex font-display text-4xl font-extrabold">
            {letters.map((c, i) => (
              <motion.span key={i} className="shine-text inline-block"
                initial={{ opacity: 0, y: 22, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ delay: 0.6 + i * 0.085, duration: 0.45, ease: 'easeOut' }}>{c}</motion.span>
            ))}
          </h1>
          <motion.p className="relative z-10 mt-3 text-sm text-muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.7 }}>
            {site.tagline}
          </motion.p>

          <div className="absolute bottom-[12%] z-10 h-1 w-44 overflow-hidden rounded-full bg-line">
            <motion.div className="h-full rounded-full btn-brand" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 2.3, ease: 'easeInOut' }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
