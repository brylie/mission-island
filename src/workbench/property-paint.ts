import { landscapeMapSize, mapPointInView, pointOnMap, type MapView } from './landscape-map-projection'
import { properties, structures, passages, type Box, type Survey } from './property-survey'
import type { Point } from '../world'

const half = 0.5
const line = 2
const dash = 9
const hatch = 12
const detailScale = 1

export function paintProperty(ctx: CanvasRenderingContext2D, view: MapView, plot: Box, data?: Survey) {
  const { width, height } = ctx.canvas
  const scale = width * view.zoom / landscapeMapSize.width
  const xy = (p: Point) => {
    const { u, v } = mapPointInView(pointOnMap(p), view)
    return [u * width, v * height] as const
  }
  function rect(box: Box) {
    const [x, y] = xy(box)
    const w = scale * box.w, h = scale * box.d
    return [x - w * half, y - h * half, w, h] as const
  }
  ctx.save()
  ctx.fillStyle = '#0c2529aa'
  ctx.fillRect(0, 0, width, height)
  if (scale >= detailScale) {
    ctx.strokeStyle = '#829188'
    ctx.lineJoin = ctx.lineCap = 'round'
    for (const { points, width } of passages) {
      ctx.lineWidth = scale * width
      ctx.beginPath()
      for (const p of points) ctx.lineTo(...xy(p))
      ctx.stroke()
    }
    ctx.lineWidth = line
    ctx.strokeStyle = '#cbdbd7aa'
    for (const p of properties) ctx.strokeRect(...rect(p))
    ctx.fillStyle = '#10262388'
    ctx.fillRect(...rect(plot))
    ctx.fillStyle = '#c87f76aa'
    for (const p of data?.neighbours ?? []) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(...rect(plot))
      ctx.clip()
      ctx.fillRect(...rect(p))
      ctx.restore()
    }
    ctx.fillStyle = '#76bd9f'
    for (const cell of data?.open ?? []) {
      const [x, y, w, h] = rect(cell)
      ctx.fillRect(x, y, w + half, h + half)
    }
    if (data?.patch) {
      ctx.save()
      const box = rect(data.patch)
      ctx.beginPath()
      ctx.rect(...box)
      ctx.clip()
      ctx.beginPath()
      for (let x = -height; x < width; x += hatch) {
        ctx.moveTo(x, height)
        ctx.lineTo(x + height, 0)
      }
      ctx.strokeStyle = '#205c52'
      ctx.stroke()
      ctx.strokeRect(...box)
      ctx.restore()
    }
    for (const shell of structures) {
      ctx.fillStyle = '#ffe3b6'
      ctx.strokeStyle = '#483c33'
      ctx.fillRect(...rect(shell))
      ctx.strokeRect(...rect(shell))
    }
    // Carry a disputed boundary across any overlapping structure.
    ctx.save()
    ctx.beginPath()
    ctx.rect(...rect(plot))
    ctx.clip()
    ctx.strokeStyle = '#ff8e80'
    ctx.lineWidth = line + 1
    for (const p of data?.neighbours ?? []) ctx.strokeRect(...rect(p))
    ctx.restore()
  }
  else {
    ctx.fillStyle = '#ecead5'
    for (const p of properties) ctx.fillRect(...rect(p))
  }
  ctx.lineWidth = line + 1
  ctx.strokeStyle = '#393126'
  ctx.strokeRect(...rect(plot))
  ctx.strokeStyle = '#ffcb57'
  ctx.setLineDash([dash, dash * half])
  ctx.strokeRect(...rect(plot))
  ctx.restore()
}
