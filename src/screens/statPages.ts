import type { MetricKey } from '../domain/trends'

/** Pantallas de detalle de Estadísticas (#/stats/<página>). */
export type StatPage =
  | 'score'
  | 'fairways'
  | 'greens'
  | 'recovery'
  | 'putting'
  | 'penalties'
  | 'par'
  | 'results'

export interface StatPageInfo {
  title: string
  /** Estadística principal: la cifra grande, la evolución y la lista por ronda. */
  metric: MetricKey | null
  valueLabel: string
  about: string
}

export const STAT_PAGES: Record<StatPage, StatPageInfo> = {
  score: {
    title: 'Media 18 hoyos',
    metric: 'score',
    valueLabel: 'Golpes de media',
    about: 'Golpes brutos de media en las rondas de 18 hoyos completas.',
  },
  fairways: {
    title: 'Calles',
    metric: 'fairways',
    valueLabel: 'Calles cogidas',
    about: 'Salidas de par 4 y par 5 que acaban en calle, y hacia dónde fallas.',
  },
  greens: {
    title: 'Greens en regulación',
    metric: 'greens',
    valueLabel: 'Greens cogidos',
    about: 'Llegar al green con dos golpes menos que el par, o antes.',
  },
  recovery: {
    title: 'Recuperar',
    metric: 'scrambling',
    valueLabel: 'Scrambling',
    about:
      'Scrambling: hacer par o mejor sin haber cogido green en regulación. Búnker: par o mejor tras caer en un búnker de green.',
  },
  putting: {
    title: 'Putting',
    metric: 'putts',
    valueLabel: 'Putts por ronda',
    about: 'Putts por ronda de 18 hoyos. Solo cuentan los hoyos con putts apuntados.',
  },
  penalties: {
    title: 'Penalidades',
    metric: 'penalties',
    valueLabel: 'Penalidades por ronda',
    about: 'Golpes de penalidad por ronda de 18 hoyos.',
  },
  par: {
    title: 'Media por par',
    metric: null,
    valueLabel: '',
    about: 'Golpes de media en cada tipo de hoyo y cuánto te pasas del par.',
  },
  results: {
    title: 'Resultados',
    metric: 'parOrBetter',
    valueLabel: 'Hoyos en par o mejor',
    about: 'El resultado que haces en cada hoyo, en golpes brutos.',
  },
}

/** Página donde se ve cada estadística (para los avisos de "lo que más mejora"). */
export const PAGE_FOR_METRIC: Record<MetricKey, StatPage> = {
  score: 'score',
  fairways: 'fairways',
  greens: 'greens',
  scrambling: 'recovery',
  sand: 'recovery',
  putts: 'putting',
  penalties: 'penalties',
  parOrBetter: 'results',
}

export function isStatPage(value: string): value is StatPage {
  return Object.hasOwn(STAT_PAGES, value)
}
