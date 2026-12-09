import { updateScore } from '../domain/round'
import { nowIso } from '../lib/id'
import type { PersistedData } from '../storage/data'
import type { Course, HoleScore, Id, Player, Round, Settings } from '../types/golf'
import { replaceState, setState } from './useGolfStore'

function upsert<T extends { id: Id }>(list: T[], item: T): T[] {
  const exists = list.some((x) => x.id === item.id)
  return exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]
}

function byNewest(a: Round, b: Round): number {
  return b.startedAt.localeCompare(a.startedAt)
}

/* ── Jugadores ── */

export function savePlayer(player: Player): void {
  setState((s) => ({ ...s, players: upsert(s.players, { ...player, updatedAt: nowIso() }) }))
}

export function deletePlayer(id: Id): void {
  setState((s) => ({
    ...s,
    players: s.players.filter((p) => p.id !== id),
    settings:
      s.settings.ownerPlayerId === id ? { ...s.settings, ownerPlayerId: null } : s.settings,
  }))
}

/* ── Campos ── */

export function saveCourse(course: Course): void {
  setState((s) => ({ ...s, courses: upsert(s.courses, { ...course, updatedAt: nowIso() }) }))
}

/** Las rondas guardan su propia copia del campo, así que no se pierden. */
export function deleteCourse(id: Id): void {
  setState((s) => ({ ...s, courses: s.courses.filter((c) => c.id !== id) }))
}

/* ── Rondas ── */

export function startRound(round: Round): void {
  setState((s) => {
    const rounds = s.activeRound
      ? [{ ...s.activeRound, status: 'abandoned' as const, updatedAt: nowIso() }, ...s.rounds]
      : s.rounds
    return { ...s, rounds: [...rounds].sort(byNewest), activeRound: round }
  })
}

export function setScore(playerIndex: number, holeNumber: number, patch: Partial<HoleScore>): void {
  setState((s) =>
    s.activeRound
      ? { ...s, activeRound: updateScore(s.activeRound, playerIndex, holeNumber, patch) }
      : s,
  )
}

export function updateActiveRound(update: (round: Round) => Round): void {
  setState((s) =>
    s.activeRound ? { ...s, activeRound: { ...update(s.activeRound), updatedAt: nowIso() } } : s,
  )
}

export function goToHole(holeNumber: number): void {
  updateActiveRound((r) => ({ ...r, currentHole: holeNumber }))
}

function closeActiveRound(status: 'finished' | 'abandoned'): Id | null {
  let id: Id | null = null
  setState((s) => {
    if (!s.activeRound) return s
    id = s.activeRound.id
    const now = nowIso()
    const closed: Round = { ...s.activeRound, status, finishedAt: now, updatedAt: now }
    return { ...s, activeRound: null, rounds: [closed, ...s.rounds].sort(byNewest) }
  })
  return id
}

export function finishActiveRound(): Id | null {
  return closeActiveRound('finished')
}

export function abandonActiveRound(): Id | null {
  return closeActiveRound('abandoned')
}

export function deleteRound(id: Id): void {
  setState((s) => ({ ...s, rounds: s.rounds.filter((r) => r.id !== id) }))
}

/** Vuelve a abrir una ronda terminada para corregirla. */
export function reopenRound(id: Id): boolean {
  let ok = false
  setState((s) => {
    const round = s.rounds.find((r) => r.id === id)
    if (!round || s.activeRound) return s
    ok = true
    const reopened: Round = { ...round, status: 'in_progress', finishedAt: undefined, updatedAt: nowIso() }
    return { ...s, activeRound: reopened, rounds: s.rounds.filter((r) => r.id !== id) }
  })
  return ok
}

/* ── Ajustes y copias ── */

export function updateSettings(patch: Partial<Settings>): void {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
}

export function importData(data: PersistedData): void {
  replaceState(data)
}

export function dismissSaveError(): void {
  setState((s) => ({ ...s, saveError: null }))
}
