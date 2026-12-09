import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { navigate } from '../lib/router'
import { BottomNav } from './BottomNav'

interface ScreenProps {
  title: ReactNode
  subtitle?: ReactNode
  /** Ruta a la que vuelve el botón de la izquierda. */
  back?: string
  backIcon?: ReactNode
  backLabel?: string
  headerRight?: ReactNode
  /** Acciones principales: van abajo, al alcance del pulgar. */
  footer?: ReactNode
  /** Muestra la barra de secciones inferior. */
  nav?: boolean
  children: ReactNode
}

export function Screen({
  title,
  subtitle,
  back,
  backIcon,
  backLabel = 'Volver',
  headerRight,
  footer,
  nav = false,
  children,
}: ScreenProps) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 border-b-2 border-black bg-white pt-[env(safe-area-inset-top)]">
        <div className="flex min-h-16 items-center gap-2 px-3 py-2">
          {back && (
            <button
              type="button"
              onClick={() => navigate(back)}
              aria-label={backLabel}
              className="-ml-1 flex size-12 shrink-0 items-center justify-center rounded-xl active:bg-black active:text-white"
            >
              {backIcon ?? <ChevronLeft className="size-9" strokeWidth={2.75} />}
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-2xl leading-tight font-black">{title}</h1>
            {subtitle && <p className="truncate text-base font-bold">{subtitle}</p>}
          </div>
          {headerRight}
        </div>
      </header>

      <main className="flex-1 px-4 pt-4 pb-6">{children}</main>

      {(footer || nav) && (
        <div className="sticky bottom-0 z-20 bg-white pb-[env(safe-area-inset-bottom)]">
          {footer && <div className="border-t-2 border-black px-3 py-3">{footer}</div>}
          {nav && <BottomNav />}
        </div>
      )}
    </div>
  )
}
