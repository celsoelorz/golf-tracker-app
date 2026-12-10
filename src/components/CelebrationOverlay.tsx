import { PartyPopper } from 'lucide-react'
import { type CSSProperties, useEffect, useRef } from 'react'
import type { Celebration, CelebrationKind } from '../domain/celebration'
import { startConfetti } from '../lib/confetti'
import { readableTextColor } from '../lib/colors'
import { dismissCelebration, useCelebration } from '../state/celebrations'
import { useGolfStore } from '../state/useGolfStore'

const THEMES: Record<
  CelebrationKind,
  { background: string; accent: string; confetti: string[]; pieces: number }
> = {
  eagle: {
    background: 'radial-gradient(circle at 50% 40%, #713f12 0%, #1c1003 55%, #000 100%)',
    accent: '#facc15',
    confetti: ['#facc15', '#fde047', '#f59e0b', '#ffffff', '#4ade80'],
    pieces: 240,
  },
  birdie: {
    background: 'radial-gradient(circle at 50% 40%, #b91c1c 0%, #450a0a 60%, #000 100%)',
    accent: '#facc15',
    confetti: ['#facc15', '#ffffff', '#f87171', '#4ade80', '#60a5fa'],
    pieces: 170,
  },
  par: {
    background: 'radial-gradient(circle at 50% 40%, #15803d 0%, #14532d 55%, #021a0b 100%)',
    accent: '#4ade80',
    confetti: ['#4ade80', '#facc15', '#ffffff', '#bbf7d0'],
    pieces: 120,
  },
}

/** Evita que un doble toque en "Siguiente hoyo" cierre la celebración sin verla. */
const IGNORE_TAPS_MS = 700

export function CelebrationOverlay() {
  const { current, remaining } = useCelebration()
  if (!current) return null
  return <CelebrationView key={current.key} celebration={current} remaining={remaining} />
}

function CelebrationView({ celebration, remaining }: { celebration: Celebration; remaining: number }) {
  const photo = useGolfStore((s) => s.players.find((p) => p.id === celebration.playerId)?.photo)
  const theme = THEMES[celebration.kind]
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const photoRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const openedAt = useRef(0)

  useEffect(() => {
    openedAt.current = performance.now()
    buttonRef.current?.focus({ preventScroll: true })

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dismissCelebration()
    }
    window.addEventListener('keydown', onKey)

    let stop = () => {}
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (canvasRef.current && !reduceMotion) {
      const rect = photoRef.current?.getBoundingClientRect()
      stop = startConfetti(canvasRef.current, {
        colors: theme.confetti,
        count: theme.pieces,
        burstFrom: rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined,
      })
    }
    return () => {
      window.removeEventListener('keydown', onKey)
      stop()
    }
  }, [theme])

  const close = () => {
    if (performance.now() - openedAt.current < IGNORE_TAPS_MS) return
    dismissCelebration()
  }

  const strokesText = `${celebration.strokes} ${celebration.strokes === 1 ? 'golpe' : 'golpes'}`
  const accentVars = { '--celebrate-accent': theme.accent } as CSSProperties

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="celebration-title"
      aria-describedby="celebration-phrase"
      onClick={close}
      className="fixed inset-0 z-[100] flex touch-none flex-col items-center justify-center overflow-hidden overscroll-contain px-6 text-center text-white select-none"
      style={{
        background: theme.background,
        paddingTop: 'max(1.5rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        ...accentVars,
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 size-full" />

      <h2
        id="celebration-title"
        className="celebrate-title relative z-10 text-[min(15vw,4.5rem)] leading-none font-black tracking-tight"
        style={{ color: theme.accent }}
      >
        {celebration.title}
      </h2>

      <div ref={photoRef} className="relative z-10 my-9 size-[min(60vw,15rem)]">
        <div aria-hidden="true" className="celebrate-rays absolute -inset-[45%] rounded-full" />
        <div aria-hidden="true" className="celebrate-glow absolute inset-0 rounded-full" />
        <div
          className="celebrate-photo relative size-full overflow-hidden rounded-full border-[6px] bg-neutral-800"
          style={{ borderColor: theme.accent }}
        >
          {photo ? (
            <img src={photo} alt={celebration.name} draggable={false} className="size-full object-cover" />
          ) : (
            <span
              role="img"
              aria-label={celebration.name}
              className="flex size-full items-center justify-center text-[min(20vw,5rem)] font-black"
              style={{ backgroundColor: celebration.color, color: readableTextColor(celebration.color) }}
            >
              {celebration.initials || '?'}
            </span>
          )}
          <div aria-hidden="true" className="celebrate-shine absolute inset-0" />
        </div>
      </div>

      <p id="celebration-phrase" className="celebrate-phrase relative z-10 text-3xl leading-tight font-black text-balance">
        {celebration.phrase}
      </p>
      <p className="relative z-10 mt-4 text-2xl leading-tight font-black">{celebration.name}</p>
      <p className="relative z-10 text-lg font-bold">
        Hoyo {celebration.holeNumber} · {strokesText} en un par {celebration.par}
      </p>

      <button
        ref={buttonRef}
        type="button"
        onClick={(event) => {
          event.stopPropagation()
          close()
        }}
        className="relative z-30 mt-9 inline-flex min-h-16 items-center gap-2 rounded-2xl border-2 border-white px-7 text-xl font-black text-black active:scale-[0.97]"
        style={{ backgroundColor: theme.accent }}
      >
        <PartyPopper className="size-7" strokeWidth={2.5} aria-hidden="true" />
        {remaining > 0 ? `Siguiente (${remaining} más)` : '¡Seguir!'}
      </button>
    </div>
  )
}
