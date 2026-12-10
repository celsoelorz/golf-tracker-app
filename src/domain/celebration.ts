import type { Id, Round, RoundPlayer } from '../types/golf'

/**
 * Celebraciones al terminar un hoyo:
 * - Eagle o mejor y birdie: con cualquier hándicap.
 * - Par: solo si el jugador tiene más de 10 de hándicap.
 */
export type CelebrationKind = 'eagle' | 'birdie' | 'par'

/** El par se celebra con un hándicap mayor que este. */
export const PAR_CELEBRATION_ABOVE_HANDICAP = 10

export const CELEBRATION_PHRASES: Record<CelebrationKind, string> = {
  eagle: '¡Cuidao, ladys, hay un macho en el campo!',
  birdie: '¡Casi eres un macho! Ya no pares y sigue.',
  par: '¡Bien, campeón!',
}

export interface Celebration {
  /** Identifica el resultado: no se repite si vuelves a pasar por el hoyo. */
  key: string
  kind: CelebrationKind
  /** "¡Birdie!", "¡Eagle!", "¡Albatros!", "¡Hoyo en uno!"… */
  title: string
  phrase: string
  playerId: Id
  name: string
  initials: string
  color: string
  holeNumber: number
  par: number
  strokes: number
}

/** Hándicap con el que se decide: el exacto del día o, si no hay, el de juego. */
export function celebrationHandicap(player: Pick<RoundPlayer, 'handicapIndex' | 'playingHandicap'>): number {
  return player.handicapIndex ?? player.playingHandicap
}

export function celebrationKind(par: number, strokes: number, handicap: number): CelebrationKind | null {
  const toPar = strokes - par
  if (toPar <= -2) return 'eagle'
  if (toPar === -1) return 'birdie'
  if (toPar === 0 && handicap > PAR_CELEBRATION_ABOVE_HANDICAP) return 'par'
  return null
}

function celebrationTitle(kind: CelebrationKind, par: number, strokes: number): string {
  if (strokes === 1) return '¡Hoyo en uno!'
  if (kind === 'eagle') return strokes - par <= -3 ? '¡Albatros!' : '¡Eagle!'
  return kind === 'birdie' ? '¡Birdie!' : '¡Par!'
}

/** Lo que hay que celebrar en un hoyo, en el orden de los jugadores. */
export function holeCelebrations(round: Round, holeNumber: number): Celebration[] {
  const hole = round.course.holes.find((h) => h.number === holeNumber)
  if (!hole) return []

  return round.players.flatMap((player) => {
    const score = player.scores[holeNumber]
    if (!score || score.pickedUp || score.strokes === null) return []
    const kind = celebrationKind(hole.par, score.strokes, celebrationHandicap(player))
    if (!kind) return []
    return [
      {
        key: `${round.id}:${holeNumber}:${player.playerId}:${score.strokes}`,
        kind,
        title: celebrationTitle(kind, hole.par, score.strokes),
        phrase: CELEBRATION_PHRASES[kind],
        playerId: player.playerId,
        name: player.name,
        initials: player.initials,
        color: player.color,
        holeNumber,
        par: hole.par,
        strokes: score.strokes,
      },
    ]
  })
}
