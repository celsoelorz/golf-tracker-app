import { pendingHoles } from '../domain/round'
import { navigate } from '../lib/router'
import { abandonActiveRound, finishActiveRound } from '../state/actions'
import type { Round } from '../types/golf'

/** Pide confirmación, termina la ronda en juego y abre su resumen. */
export function confirmAndFinish(round: Round): void {
  const pending = pendingHoles(round)
  const message =
    pending.length > 0
      ? `Faltan por apuntar los hoyos ${pending.join(', ')}. ¿Terminar la ronda igualmente?`
      : '¿Terminar la ronda y guardarla?'
  if (!window.confirm(message)) return
  const id = finishActiveRound()
  if (id) navigate(`/rounds/${id}`, { replace: true })
}

export function confirmAndAbandon(round: Round): void {
  if (
    !window.confirm(
      `¿Abandonar la ronda en ${round.course.name}? Se guardará en el historial como abandonada y no contará en las estadísticas.`,
    )
  ) {
    return
  }
  abandonActiveRound()
  navigate('/', { replace: true })
}
