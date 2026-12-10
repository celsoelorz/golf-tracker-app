import { ChartColumn } from 'lucide-react'
import { Section } from '../components/Fields'
import { EmptyState } from '../components/Feedback'
import { Screen } from '../components/Screen'
import {
  FairwaySplit,
  LineChart,
  ScoreDistributionBars,
  StatTile,
  TrendChip,
} from '../components/StatCharts'
import { METRICS, seriesOf, trendOf } from '../domain/trends'
import { formatNumber, formatOverPar, formatPct, formatShortDate, formatStat } from '../lib/format'
import { navigate } from '../lib/router'
import type { PlayerStats } from '../types/golf'
import { STAT_PAGES, type StatPage } from './statPages'
import { useStatsData } from './useStatsData'

function outOf(made: number, possible: number, what: string): string {
  return `${made} de ${possible} ${what}`
}

/** Datos propios de cada página, debajo de la cifra principal. */
function PageExtras({
  page,
  stats,
  previous,
}: {
  page: StatPage
  stats: PlayerStats
  previous: PlayerStats | null
}) {
  const { counts } = stats
  switch (page) {
    case 'score':
      return (
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Mejor ronda" value={stats.bestGross18 === null ? '—' : String(stats.bestGross18)} />
          <StatTile
            label="Stableford"
            value={formatNumber(stats.averageStableford)}
            hint="puntos de media"
          />
          <StatTile
            label="Rondas de 18"
            value={String(counts.rounds18)}
            hint={`de ${stats.rounds} jugadas`}
          />
        </div>
      )
    case 'fairways':
      return (
        <Section title="Hacia dónde fallas">
          <FairwaySplit
            left={stats.missLeftPct ?? 0}
            hit={stats.fairwayPct ?? 0}
            right={stats.missRightPct ?? 0}
          />
          <p className="text-lg font-bold">{outOf(counts.fairwayHit, counts.fairwayPossible, 'calles')}</p>
        </Section>
      )
    case 'greens':
      return (
        <Section title="Por tipo de hoyo">
          <div className="grid grid-cols-3 gap-2">
            {([3, 4, 5] as const).map((par) => (
              <StatTile key={par} label={`Par ${par}`} value={formatPct(stats.girByPar[par])} />
            ))}
          </div>
          <p className="text-lg font-bold">{outOf(counts.girHit, counts.girPossible, 'greens')}</p>
        </Section>
      )
    case 'recovery':
      return (
        <div className="space-y-3">
          <p className="text-lg font-bold">
            Scrambling: {outOf(counts.scrambles, counts.scrambleChances, 'veces sin green en regulación')}.
          </p>
          <StatTile
            label="Salidas de búnker"
            value={formatPct(stats.sandSavePct)}
            hint={outOf(counts.sandSaves, counts.sandChances, 'veces')}
          >
            <TrendChip kind="pct" trend={trendOf(METRICS.sand, stats, previous)} />
          </StatTile>
        </div>
      )
    case 'putting':
      return (
        <div className="grid grid-cols-2 gap-2">
          <StatTile
            label="Por hoyo"
            value={formatNumber(stats.puttsPerRound === null ? null : stats.puttsPerRound / 18, 2)}
          />
          <StatTile label="Por green" value={formatNumber(stats.puttsPerGir, 2)} hint="en regulación" />
          <StatTile label="1 putt" value={formatPct(stats.onePuttPct)} hint="de los hoyos" />
          <StatTile label="3 putts o más" value={formatPct(stats.threePuttPct)} hint="de los hoyos" />
        </div>
      )
    case 'penalties':
      return (
        <div className="grid grid-cols-2 gap-2">
          <StatTile label="Total" value={String(counts.penalties)} hint={`en ${stats.rounds} rondas`} />
        </div>
      )
    case 'par':
      return (
        <div className="space-y-2">
          {([3, 4, 5] as const).map((par) => {
            const trend = trendOf(
              { kind: 'number', higherIsBetter: false, value: (s) => s.averageByPar[par] },
              stats,
              previous,
            )
            return (
              <StatTile
                key={par}
                label={`Par ${par}`}
                value={formatNumber(stats.averageByPar[par], 2)}
                hint={`${formatOverPar(stats.averageByPar[par], par)} de media por hoyo`}
              >
                <TrendChip kind="number" trend={trend} />
              </StatTile>
            )
          })}
        </div>
      )
    case 'results':
      return (
        <Section title="Todos los resultados">
          <ScoreDistributionBars distribution={stats.scoreDistribution} />
        </Section>
      )
  }
}

