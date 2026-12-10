import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight, ClipboardList, CircleCheck, House } from 'lucide-react'
import { type ReactNode, useEffect, useMemo, useState } from 'react'
import { PlayerBadge } from '../components/Badges'
import { Button } from '../components/Button'
import { FieldLabel } from '../components/Fields'
import { Notice } from '../components/Feedback'
import { Screen } from '../components/Screen'
import { Segmented } from '../components/Segmented'
import { Stepper } from '../components/Stepper'
import { Toggle } from '../components/Toggle'
import { neighborHole } from '../domain/round'
import { handicapStrokesFor, holeResult, roundTotals } from '../domain/scoring'
import { formatToPar } from '../lib/format'
import { navigate } from '../lib/router'
import { scoreMarkClass } from '../lib/scoreStyle'
import { goToHole, setScore, updateActiveRound } from '../state/actions'
import { celebrateHole } from '../state/celebrations'
import { getState, useGolfStore } from '../state/useGolfStore'
import type { FairwayResult } from '../types/golf'
import { confirmAndFinish } from './roundFlow'

const PUTT_OPTIONS = [0, 1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }))

const FAIRWAY_OPTIONS: { value: FairwayResult; label: ReactNode; ariaLabel: string }[] = [
  {
    value: 'left',
    ariaLabel: 'Fallada a la izquierda',
    label: (
      <>
        <ArrowLeft className="size-6" strokeWidth={3} /> Izq.
      </>
    ),
  },
  {
    value: 'hit',
    ariaLabel: 'Calle',
    label: (
      <>
        <Check className="size-6" strokeWidth={3} /> Calle
      </>
    ),
  },
  {
    value: 'right',
    ariaLabel: 'Fallada a la derecha',
    label: (
      <>
        Der. <ArrowRight className="size-6" strokeWidth={3} />
      </>
    ),
  },
]

function initialSelectedIndex(): number {
  const { activeRound, settings } = getState()
  const index = activeRound?.players.findIndex((p) => p.playerId === settings.ownerPlayerId) ?? -1
  return Math.max(0, index)
}

