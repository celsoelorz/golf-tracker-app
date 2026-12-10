import { ChartColumn, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react'
import { PlayerBadge } from '../components/Badges'
import { Section } from '../components/Fields'
import { EmptyState } from '../components/Feedback'
import { Screen } from '../components/Screen'
import { Segmented } from '../components/Segmented'
import { StatRow, TrendChip } from '../components/StatCharts'
import { roundTotals } from '../domain/scoring'
import {
  type Highlight,
  highlights,
  METRICS,
  type MetricKey,
  type StatsRange,
  seriesOf,
  trendOf,
} from '../domain/trends'
import {
  formatDelta,
  formatNumber,
  formatOverPar,
  formatPct,
  formatShortDate,
  formatStat,
} from '../lib/format'
import { navigate } from '../lib/router'
import { setStatsSelection } from '../state/statsSelection'
import { PAGE_FOR_METRIC, type StatPage } from './statPages'
import { useStatsData } from './useStatsData'

function open(page: StatPage) {
  navigate(`/stats/${page}`)
}

function HighlightRow({ highlight, good }: { highlight: Highlight; good: boolean }) {
  const { metric, trend } = highlight
  const Icon = good ? TrendingUp : TrendingDown
  return (
    <button
      type="button"
      onClick={() => open(PAGE_FOR_METRIC[metric.key])}
      className="flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 border-black p-2 pr-3 text-left active:bg-neutral-200"
    >
      <span
        className={`flex size-12 shrink-0 items-center justify-center rounded-xl text-white ${
          good ? 'bg-fairway' : 'bg-red-700'
        }`}
      >
        <Icon className="size-8" strokeWidth={3} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-extrabold uppercase">{good ? 'Lo que más mejora' : 'A vigilar'}</span>
        <span className="block text-xl leading-tight font-black">
          {metric.label} {formatDelta(metric.kind, trend.delta)}
        </span>
      </span>
      <ChevronRight className="size-7 shrink-0" strokeWidth={3} aria-hidden="true" />
    </button>
  )
}

export function StatsScreen() {
  const { playersWithRounds, playerId, range, current, stats, previousStats, perRound, comparison } =
    useStatsData()

  if (!playerId || !stats) {
    return (
      <Screen title="Estadísticas" nav>
        <EmptyState icon={<ChartColumn className="size-12" />} title="Aún no hay rondas terminadas">
          Las estadísticas aparecen al terminar tu primera ronda.
        </EmptyState>
      </Screen>
    )
  }

  const trend = (key: MetricKey) => trendOf(METRICS[key], stats, previousStats)
  const series = (key: MetricKey) => seriesOf(METRICS[key], perRound).map((p) => p.value)
  const { best, worst } = highlights(stats, previousStats)

  const distribution = stats.scoreDistribution
  const scoredHoles = Object.values(distribution).reduce((a, b) => a + b, 0)
  const share = (n: number) => formatPct(scoredHoles > 0 ? n / scoredHoles : null)
  const hasParAverages = ([3, 4, 5] as const).some((par) => stats.averageByPar[par] !== null)
  const { counts } = stats

  return (
    <Screen title="Estadísticas" nav>
      <div className="space-y-5">
        {playersWithRounds.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {playersWithRounds.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === playerId}
                onClick={() => setStatsSelection({ playerId: p.id })}
                className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 border-black py-1 pr-4 pl-1 text-lg font-extrabold ${
                  p.id === playerId ? 'bg-black text-white' : 'bg-white'
                }`}
              >
                <PlayerBadge playerId={p.id} initials={p.initials} color={p.color} size="sm" />
                {p.name.split(' ')[0]}
              </button>
            ))}
          </div>
        )}

        <Segmented<StatsRange>
          label="Rondas incluidas"
          options={[
            { value: 5, label: 'Últ. 5' },
            { value: 10, label: 'Últ. 10' },
            { value: 20, label: 'Últ. 20' },
            { value: 0, label: 'Todas' },
          ]}
          value={range}
          onChange={(value) => setStatsSelection({ range: value })}
        />

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => open('score')}
            className="block w-full rounded-2xl bg-fairway p-4 text-left text-white active:bg-black"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-base font-extrabold uppercase">Media 18 hoyos</span>
              <ChevronRight className="size-7" strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-6xl leading-none font-black tabular-nums">
                {formatNumber(stats.averageGross18)}
              </span>
              <TrendChip kind="number" trend={trend('score')} onDark />
            </span>
            <span className="mt-1 block text-lg font-bold">
              {stats.bestGross18 !== null ? `Mejor: ${stats.bestGross18}` : 'Sin rondas de 18 hoyos'}
              {stats.averageStableford !== null &&
                ` · Stableford: ${formatNumber(stats.averageStableford)} pts`}
            </span>
          </button>
          <p className="text-base font-bold">{comparison}</p>
        </div>

        {(best || worst) && (
          <div className="space-y-2">
            {best && <HighlightRow highlight={best} good />}
            {worst && <HighlightRow highlight={worst} good={false} />}
          </div>
        )}

        <div className="space-y-2">
          {stats.fairwayPct !== null && (
            <StatRow
              title="Calles"
              kind="pct"
              value={formatPct(stats.fairwayPct)}
              trend={trend('fairways')}
              details={`Izq. ${formatPct(stats.missLeftPct)} · Der. ${formatPct(stats.missRightPct)}`}
              series={series('fairways')}
              onClick={() => open('fairways')}
            />
          )}
          {stats.girPct !== null && (
            <StatRow
              title="Greens en regulación"
              kind="pct"
              value={formatPct(stats.girPct)}
              trend={trend('greens')}
              details={`${counts.girHit} de ${counts.girPossible} greens`}
              series={series('greens')}
              onClick={() => open('greens')}
            />
          )}
          {(stats.scramblingPct !== null || stats.sandSavePct !== null) && (
            <StatRow
              title="Recuperar"
              kind="pct"
              value={formatPct(stats.scramblingPct)}
              trend={trend('scrambling')}
              details={`Scrambling · Búnker ${formatPct(stats.sandSavePct)}`}
              series={series('scrambling')}
              onClick={() => open('recovery')}
            />
          )}
          {stats.puttsPerRound !== null && (
            <StatRow
              title="Putting"
              kind="number"
              value={formatNumber(stats.puttsPerRound)}
              trend={trend('putts')}
              details={`Por ronda · ${formatNumber(stats.puttsPerGir, 2)} por green`}
              series={series('putts')}
              onClick={() => open('putting')}
            />
          )}
          {stats.penaltiesPerRound !== null && (
            <StatRow
              title="Penalidades"
              kind="number"
              value={formatNumber(stats.penaltiesPerRound)}
              trend={trend('penalties')}
              details="Por ronda"
              series={series('penalties')}
              onClick={() => open('penalties')}
            />
          )}
          {hasParAverages && (
            <StatRow title="Media por par" kind="number" onClick={() => open('par')}>
              <span className="mt-1 grid grid-cols-3 gap-2">
                {([3, 4, 5] as const).map((par) => (
                  <span key={par}>
                    <span className="block text-3xl leading-tight font-black tabular-nums">
                      {formatNumber(stats.averageByPar[par])}
                    </span>
                    <span className="block text-base leading-tight font-bold">
                      Par {par}
                      <br />
                      {formatOverPar(stats.averageByPar[par], par)}
                    </span>
                  </span>
                ))}
              </span>
            </StatRow>
          )}
          {stats.parOrBetterPct !== null && (
            <StatRow
              title="Resultados"
              kind="pct"
              value={formatStat('pct', stats.parOrBetterPct)}
              trend={trend('parOrBetter')}
              details={`Par o mejor · Bogey ${share(distribution.bogey)} · Doble o peor ${share(
                distribution.doubleBogey + distribution.worse,
              )}`}
              series={series('parOrBetter')}
              onClick={() => open('results')}
            />
          )}
        </div>

        <Section title="Rondas incluidas">
          <ul className="space-y-2">
            {current.map((r) => {
              const p = r.players.find((x) => x.playerId === playerId)
              if (!p) return null
              const t = roundTotals(r, p)
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/rounds/${r.id}`)}
                    className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-black px-3 text-left"
                  >
                    <span className="w-16 shrink-0 text-base font-bold">{formatShortDate(r.startedAt)}</span>
                    <span className="min-w-0 flex-1 truncate text-lg font-extrabold">{r.course.name}</span>
                    <span className="text-lg font-black tabular-nums">
                      {t.gross}
                      {r.format === 'stableford' && ` · ${t.stableford} pts`}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </Section>
      </div>
    </Screen>
  )
}
