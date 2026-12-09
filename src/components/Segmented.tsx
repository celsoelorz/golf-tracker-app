import type { ReactNode } from 'react'

interface Option<T> {
  value: T
  label: ReactNode
  ariaLabel?: string
}

interface SegmentedProps<T> {
  options: Option<T>[]
  value: T | null | undefined
  onChange: (value: T) => void
  /** Columnas de la rejilla; por defecto, una por opción. */
  columns?: number
  size?: 'lg' | 'md'
  label?: string
}

/** Grupo de botones de selección única, grandes y de alto contraste. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  columns,
  size = 'md',
  label,
}: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid gap-2"
      style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))` }}
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.ariaLabel}
            onClick={() => onChange(option.value)}
            className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-black px-2 font-extrabold ${
              size === 'lg' ? 'min-h-14 text-xl' : 'min-h-12 text-lg'
            } ${active ? 'bg-black text-white' : 'bg-white text-black'}`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
