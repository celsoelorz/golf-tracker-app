import { describe, expect, it } from 'vitest'
import type { Course, Hole, Par, Player, Round } from '../types/golf'
import { celebrationKind, holeCelebrations } from './celebration'
import { allocateHandicapStrokes, courseHandicap, playingHandicap } from './handicap'
import { createRound, holeOrderFor, pendingHoles, updateScore } from './round'
import { holeResult, roundTotals, stablefordPoints } from './scoring'
import { playerStats } from './stats'
import { highlights, METRICS, perRoundStats, seriesOf, statsWindows, trendOf } from './trends'

// Pares y hándicaps de hoyo de un campo típico (par 72).
const PARS: Par[] = [4, 5, 3, 4, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4]
const SIS = [7, 1, 17, 11, 3, 13, 15, 5, 9, 8, 12, 18, 2, 10, 4, 16, 6, 14]

function makeCourse(): Course {
  return {
    id: 'c1',
    name: 'Test',
    holes: PARS.map((par, i): Hole => ({ number: i + 1, par, strokeIndex: SIS[i], lengths: {} })),
    tees: [{ id: 't1', name: 'Amarillas', color: '#facc15', courseRating: 71.4, slope: 130 }],
    createdAt: '',
    updatedAt: '',
  }
}

const player: Player = {
  id: 'p1',
  name: 'Celso',
  initials: 'CEL',
  handicapIndex: 14.3,
  color: '#000',
  createdAt: '',
  updatedAt: '',
}

describe('hándicap', () => {
  it('calcula el hándicap de campo WHS de 18 hoyos', () => {
    const course = makeCourse()
    // 14,3 × 130/113 + (71,4 − 72) = 15,85…
    expect(courseHandicap(14.3, course.tees[0], course.holes, 18)).toBeCloseTo(15.851, 2)
    expect(playingHandicap(15.851, 100)).toBe(16)
    expect(playingHandicap(15.851, 95)).toBe(15)
  })

  it('usa la mitad para 9 hoyos de un campo de 18', () => {
    const course = makeCourse()
    expect(courseHandicap(14.3, course.tees[0], course.holes, 9)).toBeCloseTo(7.93, 2)
  })

  it('sin slope usa el hándicap exacto', () => {
    expect(courseHandicap(10, {}, makeCourse().holes, 18)).toBe(10)
  })

  it('reparte los golpes por hándicap del hoyo', () => {
    const holes = makeCourse().holes
    const strokes = allocateHandicapStrokes(20, holes)
    expect(strokes[2]).toBe(2) // HCP 1
    expect(strokes[13]).toBe(2) // HCP 2
    expect(strokes[5]).toBe(1) // HCP 3
    expect(strokes[12]).toBe(1) // HCP 18
    expect(Object.values(strokes).reduce((a, b) => a + b, 0)).toBe(20)
  })

  it('un hándicap plus devuelve golpes en los hoyos más fáciles', () => {
    const strokes = allocateHandicapStrokes(-2, makeCourse().holes)
    expect(strokes[12]).toBe(-1) // HCP 18
    expect(strokes[3]).toBe(-1) // HCP 17
    expect(strokes[2]).toBe(0)
  })

  it('con 9 hoyos ordena solo los que se juegan', () => {
    const front = makeCourse().holes.filter((h) => h.number <= 9)
    const strokes = allocateHandicapStrokes(8, front)
    expect(strokes[3]).toBe(0) // el más fácil de la ida (HCP 17)
    expect(Object.values(strokes).reduce((a, b) => a + b, 0)).toBe(8)
  })
})

