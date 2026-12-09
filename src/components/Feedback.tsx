import { TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { dismissSaveError } from '../state/actions'
import { useGolfStore } from '../state/useGolfStore'

export function EmptyState({
  icon,
  title,
  children,
  action,
}: {
  icon?: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-black px-4 py-8 text-center">
      {icon}
      <p className="text-xl font-black">{title}</p>
      {children && <div className="text-lg font-medium">{children}</div>}
      {action}
    </div>
  )
}

export function Notice({ children, tone = 'warning' }: { children: ReactNode; tone?: 'warning' | 'info' }) {
  return (
    <div
      className={`flex gap-2 rounded-xl border-2 p-3 text-base font-bold ${
        tone === 'warning' ? 'border-black bg-flag text-black' : 'border-black bg-white text-black'
      }`}
    >
      {tone === 'warning' && <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />}
      <div className="min-w-0">{children}</div>
    </div>
  )
}

/** Aviso fijo si no se ha podido guardar (p. ej. sin espacio). */
export function SaveErrorBanner() {
  const error = useGolfStore((s) => s.saveError)
  if (!error) return null
  return (
    <div
      role="alert"
      className="fixed inset-x-0 top-0 z-50 flex items-start gap-2 bg-red-700 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-3 text-lg font-bold text-white"
    >
      <TriangleAlert className="mt-1 size-6 shrink-0" aria-hidden="true" />
      <p className="flex-1">{error}</p>
      <button
        type="button"
        onClick={dismissSaveError}
        aria-label="Cerrar aviso"
        className="flex size-10 items-center justify-center rounded-lg border-2 border-white"
      >
        <X className="size-6" />
      </button>
    </div>
  )
}
