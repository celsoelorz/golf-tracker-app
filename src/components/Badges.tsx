import { readableTextColor } from '../lib/colors'

export function PlayerBadge({
  initials,
  color,
  size = 'md',
}: {
  initials: string
  color: string
  size?: 'sm' | 'md' | 'lg'
}) {
  const sizes = { sm: 'size-8 text-xs', md: 'size-11 text-base', lg: 'size-14 text-lg' }
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-black ${sizes[size]}`}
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
