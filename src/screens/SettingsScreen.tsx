import { Download, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { PlayerBadge } from '../components/Badges'
import { Button } from '../components/Button'
import { FieldLabel, Section } from '../components/Fields'
import { Notice } from '../components/Feedback'
import { Screen } from '../components/Screen'
import { Segmented } from '../components/Segmented'
import { Toggle } from '../components/Toggle'
import { buildBackup, exportBackup, parseBackup } from '../storage/backup'
import { emptyData } from '../storage/data'
import { isStoragePersisted, storageBytesUsed } from '../storage/localStore'
import { importData, updateSettings } from '../state/actions'
import { getState, useGolfStore } from '../state/useGolfStore'
import type { TrackedStats } from '../types/golf'

const TRACKED_LABELS: Record<keyof TrackedStats, string> = {
  putts: 'Putts',
  fairways: 'Calles (salidas)',
  penalties: 'Penalidades',
  bunkers: 'Búnker de green',
}

export function SettingsScreen() {
  const settings = useGolfStore((s) => s.settings)
  const players = useGolfStore((s) => s.players)
  const rounds = useGolfStore((s) => s.rounds)
  const courses = useGolfStore((s) => s.courses)
  const fileInput = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [persisted, setPersisted] = useState<boolean | null>(null)

  useEffect(() => {
    isStoragePersisted().then(setPersisted)
  }, [])

  const usedKb = Math.round(storageBytesUsed() / 1024)
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true

  const doExport = async () => {
    const { saveError: _ignored, ...data } = getState()
    const result = await exportBackup(buildBackup(data))
    if (result !== 'cancelled') setMessage('Copia creada. Guárdala en Archivos o en iCloud Drive.')
  }

  const doImport = async (file: File) => {
    try {
      const data = parseBackup(await file.text())
      const summary = `${data.rounds.length} rondas, ${data.courses.length} campos y ${data.players.length} jugadores`
      if (!window.confirm(`La copia tiene ${summary}. Sustituirá TODOS los datos actuales. ¿Importar?`)) return
      importData(data)
      setMessage(`Importado: ${summary}.`)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'No se ha podido leer la copia.')
    }
  }

  return (
    <Screen title="Ajustes" nav>
      <div className="space-y-8">
        <Section title="Tú">
          {players.length === 0 ? (
            <p className="text-lg font-semibold">Crea primero tu jugador en Jugadores.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {players.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={settings.ownerPlayerId === p.id}
                  onClick={() => updateSettings({ ownerPlayerId: p.id })}
                  className={`flex min-h-14 items-center gap-2 rounded-xl border-2 border-black px-2 text-left ${
                    settings.ownerPlayerId === p.id ? 'bg-black text-white' : 'bg-white'
                  }`}
                >
                  <PlayerBadge playerId={p.id} initials={p.initials} color={p.color} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-lg font-extrabold">{p.name}</span>
                </button>
              ))}
            </div>
          )}
        </Section>

        <Section title="Juego">
          <div>
            <FieldLabel>Modalidad por defecto</FieldLabel>
            <Segmented
              label="Modalidad por defecto"
              options={[
                { value: 'stableford', label: 'Stableford' },
                { value: 'stroke', label: 'Medal' },
              ]}
              value={settings.defaultFormat}
              onChange={(defaultFormat) => updateSettings({ defaultFormat })}
            />
          </div>
          <div>
            <FieldLabel>Hándicap aplicado</FieldLabel>
            <Segmented
              label="Porcentaje de hándicap"
              options={[100, 95, 90, 85].map((v) => ({ value: v, label: `${v} %` }))}
              value={settings.handicapAllowance}
              onChange={(handicapAllowance) => updateSettings({ handicapAllowance })}
            />
          </div>
          <div>
            <FieldLabel>Distancias</FieldLabel>
            <Segmented
              label="Unidad de distancia"
              options={[
                { value: 'm', label: 'Metros' },
                { value: 'yd', label: 'Yardas' },
              ]}
              value={settings.distanceUnit}
              onChange={(distanceUnit) => updateSettings({ distanceUnit })}
            />
            <p className="mt-1 text-base font-semibold">Solo cambia la etiqueta: las distancias se guardan como las escribes.</p>
          </div>
        </Section>

        <Section title="Uso con una mano">
          <Segmented
            label="Mano con la que usas el móvil"
            size="lg"
            options={[
              { value: 'left', label: 'Izquierda' },
              { value: 'right', label: 'Derecha' },
            ]}
            value={settings.handedness}
            onChange={(handedness) => updateSettings({ handedness })}
          />
          <p className="text-base font-semibold">El botón «Siguiente hoyo» y el «+» se colocan del lado de tu pulgar.</p>
        </Section>

        <Section title="Qué apuntar en cada hoyo">
          <div className="space-y-2">
            {(Object.keys(TRACKED_LABELS) as (keyof TrackedStats)[]).map((key) => (
              <Toggle
                key={key}
                label={TRACKED_LABELS[key]}
                checked={settings.trackedStats[key]}
                onChange={(on) => updateSettings({ trackedStats: { ...settings.trackedStats, [key]: on } })}
              />
            ))}
          </div>
        </Section>

        <Section title="Copia de seguridad">
          <p className="text-base font-semibold">
            Los datos solo están en este dispositivo. Exporta una copia de vez en cuando, sobre todo antes de
            cambiar de móvil o de borrar la app.
          </p>
          {!isStandalone && (
            <Notice>
              En iPhone, la app instalada en la pantalla de inicio guarda sus datos aparte de Safari. Usa siempre la
              misma, o pasa los datos con una copia.
            </Notice>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button size="md" variant="secondary" icon={<Download className="size-6" />} onClick={doExport}>
              Exportar
            </Button>
            <Button size="md" variant="secondary" icon={<Upload className="size-6" />} onClick={() => fileInput.current?.click()}>
              Importar
            </Button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void doImport(file)
            }}
          />
          {message && <Notice tone="info">{message}</Notice>}
        </Section>

        <Section title="Almacenamiento">
          <dl className="space-y-1 text-lg font-semibold">
            <div className="flex justify-between">
              <dt>Rondas</dt>
              <dd className="font-black">{rounds.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Campos</dt>
              <dd className="font-black">{courses.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Espacio usado</dt>
              <dd className="font-black">{usedKb} KB de ~5.000</dd>
            </div>
            <div className="flex justify-between">
              <dt>Protegido contra borrado</dt>
              <dd className="font-black">{persisted === null ? '—' : persisted ? 'Sí' : 'No'}</dd>
            </div>
          </dl>
          <Button
            variant="danger"
            size="md"
            className="w-full"
            icon={<Trash2 className="size-6" />}
            onClick={() => {
              if (!window.confirm('¿Borrar TODOS los datos (rondas, campos, jugadores y ajustes)?')) return
              if (!window.confirm('No se puede deshacer. ¿Seguro? Exporta antes una copia si la necesitas.')) return
              importData(emptyData())
              setMessage('Datos borrados.')
            }}
          >
            Borrar todos los datos
          </Button>
        </Section>
      </div>
    </Screen>
  )
}
