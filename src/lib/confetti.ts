/**
 * Confeti en un <canvas>, sin dependencias: una explosión desde un punto
 * (la foto) y lluvia desde arriba durante unos segundos.
 */

interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  w: number
  h: number
  rot: number
  vr: number
  /** Giro sobre sí mismo: hace que el papel "parpadee" al caer. */
  flip: number
  vflip: number
  sway: number
  color: string
  round: boolean
}

export interface ConfettiOptions {
  colors: string[]
  /** Piezas en pantalla a la vez. */
  count: number
  /** Punto de la explosión inicial (coordenadas de la ventana). */
  burstFrom?: { x: number; y: number }
  /** Milisegundos que sigue cayendo confeti nuevo desde arriba. */
  rainFor?: number
}

const GRAVITY = 0.22
const DRAG = 0.985
const MAX_FALL_SPEED = 4.2

const rand = (min: number, max: number) => min + Math.random() * (max - min)

/** Arranca el confeti. Devuelve una función para pararlo. */
export function startConfetti(canvas: HTMLCanvasElement, options: ConfettiOptions): () => void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}

  const { colors, count, burstFrom, rainFor = 4500 } = options
  let width = 0
  let height = 0

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  resize()
  window.addEventListener('resize', resize)

  const makePiece = (x: number, y: number, vx: number, vy: number): Piece => ({
    x,
    y,
    vx,
    vy,
    w: rand(7, 12),
    h: rand(10, 18),
    rot: rand(0, Math.PI * 2),
    vr: rand(-0.2, 0.2),
    flip: rand(0, Math.PI * 2),
    vflip: rand(0.08, 0.2),
    sway: rand(0, Math.PI * 2),
    color: colors[Math.floor(Math.random() * colors.length)],
    round: Math.random() < 0.2,
  })

  const fromTop = () => makePiece(rand(0, width), rand(-height * 0.6, -20), rand(-1, 1), rand(1.5, 3.5))

  const pieces: Piece[] = []
  if (burstFrom) {
    for (let i = 0; i < Math.round(count * 0.45); i++) {
      // Hacia arriba y a los lados, como si saliera de la foto.
      const angle = -Math.PI / 2 + rand(-1.25, 1.25)
      const speed = rand(7, 16)
      pieces.push(makePiece(burstFrom.x, burstFrom.y, Math.cos(angle) * speed, Math.sin(angle) * speed))
    }
  }
  while (pieces.length < count) pieces.push(fromTop())

  const start = performance.now()
  let last = start
  let frame = 0

  const tick = (now: number) => {
    // Normalizado a 60 fps para que caiga igual en cualquier pantalla.
    const f = Math.min(3, (now - last) / 16.67)
    last = now
    const raining = now - start < rainFor

    ctx.clearRect(0, 0, width, height)
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i]
      const drag = DRAG ** f
      p.vx *= drag
      p.vy = Math.min(MAX_FALL_SPEED, p.vy * drag + GRAVITY * f)
      p.sway += 0.05 * f
      p.x += (p.vx + Math.sin(p.sway) * 0.7) * f
      p.y += p.vy * f
      p.rot += p.vr * f
      p.flip += p.vflip * f

      if (p.y > height + 30) {
        if (raining) pieces[i] = fromTop()
        else pieces.splice(i, 1)
        continue
      }

      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.scale(1, Math.cos(p.flip))
      ctx.fillStyle = p.color
      if (p.round) {
        ctx.beginPath()
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2)
        ctx.fill()
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
      }
      ctx.restore()
    }

    if (pieces.length > 0) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)

  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', resize)
    ctx.clearRect(0, 0, width, height)
  }
}
