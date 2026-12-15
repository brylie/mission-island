import { seededRandom } from '../../seeded-random.ts'
import { barkStudy as art } from '../geometry/stem-plate.ts'
import { between, centered, type Stream } from './tree-catalog.ts'

type Ink = CanvasRenderingContext2D
const turn = Math.PI + Math.PI
const { pith, silver, warp, plate, freckle, eye, half, size } = art
const wide = half * size
const unit = size / warp.segments

function tone(t: number) {
  return 'rgb(' + pith.bark.map((v) => Math.round(v * t)).join(',') + ')'
}

function stroke(c: Ink, light: number, x: number, y: number, dx: number, dy: number, width: number) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x + dx, y + dy)
  c.strokeStyle = tone(light)
  c.lineWidth = width
  c.stroke()
}

function scales(c: Ink, random: Stream) {
  c.fillStyle = tone(pith.depth)
  c.fillRect(0, 0, wide, size)
  for (let i = -1; i <= warp.count; i++) {
    // Smooth courses with ragged lips overlap like the old bark plates
    // flaking away from the rising grain. The seam follows one fissure.
    const phase = random() * turn
    const centre = (y: number) => i * warp.stride + warp.bend * Math.sin(y / size * turn + phase)
    const length = warp.stride * half
    let y = -unit * random()
    while (y < size) {
      const height = unit * (random() + plate.depth)
      const toneAt = pith.base + centered(random, pith.barkNoise)
      const w = length + centered(random, plate.chip)
      const base = y + height
      c.beginPath()
      c.moveTo(centre(y) + centered(random, w), y)
      for (let j = 0; j <= warp.steps; j++) {
        const h = y + j * height / warp.steps
        c.lineTo(centre(h) + w + centered(random, plate.jag), h)
      }
      for (let j = warp.steps; j >= 0; j--) {
        const h = y + j * height / warp.steps
        c.lineTo(centre(h) - w + centered(random, plate.jag), h)
      }
      c.closePath()
      c.fillStyle = tone(toneAt)
      c.fill()
      stroke(c, toneAt + plate.lift, centre(y) - w, y, centre(base) - centre(y), height, plate.feather)
      if (random() < plate.split) stroke(c, pith.depth, centre(y), y, centered(random, plate.chip), height * random(), 1)
      y = base
    }
  }
}

function lenticels(c: Ink, random: Stream) {
  c.fillStyle = tone(pith.tip)
  c.fillRect(0, 0, wide, size)
  for (let i = 0; i < silver.flecks; i++) {
    const x = random() * wide, y = random() * size
    const length = silver.min + random() ** warp.steps * silver.length
    const dy = centered(random, silver.rise) * length
    const width = random() * silver.thick
    stroke(c, pith.light, x, y + width, length, dy, width)
    stroke(c, pith.base - random() * silver.depth, x, y, length, dy, width)
  }
  for (let i = 0; i < silver.scars; i++) {
    const x = random() * wide, y = random() * size
    const length = silver.scarsMin + random() * silver.scarsRange
    const sizeY = length * silver.knot
    for (let step = 0; step < length; step++) {
      const h = sizeY * (1 - Math.abs(step / length - half) / half) ** warp.steps
      stroke(c, silver.shadow + random() * silver.fibre, x + step, y, 0, random() * h + silver.min, silver.min)
    }
  }
}

function burrs(c: Ink, random: Stream, paper: boolean) {
  for (let i = 0; i < eye.count; i++) {
    c.save()
    c.translate(random() * wide, random() * size)
    c.rotate(centered(random, warp.phase))
    const r = between(random, eye.size)
    for (const [radius, light] of [[1, eye.lip], [eye.scale, eye.depth], [eye.inner, pith.tip]]) {
      c.beginPath()
      c.ellipse(0, 0, r * radius, r * radius * (paper ? half : eye.y), 0, 0, turn)
      c.fillStyle = tone(light)
      c.fill()
    }
    c.restore()
  }
  c.globalAlpha = freckle.depth
  for (let i = 0; i < freckle.count; i++) {
    const long = random() * freckle.distance
    const short = centered(random, freckle.slope) * long
    stroke(c, 1 + centered(random, half), random() * wide, random() * size, paper ? long : short, paper ? short : long, random() * freckle.radius)
  }
  c.globalAlpha = 1
}

export function paintBark(c: Ink) {
  const random = seededRandom(art.seed)
  for (const paper of [false, true]) {
    c.save()
    if (paper) c.translate(wide, 0)
    c.beginPath()
    c.rect(0, 0, wide, size)
    c.clip()
    if (paper) lenticels(c, random)
    else scales(c, random)
    burrs(c, random, paper)
    c.restore()
  }
}
