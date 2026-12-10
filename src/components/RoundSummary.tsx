import { useMemo } from 'react'
import { roundTotals } from '../domain/scoring'
import { formatPct, formatPlayingHandicap, formatToPar } from '../lib/format'
import type { Round } from '../types/golf'
import { PlayerBadge } from './Badges'

/** Resumen por jugador: golpes, neto, puntos y, si se apuntaron, putts, calles y greens. */
export function RoundSummary({ round }: { round: Round }) {
  const rows = useMemo(
    () => round.players.map((p) => ({ player: p, totals: roundTotals(round, p) })),
    [round],
  )
  const ranked = [...rows].sort((a, b) =>
    round.format === 'stableford'
      ? b.totals.stableford - a.totals.stableford
      : a.totals.net - b.totals.net,
  )

  return (
    <ol className="space-y-3">
      {ranked.map(({ player, totals }, position) => (
        <li key={player.playerId} className="rounded-2xl border-2 border-black p-3">
          <div className="flex items-center gap-3">
            {round.players.length > 1 && (
              <span className="w-6 text-2xl font-black tabular-nums">{position + 1}</span>
            )}
            <PlayerBadge playerId={player.playerId} initials={player.initials} color={player.color} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xl font-black">{player.name}</p>
              <p className="text-base font-bold">
                Hcp juego {formatPlayingHandicap(player.playingHandicap)} · {totals.holesPlayed}/
                {totals.holesTotal} hoyos
              </p>
            </div>
            <div className="text-right">
              {round.format === 'stableford' ? (
                <>
                  <p className="text-3xl leading-none font-black tabular-nums">{totals.stableford}</p>
                  <p className="text-sm font-bold">puntos</p>
                </>
              ) : (
                <>
                  <p className="text-3xl leading-none font-black tabular-nums">{totals.net}</p>
                  <p className="text-sm font-bold">neto</p>
                </>
              )}
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-4 gap-1 text-center">
            <SummaryItem label="Golpes" value={totals.holesPlayed ? String(totals.gross) : '–'} />
            <SummaryItem label="Al par" value={totals.holesPlayed ? formatToPar(totals.toPar) : '–'} />
            <SummaryItem
              label={round.format === 'stableford' ? 'Neto' : 'Puntos'}
              value={
                totals.holesPlayed
                  ? String(round.format === 'stableford' ? totals.net : totals.stableford)
                  : '–'
              }
            />
            <SummaryItem label="Putts" value={totals.putts === null ? '–' : String(totals.putts)} />
            {player.trackStats && (
              <>
                <SummaryItem
                  label="Calles"
                  value={
                    totals.fairways.possible
                      ? `${totals.fairways.hit}/${totals.fairways.possible}`
                      : '–'
                  }
                />
                <SummaryItem
                  label="Greens"
                  value={totals.gir.possible ? `${totals.gir.hit}/${totals.gir.possible}` : '–'}
                />
                <SummaryItem
                  label="GIR %"
                  value={totals.gir.possible ? formatPct(totals.gir.hit / totals.gir.possible) : '–'}
                />
                <SummaryItem label="Penal." value={String(totals.penalties)} />
              </>
            )}
          </dl>
        </li>
      ))}
    </ol>
  )
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-neutral-100 px-1 py-1.5">
      <dt className="text-xs font-extrabold uppercase">{label}</dt>
      <dd className="text-xl font-black tabular-nums">{value}</dd>
    </div>
  )
}
