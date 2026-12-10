import { useSyncExternalStore } from 'react'
import { type Celebration, holeCelebrations } from '../domain/celebration'
import type { Round } from '../types/golf'

/**
 * Cola de celebraciones en pantalla. Vive en memoria: no se guarda.
 * Cada resultado se celebra una sola vez aunque vuelvas a pasar por el hoyo.
 */
interface QueueItem {
  celebration: Celebration
  /** Se ejecuta al cerrar esta celebración (p. ej. terminar la ronda). */
  after?: () => void
}

let queue: QueueItem[] = []
const shown = new Set<string>()
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

/**
 * Pone en cola lo que haya que celebrar del hoyo. `after` se ejecuta al cerrar
 * la última celebración, o en el acto si no hay nada que celebrar.
 */
export function celebrateHole(round: Round, holeNumber: number, after?: () => void): void {
  const fresh = holeCelebrations(round, holeNumber).filter((c) => !shown.has(c.key))
  if (fresh.length === 0) {
    after?.()
    return
  }
  for (const c of fresh) shown.add(c.key)
  queue = [
    ...queue,
    ...fresh.map((celebration, i) => ({ celebration, after: i === fresh.length - 1 ? after : undefined })),
  ]
  emit()
}

export function dismissCelebration(): void {
  const [current, ...rest] = queue
  if (!current) return
  queue = rest
  emit()
  current.after?.()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function snapshot(): readonly QueueItem[] {
  return queue
}

/** Celebración en pantalla y cuántas quedan detrás. */
export function useCelebration(): { current: Celebration | null; remaining: number } {
  const items = useSyncExternalStore(subscribe, snapshot)
  return { current: items[0]?.celebration ?? null, remaining: Math.max(0, items.length - 1) }
}
