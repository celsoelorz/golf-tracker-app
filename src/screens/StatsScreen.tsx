import { ChartColumn } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PlayerBadge } from '../components/Badges'
import { Section } from '../components/Fields'
import { EmptyState } from '../components/Feedback'
import { Screen } from '../components/Screen'
import { Segmented } from '../components/Segmented'
import { roundTotals } from '../domain/scoring'
import { finishedRoundsOf, playerStats } from '../domain/stats'
import { formatNumber, formatPct, formatShortDate, formatToPar } from '../lib/format'
import { navigate } from '../lib/router'
import { SCORE_TYPE_BAR, SCORE_TYPE_LABELS } from '../lib/scoreStyle'
import { useGolfStore } from '../state/useGolfStore'
import type { Id, ScoreType } from '../types/golf'

type Range = 5 | 10 | 20 | 0

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border-2 border-black p-3">
      <p className="text-sm font-extrabold uppercase">{label}</p>
      <p className="text-3xl leading-tight font-black tabular-nums">{value}</p>
      {hint && <p className="text-sm font-bold">{hint}</p>}
    </div>
  )
}

export function StatsScreen() {
  const players = useGolfStore((s) => s.players)
  const rounds = useGolfStore((s) => s.rounds)
  const ownerId = useGolfStore((s) => s.settings.ownerPlayerId)

  const playersWithRounds = useMemo(
    () => players.filter((p) => finishedRoundsOf(rounds, p.id).length > 0),
    [players, rounds],
  )
  const [chosenId, setChosenId] = useState<Id | null>(null)
  const [range, setRange] = useState<Range>(10)

  const playerId =
    chosenId ??
    (playersWithRounds.some((p) => p.id === ownerId) ? ownerId : (playersWithRounds[0]?.id ?? null))

  const playerRounds = useMemo(() => {
    if (!playerId) return []
    const all = finishedRoundsOf(rounds, playerId)
    return range === 0 ? all : all.slice(0, range)
  }, [rounds, playerId, range])

  const stats = useMemo(
    () => (playerId ? playerStats(playerRounds, playerId) : null),
    [playerRounds, playerId],
  )

  if (!playerId || !stats || stats.rounds === 0) {
    return (
      <Screen title="Estadísticas" nav>
        <EmptyState icon={<ChartColumn className="size-12" />} title="Aún no hay rondas terminadas">
          Las estadísticas aparecen al terminar tu primera ronda.
        </EmptyState>
      </Screen>
    )
  }

  const distributionTotal = Object.values(stats.scoreDistribution).reduce((a, b) => a + b, 0)
  const fairwayKnown = stats.fairwayPct !== null

  return (
    <Screen title="Estadísticas" nav>
      <div className="space-y-6">
        {playersWithRounds.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {playersWithRounds.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === playerId}
                onClick={() => setChosenId(p.id)}
                className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 border-black py-1 pr-4 pl-1 text-lg font-extrabold ${
                  p.id === playerId ? 'bg-black text-white' : 'bg-white'
                }`}
              >
                <PlayerBadge initials={p.initials} color={p.color} size="sm" />
                {p.name.split(' ')[0]}
              </button>
            ))}
          </div>
        )}

        <Segmented<Range>
          label="Rondas incluidas"
          options={[
            { value: 5, label: 'Últ. 5' },
            { value: 10, label: 'Últ. 10' },
            { value: 20, label: 'Últ. 20' },
            { value: 0, label: 'Todas' },
          ]}
          value={range}
          onChange={setRange}
        />

        <div className="grid grid-cols-2 gap-2">
          <Tile label="Rondas" value={String(stats.rounds)} hint={`${stats.holes} hoyos`} />
          <Tile
            label="Media 18 h"
            value={formatNumber(stats.averageGross18)}
            hint={stats.bestGross18 !== null ? `Mejor: ${stats.bestGross18}` : 'Sin rondas de 18'}
          />
          <Tile label="Stableford 18 h" value={formatNumber(stats.averageStableford)} hint="puntos de media" />
          <Tile label="Putts / ronda" value={formatNumber(stats.puttsPerRound)} hint={`${formatNumber(stats.puttsPerGir, 2)} por green`} />
          <Tile label="Calles" value={formatPct(stats.fairwayPct)} hint="par 4 y 5" />
          <Tile label="Greens (GIR)" value={formatPct(stats.girPct)} />
          <Tile label="Scrambling" value={formatPct(stats.scramblingPct)} hint="par sin GIR" />
          <Tile label="Sand saves" value={formatPct(stats.sandSavePct)} />
          <Tile label="Penalidades" value={formatNumber(stats.penaltiesPerRound)} hint="por ronda" />
        </div>

        {fairwayKnown && (
          <Section title="Salidas">
            <div className="flex h-16 overflow-hidden rounded-2xl border-2 border-black text-lg font-black">
              {[
                { label: 'Izq.', value: stats.missLeftPct ?? 0, className: 'bg-white text-black' },
                { label: 'Calle', value: stats.fairwayPct ?? 0, className: 'bg-fairway text-white' },
                { label: 'Der.', value: stats.missRightPct ?? 0, className: 'bg-white text-black' },
              ].map((seg, i) => (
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
          </Section>
        )}

        <Section title="Media por par">
          <div className="grid grid-cols-3 gap-2">
            {([3, 4, 5] as const).map((par) => {
              const avg = stats.averageByPar[par]
              return (
                <Tile
                  key={par}
                  label={`Par ${par}`}
                  value={formatNumber(avg, 2)}
                  hint={avg === null ? undefined : formatToPar(Math.round((avg - par) * 100) / 100).replace('.', ',')}
                />
              )
            })}
          </div>
        </Section>

        {distributionTotal > 0 && (
          <Section title="Resultados por hoyo">
            <ul className="space-y-2">
              {(Object.keys(SCORE_TYPE_LABELS) as ScoreType[]).map((type) => {
                const count = stats.scoreDistribution[type]
                const pct = count / distributionTotal
                return (
                  <li key={type} className="flex items-center gap-2">
                    <span className="w-28 shrink-0 text-base font-extrabold">{SCORE_TYPE_LABELS[type]}</span>
                    <span className="h-8 flex-1 overflow-hidden rounded-lg border-2 border-black">
                      <span
                        className={`block h-full ${SCORE_TYPE_BAR[type]}`}
                        style={{ width: `${pct * 100}%` }}
                      />
                    </span>
                    <span className="w-16 shrink-0 text-right text-lg font-black tabular-nums">
                      {Math.round(pct * 100)} %
                    </span>
                  </li>
                )
              })}
            </ul>
          </Section>
        )}

        <Section title="Rondas incluidas">
          <ul className="space-y-2">
            {playerRounds.map((r) => {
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
