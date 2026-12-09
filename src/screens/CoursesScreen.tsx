import { ChevronRight, Flag, Plus } from 'lucide-react'
import { TeeDot } from '../components/Badges'
import { Button } from '../components/Button'
import { EmptyState } from '../components/Feedback'
import { Screen } from '../components/Screen'
import { sumPar } from '../domain/handicap'
import { navigate } from '../lib/router'
import { useGolfStore } from '../state/useGolfStore'

export function CoursesScreen() {
  const courses = useGolfStore((s) => s.courses)
  const sorted = [...courses].sort((a, b) => a.name.localeCompare(b.name, 'es'))

  return (
    <Screen
      title="Campos"
      nav
      footer={
        <Button className="w-full" icon={<Plus className="size-7" strokeWidth={3} />} onClick={() => navigate('/courses/new')}>
          Nuevo campo
        </Button>
      }
    >
      {sorted.length === 0 ? (
        <EmptyState icon={<Flag className="size-12" />} title="Aún no hay campos">
          Crea tu campo con el par y el hándicap de cada hoyo. Las distancias son opcionales.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {sorted.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => navigate(`/courses/${c.id}`)}
                className="flex min-h-18 w-full items-center gap-3 rounded-2xl border-2 border-black bg-white px-3 py-2 text-left active:bg-neutral-100"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xl font-black">{c.name}</span>
                  <span className="block text-base font-bold">
                    {c.holes.length} hoyos · Par {sumPar(c.holes)}
                    {c.location ? ` · ${c.location}` : ''}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {c.tees.map((t) => (
                      <TeeDot key={t.id} color={t.color} />
                    ))}
                  </span>
                </span>
                <ChevronRight className="size-7 shrink-0" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  )
}
