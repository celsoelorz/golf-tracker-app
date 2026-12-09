import { ChartColumn, Flag, House, Settings, Users } from 'lucide-react'
import { navigate, useRoutePath } from '../lib/router'

const TABS = [
  { path: '/', label: 'Inicio', Icon: House },
  { path: '/courses', label: 'Campos', Icon: Flag },
  { path: '/players', label: 'Jugadores', Icon: Users },
  { path: '/stats', label: 'Estadísticas', Icon: ChartColumn },
  { path: '/settings', label: 'Ajustes', Icon: Settings },
] as const

export function BottomNav() {
  const path = useRoutePath()
  return (
    <nav aria-label="Secciones" className="grid grid-cols-5 border-t-2 border-black">
      {TABS.map(({ path: tabPath, label, Icon }) => {
        const active =
          tabPath === '/' ? path === '/' || path.startsWith('/rounds') : path.startsWith(tabPath)
        return (
          <button
            key={tabPath}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => navigate(tabPath)}
            className={`flex min-h-16 flex-col items-center justify-center gap-0.5 text-[0.7rem] font-extrabold ${
              active ? 'bg-black text-white' : 'bg-white text-black'
            }`}
          >
            <Icon className="size-7" strokeWidth={active ? 2.75 : 2.25} aria-hidden="true" />
            {label}
          </button>
        )
      })}
    </nav>
  )
}
