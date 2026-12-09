import { newId, nowIso } from '../lib/id'
import type { Course, Hole, Par, TeeSet } from '../types/golf'

export function newTee(name: string, color: string): TeeSet {
  return { id: newId(), name, color }
}

function defaultHole(number: number): Hole {
  return { number, par: 4, strokeIndex: number, lengths: {} }
}

export function createCourse(holeCount: 9 | 18 = 18): Course {
  const now = nowIso()
  return {
    id: newId(),
    name: '',
    holes: Array.from({ length: holeCount }, (_, i) => defaultHole(i + 1)),
    tees: [newTee('Amarillas', '#facc15'), newTee('Rojas', '#dc2626')],
    createdAt: now,
    updatedAt: now,
  }
}

/** Cambia entre 9 y 18 hoyos conservando los datos de los hoyos que siguen. */
export function resizeCourse(course: Course, holeCount: 9 | 18): Course {
  const holes = Array.from(
    { length: holeCount },
    (_, i) => course.holes[i] ?? defaultHole(i + 1),
  )
  return { ...course, holes }
}

export function updateHole(course: Course, number: number, patch: Partial<Hole>): Course {
  return {
    ...course,
    holes: course.holes.map((h) => (h.number === number ? { ...h, ...patch } : h)),
  }
}

export function setHolePar(course: Course, number: number, par: Par): Course {
  return updateHole(course, number, { par })
}

/** Quita una barra y sus distancias. */
export function removeTee(course: Course, teeId: string): Course {
  return {
    ...course,
    tees: course.tees.filter((t) => t.id !== teeId),
    holes: course.holes.map((h) => {
      const lengths = { ...h.lengths }
      delete lengths[teeId]
      return { ...h, lengths }
    }),
  }
}

/** Avisos que no impiden guardar pero conviene revisar. */
export function courseWarnings(course: Course): string[] {
  const warnings: string[] = []
  if (!course.name.trim()) warnings.push('Falta el nombre del campo.')
  if (course.tees.length === 0) warnings.push('Añade al menos una barra de salida.')

  const seen = new Map<number, number[]>()
  for (const h of course.holes) {
    if (h.strokeIndex < 1 || h.strokeIndex > 18) {
      warnings.push(`Revisa el hándicap del hoyo ${h.number} (debe ir de 1 a 18).`)
      continue
    }
    seen.set(h.strokeIndex, [...(seen.get(h.strokeIndex) ?? []), h.number])
  }
  for (const [si, holes] of seen) {
    if (holes.length > 1) {
      warnings.push(`Hándicap ${si} repetido en los hoyos ${holes.join(', ')}.`)
    }
  }
  return warnings
}

export function courseLength(course: Pick<Course, 'holes'>, teeId: string): number | null {
  let total = 0
  for (const h of course.holes) {
    const len = h.lengths[teeId]
    if (!len) return null
    total += len
  }
  return total
}
