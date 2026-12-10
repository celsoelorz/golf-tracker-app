import { Check, Flag, Play, RotateCcw, UserRound, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PlayerBadge, TeeDot } from '../components/Badges'
import { Button } from '../components/Button'
import { FieldLabel, Section } from '../components/Fields'
import { EmptyState, Notice } from '../components/Feedback'
import { Screen } from '../components/Screen'
import { Segmented } from '../components/Segmented'
import { Stepper } from '../components/Stepper'
import { Toggle } from '../components/Toggle'
import { sumPar } from '../domain/handicap'
import {
  type HoleSelection,
  createRound,
  holeOrderFor,
  holeSelectionOptions,
  suggestedPlayingHandicap,
} from '../domain/round'
import { formatHandicap, formatPlayingHandicap } from '../lib/format'
import { navigate } from '../lib/router'
import { startRound } from '../state/actions'
import { useGolfStore } from '../state/useGolfStore'
import { type Id, MAX_PLAYERS_PER_ROUND, type ScoringFormat } from '../types/golf'

interface Entry {
  playerId: Id
  /** null = usar la barra habitual del jugador o la primera. */
  teeId: Id | null
  /** null = usar el hándicap de juego calculado. */
  phOverride: number | null
  trackStats: boolean
}

export function NewRoundScreen() {
  const courses = useGolfStore((s) => s.courses)
  const players = useGolfStore((s) => s.players)
  const rounds = useGolfStore((s) => s.rounds)
  const settings = useGolfStore((s) => s.settings)
  const activeRound = useGolfStore((s) => s.activeRound)

  const sortedCourses = useMemo(
    () => [...courses].sort((a, b) => a.name.localeCompare(b.name, 'es')),
    [courses],
  )
  const sortedPlayers = useMemo(
    () =>
      [...players].sort(
        (a, b) =>
          Number(b.id === settings.ownerPlayerId) - Number(a.id === settings.ownerPlayerId) ||
          a.name.localeCompare(b.name, 'es'),
      ),
    [players, settings.ownerPlayerId],
  )

  const [courseId, setCourseId] = useState<Id | null>(() => {
    const last = rounds.find((r) => courses.some((c) => c.id === r.course.courseId))
    return last?.course.courseId ?? sortedCourses[0]?.id ?? null
  })
  const [selection, setSelection] = useState<HoleSelection>('all')
  const [format, setFormat] = useState<ScoringFormat>(settings.defaultFormat)
  const [entries, setEntries] = useState<Entry[]>(() => {
    const owner =
      players.find((p) => p.id === settings.ownerPlayerId) ?? (players.length === 1 ? players[0] : undefined)
    return owner ? [{ playerId: owner.id, teeId: null, phOverride: null, trackStats: true }] : []
  })

  const course = courses.find((c) => c.id === courseId) ?? null
  const selectionOptions = course ? holeSelectionOptions(course) : []
  const effectiveSelection = selectionOptions.some((o) => o.value === selection) ? selection : 'all'
  const holeCount = course ? holeOrderFor(course, effectiveSelection).length : 0

  const resolved = entries.flatMap((entry) => {
    const player = players.find((p) => p.id === entry.playerId)
    if (!player || !course) return []
    const tee =
      course.tees.find((t) => t.id === entry.teeId) ??
      course.tees.find((t) => t.name === player.preferredTeeName) ??
      course.tees[0]
    if (!tee) return []
    const suggested = suggestedPlayingHandicap(player, tee, course, holeCount, settings.handicapAllowance)
    return [{ entry, player, tee, suggested, playingHandicap: entry.phOverride ?? suggested }]
  })

  const updateEntry = (playerId: Id, patch: Partial<Entry>) =>
    setEntries((list) => list.map((e) => (e.playerId === playerId ? { ...e, ...patch } : e)))

  const togglePlayer = (playerId: Id) =>
    setEntries((list) =>
      list.some((e) => e.playerId === playerId)
        ? list.filter((e) => e.playerId !== playerId)
        : list.length >= MAX_PLAYERS_PER_ROUND
          ? list
          : [
              ...list,
              {
                playerId,
                teeId: null,
                phOverride: null,
                trackStats: playerId === settings.ownerPlayerId,
              },
            ],
    )

  const changeCourse = (id: Id) => {
    const next = courses.find((c) => c.id === id)
    setCourseId(id)
    // Mantiene la barra por nombre si el nuevo campo la tiene; recalcula el hándicap.
    setEntries((list) =>
      list.map((e) => {
        const teeName = course?.tees.find((t) => t.id === e.teeId)?.name
        const sameTee = next?.tees.find((t) => t.name === teeName)
        return { ...e, teeId: sameTee?.id ?? null, phOverride: null }
      }),
    )
  }

  const canStart = course !== null && resolved.length > 0 && resolved.length === entries.length

  const start = () => {
    if (!course || !canStart) return
    if (
      activeRound &&
      !window.confirm(
        `Tienes una ronda en juego en ${activeRound.course.name}. Si empiezas otra, esa se guardará como abandonada. ¿Seguir?`,
      )
    ) {
      return
    }
    startRound(
      createRound({
        course,
        selection: effectiveSelection,
        format,
        players: resolved.map((r) => ({
          player: r.player,
          tee: r.tee,
          playingHandicap: r.playingHandicap,
          trackStats: r.entry.trackStats,
        })),
      }),
    )
    navigate('/play', { replace: true })
  }

  if (courses.length === 0 || players.length === 0) {
    return (
      <Screen title="Nueva ronda" back="/">
        <EmptyState
          icon={courses.length === 0 ? <Flag className="size-12" /> : <UserRound className="size-12" />}
          title={courses.length === 0 ? 'Primero crea un campo' : 'Primero crea un jugador'}
          action={
            <Button onClick={() => navigate(courses.length === 0 ? '/courses/new' : '/players/new')}>
              {courses.length === 0 ? 'Crear campo' : 'Crear jugador'}
            </Button>
          }
        />
      </Screen>
    )
  }

  return (
    <Screen
      title="Nueva ronda"
      back="/"
      footer={
        <Button
          className="w-full"
          disabled={!canStart}
          onClick={start}
          icon={<Play className="size-7" strokeWidth={3} fill="currentColor" />}
        >
          Empezar ronda
        </Button>
      }
    >
      <div className="space-y-8">
        <Section title="Campo">
          <div className="space-y-2" role="radiogroup" aria-label="Campo">
            {sortedCourses.map((c) => {
              const active = c.id === courseId
              return (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => changeCourse(c.id)}
                  className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border-2 border-black px-3 py-2 text-left ${
                    active ? 'bg-black text-white' : 'bg-white'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xl font-black">{c.name}</span>
                    <span className="block text-base font-bold">
                      {c.holes.length} hoyos · Par {sumPar(c.holes)}
                    </span>
                  </span>
                  {active && <Check className="size-7 shrink-0" strokeWidth={3} />}
                </button>
              )
            })}
          </div>
          {course && course.tees.length === 0 && (
            <Notice>Este campo no tiene barras de salida. Añade al menos una en Campos.</Notice>
          )}
        </Section>

        {course && (
          <div className="space-y-4">
            <div>
              <FieldLabel>Hoyos</FieldLabel>
              <Segmented
                label="Hoyos"
                options={selectionOptions}
                value={effectiveSelection}
                columns={selectionOptions.length > 1 ? 2 : 1}
                onChange={(value) => {
                  setSelection(value)
                  setEntries((list) => list.map((e) => ({ ...e, phOverride: null })))
                }}
              />
            </div>
            <div>
              <FieldLabel>Modalidad</FieldLabel>
              <Segmented
                label="Modalidad"
                size="lg"
                options={[
                  { value: 'stableford', label: 'Stableford' },
                  { value: 'stroke', label: 'Medal' },
                ]}
                value={format}
                onChange={setFormat}
              />
            </div>
          </div>
        )}

        <Section title={`Jugadores (${entries.length}/${MAX_PLAYERS_PER_ROUND})`}>
          <div className="grid grid-cols-2 gap-2">
            {sortedPlayers.map((p) => {
              const active = entries.some((e) => e.playerId === p.id)
              const full = !active && entries.length >= MAX_PLAYERS_PER_ROUND
              return (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={active}
                  disabled={full}
                  onClick={() => togglePlayer(p.id)}
                  className={`flex min-h-14 items-center gap-2 rounded-xl border-2 border-black px-2 text-left disabled:opacity-35 ${
                    active ? 'bg-black text-white' : 'bg-white'
                  }`}
                >
                  <PlayerBadge playerId={p.id} initials={p.initials} color={p.color} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-lg font-extrabold">{p.name}</span>
                  {active && <Check className="size-5 shrink-0" strokeWidth={3.5} />}
                </button>
              )
            })}
          </div>

          {resolved.map(({ entry, player, tee, suggested, playingHandicap }) => (
            <div key={player.id} className="space-y-3 rounded-2xl border-[3px] border-black p-3">
              <div className="flex items-center gap-3">
                <PlayerBadge playerId={player.id} initials={player.initials} color={player.color} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xl font-black">{player.name}</p>
                  <p className="text-base font-bold">Hándicap exacto {formatHandicap(player.handicapIndex)}</p>
                </div>
                <button
                  type="button"
                  aria-label={`Quitar a ${player.name}`}
                  onClick={() => togglePlayer(player.id)}
                  className="flex size-12 items-center justify-center rounded-lg border-2 border-black"
                >
                  <X className="size-6" strokeWidth={3} />
                </button>
              </div>

              {course && course.tees.length > 1 && (
                <Segmented
                  label={`Barra de ${player.name}`}
                  columns={Math.min(course.tees.length, 3)}
                  options={course.tees.map((t) => ({
                    value: t.id,
                    label: (
                      <>
                        <TeeDot color={t.color} />
                        <span className="truncate">{t.name}</span>
                      </>
                    ),
                  }))}
                  value={tee.id}
                  onChange={(teeId) => updateEntry(player.id, { teeId, phOverride: null })}
                />
              )}

              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-base font-extrabold uppercase">Hcp de juego</p>
                  {entry.phOverride === null ? (
                    <p className="text-sm font-semibold">
                      {tee.slope ? `Slope ${tee.slope}` : 'Sin slope'} · {settings.handicapAllowance} %
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => updateEntry(player.id, { phOverride: null })}
                      className="flex items-center gap-1 text-sm font-extrabold underline"
                    >
                      <RotateCcw className="size-4" /> Calculado: {formatPlayingHandicap(suggested)}
                    </button>
                  )}
                </div>
                <Stepper
                  size="md"
                  label={`Hándicap de juego de ${player.name}`}
                  value={playingHandicap}
                  min={-10}
                  max={54}
                  display={formatPlayingHandicap(playingHandicap)}
                  reverse={settings.handedness === 'left'}
                  onChange={(v) => updateEntry(player.id, { phOverride: v })}
                />
              </div>

              <Toggle
                checked={entry.trackStats}
                onChange={(trackStats) => updateEntry(player.id, { trackStats })}
                label="Apuntar estadísticas"
                description={entry.trackStats ? 'Putts, calles, penalidades…' : 'Solo golpes.'}
              />
            </div>
          ))}
        </Section>
      </div>
    </Screen>
  )
}
