const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const shortDateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: 'numeric',
  month: 'short',
})

export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}

export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(new Date(iso))
}

/** +3, −1, "Par". */
export function formatToPar(value: number): string {
  if (value === 0) return 'Par'
  return value > 0 ? `+${value}` : `−${Math.abs(value)}`
}

/** Hándicap exacto: 14,3 o +1,2 para hándicap plus. */
export function formatHandicap(value: number | null): string {
  if (value === null) return '—'
  const abs = Math.abs(value).toLocaleString('es-ES', { maximumFractionDigits: 1 })
  return value < 0 ? `+${abs}` : abs
}

/** Hándicap de juego (entero). Los plus se muestran con "+". */
export function formatPlayingHandicap(value: number): string {
  return value < 0 ? `+${Math.abs(value)}` : String(value)
}

/** Acepta "14,3", "14.3" o "+1,2" (plus → negativo). null si no es un número. */
export function parseDecimal(text: string): number | null {
  const clean = text.trim().replace(',', '.')
  if (clean === '') return null
  const isPlus = clean.startsWith('+')
  const value = Number(isPlus ? clean.slice(1) : clean)
  if (!Number.isFinite(value)) return null
  return isPlus ? -value : value
}

export function formatNumber(value: number | null, decimals = 1): string {
  if (value === null || !Number.isFinite(value)) return '—'
  return value.toLocaleString('es-ES', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

export function formatPct(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—'
  return `${Math.round(value * 100)} %`
}

/** "Celso Elorz" → "CE"; "Celso" → "CEL". */
export function suggestInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ''
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase()
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}
