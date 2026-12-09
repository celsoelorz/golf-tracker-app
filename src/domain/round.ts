import { newId, nowIso } from '../lib/id'
import type {
  Course,
  HoleScore,
  Player,
  Round,
  RoundPlayer,
  ScoringFormat,
  TeeSet,
} from '../types/golf'
import { MAX_PLAYERS_PER_ROUND } from '../types/golf'
import { courseHandicap, playingHandicap } from './handicap'
import { isHoleDone } from './scoring'

export type HoleSelection = 'all' | 'front9' | 'back9' | 'from10'

export function holeSelectionOptions(course: Course): { value: HoleSelection; label: string }[] {
  if (course.holes.length <= 9) return [{ value: 'all', label: `${course.holes.length} hoyos` }]
  return [
    { value: 'all', label: '18 hoyos' },
    { value: 'front9', label: 'Ida (1–9)' },
    { value: 'back9', label: 'Vuelta (10–18)' },
    { value: 'from10', label: '18 saliendo por el 10' },
  ]
}

export function holeOrderFor(course: Course, selection: HoleSelection): number[] {
  const all = course.holes.map((h) => h.number)
  switch (selection) {
    case 'front9':
      return all.filter((n) => n <= 9)
    case 'back9':
      return all.filter((n) => n >= 10)
    case 'from10':
      return [...all.filter((n) => n >= 10), ...all.filter((n) => n <= 9)]
    default:
      return all
  }
}

export function suggestedPlayingHandicap(
  player: Pick<Player, 'handicapIndex'>,
  tee: TeeSet,
  course: Course,
  holesPlayed: number,
  allowancePct: number,
): number {
  if (player.handicapIndex === null) return 0
  return playingHandicap(
    courseHandicap(player.handicapIndex, tee, course.holes, holesPlayed),
    allowancePct,
  )
}

export interface RoundPlayerInput {
  player: Player
  tee: TeeSet
  playingHandicap: number
  trackStats: boolean
}

export function createRound(input: {
  course: Course
  selection: HoleSelection
  format: ScoringFormat
  players: RoundPlayerInput[]
}): Round {
  if (input.players.length === 0 || input.players.length > MAX_PLAYERS_PER_ROUND) {
    throw new Error(`Una ronda necesita entre 1 y ${MAX_PLAYERS_PER_ROUND} jugadores.`)
  }
  const holeOrder = holeOrderFor(input.course, input.selection)
  const now = nowIso()
  const players: RoundPlayer[] = input.players.map(({ player, tee, playingHandicap, trackStats }) => ({
    playerId: player.id,
    name: player.name,
    initials: player.initials,
    color: player.color,
    tee: { ...tee },
    handicapIndex: player.handicapIndex,
    playingHandicap,
    trackStats,
    scores: {},
  }))

  return {
    id: newId(),
    status: 'in_progress',
    course: {
      courseId: input.course.id,
      name: input.course.name,
      holes: input.course.holes.map((h) => ({ ...h, lengths: { ...h.lengths } })),
    },
    holeOrder,
    currentHole: holeOrder[0],
    format: input.format,
    players,
    startedAt: now,
    updatedAt: now,
  }
}

/** Hoyos que a algún jugador le faltan por apuntar. */
export function pendingHoles(round: Round): number[] {
  return round.holeOrder.filter((n) => round.players.some((p) => !isHoleDone(p.scores[n])))
}

export function neighborHole(round: Round, direction: 1 | -1): number | null {
  const index = round.holeOrder.indexOf(round.currentHole)
  return round.holeOrder[index + direction] ?? null
}

export function updateScore(
  round: Round,
  playerIndex: number,
  holeNumber: number,
  patch: Partial<HoleScore>,
): Round {
  const players = round.players.map((p, i) => {
    if (i !== playerIndex) return p
    const current: HoleScore = p.scores[holeNumber] ?? { strokes: null }
    return { ...p, scores: { ...p.scores, [holeNumber]: { ...current, ...patch } } }
  })
  return { ...round, players, updatedAt: nowIso() }
}