describe('puntuación', () => {
  it('calcula puntos Stableford', () => {
    expect(stablefordPoints(4, 4, 0)).toBe(2)
    expect(stablefordPoints(4, 5, 1)).toBe(2)
    expect(stablefordPoints(4, 3, 1)).toBe(4)
    expect(stablefordPoints(4, 9, 1)).toBe(0)
  })

  it('deduce green en regulación, scrambling y sand save', () => {
    const hole: Hole = { number: 1, par: 4, strokeIndex: 1, lengths: {} }
    expect(holeResult(hole, { strokes: 4, putts: 2 }, 0).gir).toBe(true)
    const scramble = holeResult(hole, { strokes: 4, putts: 1, greensideBunker: true }, 0)
    expect(scramble.gir).toBe(false)
    expect(scramble.scrambled).toBe(true)
    expect(scramble.sandSave).toBe(true)
    expect(holeResult(hole, { strokes: 4 }, 0).gir).toBeNull()
  })

  it('una bola levantada vale 0 puntos y cuenta como doble bogey neto', () => {
    const course = makeCourse()
    let round = createRound({
      course,
      selection: 'front9',
      format: 'stableford',
      players: [{ player, tee: course.tees[0], playingHandicap: 8, trackStats: true }],
    })
    round = updateScore(round, 0, 1, { strokes: 5, putts: 2, fairway: 'hit' })
    round = updateScore(round, 0, 2, { strokes: null, pickedUp: true })
    const totals = roundTotals(round, round.players[0])
    expect(totals.holesPlayed).toBe(2)
    expect(totals.pickups).toBe(1)
    // Hoyo 1: par 4, recibe 1 → 5 golpes = 2 pts. Hoyo 2: levantada = 0 pts.
    expect(totals.stableford).toBe(2)
    // Hoyo 2 levantado: par 5 + 2 + 1 golpe recibido = 8.
    expect(totals.gross).toBe(5 + 8)
    expect(totals.fairways).toEqual({ hit: 1, left: 0, right: 0, possible: 1 })
    expect(pendingHoles(round)).toEqual([3, 4, 5, 6, 7, 8, 9])
  })
})

describe('rondas y estadísticas', () => {
  it('sale por el 10 cuando se pide', () => {
    expect(holeOrderFor(makeCourse(), 'from10')).toEqual([
      10, 11, 12, 13, 14, 15, 16, 17, 18, 1, 2, 3, 4, 5, 6, 7, 8, 9,
    ])
  })

  it('calcula medias de 18 hoyos y porcentajes', () => {
    const course = makeCourse()
    let round = createRound({
      course,
      selection: 'all',
      format: 'stroke',
      players: [{ player, tee: course.tees[0], playingHandicap: 16, trackStats: true }],
    })
    for (const hole of course.holes) {
      round = updateScore(round, 0, hole.number, {
        strokes: hole.par + 1,
        putts: 2,
        fairway: hole.par >= 4 ? 'left' : undefined,
      })
    }
    round = { ...round, status: 'finished' }
    const stats = playerStats([round], 'p1')
    expect(stats.rounds).toBe(1)
    expect(stats.averageGross18).toBe(90)
    expect(stats.puttsPerRound).toBe(36)
    expect(stats.girPct).toBe(0)
    expect(stats.missLeftPct).toBe(1)
    expect(stats.scoreDistribution.bogey).toBe(18)
    expect(stats.averageByPar[3]).toBe(4)
  })
})

