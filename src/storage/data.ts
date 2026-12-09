import type { Course, Player, Round, Settings } from '../types/golf'

/** Todo lo que la app guarda en localStorage. */
export interface PersistedData {
  settings: Settings
  courses: Course[]
  players: Player[]
  rounds: Round[]
  activeRound: Round | null
}

export const DEFAULT_SETTINGS: Settings = {
  ownerPlayerId: null,
  distanceUnit: 'm',
  defaultFormat: 'stableford',
  handicapAllowance: 100,
  handedness: 'right',
  trackedStats: { putts: true, fairways: true, penalties: true, bunkers: true },
}

/** Completa con valores por defecto los ajustes guardados por versiones anteriores. */
export function withDefaultSettings(stored: Partial<Settings> | null | undefined): Settings {
  return {
    ...DEFAULT_SETTINGS,
    ...stored,
    trackedStats: { ...DEFAULT_SETTINGS.trackedStats, ...stored?.trackedStats },
  }
}

export function emptyData(): PersistedData {
  return {
    settings: DEFAULT_SETTINGS,
    courses: [],
    players: [],
    rounds: [],
    activeRound: null,
  }
}
