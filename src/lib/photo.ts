/**
 * Fotos de jugador: se recortan en cuadrado y se reducen para que quepan
 * en el almacenamiento del móvil (unos 40 KB cada una).
 */

/** Lado en píxeles de la foto guardada. */
export const PHOTO_SIZE = 384
const PHOTO_QUALITY = 0.8
/**
 * En fotos verticales la cara suele estar arriba: el recorte se desplaza
 * hacia arriba (0 = borde superior, 0,5 = centro).
 */
const PORTRAIT_FOCUS = 0.3

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('No se ha podido abrir la foto. Prueba con otra.'))
    img.src = url
  })
}

/** Convierte la imagen elegida en una foto cuadrada lista para guardar (data URL JPEG). */
export async function photoFromFile(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await loadImage(url)
    const width = img.naturalWidth
    const height = img.naturalHeight
    if (!width || !height) throw new Error('No se ha podido abrir la foto. Prueba con otra.')

    const side = Math.min(width, height)
    const sx = (width - side) / 2
    const sy = height > width ? (height - side) * PORTRAIT_FOCUS : 0
    const out = Math.min(PHOTO_SIZE, side)

    const canvas = document.createElement('canvas')
    canvas.width = out
    canvas.height = out
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Este navegador no puede preparar la foto.')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, sx, sy, side, side, 0, 0, out, out)
    return canvas.toDataURL('image/jpeg', PHOTO_QUALITY)
  } finally {
    URL.revokeObjectURL(url)
  }
}
