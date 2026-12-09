import type { Hole, TeeSet } from '../types/golf'

export function sumPar(holes: Pick<Hole, 'par'>[]): number {
  return holes.reduce((total, h) => total + h.par, 0)
}

/**
 * Hándicap de campo (WHS), sin redondear.
 *
 * - Campo de 18 hoyos: HI × Slope / 113 + (Valor de campo − Par).
 * - Campo de 9 hoyos (con valoración de 9 hoyos): HI / 2 × Slope / 113 + (VC − Par).
 * - 9 hoyos de un campo de 18: mitad del de 18 (aproximación; el resultado
 *   se puede corregir a mano al crear la ronda).
 * - Sin slope ni valor de campo: se usa el hándicap exacto tal cual.
 */
export function courseHandicap(
  handicapIndex: number,
  tee: Pick<TeeSet, 'courseRating' | 'slope'>,
  courseHoles: Pick<Hole, 'par'>[],
  holesPlayed: number,
): number {
  const nineHoleCourse = courseHoles.length <= 9
  const index = nineHoleCourse ? handicapIndex / 2 : handicapIndex
  const slopeFactor = tee.slope ? tee.slope / 113 : 1
  const ratingAdjustment =
    tee.slope && tee.courseRating ? tee.courseRating - sumPar(courseHoles) : 0
  let result = index * slopeFactor + ratingAdjustment
  if (!nineHoleCourse && holesPlayed <= 9) result /= 2
  return result
}

/** Hándicap de juego = hándicap de campo × % aplicado, redondeado (0,5 hacia arriba). */
export function playingHandicap(courseHcp: number, allowancePct: number): number {
  return Math.round((courseHcp * allowancePct) / 100)
}

/**
 * Reparte los golpes de hándicap entre los hoyos que se juegan, de más
 * difícil a más fácil según el hándicap del hoyo. Con 18 hoyos es el reparto
 * estándar; con 9 se ordenan los 9 que se juegan.
 *
 * Hándicap plus (negativo): se devuelven golpes empezando por los hoyos más fáciles.
 */
export function allocateHandicapStrokes(
  playingHcp: number,
  holes: Pick<Hole, 'number' | 'strokeIndex'>[],
): Record<number, number> {
  const result: Record<number, number> = {}
  const n = holes.length
  if (n === 0) return result

  const ranked = [...holes].sort(
    (a, b) => a.strokeIndex - b.strokeIndex || a.number - b.number,
  )
  const abs = Math.abs(playingHcp)
  const base = Math.floor(abs / n)
  const extra = abs % n

  ranked.forEach((hole, i) => {
    result[hole.number] =
      playingHcp >= 0
        ? base + (i < extra ? 1 : 0)
        : 0 - (base + (i >= n - extra ? 1 : 0)) // 0 − x evita un −0
  })
  return result
}
