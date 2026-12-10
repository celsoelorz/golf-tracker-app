import { Camera, Check, Trash2, X } from 'lucide-react'
import { type ChangeEvent, useRef, useState } from 'react'
import { PlayerBadge, TeeDot } from '../components/Badges'
import { Button } from '../components/Button'
import { Notice } from '../components/Feedback'
import { FieldLabel, NumberInput, TextField } from '../components/Fields'
import { Screen } from '../components/Screen'
import { Toggle } from '../components/Toggle'
import { PLAYER_COLORS, TEE_PRESETS, readableTextColor } from '../lib/colors'
import { suggestInitials } from '../lib/format'
import { newId, nowIso } from '../lib/id'
import { photoFromFile } from '../lib/photo'
import { navigate } from '../lib/router'
import { deletePlayer, savePlayer, updateSettings } from '../state/actions'
import { getState, useGolfStore } from '../state/useGolfStore'
import type { Player } from '../types/golf'

function blankPlayer(existing: Player[]): Player {
  const used = new Set(existing.map((p) => p.color))
  const now = nowIso()
  return {
    id: newId(),
    name: '',
    initials: '',
    handicapIndex: null,
    color: PLAYER_COLORS.find((c) => !used.has(c)) ?? PLAYER_COLORS[0],
    createdAt: now,
    updatedAt: now,
  }
}

export function PlayerEditorScreen({ id }: { id: string }) {
  const players = useGolfStore((s) => s.players)
  const ownerId = useGolfStore((s) => s.settings.ownerPlayerId)
  const existing = players.find((p) => p.id === id)
  const isNew = !existing

  const [draft, setDraft] = useState<Player>(() => existing ?? blankPlayer(getState().players))
  const [initialsEdited, setInitialsEdited] = useState(!isNew)
  const [isPlus, setIsPlus] = useState((existing?.handicapIndex ?? 0) < 0)
  const [isOwner, setIsOwner] = useState(existing ? ownerId === existing.id : ownerId === null)
  const photoInput = useRef<HTMLInputElement>(null)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoError, setPhotoError] = useState<string | null>(null)

  const pickPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Vacía el campo para poder volver a elegir la misma foto.
    event.target.value = ''
    if (!file) return
    setPhotoBusy(true)
    setPhotoError(null)
    try {
      const photo = await photoFromFile(file)
      setDraft((d) => ({ ...d, photo }))
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'No se ha podido abrir la foto.')
    } finally {
      setPhotoBusy(false)
    }
  }

  const absHandicap = draft.handicapIndex === null ? null : Math.abs(draft.handicapIndex)
  const setHandicap = (abs: number | null, plus: boolean) =>
    setDraft((d) => ({ ...d, handicapIndex: abs === null ? null : plus && abs !== 0 ? -abs : abs }))

  const canSave = draft.name.trim().length > 0

  const save = () => {
    const name = draft.name.trim()
    savePlayer({ ...draft, name, initials: (draft.initials.trim() || suggestInitials(name)).toUpperCase() })
    if (isOwner) updateSettings({ ownerPlayerId: draft.id })
    else if (ownerId === draft.id) updateSettings({ ownerPlayerId: null })
    navigate('/players')
  }

  const remove = () => {
    if (!existing) return
    if (!window.confirm(`¿Eliminar a ${existing.name}? Sus rondas ya jugadas se conservan.`)) return
    deletePlayer(existing.id)
    navigate('/players')
  }

  return (
    <Screen
      title={isNew ? 'Nuevo jugador' : draft.name || 'Jugador'}
      back="/players"
      footer={
        <Button className="w-full" disabled={!canSave} onClick={save} icon={<Check className="size-7" strokeWidth={3} />}>
          Guardar
        </Button>
      }
    >
      <div className="space-y-5">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            <PlayerBadge
              initials={draft.initials || suggestInitials(draft.name)}
              color={draft.color}
              photo={draft.photo}
              size="xl"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                disabled={photoBusy}
                icon={<Camera className="size-6" strokeWidth={2.5} />}
                onClick={() => photoInput.current?.click()}
              >
                {photoBusy ? 'Preparando…' : draft.photo ? 'Cambiar foto' : 'Añadir foto'}
              </Button>
              {draft.photo && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  icon={<X className="size-6" strokeWidth={2.5} />}
                  onClick={() => setDraft((d) => ({ ...d, photo: undefined }))}
                >
                  Quitar foto
                </Button>
              )}
            </div>
            <input ref={photoInput} type="file" accept="image/*" className="hidden" onChange={pickPhoto} />
          </div>
          <p className="text-base font-bold">Sale en la tarjeta y en la celebración de cada birdie o eagle.</p>
          {photoError && <Notice>{photoError}</Notice>}
        </div>

        <TextField
          label="Nombre"
          value={draft.name}
          autoCapitalize="words"
          autoComplete="off"
          placeholder="Nombre y apellido"
          onChange={(name) =>
            setDraft((d) => ({ ...d, name, initials: initialsEdited ? d.initials : suggestInitials(name) }))
          }
        />

        <TextField
          label="Iniciales"
          value={draft.initials}
          maxLength={3}
          autoCapitalize="characters"
          autoComplete="off"
          onChange={(initials) => {
            setInitialsEdited(true)
            setDraft((d) => ({ ...d, initials: initials.toUpperCase() }))
          }}
        />

        <div className="space-y-2">
          <NumberInput
            label="Hándicap exacto"
            decimal
            placeholder="Ej. 14,3"
            value={absHandicap}
            onChange={(abs) => setHandicap(abs, isPlus)}
          />
          <Toggle
            checked={isPlus}
            label="Hándicap plus (+)"
            description="Solo si tu hándicap es mejor que 0."
            onChange={(plus) => {
              setIsPlus(plus)
              setHandicap(absHandicap, plus)
            }}
          />
        </div>

        <div>
          <FieldLabel>Color</FieldLabel>
          <div className="grid grid-cols-8 gap-2">
            {PLAYER_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={`Color ${color}`}
                aria-pressed={draft.color === color}
                onClick={() => setDraft((d) => ({ ...d, color }))}
                className={`flex aspect-square items-center justify-center rounded-full ${
                  draft.color === color ? 'ring-4 ring-black ring-offset-2' : ''
                }`}
                style={{ backgroundColor: color }}
              >
                {draft.color === color && (
                  <Check className="size-5" strokeWidth={3.5} style={{ color: readableTextColor(color) }} />
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          <FieldLabel>Barra habitual</FieldLabel>
          <div className="grid grid-cols-2 gap-2">
            {[{ name: '', color: '' }, ...TEE_PRESETS].map((tee) => {
              const active = (draft.preferredTeeName ?? '') === tee.name
              return (
                <button
                  key={tee.name || 'none'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDraft((d) => ({ ...d, preferredTeeName: tee.name || undefined }))}
                  className={`flex min-h-12 items-center gap-2 rounded-xl border-2 border-black px-3 text-lg font-extrabold ${
                    active ? 'bg-black text-white' : 'bg-white'
                  }`}
                >
                  {tee.color && <TeeDot color={tee.color} />}
                  {tee.name || 'Sin preferencia'}
                </button>
              )
            })}
          </div>
        </div>

        <Toggle
          checked={isOwner}
          onChange={setIsOwner}
          label="Soy yo"
          description="Se elige por defecto en rondas y estadísticas."
        />

        {!isNew && (
          <Button variant="danger" size="md" className="w-full" icon={<Trash2 className="size-6" />} onClick={remove}>
            Eliminar jugador
          </Button>
        )}
      </div>
    </Screen>
  )
}
