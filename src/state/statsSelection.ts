import { useSyncExternalStore } from 'react'
import type { StatsRange } from '../domain/trends'
import type { Id } from '../types/golf'

/**
 * Jugador y rango elegidos en Estadísticas. Viven en memoria para que no se
 * pierdan al entrar en el detalle de una estadística y volver.
 */
export interface StatsSelection {
  playerId: Id | null
  range: StatsRange
}

let selection: StatsSelection = { playerId: null, range: 10 }
const listeners = new Set<() => void>()

export function setStatsSelection(patch: Partial<StatsSelection>): void {
  selection = { ...selection, ...patch }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useStatsSelection(): StatsSelection {
  return useSyncExternalStore(subscribe, () => selection)
}
