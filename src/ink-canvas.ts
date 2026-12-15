import { across, badgeThreads, threads, type Wrap } from './wrap.ts'
import { loom as l } from './assets/geometry/loom.ts'

// The editor, the printed square and the moving cloth share a single original print.
export function inkCanvas(w: Wrap) {
  const size = l.pixels
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = threads[w.ground]
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = ctx.strokeStyle = threads[w.border]
  ctx.globalAlpha = l.shine
  if (w.pattern === 'tartan' || w.pattern === 'stripe') {
    for (let i = 0; i < size; i += l.stripe) {
      ctx.fillRect(0, i, size, l.stripeWidth)
      if (w.pattern === 'tartan') {
        ctx.fillRect(i, 0, l.stripeWidth, size)
        ctx.fillRect(i + l.stripeWidth + l.bar, 0, l.star, size)
        ctx.fillRect(0, i + l.stripeWidth + l.bar, size, l.star)
      }
    }
  }
  if (w.pattern === 'stars') {
    for (let y = l.hem; y < size; y += l.tile) {
      for (let x = (y % l.turn ? l.bar : l.tile / l.turn); x < size; x += l.tile) {
        ctx.fillRect(x - l.star, y - l.dot, l.stitch, l.dot * l.turn)
        ctx.fillRect(x - l.dot, y - l.star, l.dot * l.turn, l.stitch)
      }
    }
  }
  if (w.pattern === 'waves') {
    ctx.lineWidth = l.stitch
    ctx.beginPath()
    for (let y = 0; y <= size; y += l.tile / l.turn) {
      ctx.moveTo(0, y)
      for (let x = 1; x <= size; x++)ctx.lineTo(x, y + l.swell * Math.sin(x * l.wave + y * l.ribbon))
    }
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.lineWidth = l.hem * l.turn
  ctx.strokeRect(0, 0, size, size)
  ctx.lineWidth = l.stripeLine
  ctx.strokeStyle = threads[w.light]
  ctx.setLineDash([l.hem, l.stitch])
  ctx.strokeRect(l.hem, l.hem, size - l.hem * l.turn, size - l.hem * l.turn)
  const left = l.mid - across * l.badge / l.turn
  for (const [i, value] of [...w.badge].entries()) {
    if (value === '0') continue
    ctx.fillStyle = threads[w[badgeThreads[Number(value)]]]
    ctx.beginPath()
    ctx.roundRect(left + i % across * l.badge, l.badgeY + Math.floor(i / across) * l.badge, l.badge + 1, l.badge + 1, l.star)
    ctx.fill()
  }
  const image = ctx.getImageData(0, 0, size, size)
  const amount = l.thread[w.fabric]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (x + y * size) * l.rgba
      const twill = ((x + y) % l.stitch === 0 ? -1 : l.ribbon) + l.edge * Math.sin(y * l.speed + x * l.turn)
      for (let j = 0; j < l.step; j++)image.data[i + j] += twill * amount
    }
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}
