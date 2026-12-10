import type { Id, PlayerStats, Round } from '../types/golf'
import { playerStats } from './stats'

/** Rondas incluidas: las últimas 5, 10, 20 o todas (0). */
export type StatsRange = 5 | 10 | 20 | 0

/** Mínimo de rondas anteriores para que la comparación tenga sentido. */
export const MIN_PREVIOUS_ROUNDS = 2

/**
 * Parte las rondas (de la más reciente a la más antigua) en la ventana
 * actual y las mismas rondas justo anteriores, para comparar.
 * Con "todas" no hay rondas anteriores con las que comparar.
 */
export function statsWindows(
  roundsNewestFirst: Round[],
  range: StatsRange,
): { current: Round[]; previous: Round[] } {
  if (range === 0) return { current: roundsNewestFirst, previous: [] }
  return {
    current: roundsNewestFirst.slice(0, range),
    previous: roundsNewestFirst.slice(range, range * 2),
  }
}

/** Rondas que hacen falta en total para poder comparar con este rango. */
export function roundsNeededToCompare(range: StatsRange): number | null {
  return range === 0 ? null : range + MIN_PREVIOUS_ROUNDS
}

export type MetricKey =
  | 'score'
  | 'fairways'
  | 'greens'
  | 'scrambling'
  | 'sand'
  | 'putts'
  | 'penalties'
  | 'parOrBetter'

export interface MetricDef {
  key: MetricKey
  /** Nombre corto para avisos ("Más mejora: Calles"). */
  label: string
  kind: 'pct' | 'number'
  higherIsBetter: boolean
  /**
   * Cambio que ya se nota en el juego (10 puntos de %, 2 putts…). Sirve para
   * comparar estadísticas distintas al elegir lo que más mejora o empeora.
   */
  notableChange: number
  value: (stats: PlayerStats) => number | null
}

export const METRICS: Record<MetricKey, MetricDef> = {
  score: {
    key: 'score',
    label: 'Media 18 hoyos',
    kind: 'number',
    higherIsBetter: false,
    notableChange: 2,
    value: (s) => s.averageGross18,
  },
  fairways: {
    key: 'fairways',
    label: 'Calles',
    kind: 'pct',
    higherIsBetter: true,
    notableChange: 0.1,
    value: (s) => s.fairwayPct,
  },
  greens: {
    key: 'greens',
    label: 'Greens',
    kind: 'pct',
    higherIsBetter: true,
    notableChange: 0.1,
    value: (s) => s.girPct,
  },
  scrambling: {
    key: 'scrambling',
    label: 'Scrambling',
    kind: 'pct',
    higherIsBetter: true,
    notableChange: 0.1,
    value: (s) => s.scramblingPct,
  },
  sand: {
    key: 'sand',
    label: 'Salidas de búnker',
    kind: 'pct',
    higherIsBetter: true,
    notableChange: 0.15,
    value: (s) => s.sandSavePct,
  },
  putts: {
    key: 'putts',
    label: 'Putts',
    kind: 'number',
    higherIsBetter: false,
    notableChange: 2,
    value: (s) => s.puttsPerRound,
  },
  penalties: {
    key: 'penalties',
    label: 'Penalidades',
    kind: 'number',
    higherIsBetter: false,
    notableChange: 1,
    value: (s) => s.penaltiesPerRound,
  },
  parOrBetter: {
    key: 'parOrBetter',
    label: 'Pares o mejor',
    kind: 'pct',
    higherIsBetter: true,
    notableChange: 0.1,
    value: (s) => s.parOrBetterPct,
  },
}

export interface Trend {
  /** Actual − anterior, redondeado como se muestra (1 % o 0,1). */
  delta: number
  /** true si el cambio es a mejor; null si no hay cambio visible. */
  better: boolean | null
  previous: number
}

/** Redondea al paso que se muestra en pantalla: puntos de % o décimas. */
function roundForDisplay(kind: MetricDef['kind'], value: number): number {
  return kind === 'pct' ? Math.round(value * 100) / 100 : Math.round(value * 10) / 10
}

export function trendOf(
  def: Pick<MetricDef, 'kind' | 'higherIsBetter' | 'value'>,
  current: PlayerStats | null,
  previous: PlayerStats | null,
): Trend | null {
  if (!current || !previous) return null
  const now = def.value(current)
  const before = def.value(previous)
  if (now === null || before === null) return null
  const delta = roundForDisplay(def.kind, now) - roundForDisplay(def.kind, before)
  // Evita restos como 0,30000000000000004.
  const clean = roundForDisplay(def.kind, delta)
  const better = clean === 0 ? null : clean > 0 === def.higherIsBetter
  return { delta: clean, better, previous: before }
}

export interface Highlight {
  metric: MetricDef
  trend: Trend
}

/** Cambios por debajo de esta fracción de un cambio notable no se destacan. */
const MIN_HIGHLIGHT_SIZE = 0.3

/**
 * Lo que más ha mejorado y lo que más ha empeorado frente a las rondas
 * anteriores. Cada cambio se mide en "cambios notables" de su estadística.
 */
export function highlights(
  current: PlayerStats | null,
  previous: PlayerStats | null,
  keys: MetricKey[] = ['fairways', 'greens', 'scrambling', 'putts', 'penalties', 'parOrBetter'],
): { best: Highlight | null; worst: Highlight | null } {
  let best: (Highlight & { size: number }) | null = null
  let worst: (Highlight & { size: number }) | null = null
  for (const key of keys) {
    const metric = METRICS[key]
    const trend = trendOf(metric, current, previous)
    if (!trend || trend.better === null) continue
    const size = Math.abs(trend.delta) / metric.notableChange
    if (size < MIN_HIGHLIGHT_SIZE) continue
    if (trend.better && (!best || size > best.size)) best = { metric, trend, size }
    if (!trend.better && (!worst || size > worst.size)) worst = { metric, trend, size }
  }
  return {
    best: best && { metric: best.metric, trend: best.trend },
    worst: worst && { metric: worst.metric, trend: worst.trend },
  }
}

export interface RoundStats {
  round: Round
  stats: PlayerStats
}

/** Estadísticas de cada ronda por separado, de la más antigua a la más reciente. */
export function perRoundStats(roundsNewestFirst: Round[], playerId: Id): RoundStats[] {
  return [...roundsNewestFirst].reverse().map((round) => ({ round, stats: playerStats([round], playerId) }))
}

export interface SeriesPoint {
  round: Round
  value: number
}

/** Valor de la estadística en cada ronda en la que se apuntó. */
export function seriesOf(def: MetricDef, rounds: RoundStats[]): SeriesPoint[] {
  const points: SeriesPoint[] = []
  for (const { round, stats } of rounds) {
    const value = def.value(stats)
    if (value !== null) points.push({ round, value })
  }
  return points
}