export function HoleScreen() {
  const round = useGolfStore((s) => s.activeRound)
  const settings = useGolfStore((s) => s.settings)
  const [selectedIndex, setSelectedIndex] = useState(initialSelectedIndex)

  const perPlayer = useMemo(
    () =>
      round
        ? round.players.map((p) => ({ strokes: handicapStrokesFor(round, p), totals: roundTotals(round, p) }))
        : [],
    [round],
  )

  const currentHole = round?.currentHole
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [currentHole])

  useEffect(() => {
    if (!round) navigate('/', { replace: true })
  }, [round])

  if (!round) return null
  const hole = round.course.holes.find((h) => h.number === round.currentHole)
  if (!hole) return null

  const position = round.holeOrder.indexOf(hole.number) + 1
  const prev = neighborHole(round, -1)
  const next = neighborHole(round, 1)
  const reverse = settings.handedness === 'left'
  const tracked = settings.trackedStats
  const isStableford = round.format === 'stableford'

  const selIndex = Math.min(selectedIndex, round.players.length - 1)
  const selected = round.players[selIndex]
  const selScore = selected.scores[hole.number]
  const selLength = hole.lengths[selected.tee.id]

  return (
    <Screen
      title={`Hoyo ${hole.number}`}
      subtitle={`${round.course.name} · ${position} de ${round.holeOrder.length}`}
      back="/"
      backLabel="Inicio"
      backIcon={<House className="size-8" strokeWidth={2.5} />}
      footer={
        <div className={`flex gap-2 ${reverse ? 'flex-row-reverse' : ''}`}>
          <Button
            variant="secondary"
            className="w-16 shrink-0 px-0"
            aria-label="Hoyo anterior"
            disabled={prev === null}
            onClick={() => prev !== null && goToHole(prev)}
          >
            <ChevronLeft className="size-9" strokeWidth={3} />
          </Button>
          <Button
            variant="secondary"
            className="w-16 shrink-0 px-0"
            aria-label="Ver tarjeta"
            onClick={() => navigate('/play/card')}
          >
            <ClipboardList className="size-8" strokeWidth={2.5} />
          </Button>
          {next !== null ? (
            <Button
              className="flex-1"
              onClick={() => {
                celebrateHole(round, hole.number)
                goToHole(next)
              }}
            >
              Hoyo {next} <ChevronRight className="size-8" strokeWidth={3} />
            </Button>
          ) : (
            <Button
              className="flex-1"
              variant="dark"
              // Primero la celebración del último hoyo; al cerrarla, terminar.
              onClick={() =>
                celebrateHole(round, hole.number, () => {
                  const latest = getState().activeRound
                  if (latest) confirmAndFinish(latest)
                })
              }
            >
              <CircleCheck className="size-7" strokeWidth={2.75} /> Terminar
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-fairway px-2 py-1.5 text-center text-white">
            <p className="text-xs font-extrabold uppercase">Par</p>
            <p className="text-4xl leading-none font-black">{hole.par}</p>
          </div>
          <div className="rounded-xl border-2 border-black px-2 py-1.5 text-center">
            <p className="text-xs font-extrabold uppercase">Hcp hoyo</p>
            <p className="text-4xl leading-none font-black">{hole.strokeIndex}</p>
          </div>
          <div className="rounded-xl border-2 border-black px-2 py-1.5 text-center">
            <p className="truncate text-xs font-extrabold uppercase">{selected.tee.name}</p>
            <p className="text-3xl leading-tight font-black tabular-nums">
              {selLength ? selLength : '—'}
              {selLength ? <span className="text-base font-extrabold"> {settings.distanceUnit}</span> : null}
            </p>
          </div>
        </div>

        <ul className="space-y-2">
          {round.players.map((player, i) => {
            const score = player.scores[hole.number]
            const received = perPlayer[i]?.strokes[hole.number] ?? 0
            const result = holeResult(hole, score, received)
            const totals = perPlayer[i]?.totals
            const isSelected = i === selIndex
            const holeInfo = result.pickedUp
              ? 'Levantada'
              : result.strokes === null
                ? null
                : isStableford
                  ? `${result.stablefordPoints} pts`
                  : formatToPar(result.toPar ?? 0)
            const totalInfo =
              totals && totals.holesPlayed > 0
                ? isStableford
                  ? `${totals.stableford} pts`
                  : formatToPar(totals.toPar)
                : null

            return (
              <li
                key={player.playerId}
                className={`flex items-center gap-1.5 rounded-2xl p-1.5 ${reverse ? 'flex-row-reverse' : ''} ${
                  isSelected ? 'border-[3px] border-black bg-neutral-100' : 'border-2 border-neutral-400'
                }`}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`Ver detalles de ${player.name}`}
                  onClick={() => setSelectedIndex(i)}
                  className={`flex min-h-14 min-w-0 flex-1 items-center gap-1.5 ${reverse ? 'flex-row-reverse text-right' : 'text-left'}`}
                >
                  <PlayerBadge playerId={player.playerId} initials={player.initials} color={player.color} size="sm" />
                  <span className="min-w-0">
                    <span className={`flex items-baseline gap-1 ${reverse ? 'justify-end' : ''}`}>
                      {/* Solo el nombre de pila: el nombre completo no cabe junto al +/−. */}
                      <span className="truncate text-lg leading-tight font-black">
                        {player.name.split(' ')[0]}
                      </span>
                      {received > 0 && (
                        <span className="shrink-0 text-xs font-black" aria-label={`recibe ${received}`}>
                          {'●'.repeat(received)}
                        </span>
                      )}
                      {received < 0 && <span className="shrink-0 text-xs font-black">da {-received}</span>}
                    </span>
                    <span className="block truncate text-sm leading-tight font-bold">
                      {holeInfo ?? 'Sin apuntar'}
                    </span>
                    {totalInfo && (
                      <span className="block truncate text-sm leading-tight font-bold">Total {totalInfo}</span>
                    )}
                  </span>
                </button>
                <Stepper
                  label={`Golpes de ${player.name}`}
                  value={result.pickedUp ? null : (score?.strokes ?? null)}
                  display={result.pickedUp ? 'X' : undefined}
                  min={1}
                  max={20}
                  startValue={hole.par}
                  reverse={reverse}
                  valueClassName={scoreMarkClass(result.toPar)}
                  onChange={(strokes) => setScore(i, hole.number, { strokes, pickedUp: false })}
                />
              </li>
            )
          })}
        </ul>

        <section className="space-y-4 rounded-2xl border-[3px] border-black p-3" aria-label={`Detalles de ${selected.name}`}>
          <div className="flex items-center gap-2">
            <PlayerBadge playerId={selected.playerId} initials={selected.initials} color={selected.color} size="sm" />
            <h2 className="min-w-0 flex-1 truncate text-xl font-black">{selected.name}</h2>
          </div>

          {selected.trackStats ? (
            <>
              {tracked.putts && (
                <div>
                  <FieldLabel>Putts</FieldLabel>
                  <Segmented
                    label="Putts"
                    size="lg"
                    options={PUTT_OPTIONS}
                    value={selScore?.putts}
                    onChange={(putts) =>
                      setScore(selIndex, hole.number, { putts: putts === selScore?.putts ? undefined : putts })
                    }
                  />
                </div>
              )}
              {selScore?.putts !== undefined &&
                selScore.strokes !== null &&
                selScore.putts > selScore.strokes && <Notice>Hay más putts que golpes.</Notice>}

              {tracked.fairways && hole.par >= 4 && (
                <div>
                  <FieldLabel>Salida</FieldLabel>
                  <Segmented
                    label="Salida"
                    size="lg"
                    options={FAIRWAY_OPTIONS}
                    value={selScore?.fairway}
                    onChange={(fairway) =>
                      setScore(selIndex, hole.number, {
                        fairway: fairway === selScore?.fairway ? undefined : fairway,
                      })
                    }
                  />
                </div>
              )}

              {tracked.penalties && (
                <div className={`flex items-center justify-between gap-2 ${reverse ? "flex-row-reverse" : ""}`}>
                  <span className="text-lg font-extrabold">Penalidades</span>
                  <Stepper
                    size="md"
                    label="Penalidades"
                    value={selScore?.penalties ?? 0}
                    min={0}
                    max={9}
                    reverse={reverse}
                    onChange={(penalties) => setScore(selIndex, hole.number, { penalties })}
                  />
                </div>
              )}

              {tracked.bunkers && (
                <Toggle
                  checked={selScore?.greensideBunker === true}
                  onChange={(greensideBunker) => setScore(selIndex, hole.number, { greensideBunker })}
                  label="Búnker de green"
                />
              )}
            </>
          ) : (
            <div className="space-y-2">
              <p className="text-base font-semibold">De {selected.name} solo se apuntan los golpes.</p>
              <Button
                size="sm"
                variant="secondary"
                className="w-full"
                onClick={() =>
                  updateActiveRound((r) => ({
                    ...r,
                    players: r.players.map((p, i) => (i === selIndex ? { ...p, trackStats: true } : p)),
                  }))
                }
              >
                Apuntar también sus estadísticas
              </Button>
            </div>
          )}

          <Toggle
            checked={selScore?.pickedUp === true}
            onChange={(pickedUp) => setScore(selIndex, hole.number, { pickedUp })}
            label="Bola levantada"
            description={isStableford ? '0 puntos en este hoyo.' : 'Cuenta como doble bogey neto.'}
          />
        </section>
      </div>
    </Screen>
  )
}
