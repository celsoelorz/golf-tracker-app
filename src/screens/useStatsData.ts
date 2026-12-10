import { useMemo } from 'react'
import { finishedRoundsOf, playerStats } from '../domain/stats'
import {
  MIN_PREVIOUS_ROUNDS,
  perRoundStats,
  roundsNeededToCompare,
  type StatsRange,
  statsWindows,
} from '../domain/trends'
import { useStatsSelection } from '../state/statsSelection'
import { useGolfStore } from '../state/useGolfStore'

const RANGES: StatsRange[] = [5, 10, 20]

/** Todo lo que necesitan las pantallas de estadísticas, calculado una vez. */
export function useStatsData() {
  const players = useGolfStore((s) => s.players)
  const rounds = useGolfStore((s) => s.rounds)
  const ownerId = useGolfStore((s) => s.settings.ownerPlayerId)
  const { playerId: chosenId, range } = useStatsSelection()

  const playersWithRounds = useMemo(
    () => players.filter((p) => finishedRoundsOf(rounds, p.id).length > 0),
    [players, rounds],
  )

  const playerId =
    chosenId && playersWithRounds.some((p) => p.id === chosenId)
      ? chosenId
      : playersWithRounds.some((p) => p.id === ownerId)
        ? ownerId
        : (playersWithRounds[0]?.id ?? null)
  const player = playersWithRounds.find((p) => p.id === playerId) ?? null

  const allRounds = useMemo(
    () => (playerId ? finishedRoundsOf(rounds, playerId) : []),
    [rounds, playerId],
  )
  const { current, previous } = useMemo(() => statsWindows(allRounds, range), [allRounds, range])

  const stats = useMemo(
    () => (playerId && current.length > 0 ? playerStats(current, playerId) : null),
    [current, playerId],
  )
  const previousStats = useMemo(
    () => (playerId && previous.length >= MIN_PREVIOUS_ROUNDS ? playerStats(previous, playerId) : null),
    [previous, playerId],
  )
  const perRound = useMemo(
    () => (playerId ? perRoundStats(current, playerId) : []),
    [current, playerId],
  )

  /** Texto que explica con qué se compara, o qué falta para poder comparar. */
  let comparison: string
  if (previousStats) {
    comparison = `Flechas: comparado con las ${previous.length} rondas anteriores.`
  } else {
    const smaller = RANGES.find((r) => r < (range || Infinity) && allRounds.length >= (roundsNeededToCompare(r) ?? Infinity))
    const needed = roundsNeededToCompare(RANGES[0]) ?? 0
    comparison = smaller
      ? `Para comparar con rondas anteriores elige «Últ. ${smaller}».`
      : `Con ${needed} rondas terminadas verás si mejoras (llevas ${allRounds.length}).`
  }

  return {
    playersWithRounds,
    player,
    playerId,
    range,
    current,
    previous,
    stats,
    previousStats,
    perRound,
    comparison,
  }
}
