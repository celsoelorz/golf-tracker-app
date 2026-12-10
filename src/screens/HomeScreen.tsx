import { Check, ChevronRight, Play, Plus } from 'lucide-react'
import { useMemo } from 'react'
import { PlayerBadge } from '../components/Badges'
import { Button } from '../components/Button'
import { Section } from '../components/Fields'
import { Screen } from '../components/Screen'
import { pendingHoles } from '../domain/round'
import { roundTotals } from '../domain/scoring'
import { formatDate, formatToPar } from '../lib/format'
import { navigate } from '../lib/router'
import { useGolfStore } from '../state/useGolfStore'
import type { Id, Round } from '../types/golf'

function resultLabel(round: Round, ownerId: Id | null): string {
  const player = round.players.find((p) => p.playerId === ownerId) ?? round.players[0]
  const totals = roundTotals(round, player)
  if (totals.holesPlayed === 0) return 'Sin golpes'
  const strokes = `${totals.gross} (${formatToPar(totals.toPar)})`
  return round.format === 'stableford' ? `${totals.stableford} pts · ${strokes}` : strokes
}

function ActiveRoundCard({ round, ownerId }: { round: Round; ownerId: Id | null }) {
  const totals = useMemo(
    () => round.players.map((p) => ({ player: p, totals: roundTotals(round, p) })),
    [round],
  )
  const done = round.holeOrder.length - pendingHoles(round).length
  return (
    <section className="space-y-3 rounded-2xl border-[3px] border-black bg-flag p-4" aria-label="Ronda en juego">
      <div>
        <p className="text-sm font-black uppercase">Ronda en juego</p>
        <p className="text-2xl leading-tight font-black">{round.course.name}</p>
        <p className="text-lg font-bold">
          Hoyo {round.currentHole} · {done} de {round.holeOrder.length} completos
        </p>
      </div>
      <ul className="space-y-1.5">
        {totals.map(({ player, totals: t }) => (
          <li key={player.playerId} className="flex items-center gap-2 rounded-xl bg-white px-2 py-1.5">
            <PlayerBadge playerId={player.playerId} initials={player.initials} color={player.color} size="sm" />
            <span className="min-w-0 flex-1 truncate text-lg font-extrabold">
              {player.name}
              {player.playerId === ownerId && ' (tú)'}
            </span>
            <span className="text-xl font-black tabular-nums">
              {t.holesPlayed === 0
                ? '–'
                : round.format === 'stableford'
                  ? `${t.stableford} pts`
                  : formatToPar(t.toPar)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function SetupStep({ done, label, action }: { done: boolean; label: string; action?: () => void }) {
  return (
    <li className="flex items-center gap-3">
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-full border-2 border-black ${
          done ? 'bg-fairway text-white' : 'bg-white'
        }`}
      >
        {done && <Check className="size-6" strokeWidth={3.5} />}
      </span>
      <span className={`flex-1 text-lg font-extrabold ${done ? 'line-through' : ''}`}>{label}</span>
      {!done && action && (
        <Button size="sm" variant="secondary" onClick={action}>
          Crear
        </Button>
      )}
    </li>
  )
}

export function HomeScreen() {
  const players = useGolfStore((s) => s.players)
  const courses = useGolfStore((s) => s.courses)
  const rounds = useGolfStore((s) => s.rounds)
  const activeRound = useGolfStore((s) => s.activeRound)
  const ownerId = useGolfStore((s) => s.settings.ownerPlayerId)
  const needsSetup = players.length === 0 || courses.length === 0

  return (
    <Screen
      title={
        <span className="flex items-center gap-2">
          <img src={`${import.meta.env.BASE_URL}pwa-192x192.png`} alt="" className="size-10" />
          Machogolf
        </span>
      }
      nav
      footer={
        activeRound ? (
          <Button
            className="w-full"
            onClick={() => navigate('/play')}
            icon={<Play className="size-7" strokeWidth={3} fill="currentColor" />}
          >
            Continuar ronda
          </Button>
        ) : (
          <Button
            className="w-full"
            disabled={needsSetup}
            onClick={() => navigate('/rounds/new')}
            icon={<Plus className="size-7" strokeWidth={3} />}
          >
            Nueva ronda
          </Button>
        )
      }
    >
      <div className="space-y-6">
        {needsSetup && (
          <Section title="Primeros pasos">
            <ol className="space-y-3 rounded-2xl border-2 border-black p-4">
              <SetupStep done={players.length > 0} label="Crea tu jugador" action={() => navigate('/players/new')} />
              <SetupStep done={courses.length > 0} label="Crea un campo" action={() => navigate('/courses/new')} />
              <SetupStep done={false} label="Empieza una ronda" />
            </ol>
          </Section>
        )}

        {activeRound && <ActiveRoundCard round={activeRound} ownerId={ownerId} />}

        {activeRound && (
          <Button
            variant="secondary"
            size="md"
            className="w-full"
            icon={<Plus className="size-6" strokeWidth={3} />}
            onClick={() => navigate('/rounds/new')}
          >
            Empezar otra ronda
          </Button>
        )}

        {rounds.length > 0 && (
          <Section title="Rondas jugadas">
            <ul className="space-y-2">
              {rounds.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => navigate(`/rounds/${r.id}`)}
                    className="flex min-h-18 w-full items-center gap-3 rounded-2xl border-2 border-black bg-white px-3 py-2 text-left active:bg-neutral-100"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-base font-bold">
                        {formatDate(r.startedAt)} · {r.holeOrder.length} hoyos
                        {r.status === 'abandoned' && (
                          <span className="ml-1.5 rounded bg-black px-1.5 text-xs font-black text-white uppercase">
                            Abandonada
                          </span>
                        )}
                      </span>
                      <span className="block truncate text-xl font-black">{r.course.name}</span>
                      <span className="block text-lg font-extrabold">{resultLabel(r, ownerId)}</span>
                    </span>
                    <ChevronRight className="size-7 shrink-0" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {!needsSetup && !activeRound && rounds.length === 0 && (
          <p className="text-center text-lg font-bold">Todo listo. Pulsa «Nueva ronda» para salir al campo.</p>
        )}
      </div>
    </Screen>
  )
}
