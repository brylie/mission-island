import { seededRandom } from '../../seeded-random.ts'
import { atlas as a, leafTiles as tiles } from '../geometry/boughs.ts'
import { centered, mix, type Stream } from './tree-catalog.ts'

type Ink = CanvasRenderingContext2D
const half = 0.5
const both = [-1, 1]
const turn = Math.PI + Math.PI
const { pen, shoot, spray, leaf, frond, value } = a

// A small greyscale printing plate. A leaf takes its colour from its actual
// branch (including that particular plant's exposure and age) at draw time.
function tone(value: number) {
  const v = Math.min(a.ceiling, Math.round(value))
  return 'rgb(' + v + ',' + v + ',' + v + ')'
}

function line(c: Ink, x: number, y: number, dx: number, dy: number, width: number, light: number) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x + dx, y + dy)
  c.strokeStyle = tone(light)
  c.lineWidth = width
  c.stroke()
}

function blade(c: Ink, light: number, width: number, length: number, angle: number, curve: number) {
  c.save()
  c.rotate(angle)
  for (const side of both) {
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(width * side, length * pen.pivot, width * side + curve, length * pen.outer, curve, length)
    c.quadraticCurveTo(0, length * half, 0, 0)
    c.fillStyle = tone(light + side * a.edge)
    c.fill()
  }
  line(c, 0, 0, curve * half, length * pen.outer, leaf.stroke, light + a.vein)
  c.restore()
}

function broad(c: Ink, random: Stream, scale: number, narrow: boolean) {
  const reach = shoot.fork * scale
  line(c, 0, 0, 0, reach, pen.width, a.stem)
  for (let i = 0; i < leaf.count; i++) {
    const t = i / leaf.count
    const light = a.mean * (value.base + value.tip * t + centered(random, value.noise))
    const turn = both[i % both.length] * leaf.angle * (1 - t * half + centered(random, leaf.ripples))
    const size = scale * mix(value.shadow, value.light, random())
    c.save()
    c.translate(0, t * reach)
    blade(c, light, (narrow ? leaf.slender : leaf.side) * size, leaf.height * size, turn, centered(random, pen.curve))
    c.restore()
  }
}

function needles(c: Ink, random: Stream, scale: number) {
  const reach = shoot.fork * scale
  line(c, 0, 0, 0, reach, pen.width, a.stem)
  // Older twig in shadow, young tips in small fans in the light.
  for (let i = 0; i < spray.count; i++) {
    const t = i / spray.count
    const light = a.mean * (value.base + value.tip * t + centered(random, value.noise))
    const size = scale * mix(value.shadow, value.light, random())
    const side = centered(random, 1)
    const w = mix(spray.width, spray.stroke, t)
    line(c, 0, t * reach, side * spray.side * size, spray.height * size * (1 - Math.abs(side) * half), w, light)
  }
}

function twig(c: Ink, random: Stream, conifer: boolean, narrow: boolean) {
  const draw = (size: number) => conifer ? needles(c, random, size) : broad(c, random, size, narrow)
  const bend = centered(random, shoot.bend)
  const spine = (t: number) => bend * t * t
  for (let i = 0; i < shoot.branches; i++) {
    const t = i / shoot.branches
    const next = (i + 1) / shoot.branches
    const h = shoot.length * pen.outer
    line(c, spine(t), t * h, spine(next) - spine(t), h / shoot.branches, mix(shoot.taper, spray.stroke, t), a.stem)
    if (t < shoot.start) continue
    c.save()
    c.translate(spine(t), t * h)
    c.rotate(both[i % both.length] * (leaf.angle + centered(random, shoot.spread)) * (1 - t * half))
    draw(mix(1, half, t * t) + centered(random, shoot.spread))
    c.restore()
  }
}

function fern(c: Ink, random: Stream) {
  line(c, 0, 0, 0, 1, frond.pixel, a.mean)
  for (let i = 0; i < frond.count; i++) {
    const h = (i + 1 + centered(random, pen.pivot)) / (frond.count + 1)
    const side = both[i % both.length]
    const len = (pen.mid - frond.tip) * (1 - random() * pen.pivot)
    const light = a.mean * (value.cold + random() * value.tip)
    const height = frond.rise * mix(half, 1, random())
    line(c, 0, h, side * len, height, spray.stroke, light)
    for (let j = 0; j < frond.branches; j++) {
      const t = j / frond.branches
      const lift = both[j % both.length] * frond.side * (1 - t * half + centered(random, pen.pivot))
      line(c, side * len * t, h + height * t, side * height, lift, frond.pixel, light + centered(random, a.vein))
    }
  }
}

function flower(c: Ink, random: Stream) {
  line(c, 0, 0, 0, pen.maxV, shoot.taper, a.stem)
  const { length, radius, clusters } = a.heather
  for (let i = 0; i < clusters; i++) {
    const t = i / clusters
    const side = both[i % both.length]
    const reach = side * (shoot.span - t * shoot.spread)
    line(c, 0, t, reach, length, pen.width, a.stem)
    for (let j = 0; j < clusters; j++) {
      const f = j / clusters
      c.beginPath()
      c.ellipse(f * reach, t + f * length + centered(random, radius), radius, length * half, centered(random, leaf.angle), 0, turn)
      c.fillStyle = tone(a.mean + centered(random, a.vein))
      c.fill()
    }
  }
}

// Canvas supplied by the caller so the artwork can also be exported by itself.
export function paintLeafPlate(c: Ink) {
  const { columns, resolution, core } = a
  const random = seededRandom(a.seed)
  for (let tile = 0; tile < columns * columns; tile++) {
    c.save()
    c.scale(resolution, resolution)
    c.translate(tile % columns, Math.floor(tile / columns))
    c.beginPath()
    c.rect(0, 0, 1, 1)
    c.clip()
    c.lineCap = 'round'
    if (tile < columns) {
      if (tile === tiles.solid) {
        c.fillStyle = tone(a.mean)
        c.fillRect(0, 0, 1, 1)
      }
      else {
        for (const shift of [0, ...both]) {
          c.save()
          c.translate(half, 0)
          c.scale(core.scale, shift ? core.scale : core.height)
          c.rotate(shift * core.reach)
          twig(c, random, tile === tiles.pine, tile === tiles.bloom)
          c.restore()
        }
      }
    }
    else {
      c.translate(half, 0)
      if (tile === tiles.bracken) fern(c, random)
      else if (tile === tiles.bud) flower(c, random)
      else twig(c, random, tile < tiles.leaf || tile >= tiles.heath, tile >= tiles.pendant)
    }
    c.restore()
  }
}
