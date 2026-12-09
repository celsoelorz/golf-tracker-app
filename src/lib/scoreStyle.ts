/**
 * Marcas de resultado de alto contraste. La forma también cambia (círculo
 * bajo par, cuadrado sobre par) para no depender solo del color.
 */
export function scoreMarkClass(toPar: number | null): string {
  if (toPar === null) return 'text-black'
  if (toPar <= -2) return 'rounded-full bg-flag text-black ring-2 ring-black'
  if (toPar === -1) return 'rounded-full bg-red-700 text-white'
  if (toPar === 0) return 'text-black'
  if (toPar === 1) return 'rounded-md bg-blue-800 text-white'
  return 'rounded-md bg-black text-white'
}

export const SCORE_TYPE_LABELS = {
  eagleOrBetter: 'Eagle o mejor',
  birdie: 'Birdie',
  par: 'Par',
  bogey: 'Bogey',
  doubleBogey: 'Doble bogey',
  worse: 'Triple o peor',
} as const

/** Color de barra para cada tipo de resultado (gráfico de distribución). */
export const SCORE_TYPE_BAR = {
  eagleOrBetter: 'bg-flag',
  birdie: 'bg-red-700',
  par: 'bg-fairway',
  bogey: 'bg-blue-800',
  doubleBogey: 'bg-black',
  worse: 'bg-black',
} as const
