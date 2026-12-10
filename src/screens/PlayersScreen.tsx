import { ChevronRight, Plus, UserRound } from 'lucide-react'
import { PlayerBadge } from '../components/Badges'
import { Button } from '../components/Button'
import { EmptyState } from '../components/Feedback'
import { Screen } from '../components/Screen'
import { formatHandicap } from '../lib/format'
import { navigate } from '../lib/router'
import { useGolfStore } from '../state/useGolfStore'

export function PlayersScreen() {
  const players = useGolfStore((s) => s.players)
  const ownerId = useGolfStore((s) => s.settings.ownerPlayerId)
  const sorted = [...players].sort(
    (a, b) => Number(b.id === ownerId) - Number(a.id === ownerId) || a.name.localeCompare(b.name, 'es'),
  )

  return (
    <Screen
      title="Jugadores"
      nav
      footer={
        <Button className="w-full" icon={<Plus className="size-7" strokeWidth={3} />} onClick={() => navigate('/players/new')}>
          Nuevo jugador
        </Button>
      }
    >
      {sorted.length === 0 ? (
        <EmptyState icon={<UserRound className="size-12" />} title="Aún no hay jugadores">
          Empieza creándote a ti. Luego añade a tus compañeros de partida.
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {sorted.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => navigate(`/players/${p.id}`)}
                className="flex min-h-18 w-full items-center gap-3 rounded-2xl border-2 border-black bg-white px-3 py-2 text-left active:bg-neutral-100"
              >
                <PlayerBadge playerId={p.id} initials={p.initials} color={p.color} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-xl font-black">{p.name}</span>
                    {p.id === ownerId && (
                      <span className="rounded-md bg-black px-1.5 py-0.5 text-xs font-black text-white">TÚ</span>
                    )}
                  </span>
                  <span className="block text-base font-bold">
                    Hándicap {formatHandicap(p.handicapIndex)}
                    {p.preferredTeeName ? ` · ${p.preferredTeeName}` : ''}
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
