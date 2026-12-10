import type { Id, PlayerStats, Round, ScoreType } from '../types/golf'
import { isHoleDone, playerHoleResults, scoreType, totalsFromResults } from './scoring'

function ratio(numerator: number, denominator: number): number | null {
  return denominator > 0 ? numerator / denominator : null
}

function average(values: number[]): number | null {
  return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : null
}

/** Rondas terminadas en las que jugó `playerId`, de la más reciente a la más antigua. */
export function finishedRoundsOf(rounds: Round[], playerId: Id): Round[] {
  return rounds
    .filter((r) => r.status === 'finished' && r.players.some((p) => p.playerId === playerId))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

/**
 * Estadísticas de un jugador sobre las rondas terminadas que se le pasan.
 * Los porcentajes solo cuentan los hoyos donde se apuntó ese dato.
 */
export function playerStats(rounds: Round[], playerId: Id): PlayerStats {
  const gross18: number[] = []
  const stableford18: number[] = []
  const strokesByPar: Record<3 | 4 | 5, number[]> = { 3: [], 4: [], 5: [] }
  const girByPar: Record<3 | 4 | 5, { hit: number; possible: number }> = {
    3: { hit: 0, possible: 0 },
    4: { hit: 0, possible: 0 },
    5: { hit: 0, possible: 0 },
  }
  const distribution: Record<ScoreType, number> = {
    eagleOrBetter: 0,
    birdie: 0,
    par: 0,
    bogey: 0,
    doubleBogey: 0,
    worse: 0,
  }

  let roundCount = 0
  let holes = 0
  let puttHoles = 0
  let putts = 0
  let onePutts = 0
  let threePutts = 0
  let girPuttHoles = 0
  let girPutts = 0
  let fairwayPossible = 0
  let fairwayHit = 0
  let missLeft = 0
  let missRight = 0
  let girPossible = 0
  let girHit = 0
  let scrambleChances = 0
  let scrambles = 0
  let sandChances = 0
  let sandSaves = 0
  let statsHoles = 0
  let penalties = 0

  for (const round of finishedRoundsOf(rounds, playerId)) {
    const player = round.players.find((p) => p.playerId === playerId)
    if (!player) continue
    roundCount++

    const results = playerHoleResults(round, player)
    const totals = totalsFromResults(results, player.scores)
    if (totals.holesTotal === 18 && totals.holesPlayed === 18) {
      gross18.push(totals.gross)
      stableford18.push(totals.stableford)
    }

    for (const r of results) {
      const score = player.scores[r.holeNumber]
      if (!isHoleDone(score)) continue
      holes++

      if (r.strokes !== null && r.toPar !== null) {
        if (r.par === 3 || r.par === 4 || r.par === 5) strokesByPar[r.par].push(r.strokes)
        distribution[scoreType(r.toPar)]++
      }

      if (score?.putts !== undefined && !r.pickedUp) {
        puttHoles++
        putts += score.putts
        if (score.putts === 1) onePutts++
        if (score.putts >= 3) threePutts++
        if (r.gir) {
          girPuttHoles++
          girPutts += score.putts
        }
      }
      if (r.par >= 4 && score?.fairway) {
        fairwayPossible++
        if (score.fairway === 'hit') fairwayHit++
        if (score.fairway === 'left') missLeft++
        if (score.fairway === 'right') missRight++
      }
      if (r.gir !== null) {
        girPossible++
        if (r.gir) girHit++
        if (r.par === 3 || r.par === 4 || r.par === 5) {
          girByPar[r.par].possible++
          if (r.gir) girByPar[r.par].hit++
        }
      }
      if (r.scrambled !== null) {
        scrambleChances++
        if (r.scrambled) scrambles++
      }
      if (r.sandSave !== null) {
        sandChances++
        if (r.sandSave) sandSaves++
      }
      if (player.trackStats) {
        statsHoles++
        penalties += score?.penalties ?? 0
      }
    }
  }

  const puttsPerHole = ratio(putts, puttHoles)
  const scoredHoles = Object.values(distribution).reduce((a, b) => a + b, 0)
  const parOrBetter = distribution.eagleOrBetter + distribution.birdie + distribution.par
  const penaltiesPerHole = ratio(penalties, statsHoles)

  return {
    playerId,
    rounds: roundCount,
    holes,
    averageGross18: average(gross18),
    bestGross18: gross18.length > 0 ? Math.min(...gross18) : null,
    averageStableford: average(stableford18),
    puttsPerRound: puttsPerHole === null ? null : puttsPerHole * 18,
    puttsPerGir: ratio(girPutts, girPuttHoles),
    fairwayPct: ratio(fairwayHit, fairwayPossible),
    missLeftPct: ratio(missLeft, fairwayPossible),
    missRightPct: ratio(missRight, fairwayPossible),
    girPct: ratio(girHit, girPossible),
    scramblingPct: ratio(scrambles, scrambleChances),
    sandSavePct: ratio(sandSaves, sandChances),
    penaltiesPerRound: penaltiesPerHole === null ? null : penaltiesPerHole * 18,
    averageByPar: {
      3: average(strokesByPar[3]),
      4: average(strokesByPar[4]),
      5: average(strokesByPar[5]),
    },
    scoreDistribution: distribution,
    parOrBetterPct: ratio(parOrBetter, scoredHoles),
    girByPar: {
      3: ratio(girByPar[3].hit, girByPar[3].possible),
      4: ratio(girByPar[4].hit, girByPar[4].possible),
      5: ratio(girByPar[5].hit, girByPar[5].possible),
    },
    onePuttPct: ratio(onePutts, puttHoles),
    threePuttPct: ratio(threePutts, puttHoles),
    counts: {
      rounds18: gross18.length,
      fairwayHit,
      fairwayPossible,
      girHit,
      girPossible,
      scrambles,
      scrambleChances,
      sandSaves,
      sandChances,
      putts,
      puttHoles,
      penalties,
    },
  }
}
