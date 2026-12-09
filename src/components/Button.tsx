import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'dark'
type Size = 'lg' | 'md' | 'sm'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-fairway text-white border-fairway',
  secondary: 'bg-white text-black border-black',
  danger: 'bg-white text-red-700 border-red-700',
  dark: 'bg-black text-white border-black',
}

const SIZES: Record<Size, string> = {
  lg: 'min-h-16 px-5 text-xl',
  md: 'min-h-14 px-4 text-lg',
  sm: 'min-h-12 px-3 text-base',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'lg',
  icon,
  children,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl border-2 font-extrabold transition-transform active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  )
}
