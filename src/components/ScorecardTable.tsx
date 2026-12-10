import { useMemo } from 'react'
import { playerHoleResults, subtotal, totalsFromResults } from '../domain/scoring'
import { formatPlayingHandicap, formatToPar } from '../lib/format'
import { scoreMarkClass } from '../lib/scoreStyle'
import type { HoleResult, Round, RoundTotals } from '../types/golf'
import { PlayerBadge } from './Badges'

interface ScorecardTableProps {
  round: Round
  mode: 'strokes' | 'points'
  currentHole?: number
  onHoleClick?: (holeNumber: number) => void
}

/** Tarjeta en vertical (un hoyo por fila): cabe en el móvil sin girarlo. */
export function ScorecardTable({ round, mode, currentHole, onHoleClick }: ScorecardTableProps) {
  const holes = useMemo(
    () =>
      round.course.holes
        .filter((h) => round.holeOrder.includes(h.number))
        .sort((a, b) => a.number - b.number),
    [round.course.holes, round.holeOrder],
  )
  const results = useMemo(
    () =>
      round.players.map((p) => {
        const list = playerHoleResults(round, p)
        return new Map(list.map((r) => [r.holeNumber, r]))
      }),
    [round],
  )

  const front = holes.filter((h) => h.number <= 9)
  const back = holes.filter((h) => h.number >= 10)
  const showSubtotals = front.length > 0 && back.length > 0

  const totalsFor = (holeNumbers: number[]) =>
    round.players.map((p, i) =>
      subtotal([...results[i].values()], p.scores, holeNumbers),
    )

  const renderTotalRow = (label: string, totals: RoundTotals[], parSum: number, strong = false) => (
    <tr className={strong ? 'bg-black text-white' : 'bg-neutral-200'}>
      <th scope="row" className="py-2 pl-2 text-left text-sm font-black uppercase" colSpan={2}>
        {label}
      </th>
      <td className="text-center text-base font-black tabular-nums">{parSum}</td>
      {totals.map((t, i) => (
        <td key={round.players[i].playerId} className="py-2 text-center tabular-nums">
          {t.holesPlayed === 0 ? (
            '–'
          ) : mode === 'points' ? (
            <span className="text-xl font-black">{t.stableford}</span>
          ) : (
            <span className="flex flex-col leading-tight">
              <span className="text-xl font-black">{t.gross}</span>
              <span className="text-xs font-bold">{formatToPar(t.toPar)}</span>
            </span>
          )}
        </td>
      ))}
    </tr>
  )

  const renderCell = (r: HoleResult | undefined) => {
    if (!r) return null
    if (r.pickedUp) return <span className="text-xl font-black">X</span>
    if (r.strokes === null) return null
    if (mode === 'points') {
      return <span className="text-xl font-black tabular-nums">{r.stablefordPoints}</span>
    }
    return (
      <span
        className={`inline-flex size-9 items-center justify-center text-xl font-black tabular-nums ${scoreMarkClass(r.toPar)}`}
      >
        {r.strokes}
      </span>
    )
  }

  const renderHoleRows = (list: typeof holes) =>
    list.map((hole) => {
      const isCurrent = hole.number === currentHole
      return (
        <tr
          key={hole.number}
          onClick={onHoleClick ? () => onHoleClick(hole.number) : undefined}
          className={`border-b border-neutral-300 ${isCurrent ? 'bg-flag' : ''} ${onHoleClick ? 'cursor-pointer active:bg-neutral-200' : ''}`}
        >
          <th scope="row" className="py-1.5 pl-2 text-left text-lg font-black tabular-nums">
            {hole.number}
          </th>
          <td className="text-center text-base font-bold tabular-nums">{hole.par}</td>
          <td className="text-center text-sm font-semibold tabular-nums">{hole.strokeIndex}</td>
          {round.players.map((p, i) => {
            const r = results[i].get(hole.number)
            return (
              <td key={p.playerId} className="py-1 text-center">
                <span className="relative inline-flex items-center justify-center">
                  {renderCell(r)}
                  {r && r.handicapStrokes > 0 && (
                    <span
                      className="absolute -top-1 -right-2 text-[0.6rem] leading-none font-black"
                      aria-label={`Recibe ${r.handicapStrokes}`}
                    >
                      {'•'.repeat(r.handicapStrokes)}
                    </span>
                  )}
                </span>
              </td>
            )
          })}
        </tr>
      )
    })

  const allTotals = round.players.map((p, i) => totalsFromResults([...results[i].values()], p.scores))
  const parOf = (list: typeof holes) => list.reduce((sum, h) => sum + h.par, 0)

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-black">
      <table className="w-full table-fixed border-collapse">
        <colgroup>
          <col className="w-11" />
          <col className="w-9" />
          <col className="w-10" />
          {round.players.map((p) => (
            <col key={p.playerId} />
          ))}
        </colgroup>
        <thead className="bg-black text-white">
          <tr>
            <th scope="col" className="py-2 pl-2 text-left text-xs font-black uppercase">
              Hoyo
            </th>
            <th scope="col" className="text-center text-xs font-black uppercase">
              Par
            </th>
            <th scope="col" className="text-center text-xs font-black uppercase">
              Hcp
            </th>
            {round.players.map((p) => (
              <th key={p.playerId} scope="col" className="py-1.5 text-center">
                <span className="flex flex-col items-center gap-0.5">
                  <PlayerBadge playerId={p.playerId} initials={p.initials} color={p.color} size="sm" />
                  <span className="text-xs font-bold">({formatPlayingHandicap(p.playingHandicap)})</span>
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {renderHoleRows(front)}
          {showSubtotals && renderTotalRow('Ida', totalsFor(front.map((h) => h.number)), parOf(front))}
          {renderHoleRows(back)}
          {showSubtotals && renderTotalRow('Vuelta', totalsFor(back.map((h) => h.number)), parOf(back))}
          {renderTotalRow(mode === 'points' ? 'Puntos' : 'Total', allTotals, parOf(holes), true)}
        </tbody>
      </table>
    </div>
  )
}
