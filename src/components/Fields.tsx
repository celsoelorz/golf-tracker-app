import { type InputHTMLAttributes, type ReactNode, useId, useState } from 'react'
import { parseDecimal } from '../lib/format'

const inputClass =
  'min-h-14 w-full rounded-xl border-2 border-black bg-white px-3 text-xl font-bold text-black placeholder:font-medium placeholder:text-neutral-500 focus:outline-4 focus:outline-offset-2 focus:outline-flag'

export function FieldLabel({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-base font-extrabold uppercase tracking-wide">
      {children}
    </label>
  )
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: ReactNode
  value: string
  onChange: (value: string) => void
}

export function TextField({ label, value, onChange, className = '', ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
        {...props}
      />
    </div>
  )
}

interface NumberInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> {
  value: number | null | undefined
  onChange: (value: number | null) => void
  /** Admite decimales con coma o punto (valor de campo, hándicap). */
  decimal?: boolean
  label?: ReactNode
  compact?: boolean
}

function formatInput(value: number | null | undefined, decimal: boolean): string {
  if (value === null || value === undefined) return ''
  return decimal ? String(value).replace('.', ',') : String(value)
}

/**
 * Campo numérico que deja escribir libremente ("71," a medias) y avisa del
 * valor numérico cuando es válido. Para resetearlo desde fuera, cambia su `key`.
 */
export function NumberInput({
  value,
  onChange,
  decimal = false,
  label,
  compact = false,
  className = '',
  ...props
}: NumberInputProps) {
  const id = useId()
  const [text, setText] = useState(() => formatInput(value, decimal))

  const input = (
    <input
      id={id}
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={text}
      onChange={(e) => {
        const next = e.target.value
        setText(next)
        if (decimal) {
          onChange(parseDecimal(next))
        } else {
          const digits = next.replace(/\D/g, '')
          onChange(digits === '' ? null : Number(digits))
        }
      }}
      className={
        compact
          ? 'min-h-12 w-full rounded-lg border-2 border-black bg-white px-2 text-center text-lg font-bold tabular-nums focus:outline-4 focus:outline-offset-1 focus:outline-flag'
          : `${inputClass} tabular-nums`
      }
      {...props}
    />
  )

  if (!label) return <div className={className}>{input}</div>
  return (
    <div className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {input}
    </div>
  )
}

export function Section({
  title,
  children,
  action,
}: {
  title: ReactNode
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-2">
        <h2 className="text-2xl font-black">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}
