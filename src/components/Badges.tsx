import { readableTextColor } from '../lib/colors'
import { useGolfStore } from '../state/useGolfStore'
import type { Id } from '../types/golf'

const BADGE_SIZES = {
  sm: 'size-8 text-xs',
  md: 'size-11 text-base',
  lg: 'size-14 text-lg',
  xl: 'size-24 text-3xl',
} as const

/**
 * Foto del jugador (o sus iniciales si no tiene) con un aro de su color.
 * Con `playerId` busca la foto guardada; `photo` la sustituye (p. ej. en el editor).
 */
export function PlayerBadge({
  initials,
  color,
  size = 'md',
  playerId,
  photo,
}: {
  initials: string
  color: string
  size?: keyof typeof BADGE_SIZES
  playerId?: Id
  photo?: string
}) {
  const stored = useGolfStore((s) => (playerId ? s.players.find((p) => p.id === playerId)?.photo : undefined))
  const src = photo ?? stored
  const ring = size === 'sm' ? 'border-2' : 'border-[3px]'

  if (src) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`shrink-0 rounded-full bg-neutral-200 object-cover ${ring} ${BADGE_SIZES[size]}`}
        style={{ borderColor: color }}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-black ${BADGE_SIZES[size]}`}
      style={{ backgroundColor: color, color: readableTextColor(color) }}
    >
      {initials || '?'}
    </span>
  )
}

export function TeeChip({ name, color }: { name: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-black px-2 py-0.5 text-sm font-bold">
      <TeeDot color={color} />
      {name}
    </span>
  )
}

export function TeeDot({ color, size = 'sm' }: { color: string; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 rounded-full border-2 border-black ${size === 'md' ? 'size-6' : 'size-4'}`}
      style={{ backgroundColor: color }}
    />
  )
}
