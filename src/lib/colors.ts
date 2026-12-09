/** Colores oscuros y saturados: texto blanco legible encima a pleno sol. */
export const PLAYER_COLORS = [
  '#1d4ed8', // azul
  '#b91c1c', // rojo
  '#7e22ce', // morado
  '#c2410c', // naranja
  '#0f766e', // verde azulado
  '#be185d', // rosa
  '#000000', // negro
  '#14532d', // verde
] as const

export const TEE_PRESETS = [
  { name: 'Blancas', color: '#ffffff' },
  { name: 'Amarillas', color: '#facc15' },
  { name: 'Azules', color: '#2563eb' },
  { name: 'Rojas', color: '#dc2626' },
  { name: 'Negras', color: '#000000' },
  { name: 'Verdes', color: '#16a34a' },
  { name: 'Naranjas', color: '#f97316' },
] as const

/** Negro o blanco, lo que mejor contraste sobre `hex`. */
export function readableTextColor(hex: string): '#000000' | '#ffffff' {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  if (!m) return '#000000'
  const [r, g, b] = [m[1], m[2], m[3]].map((h) => {
    const c = parseInt(h, 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance > 0.179 ? '#000000' : '#ffffff'
}
