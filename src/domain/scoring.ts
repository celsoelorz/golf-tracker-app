import type {
  Hole,
  HoleResult,
  HoleScore,
  Round,
  RoundPlayer,
  RoundTotals,
  ScoreType,
} from '../types/golf'
import { allocateHandicapStrokes } from './handicap'

export function stablefordPoints(par: number, strokes: number, handicapStrokes: number): number {
  return Math.max(0, par + handicapStrokes + 2 - strokes)
}

/** El hoyo está apuntado: hay golpes o la bola se levantó. */
export function isHoleDone(score: HoleScore | undefined): boolean {
  return !!score && (score.pickedUp === true || score.strokes !== null)
}

export function scoreType(toPar: number): ScoreType {
  if (toPar <= -2) return 'eagleOrBetter'
  if (toPar === -1) return 'birdie'
  if (toPar === 0) return 'par'
  if (toPar === 1) return 'bogey'
  if (toPar === 2) return 'doubleBogey'
  return 'worse'
}

export function holeResult(
  hole: Hole,
  score: HoleScore | undefined,
  handicapStrokes: number,
): HoleResult {
  const pickedUp = score?.pickedUp === true
  const strokes = pickedUp ? null : (score?.strokes ?? null)
  const putts = score?.putts

  let gir: boolean | null = null
  if (strokes !== null && putts !== undefined && putts <= strokes) {
    gir = strokes - putts <= hole.par - 2
  }

  return {
    holeNumber: hole.number,
    par: hole.par,
    strokeIndex: hole.strokeIndex,
    strokes,
    pickedUp,
    handicapStrokes,
    net: strokes === null ? null : strokes - handicapStrokes,
    toPar: strokes === null ? null : strokes - hole.par,
    stablefordPoints: pickedUp
      ? 0
      : strokes === null
        ? null
        : stablefordPoints(hole.par, strokes, handicapStrokes),
    gir,
    scrambled: gir === false && strokes !== null ? strokes <= hole.par : null,
    sandSave: score?.greensideBunker && strokes !== null ? strokes <= hole.par : null,
  }
}

/** Hoyos de la ronda en orden de juego. */
export function playedHoles(round: Round): Hole[] {
  return round.holeOrder
    .map((n) => round.course.holes.find((h) => h.number === n))
    .filter((h): h is Hole => h !== undefined)
}

export function handicapStrokesFor(round: Round, player: RoundPlayer): Record<number, number> {
  return allocateHandicapStrokes(player.playingHandicap, playedHoles(round))
}

/** Resultados hoyo a hoyo de un jugador, en orden de juego. */
export function playerHoleResults(round: Round, player: RoundPlayer): HoleResult[] {
  const strokesByHole = handicapStrokesFor(round, player)
  return playedHoles(round).map((hole) =>
    holeResult(hole, player.scores[hole.number], strokesByHole[hole.number] ?? 0),
  )
}

export function totalsFromResults(
  results: HoleResult[],
  scores: Record<number, HoleScore>,
): RoundTotals {
  const totals: RoundTotals = {
    holesPlayed: 0,
    holesTotal: results.length,
    gross: 0,
    net: 0,
    toPar: 0,
    stableford: 0,
    putts: null,
    fairways: { hit: 0, left: 0, right: 0, possible: 0 },
    gir: { hit: 0, possible: 0 },
    penalties: 0,
    pickups: 0,
  }

  for (const r of results) {
    const score = scores[r.holeNumber]
    if (!isHoleDone(score)) continue
    totals.holesPlayed++

    // Bola levantada: cuenta como doble bogey neto (criterio WHS).
    const strokes = r.pickedUp ? r.par + 2 + r.handicapStrokes : (r.strokes ?? 0)
    if (r.pickedUp) totals.pickups++
    totals.gross += strokes
    totals.net += strokes - r.handicapStrokes
    totals.toPar += strokes - r.par
    totals.stableford += r.stablefordPoints ?? 0

    if (score?.putts !== undefined && !r.pickedUp) {
      totals.putts = (totals.putts ?? 0) + score.putts
    }
    if (r.par >= 4 && score?.fairway) {
      totals.fairways.possible++
      totals.fairways[score.fairway]++
    }
    if (r.gir !== null) {
      totals.gir.possible++
      if (r.gir) totals.gir.hit++
    }
    totals.penalties += score?.penalties ?? 0
  }
  return totals
}

export function roundTotals(round: Round, player: RoundPlayer): RoundTotals {
  return totalsFromResults(playerHoleResults(round, player), player.scores)
}

/** Totales de una parte de la ronda (ida o vuelta) a partir de resultados ya calculados. */
export function subtotal(
  results: HoleResult[],
  scores: Record<number, HoleScore>,
  holeNumbers: number[],
): RoundTotals {
  return totalsFromResults(
    results.filter((r) => holeNumbers.includes(r.holeNumber)),
    scores,
  )
}
