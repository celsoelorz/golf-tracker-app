import { ArrowDownRight, ArrowUpRight, ChevronRight, Minus } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Trend } from '../domain/trends'
import { formatDelta, formatPct } from '../lib/format'
import { SCORE_TYPE_BAR, SCORE_TYPE_LABELS } from '../lib/scoreStyle'
import type { ScoreType } from '../types/golf'

type Kind = 'pct' | 'number'

/**
 * Cambio frente a las rondas anteriores. El color dice si es a mejor
 * (verde) o a peor (rojo); la flecha, si el número sube o baja.
 */
export function TrendChip({
  kind,
  trend,
  onDark = false,
}: {
  kind: Kind
  trend: Trend | null
  onDark?: boolean
}) {
  if (!trend) return null
  const Icon = trend.delta > 0 ? ArrowUpRight : trend.delta < 0 ? ArrowDownRight : Minus
  let tone: string
  if (trend.better === null) tone = onDark ? 'border-2 border-white text-white' : 'border-2 border-black text-black'
  else if (trend.better) tone = onDark ? 'bg-putting text-black' : 'bg-fairway text-white'
  else tone = onDark ? 'bg-white text-red-700' : 'bg-red-700 text-white'
  const meaning = trend.better === null ? 'Sin cambios' : trend.better ? 'Mejora' : 'Empeora'
  const text = formatDelta(kind, trend.delta)
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg px-1.5 py-0.5 text-base leading-tight font-black tabular-nums ${tone}`}
    >
      <Icon className="size-5" strokeWidth={3} aria-hidden="true" />
      <span className="sr-only">{meaning}: </span>
      {text}
    </span>
  )
}

/** Rango del eje: los porcentajes siempre de 0 a 100 para no exagerar cambios. */
function domainFor(kind: Kind, values: number[]): [number, number] {
  if (kind === 'pct') return [0, 1]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  return [min - span * 0.25, max + span * 0.25]
}

/** Mini línea con la evolución en las rondas incluidas. */
export function Sparkline({ kind, values }: { kind: Kind; values: number[] }) {
  if (values.length < 2) return null
  const W = 64
  const H = 40
  const pad = 5
  const [lo, hi] = domainFor(kind, values)
  const x = (i: number) => pad + (i / (values.length - 1)) * (W - 2 * pad)
  const y = (v: number) => pad + (1 - (v - lo) / (hi - lo)) * (H - 2 * pad)
  const last = values.length - 1
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="shrink-0" aria-hidden="true">
      <polyline
        points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
        fill="none"
        stroke="#000"
        strokeWidth={3}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={x(last)} cy={y(values[last])} r={4.5} fill="#000" />
    </svg>
  )
}

/** Gráfico de evolución a ancho completo, con la media en discontinua. */
export function LineChart({
  kind,
  values,
  average,
  label,
}: {
  kind: Kind
  values: number[]
  average: number | null
  label: string
}) {
  const W = 320
  const H = 150
  const padX = 14
  const padY = 22
  const [lo, hi] = domainFor(kind, values)
  const x = (i: number) =>
    values.length === 1 ? W / 2 : padX + (i / (values.length - 1)) * (W - 2 * padX)
  const y = (v: number) => padY + (1 - (v - lo) / (hi - lo)) * (H - 2 * padY)
  const last = values.length - 1
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={label}>
      <line x1={0} x2={W} y1={H - 1} y2={H - 1} stroke="#000" strokeWidth={2} />
      {average !== null && (
        <line
          x1={0}
          x2={W}
          y1={y(average)}
          y2={y(average)}
          stroke="#000"
          strokeWidth={2}
          strokeDasharray="6 6"
        />
      )}
      <polyline
        points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
        fill="none"
        stroke="#14532d"
        strokeWidth={4}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {values.map((v, i) => (
        <circle
          key={i}
          cx={x(i)}
          cy={y(v)}
          r={i === last ? 7 : 5}
          fill={i === last ? '#14532d' : '#fff'}
          stroke="#14532d"
          strokeWidth={3}
        />
      ))}
    </svg>
  )
}

/** Fila tocable de la pantalla de estadísticas. */
export function StatRow({
  title,
  value,
  trend,
  kind,
  details,
  series,
  onClick,
  children,
}: {
  title: string
  value?: string
  trend?: Trend | null
  kind: Kind
  details?: ReactNode
  series?: number[]
  onClick: () => void
  children?: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-2 rounded-2xl border-2 border-black bg-white p-3 text-left active:bg-neutral-200"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-tight font-extrabold">{title}</span>
        {value !== undefined && (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-3xl leading-tight font-black tabular-nums">{value}</span>
            <TrendChip kind={kind} trend={trend ?? null} />
          </span>
        )}
        {children}
        {details && <span className="mt-0.5 block text-base font-bold">{details}</span>}
      </span>
      {series && <Sparkline kind={kind} values={series} />}
      <ChevronRight className="size-7 shrink-0" strokeWidth={3} aria-hidden="true" />
    </button>
  )
}

/** Recuadro con una cifra. */
export function StatTile({
  label,
  value,
  hint,
  children,
}: {
  label: string
  value: string
  hint?: ReactNode
  children?: ReactNode
}) {
  return (
    <div className="rounded-2xl border-2 border-black p-3">
      <p className="text-sm font-extrabold uppercase">{label}</p>
      <div className="flex flex-wrap items-center gap-x-2">
        <p className="text-3xl leading-tight font-black tabular-nums">{value}</p>
        {children}
      </div>
      {hint && <p className="text-sm font-bold">{hint}</p>}
    </div>
  )
}

/** Reparto de salidas: izquierda, calle, derecha. */
export function FairwaySplit({
  left,
  hit,
  right,
}: {
  left: number
  hit: number
  right: number
}) {
  const segments = [
    { label: 'Izq.', value: left, className: 'bg-white text-black' },
    { label: 'Calle', value: hit, className: 'bg-fairway text-white' },
    { label: 'Der.', value: right, className: 'bg-white text-black' },
  ]
  return (
    <div className="flex h-16 overflow-hidden rounded-2xl border-2 border-black text-lg font-black">
      {segments.map((seg, i) => (
        <div
          key={seg.label}
          className={`flex min-w-16 flex-col items-center justify-center leading-tight ${seg.className} ${
            i > 0 ? 'border-l-2 border-black' : ''
          }`}
          style={{ flexGrow: Math.max(seg.value, 0.01) }}
        >
          <span className="text-sm">{seg.label}</span>
          {formatPct(seg.value)}
        </div>
      ))}
    </div>
  )
}

/** Barras con el porcentaje de cada tipo de resultado. */
export function ScoreDistributionBars({ distribution }: { distribution: Record<ScoreType, number> }) {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0)
  if (total === 0) return null
  return (
    <ul className="space-y-2">
      {(Object.keys(SCORE_TYPE_LABELS) as ScoreType[]).map((type) => {
        const count = distribution[type]
        const pct = count / total
        return (
          <li key={type} className="flex items-center gap-2">
            <span className="w-28 shrink-0 text-base font-extrabold">{SCORE_TYPE_LABELS[type]}</span>
            <span className="h-8 flex-1 overflow-hidden rounded-lg border-2 border-black">
              <span className={`block h-full ${SCORE_TYPE_BAR[type]}`} style={{ width: `${pct * 100}%` }} />
            </span>
            <span className="w-20 shrink-0 text-right text-lg leading-tight font-black tabular-nums">
              {Math.round(pct * 100)}&nbsp;%
              <span className="block text-sm font-bold">{count} h</span>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
