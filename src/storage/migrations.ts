import { SCHEMA_VERSION, STORAGE_KEYS, type StorageMeta } from '../types/golf'
import type { PersistedData } from './data'
import { readJson, writeJson } from './localStore'

type Migration = (data: PersistedData) => PersistedData

/**
 * Migraciones del esquema: la clave es la versión de origen.
 * Ejemplo para cuando exista la v2:
 *   1: (data) => ({ ...data, rounds: data.rounds.map(addNewField) }),
 */
const MIGRATIONS: Record<number, Migration> = {}

export function migrateData(data: PersistedData, fromVersion: number): PersistedData {
  let result = data
  for (let v = fromVersion; v < SCHEMA_VERSION; v++) {
    const migration = MIGRATIONS[v]
    if (migration) result = migration(result)
  }
  return result
}

/** Versión del esquema guardado (null si es la primera vez que se abre la app). */
export function storedSchemaVersion(): number | null {
  return readJson<StorageMeta | null>(STORAGE_KEYS.meta, null)?.schemaVersion ?? null
}

export function writeSchemaVersion(): void {
  writeJson(STORAGE_KEYS.meta, { schemaVersion: SCHEMA_VERSION } satisfies StorageMeta)
}