describe('tendencias', () => {
  function finishedRound(id: string, startedAt: string, strokesOverPar: number, putts: number): Round {
    const course = makeCourse()
    let round = createRound({
      course,
      selection: 'all',
      format: 'stroke',
      players: [{ player, tee: course.tees[0], playingHandicap: 16, trackStats: true }],
    })
    for (const hole of course.holes) {
      round = updateScore(round, 0, hole.number, {
        strokes: hole.par + strokesOverPar,
        putts,
        fairway: hole.par >= 4 ? 'hit' : undefined,
      })
    }
    return { ...round, id, startedAt, status: 'finished' }
  }

  it('separa la ventana actual de las rondas anteriores', () => {
    const rounds = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => ({ id }) as Round)
    expect(statsWindows(rounds, 5).current.map((r) => r.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(statsWindows(rounds, 5).previous.map((r) => r.id)).toEqual(['f', 'g'])
    expect(statsWindows(rounds, 0).previous).toEqual([])
  })

  it('compara con las rondas anteriores y sabe qué es mejorar', () => {
    const recent = [finishedRound('r2', '2026-12-02', 0, 2)]
    const older = [finishedRound('r1', '2026-12-01', 1, 1)]
    const now = playerStats(recent, 'p1')
    const before = playerStats(older, 'p1')

    // Menos golpes es mejor.
    expect(trendOf(METRICS.score, now, before)).toMatchObject({ delta: -18, better: true })
    // Más putts es peor: 36 frente a 18.
    expect(trendOf(METRICS.putts, now, before)).toMatchObject({ delta: 18, better: false })
    // Mismas calles: sin cambio.
    expect(trendOf(METRICS.fairways, now, before)).toMatchObject({ delta: 0, better: null })
    // 100 % de pares frente a 0 %.
    expect(trendOf(METRICS.parOrBetter, now, before)?.better).toBe(true)

    const { best, worst } = highlights(now, before)
    expect(worst?.metric.key).toBe('putts')
    // Greens y pares pasan los dos de 0 % a 100 %.
    expect(['greens', 'parOrBetter']).toContain(best?.metric.key)
  })

  it('cuenta 1 putt, 3 putts y greens por par', () => {
    const stats = playerStats([finishedRound('r1', '2026-12-01', 0, 1)], 'p1')
    expect(stats.onePuttPct).toBe(1)
    expect(stats.threePuttPct).toBe(0)
    // Par con 1 putt: golpes − putts = par − 1 → no es GIR.
    expect(stats.girByPar[4]).toBe(0)
    expect(stats.counts.fairwayHit).toBe(14)
  })

  it('saca la serie de la más antigua a la más reciente', () => {
    const rounds = [finishedRound('r2', '2026-12-02', 0, 2), finishedRound('r1', '2026-12-01', 1, 2)]
    const series = seriesOf(METRICS.score, perRoundStats(rounds, 'p1'))
    expect(series.map((p) => p.value)).toEqual([90, 72])
  })
})

describe('celebraciones', () => {
  it('celebra eagle y birdie siempre, y el par solo con más de 10 de hándicap', () => {
    expect(celebrationKind(5, 3, 2)).toBe('eagle')
    expect(celebrationKind(4, 1, 2)).toBe('eagle')
    expect(celebrationKind(4, 3, 0)).toBe('birdie')
    expect(celebrationKind(4, 4, 10.1)).toBe('par')
    expect(celebrationKind(4, 4, 10)).toBeNull()
    expect(celebrationKind(4, 5, 30)).toBeNull()
  })

  it('saca las celebraciones de un hoyo, sin bolas levantadas', () => {
    const course = makeCourse()
    const scratch: Player = { ...player, id: 'p2', name: 'Ana', handicapIndex: 3 }
    let round = createRound({
      course,
      selection: 'all',
      format: 'stroke',
      players: [
        { player, tee: course.tees[0], playingHandicap: 16, trackStats: true },
        { player: scratch, tee: course.tees[0], playingHandicap: 3, trackStats: false },
      ],
    })
    // Hoyo 3 (par 3): Celso hace par (hándicap 14,3) y Ana hoyo en uno.
    round = updateScore(round, 0, 3, { strokes: 3 })
    round = updateScore(round, 1, 3, { strokes: 1 })
    const items = holeCelebrations(round, 3)
    expect(items.map((c) => [c.name, c.kind, c.title])).toEqual([
      ['Celso', 'par', '¡Par!'],
      ['Ana', 'eagle', '¡Hoyo en uno!'],
    ])
    // Ana hace par con hándicap 3: no se celebra. Celso levanta: tampoco.
    round = updateScore(round, 0, 4, { strokes: null, pickedUp: true })
    round = updateScore(round, 1, 4, { strokes: 4 })
    expect(holeCelebrations(round, 4)).toEqual([])
  })
})