export function StatDetailScreen({ page }: { page: StatPage }) {
  const { player, current, previous, stats, previousStats, perRound, comparison } = useStatsData()
  const info = STAT_PAGES[page]

  if (!player || !stats) {
    return (
      <Screen title={info.title} back="/stats">
        <EmptyState icon={<ChartColumn className="size-12" />} title="Aún no hay rondas terminadas">
          Las estadísticas aparecen al terminar tu primera ronda.
        </EmptyState>
      </Screen>
    )
  }

  const metric = info.metric ? METRICS[info.metric] : null
  const value = metric ? metric.value(stats) : null
  const trend = metric ? trendOf(metric, stats, previousStats) : null
  const series = metric ? seriesOf(metric, perRound) : []
  const roundsLabel = current.length === 1 ? '1 ronda' : `${current.length} rondas`

  return (
    <Screen title={info.title} subtitle={`${player.name} · ${roundsLabel}`} back="/stats">
      <div className="space-y-6">
        <p className="text-lg font-bold">{info.about}</p>

        {metric && (
          <div className="rounded-2xl border-4 border-black p-4">
            <p className="text-base font-extrabold uppercase">{info.valueLabel}</p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-6xl leading-none font-black tabular-nums">
                {formatStat(metric.kind, value)}
              </span>
              <TrendChip kind={metric.kind} trend={trend} />
            </div>
            <p className="mt-2 text-base font-bold">
              {trend
                ? `Antes: ${formatStat(metric.kind, trend.previous)}, en las ${previous.length} rondas anteriores.`
                : comparison}
            </p>
            {value === null && (
              <p className="mt-2 text-base font-bold">No hay datos de esto en estas rondas.</p>
            )}
          </div>
        )}

        <PageExtras page={page} stats={stats} previous={previousStats} />

        {metric && series.length >= 2 && (
          <Section title="Evolución">
            <LineChart
              kind={metric.kind}
              values={series.map((p) => p.value)}
              average={value}
              label={`Evolución de ${info.title.toLowerCase()} ronda a ronda`}
            />
            <div className="flex items-center justify-between gap-2 text-base font-bold">
              <span>{formatShortDate(series[0].round.startedAt)}</span>
              <span className="flex items-center gap-1.5">
                <svg width="24" height="4" aria-hidden="true">
                  <line x1="0" x2="24" y1="2" y2="2" stroke="#000" strokeWidth="3" strokeDasharray="5 4" />
                </svg>
                Media {formatStat(metric.kind, value)}
              </span>
              <span>{formatShortDate(series[series.length - 1].round.startedAt)}</span>
            </div>
          </Section>
        )}

        {metric && series.length > 0 && (
          <Section title="Ronda a ronda">
            <ul className="space-y-2">
              {[...series].reverse().map(({ round, value: roundValue }) => (
                <li key={round.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/rounds/${round.id}`)}
                    className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-black px-3 text-left active:bg-neutral-200"
                  >
                    <span className="w-16 shrink-0 text-base font-bold">{formatShortDate(round.startedAt)}</span>
                    <span className="min-w-0 flex-1 truncate text-lg font-extrabold">{round.course.name}</span>
                    <span className="text-xl font-black tabular-nums">{formatStat(metric.kind, roundValue)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </Screen>
  )
}
