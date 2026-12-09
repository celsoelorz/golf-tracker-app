// Genera los iconos de la app a partir de branding/machogolf-original.jpg.
//   npm run generate-icons
//
// La imagen original trae las esquinas redondeadas sobre fondo blanco. iOS
// redondea el icono por su cuenta, así que primero se rellenan esas esquinas
// prolongando el degradado verde (icono "a sangre"); luego se sacan:
//   - apple-touch-icon-180x180.png   iPhone / iPad (a sangre, iOS lo redondea)
//   - pwa-64/192/512.png             Android, navegador (esquinas transparentes)
//   - maskable-icon-512x512.png      Android adaptable (logo reducido a la zona segura)
//   - favicon-32x32.png              pestaña del navegador
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE = join(root, 'branding/machogolf-original.jpg')
const PUBLIC = join(root, 'public')
const SIZE = 1024

/** Rellena las esquinas blancas exteriores con el color del interior más cercano. */
async function fullBleed() {
  const { data, info } = await sharp(SOURCE)
    .resize(SIZE, SIZE, { fit: 'cover' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const { width: W, height: H, channels: C } = info
  const at = (x, y) => (y * W + x) * C
  const light = (x, y) => {
    const i = at(x, y)
    return Math.min(data[i], data[i + 1], data[i + 2]) > 200
  }

  // 1. Zona exterior: píxeles claros conectados con cada esquina.
  const outside = new Uint8Array(W * H)
  const stack = [
    [0, 0],
    [W - 1, 0],
    [0, H - 1],
    [W - 1, H - 1],
  ]
  while (stack.length) {
    const [x, y] = stack.pop()
    if (x < 0 || y < 0 || x >= W || y >= H) continue
    const k = y * W + x
    if (outside[k] || !light(x, y)) continue
    outside[k] = 1
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1])
  }

  // 2. Se amplía 3 px para tapar el borde suavizado entre blanco y verde.
  const mask = outside.slice()
  for (let pass = 0; pass < 3; pass++) {
    const prev = mask.slice()
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const k = y * W + x
        if (!prev[k] && (prev[k - 1] || prev[k + 1] || prev[k - W] || prev[k + W])) mask[k] = 1
      }
    }
  }

  // 3. Cada píxel exterior toma el color de dentro, avanzando hacia el centro de su esquina.
  const R = 280
  const out = Buffer.from(data)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!mask[y * W + x]) continue
      const cx = x < W / 2 ? R : W - 1 - R
      const cy = y < H / 2 ? R : H - 1 - R
      const len = Math.hypot(cx - x, cy - y) || 1
      const dx = (cx - x) / len
      const dy = (cy - y) / len
      let sx = x
      let sy = y
      for (let step = 0; step < len; step++) {
        sx = Math.round(x + dx * step)
        sy = Math.round(y + dy * step)
        if (!mask[sy * W + sx]) break
      }
      sx = Math.round(sx + dx * 4)
      sy = Math.round(sy + dy * 4)
      const src = at(sx, sy)
      const dst = at(x, y)
      out[dst] = data[src]
      out[dst + 1] = data[src + 1]
      out[dst + 2] = data[src + 2]
    }
  }
  return sharp(out, { raw: { width: W, height: H, channels: C } }).png().toBuffer()
}

/** Versión con esquinas redondeadas transparentes (para Android y el navegador). */
async function rounded(full) {
  const radius = Math.round(SIZE * 0.225)
  const mask = Buffer.from(
    `<svg width="${SIZE}" height="${SIZE}"><rect width="${SIZE}" height="${SIZE}" rx="${radius}" ry="${radius}"/></svg>`,
  )
  return sharp(full).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer()
}

/** Icono adaptable de Android: el logo al 78 % sobre una versión desenfocada de sí mismo. */
async function maskable(full) {
  const inner = Math.round(SIZE * 0.78)
  const background = await sharp(full).blur(60).toBuffer()
  const logo = await sharp(full).resize(inner, inner).toBuffer()
  const offset = Math.round((SIZE - inner) / 2)
  return sharp(background).composite([{ input: logo, left: offset, top: offset }]).png().toBuffer()
}

async function write(buffer, size, name) {
  await sharp(buffer)
    .resize(size, size, { kernel: 'lanczos3' })
    .png({ compressionLevel: 9 })
    .toFile(join(PUBLIC, name))
  console.log(`✔ public/${name}`)
}

const full = await fullBleed()
const round = await rounded(full)
const adaptive = await maskable(full)

await sharp(full).toFile(join(root, 'branding/machogolf-full-bleed.png'))
await write(full, 180, 'apple-touch-icon-180x180.png')
await write(round, 512, 'pwa-512x512.png')
await write(round, 192, 'pwa-192x192.png')
await write(round, 64, 'pwa-64x64.png')
await write(round, 32, 'favicon-32x32.png')
await write(adaptive, 512, 'maskable-icon-512x512.png')
