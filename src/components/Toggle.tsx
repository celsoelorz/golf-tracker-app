import type { ReactNode } from 'react'

interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: ReactNode
  description?: ReactNode
}

/** Fila con interruptor grande: se pulsa en cualquier parte. */
export function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-14 w-full items-center gap-3 rounded-xl border-2 border-black bg-white px-3 py-2 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-extrabold">{label}</span>
        {description && <span className="block text-base font-medium">{description}</span>}
      </span>
      <span
        aria-hidden="true"
        className={`relative h-8 w-14 shrink-0 rounded-full border-2 border-black transition-colors ${
          checked ? 'bg-fairway' : 'bg-white'
        }`}
      >
        <span
          className={`absolute top-0.5 size-6 rounded-full border-2 border-black bg-white transition-all ${
            checked ? 'left-[1.625rem]' : 'left-0.5'
          }`}
        />
      </span>
    </button>
  )
}
