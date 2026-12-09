import { CircleCheck, Flag, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Button } from '../components/Button'
import { Section } from '../components/Fields'
import { EmptyState, Notice } from '../components/Feedback'
import { RoundSummary } from '../components/RoundSummary'
import { ScorecardTable } from '../components/ScorecardTable'
import { Screen } from '../components/Screen'
import { Segmented } from '../components/Segmented'
import { formatDate } from '../lib/format'
import { navigate } from '../lib/router'
import { deleteRound, goToHole, reopenRound } from '../state/actions'
import { useGolfStore } from '../state/useGolfStore'
import type { Round } from '../types/golf'
import { confirmAndAbandon, confirmAndFinish } from './roundFlow'

type Mode = 'strokes' | 'points'

function ModeSwitch({ mode, onChange }: { mode: Mode; onChange: (mode: Mode) => void }) {
  return (
    <Segmented
      label="Ver"
      options={[
        { value: 'strokes', label: 'Golpes' },
        { value: 'points', label: 'Puntos' },
      ]}
      value={mode}
      onChange={onChange}
    />
  )
}

const defaultMode = (round: Round | null | undefined): Mode =>
  round?.format === 'stableford' ? 'points' : 'strokes'

/** Tarjeta de la ronda en juego. */
export function ActiveScorecardScreen() {
  const round = useGolfStore((s) => s.activeRound)
  const [mode, setMode] = useState<Mode>(() => defaultMode(round))

  useEffect(() => {
    if (!round) navigate('/', { replace: true })
  }, [round])
  if (!round) return null

  return (
    <Screen
      title="Tarjeta"
      subtitle={round.course.name}
      back="/play"
      footer={
        <Button className="w-full" onClick={() => navigate('/play')}>
          Volver al hoyo {round.currentHole}
        </Button>
      }
    >
      <div className="space-y-6">
        <ModeSwitch mode={mode} onChange={setMode} />
        <div className="space-y-2">
          <ScorecardTable
            round={round}
            mode={mode}
            currentHole={round.currentHole}
            onHoleClick={(n) => {
              goToHole(n)
              navigate('/play')
            }}
          />
          <p className="text-base font-semibold">Toca un hoyo para ir a él. Los puntos (•) son golpes recibidos.</p>
        </div>
        <Section title="Clasificación">
          <RoundSummary round={round} />
        </Section>
        <div className="space-y-3">
          <Button
            className="w-full"
            variant="dark"
            icon={<CircleCheck className="size-7" />}
            onClick={() => confirmAndFinish(round)}
          >
            Terminar ronda
          </Button>
          <Button className="w-full" variant="danger" size="md" onClick={() => confirmAndAbandon(round)}>
            Abandonar ronda
          </Button>
        </div>
      </div>
    </Screen>
  )
}

/** Resumen y tarjeta de una ronda ya terminada. */
export function RoundDetailScreen({ id }: { id: string }) {
  const round = useGolfStore((s) => s.rounds.find((r) => r.id === id))
  const hasActive = useGolfStore((s) => s.activeRound !== null)
  const [mode, setMode] = useState<Mode>(() => defaultMode(round))

  if (!round) {
    return (
      <Screen title="Ronda" back="/">
        <EmptyState icon={<Flag className="size-12" />} title="No se encuentra la ronda" />
      </Screen>
    )
  }

  const reopen = () => {
    if (!window.confirm('¿Reabrir la ronda para corregir golpes? Vuelve a estar en juego hasta que la termines.')) return
    if (reopenRound(round.id)) navigate('/play/card', { replace: true })
  }

  const remove = () => {
    if (!window.confirm('¿Eliminar esta ronda? No se puede deshacer.')) return
    deleteRound(round.id)
    navigate('/', { replace: true })
  }

  return (
    <Screen
      title={round.course.name}
      subtitle={`${formatDate(round.startedAt)} · ${round.format === 'stableford' ? 'Stableford' : 'Medal'}`}
      back="/"
    >
      <div className="space-y-6">
        {round.status === 'abandoned' && (
          <Notice>Ronda abandonada: no cuenta en las estadísticas.</Notice>
        )}
        <RoundSummary round={round} />
        <ModeSwitch mode={mode} onChange={setMode} />
        <ScorecardTable round={round} mode={mode} />
        <div className="space-y-3">
          <Button
            className="w-full"
            variant="secondary"
            size="md"
            disabled={hasActive}
            icon={<RotateCcw className="size-6" />}
            onClick={reopen}
          >
            Reabrir para corregir
          </Button>
          {hasActive && (
            <p className="text-base font-semibold">Para reabrirla, termina antes la ronda que tienes en juego.</p>
          )}
          <Button className="w-full" variant="danger" size="md" icon={<Trash2 className="size-6" />} onClick={remove}>
            Eliminar ronda
          </Button>
        </div>
      </div>
    </Screen>
  )
}
