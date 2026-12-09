import { Minus, Plus } from 'lucide-react'
import type { ReactNode } from 'react'

interface StepperProps {
  value: number | null
  onChange: (value: number) => void
  /** Nombre accesible: "Golpes de Celso". */
  label: string
  min?: number
  max?: number
  /** Valor al pulsar el número o "+" cuando aún no hay nada (p. ej. el par). */
  startValue?: number
  /** Contenido a mostrar en lugar del número (p. ej. "X" de bola levantada). */
  display?: ReactNode
  valueClassName?: string
  size?: 'lg' | 'md'
  /** Para zurdos: "+" a la izquierda, del lado del pulgar. */
  reverse?: boolean
}

export function Stepper({
  value,
  onChange,
  label,
  min = 0,
  max = 99,
  startValue = min,
  display,
  valueClassName = '',
  size = 'lg',
  reverse = false,
}: StepperProps) {
  const big = size === 'lg'
  const btn = `flex shrink-0 items-center justify-center rounded-xl border-2 border-black bg-white text-black active:bg-black active:text-white disabled:opacity-30 ${big ? 'size-14' : 'size-12'}`
  const clamp = (v: number) => Math.min(max, Math.max(min, v))

  const minus = (
    <button
      type="button"
      className={btn}
      aria-label={`Restar · ${label}`}
      disabled={value !== null && value <= min}
      onClick={() => onChange(clamp(value === null ? startValue - 1 : value - 1))}
    >
      <Minus className={big ? 'size-8' : 'size-6'} strokeWidth={3} />
    </button>
  )
  const plus = (
    <button
      type="button"
      className={btn}
      aria-label={`Sumar · ${label}`}
      disabled={value !== null && value >= max}
      onClick={() => onChange(clamp(value === null ? startValue : value + 1))}
    >
      <Plus className={big ? 'size-8' : 'size-6'} strokeWidth={3} />
    </button>
  )

  return (
    <div className={`flex items-center gap-1.5 ${reverse ? 'flex-row-reverse' : ''}`}>
      {minus}
      <button
        type="button"
        aria-label={`${label}: ${value ?? 'sin apuntar'}`}
        onClick={() => value === null && onChange(clamp(startValue))}
        className={`flex items-center justify-center font-black tabular-nums ${big ? 'size-14 text-4xl' : 'size-12 text-3xl'} ${valueClassName}`}
      >
        {display ?? value ?? '–'}
      </button>
      {plus}
    </div>
  )
}
