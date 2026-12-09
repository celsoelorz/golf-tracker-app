import { SCHEMA_VERSION, type BackupFile } from '../types/golf'
import { type PersistedData, withDefaultSettings } from './data'
import { migrateData } from './migrations'

export function buildBackup(data: PersistedData): BackupFile {
  return {
    app: 'golf-tracker',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    ...data,
  }
}

/** Lee y valida una copia. Lanza un Error con un mensaje en español si no vale. */
export function parseBackup(text: string): PersistedData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es un JSON válido.')
  }
  const file = parsed as Partial<BackupFile>
  // 'golf-tracker' es el identificador interno de las copias: no cambia con el nombre visible.
  if (!file || typeof file !== 'object' || file.app !== 'golf-tracker') {
    throw new Error('El archivo no es una copia de Machogolf.')
  }
  if (typeof file.schemaVersion !== 'number' || file.schemaVersion > SCHEMA_VERSION) {
    throw new Error('La copia es de una versión más nueva de la app. Actualiza la app primero.')
  }
  if (!Array.isArray(file.courses) || !Array.isArray(file.players) || !Array.isArray(file.rounds)) {
    throw new Error('A la copia le faltan datos (campos, jugadores o rondas).')
  }
  return migrateData(
    {
      settings: withDefaultSettings(file.settings),
      courses: file.courses,
      players: file.players,
      rounds: file.rounds,
      activeRound: file.activeRound ?? null,
    },
    file.schemaVersion,
  )
}

/**
 * En iPhone/iPad abre el menú Compartir (Guardar en Archivos, AirDrop, Mail…).
 * En ordenador descarga el archivo.
 */
export async function exportBackup(
  backup: BackupFile,
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const date = backup.exportedAt.slice(0, 10)
  const name = `machogolf-${date}.json`
  const json = JSON.stringify(backup, null, 2)
  const file = new File([json], name, { type: 'application/json' })

  const isTouch = navigator.maxTouchPoints > 0
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Copia de Machogolf' })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
      // Si compartir falla por otro motivo, se descarga.
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}
