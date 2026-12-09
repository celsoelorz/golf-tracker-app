import { Check, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { TeeDot } from '../components/Badges'
import { Button } from '../components/Button'
import { FieldLabel, NumberInput, Section, TextField } from '../components/Fields'
import { Notice } from '../components/Feedback'
import { Screen } from '../components/Screen'
import { Segmented } from '../components/Segmented'
import {
  courseLength,
  courseWarnings,
  createCourse,
  newTee,
  removeTee,
  resizeCourse,
  updateHole,
} from '../domain/course'
import { sumPar } from '../domain/handicap'
import { TEE_PRESETS } from '../lib/colors'
import { navigate } from '../lib/router'
import { deleteCourse, saveCourse } from '../state/actions'
import { useGolfStore } from '../state/useGolfStore'
import type { Course, Par, TeeSet } from '../types/golf'

const PAR_OPTIONS: { value: Par; label: string }[] = [
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
]

export function CourseEditorScreen({ id }: { id: string }) {
  const existing = useGolfStore((s) => s.courses.find((c) => c.id === id))
  const unit = useGolfStore((s) => s.settings.distanceUnit)
  const [draft, setDraft] = useState<Course>(() => existing ?? createCourse())
  const isNew = !existing
  const warnings = courseWarnings(draft)

  const updateTee = (teeId: string, patch: Partial<TeeSet>) =>
    setDraft((d) => ({ ...d, tees: d.tees.map((t) => (t.id === teeId ? { ...t, ...patch } : t)) }))

  const addTee = () => {
    const used = new Set(draft.tees.map((t) => t.name))
    const preset = TEE_PRESETS.find((p) => !used.has(p.name)) ?? TEE_PRESETS[0]
    setDraft((d) => ({ ...d, tees: [...d.tees, newTee(preset.name, preset.color)] }))
  }

  const save = () => {
    saveCourse({ ...draft, name: draft.name.trim(), location: draft.location?.trim() || undefined })
    navigate('/courses')
  }

  const remove = () => {
    if (!existing) return
    if (!window.confirm(`¿Eliminar ${existing.name}? Las rondas ya jugadas se conservan.`)) return
    deleteCourse(existing.id)
    navigate('/courses')
  }

  return (
    <Screen
      title={isNew ? 'Nuevo campo' : draft.name || 'Campo'}
      subtitle={`${draft.holes.length} hoyos · Par ${sumPar(draft.holes)}`}
      back="/courses"
      footer={
        <Button
          className="w-full"
          disabled={!draft.name.trim()}
          onClick={save}
          icon={<Check className="size-7" strokeWidth={3} />}
        >
          Guardar campo
        </Button>
      }
    >
      <div className="space-y-8">
        <div className="space-y-4">
          <TextField
            label="Nombre"
            value={draft.name}
            placeholder="Ej. Club de Golf La Moraleja"
            autoCapitalize="words"
            autoComplete="off"
            onChange={(name) => setDraft((d) => ({ ...d, name }))}
          />
          <TextField
            label="Localidad (opcional)"
            value={draft.location ?? ''}
            autoCapitalize="words"
            autoComplete="off"
            onChange={(location) => setDraft((d) => ({ ...d, location }))}
          />
          <div>
            <FieldLabel>Hoyos</FieldLabel>
            <Segmented
              label="Número de hoyos"
              size="lg"
              options={[
                { value: 9, label: '9 hoyos' },
                { value: 18, label: '18 hoyos' },
              ]}
              value={draft.holes.length}
              onChange={(n) => setDraft((d) => resizeCourse(d, n as 9 | 18))}
            />
          </div>
        </div>

        <Section
          title="Barras de salida"
          action={
            <Button size="sm" variant="secondary" icon={<Plus className="size-5" strokeWidth={3} />} onClick={addTee}>
              Añadir
            </Button>
          }
        >
          {draft.tees.map((tee) => {
            const total = courseLength(draft, tee.id)
            return (
              <div key={tee.id} className="space-y-3 rounded-2xl border-2 border-black p-3">
                <div className="flex items-center gap-2">
                  <TeeDot color={tee.color} size="md" />
                  <input
                    aria-label="Nombre de la barra"
                    value={tee.name}
                    onChange={(e) => updateTee(tee.id, { name: e.target.value })}
                    className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-black px-2 text-xl font-black"
                  />
                  <button
                    type="button"
                    aria-label={`Quitar barra ${tee.name}`}
                    onClick={() => setDraft((d) => removeTee(d, tee.id))}
                    className="flex size-12 shrink-0 items-center justify-center rounded-lg border-2 border-red-700 text-red-700"
                  >
                    <X className="size-6" strokeWidth={3} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Color de la barra">
                  {TEE_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      role="radio"
                      aria-checked={tee.color === p.color}
                      aria-label={p.name}
                      onClick={() => {
                        const isPresetName = TEE_PRESETS.some((x) => x.name === tee.name) || !tee.name
                        updateTee(tee.id, { color: p.color, ...(isPresetName ? { name: p.name } : {}) })
                      }}
                      className={`size-10 rounded-full border-2 border-black ${
                        tee.color === p.color ? 'ring-4 ring-black ring-offset-2' : ''
                      }`}
                      style={{ backgroundColor: p.color }}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <NumberInput
                    label="Valor campo"
                    decimal
                    placeholder="71,2"
                    value={tee.courseRating}
                    onChange={(v) => updateTee(tee.id, { courseRating: v ?? undefined })}
                  />
                  <NumberInput
                    label="Slope"
                    placeholder="128"
                    value={tee.slope}
                    onChange={(v) => updateTee(tee.id, { slope: v ?? undefined })}
                  />
                </div>
                {total !== null && (
                  <p className="text-base font-bold">
                    Longitud total: {total.toLocaleString('es-ES')} {unit}
                  </p>
                )}
              </div>
            )
          })}
        </Section>

        <Section title="Hoyos">
          <p className="text-base font-semibold">
            Par, hándicap del hoyo (1 = el más difícil) y distancia en {unit === 'm' ? 'metros' : 'yardas'} desde cada barra.
          </p>
          <ol className="space-y-2">
            {draft.holes.map((hole) => (
              <li key={hole.number} className="rounded-2xl border-2 border-black p-2">
                <div className="flex items-center gap-2">
                  <span className="w-10 shrink-0 text-center text-2xl font-black tabular-nums">{hole.number}</span>
                  <div className="min-w-0 flex-1">
                    <Segmented
                      label={`Par del hoyo ${hole.number}`}
                      options={PAR_OPTIONS}
                      value={hole.par}
                      onChange={(par) => setDraft((d) => updateHole(d, hole.number, { par }))}
                    />
                  </div>
                  <div className="w-16 shrink-0">
                    <span className="block text-center text-xs font-extrabold uppercase">Hcp</span>
                    <NumberInput
                      compact
                      aria-label={`Hándicap del hoyo ${hole.number}`}
                      value={hole.strokeIndex || null}
                      onChange={(v) => setDraft((d) => updateHole(d, hole.number, { strokeIndex: v ?? 0 }))}
                    />
                  </div>
                </div>
                {draft.tees.length > 0 && (
                  <div
                    className="mt-2 grid gap-2 pl-12"
                    style={{ gridTemplateColumns: `repeat(${Math.min(draft.tees.length, 3)}, minmax(0, 1fr))` }}
                  >
                    {draft.tees.map((tee) => (
                      <label key={tee.id} className="flex items-center gap-1.5">
                        <TeeDot color={tee.color} />
                        <NumberInput
                          compact
                          className="min-w-0 flex-1"
                          aria-label={`Distancia hoyo ${hole.number} desde ${tee.name}`}
                          value={hole.lengths[tee.id]}
                          onChange={(v) =>
                            setDraft((d) => {
                              const target = d.holes.find((h) => h.number === hole.number)
                              const lengths = { ...target?.lengths }
                              if (v) lengths[tee.id] = v
                              else delete lengths[tee.id]
                              return updateHole(d, hole.number, { lengths })
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>
        </Section>

        {warnings.length > 0 && (
          <Notice>
            <ul className="space-y-1">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </Notice>
        )}

        {!isNew && (
          <Button variant="danger" size="md" className="w-full" icon={<Trash2 className="size-6" />} onClick={remove}>
            Eliminar campo
          </Button>
        )}
      </div>
    </Screen>
  )
}
