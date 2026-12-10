/** Identificador único (UUID). */
export type Id = string
/** Fecha y hora en formato ISO 8601, p. ej. "2026-12-09T09:30:00.000Z". */
export type IsoDateTime = string

export const MAX_PLAYERS_PER_ROUND = 4

/* ── Campos ─────────────────────────────────────────────── */

export type Par = 3 | 4 | 5 | 6

export interface Hole {
  /** 1–18 */
  number: number
  par: Par
  /** Hándicap del hoyo (stroke index): 1 = el más difícil. */
  strokeIndex: number
  /** Distancia desde cada barra: { [teeId]: distancia }. */
  lengths: Record<Id, number>
}

/** Barra de salida. */
export interface TeeSet {
  id: Id
  /** "Amarillas", "Rojas"… */
  name: string
  /** Color para pintarla en la interfaz (hex). */
  color: string
  /** Valor de campo (Course Rating), p. ej. 71.2 */
  courseRating?: number
  /** Slope, 55–155 */
  slope?: number
}

export interface Course {
  id: Id
  name: string
  location?: string
  /** 9 o 18 hoyos, ordenados por número. */
  holes: Hole[]
  tees: TeeSet[]
  /** Oculto de la lista sin perder las rondas jugadas. */
  archived?: boolean
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

/* ── Jugadores ──────────────────────────────────────────── */

export interface Player {
  id: Id
  name: string
  /** 2–3 letras para columnas estrechas de la tarjeta: "CEL". */
  initials: string
  /** Hándicap exacto (Handicap Index WHS). Negativo = hándicap plus. */
  handicapIndex: number | null
  color: string
  /** Barra habitual por nombre ("Amarillas"), para preseleccionarla en cualquier campo. */
  preferredTeeName?: string
  /** Foto cuadrada y reducida (data URL JPEG). Las rondas no la copian: se busca por id. */
  photo?: string
  archived?: boolean
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

/* ── Rondas ─────────────────────────────────────────────── */

/** Medal (golpes) o Stableford (puntos). */
export type ScoringFormat = 'stroke' | 'stableford'
export type RoundStatus = 'in_progress' | 'finished' | 'abandoned'
export type FairwayResult = 'hit' | 'left' | 'right'

/** Lo que se apunta de un jugador en un hoyo. */
export interface HoleScore {
  /** Golpes totales, penalidades incluidas. null = aún sin apuntar. */
  strokes: number | null
  /** Bola levantada: 0 puntos Stableford. */
  pickedUp?: boolean
  putts?: number
  /** Solo en par 4 y par 5. */
  fairway?: FairwayResult
  penalties?: number
  /** Estuvo en un búnker junto al green (para "sand saves"). */
  greensideBunker?: boolean
}

export interface RoundPlayer {
  playerId: Id
  /** Copias del día: la ronda no cambia si luego se edita el jugador. */
  name: string
  initials: string
  color: string
  tee: TeeSet
  handicapIndex: number | null
  /** Hándicap de juego usado en la ronda (calculado, editable a mano). */
  playingHandicap: number
  /** false = solo se apuntan golpes (más rápido para los acompañantes). */
  trackStats: boolean
  /** Clave = número de hoyo. */
  scores: Record<number, HoleScore>
}

export interface Round {
  id: Id
  status: RoundStatus
  /** Copia del campo tal como estaba al empezar la ronda. */
  course: { courseId: Id; name: string; holes: Hole[] }
  /** Hoyos en orden de juego: [1..18], [10..18], o salida por el 10. */
  holeOrder: number[]
  /** Hoyo en pantalla, para retomar donde lo dejaste. */
  currentHole: number
  format: ScoringFormat
  /** 1–4 jugadores. */
  players: RoundPlayer[]
  notes?: string
  startedAt: IsoDateTime
  finishedAt?: IsoDateTime
  updatedAt: IsoDateTime
}

/* ── Ajustes y almacenamiento ───────────────────────────── */

export interface TrackedStats {
  putts: boolean
  fairways: boolean
  penalties: boolean
  bunkers: boolean
}

export interface Settings {
  /** Jugador que eres tú: estadísticas personales por defecto. */
  ownerPlayerId: Id | null
  distanceUnit: 'm' | 'yd'
  defaultFormat: ScoringFormat
  /** Porcentaje del hándicap de campo que se aplica (100, 95…). */
  handicapAllowance: number
  /** Mano con la que usas el móvil: los botones principales van de ese lado. */
  handedness: 'right' | 'left'
  trackedStats: TrackedStats
}

export const SCHEMA_VERSION = 1

export const STORAGE_KEYS = {
  meta: 'golf:meta',
  settings: 'golf:settings',
  courses: 'golf:courses',
  players: 'golf:players',
  rounds: 'golf:rounds',
  activeRound: 'golf:active-round',
} as const

export interface StorageMeta {
  schemaVersion: number
}

/** Copia de seguridad exportable/importable en JSON. */
export interface BackupFile {
  app: 'golf-tracker'
  schemaVersion: number
  exportedAt: IsoDateTime
  settings: Settings
  courses: Course[]
  players: Player[]
  rounds: Round[]
  activeRound: Round | null
}

/* ── Derivados: se calculan, no se guardan ──────────────── */

export interface HoleResult {
  holeNumber: number
  par: Par
  strokeIndex: number
  /** Golpes apuntados; null si no hay o si la bola se levantó. */
  strokes: number | null
  pickedUp: boolean
  /** Golpes que se reciben (o se dan, si es negativo) en este hoyo. */
  handicapStrokes: number
  net: number | null
  toPar: number | null
  stablefordPoints: number | null
  /** Green en regulación: (golpes − putts) ≤ par − 2. */
  gir: boolean | null
  /** Sin green en regulación pero par o mejor. */
  scrambled: boolean | null
  /** Búnker de green y par o mejor. */
  sandSave: boolean | null
}

export interface RoundTotals {
  holesPlayed: number
  holesTotal: number
  /** Golpes brutos; los hoyos con bola levantada cuentan como doble bogey neto. */
  gross: number
  net: number
  toPar: number
  stableford: number
  putts: number | null
  fairways: { hit: number; left: number; right: number; possible: number }
  gir: { hit: number; possible: number }
  penalties: number
  pickups: number
}

export type ScoreType = 'eagleOrBetter' | 'birdie' | 'par' | 'bogey' | 'doubleBogey' | 'worse'

export interface PlayerStats {
  playerId: Id
  rounds: number
  holes: number
  /** Medias sobre rondas de 18 hoyos completas. */
  averageGross18: number | null
  bestGross18: number | null
  averageStableford: number | null
  /** Normalizado a 18 hoyos. */
  puttsPerRound: number | null
  puttsPerGir: number | null
  fairwayPct: number | null
  missLeftPct: number | null
  missRightPct: number | null
  girPct: number | null
  scramblingPct: number | null
  sandSavePct: number | null
  /** Normalizado a 18 hoyos. */
  penaltiesPerRound: number | null
  averageByPar: Record<3 | 4 | 5, number | null>
  scoreDistribution: Record<ScoreType, number>
  /** Hoyos con par o mejor sobre los hoyos con resultado. */
  parOrBetterPct: number | null
  girByPar: Record<3 | 4 | 5, number | null>
  /** Hoyos con 1 putt y con 3 o más, sobre los hoyos con putts apuntados. */
  onePuttPct: number | null
  threePuttPct: number | null
  /** Recuentos para mostrar "x de y". */
  counts: StatCounts
}

export interface StatCounts {
  rounds18: number
  fairwayHit: number
  fairwayPossible: number
  girHit: number
  girPossible: number
  scrambles: number
  scrambleChances: number
  sandSaves: number
  sandChances: number
  putts: number
  puttHoles: number
  penalties: number
}
