import { useSyncExternalStore } from 'react'
import { type PersistedData, emptyData, withDefaultSettings } from '../storage/data'
import { readJson, writeJson } from '../storage/localStore'
import { migrateData, storedSchemaVersion, writeSchemaVersion } from '../storage/migrations'
import { SCHEMA_VERSION, STORAGE_KEYS } from '../types/golf'

export interface AppState extends PersistedData {
  /** Último error al guardar (p. ej. sin espacio). No se guarda. */
  saveError: string | null
}

const PERSISTED_KEYS: Record<keyof PersistedData, string> = {
  settings: STORAGE_KEYS.settings,
  courses: STORAGE_KEYS.courses,
  players: STORAGE_KEYS.players,
  rounds: STORAGE_KEYS.rounds,
  activeRound: STORAGE_KEYS.activeRound,
}

function loadData(): PersistedData {
  const empty = emptyData()
  const data: PersistedData = {
    settings: withDefaultSettings(readJson(STORAGE_KEYS.settings, null)),
    courses: readJson(STORAGE_KEYS.courses, empty.courses),
    players: readJson(STORAGE_KEYS.players, empty.players),
    rounds: readJson(STORAGE_KEYS.rounds, empty.rounds),
    activeRound: readJson(STORAGE_KEYS.activeRound, empty.activeRound),
  }

  const version = storedSchemaVersion()
  if (version !== null && version < SCHEMA_VERSION) {
    const migrated = migrateData(data, version)
    writeAll(migrated)
    return migrated
  }
  if (version === null) writeSchemaVersion()
  return data
}

function writeAll(data: PersistedData): void {
  for (const key of Object.keys(PERSISTED_KEYS) as (keyof PersistedData)[]) {
    writeJson(PERSISTED_KEYS[key], data[key])
  }
  writeSchemaVersion()
}

/** Guarda solo las partes que han cambiado. Devuelve un mensaje si falla. */
function persistChanges(prev: AppState, next: AppState): string | null {
  try {
    for (const key of Object.keys(PERSISTED_KEYS) as (keyof PersistedData)[]) {
      if (prev[key] !== next[key]) writeJson(PERSISTED_KEYS[key], next[key])
    }
    return null
  } catch (error) {
    const quota = error instanceof DOMException && error.name === 'QuotaExceededError'
    return quota
      ? 'No queda espacio para guardar. Exporta una copia y borra rondas antiguas.'
      : 'No se han podido guardar los últimos cambios.'
  }
}

let state: AppState = { ...loadData(), saveError: null }
const listeners = new Set<() => void>()

export function getState(): AppState {
  return state
}

export function setState(update: (current: AppState) => AppState): void {
  const prev = state
  const next = update(prev)
  if (next === prev) return
  const error = persistChanges(prev, next)
  state = error ? { ...next, saveError: error } : next
  for (const listener of listeners) listener()
}

/** Sustituye todos los datos (importar copia). */
export function replaceState(data: PersistedData): void {
  const prev = state
  try {
    writeAll(data)
    state = { ...data, saveError: null }
  } catch {
    state = { ...prev, saveError: 'No se ha podido importar la copia: no hay espacio.' }
  }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/**
 * Lee una parte del estado y se vuelve a pintar cuando cambia.
 * El selector debe devolver algo que ya exista en el estado (no crear arrays nuevos).
 */
export function useGolfStore<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}
