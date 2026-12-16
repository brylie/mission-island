import { stoneSong } from '../walks'
import { platforms } from './geometry/curiosity'
import { brass as g, rockChoir as c } from './geometry/ridge-walk'
import { type Kit, type Move, type Props, type Vec3, half, both, turn } from './walk-kit'

const { sight, pipes } = platforms
type Pipe = typeof pipes[number]

function outcrop({ ink, ground }: Kit, pipe: Pipe) {
  const [x, z, r, h, dx, dz, angle] = pipe
  const y = ground(x, z)
  const point = (t: number, across = 0, depth = 0): Vec3 => [
    x + dx * t + r * (across * Math.cos(angle) - depth * Math.sin(angle)),
    y + h * t,
    z + dz * t + r * (depth * Math.cos(angle) + across * Math.sin(angle)),
  ]
  function slab(a: number, b: number, low: number, high: number, offset = 0, width = 1) {
    const ring = c.faces.map(([u, v]) => {
      const row = (t: number, k: number) => point(t + (u * c.vein + v * c.cut) * c.lower, offset + u * width * k, v * c.depth * k)
      return [row(a, low), row(b, high)]
    })
    for (const [k, [bot, top]] of ring.entries()) {
      const [next, end] = ring[(k + 1) % ring.length]
      const tint = b === c.ledge || b === c.peak ? c.ridge[k] : c.rock[k]
      ink.face(bot, next, end, top, tint)
      const upper = point(b, offset), lower = point(a, offset)
      ink.face(top, end, upper, upper, c.ridge[k])
      ink.face(next, bot, lower, lower, tint)
    }
  }
  slab(c.foot, c.lower, c.base, 1)
  slab(c.lower, c.shoulder, 1, c.taper)
  slab(c.shoulder, c.ledge, c.taper, 1)
  // Two independent cheeks, leaving an actual through-hole for the sky.
  for (const sign of both) slab(c.ledge, c.lintel, 1, c.taper, sign * c.shoulder, c.arch)
  slab(c.lintel, c.peak, c.taper, 1)
  slab(c.peak, 1, 1, c.top)
  return point
}

export function singingStones(kit: Kit): Move {
  const { random, ink } = kit
  const tails = pipes.map((pipe, index) => {
    const point = outcrop(kit, pipe)
    for (let i = 0; i < c.lichen; i++) {
      const x = (random() - half) * c.taper, z = (random() - half) * c.depth
      ink.pad(point(1, x, z), c.fleck, c.drips[i % c.drips.length], x)
    }
    for (let i = 0; i < c.brush; i++) {
      const t = turn * random()
      const [x, , z] = point(0, Math.cos(t), Math.sin(t))
      const y = kit.ground(x, z)
      ink.pad([x, y, z], c.baseRock, c.rock[i % c.rock.length], t)
      ink.pad([x, y + c.weight, z], c.weeds, c.drips[i % c.drips.length], t)
    }
    const at = point(c.lintel, 0, -c.ear * half)
    const p = kit.group()
    p.line([0, 0, 0], [0, -c.stride, 0], c.threadWidth, c.thread)
    p.box([0, -c.length, 0], [c.strip, c.stripe, c.seam], c.gold)
    p.box([0, -(c.length + c.stride) * half, 0], [c.strip, c.length - c.stride, c.threadWidth], c.silk[index])
    p.line([0, -c.length, 0], [0, -c.length - c.tatter, 0], c.knot * half, c.thread)
    const tail = p.build('Silk in a wind hole', false)
    tail.position.set(...at)
    tail.rotation.y = -pipe[6]
    return tail
  })
  return ({ time, rain }) => {
    for (const [index, tail] of tails.entries()) {
      const force = stoneSong(time, rain, index)
      tail.rotation.x = force * c.bow + Math.sin(index + time * c.whip) * c.tatter
      tail.rotation.z = Math.cos(index + time * c.whip) * c.weight * force
    }
  }
}

function medallion(p: Props) {
  p.rod([[0, g.sink, 0, g.path], [0, g.pin, 0, g.frame]], g.iron, g.stone)
  p.ring([0, g.mark, 0], g.hoop, g.line, g.bright, true)
  p.line([0, g.pin, 0], [0, g.mark, 0], g.foot, g.jade)
  for (let i = 0; i < g.nr; i++) {
    const a = i * turn / g.nr
    const radius = i % both.length ? g.foot : g.rune
    p.line([Math.sin(a) * radius, g.mark, Math.cos(a) * radius], [Math.sin(a) * g.hoop, g.mark, Math.cos(a) * g.hoop], g.line, g.bright)
  }
  for (const sign of both) {
    p.pad([sign * g.offset, g.mark, g.mark], g.sole, g.metal)
    p.pad([sign * g.offset, g.mark, -g.offset], g.heel, g.metal)
    p.line([sign * g.offset, g.mark, g.foot], [0, g.mark, g.hoop], g.pin, g.chalk)
  }
}

function theodolite(p: Props, z: number) {
  const h = sight.rise
  const y = h - sight.radius
  p.rod([[0, g.sink, z, g.rune], [0, g.base, z, sight.base], [0, g.depth, z, sight.post], [0, y, z, g.pipe]], g.jade, g.iron)
  for (const dy of [g.depth, y - g.base, y]) p.line([0, dy, z], [0, dy + g.ring, z], g.collar, g.metal)
  for (const x of both) p.line([0, y - g.lift, z], [x * g.rune, y + g.base, z], g.line, g.metal)
}

export function surveyor(kit: Kit): Move {
  const { ink, group } = kit
  medallion(ink)
  const { front, back, rise, radius } = sight
  theodolite(ink, front)
  theodolite(ink, back)
  ink.ring([0, rise, front], radius, g.ring, g.bright)
  ink.ring([0, rise, front - g.ring], radius, g.line, g.metal)
  ink.ring([0, rise, back], g.sun, g.pin, g.copper)
  for (let i = 0; i < g.nr; i++) {
    const t = turn * i / g.nr
    const h = i % both.length ? g.mark : g.base
    ink.line([radius * Math.sin(t), rise + radius * Math.cos(t), front], [(radius + h) * Math.sin(t), rise + (radius + h) * Math.cos(t), front], g.line, g.bright)
  }
  // Viewed from the brass footprints these two distant wings complete
  // the swallow's body in the front sight.
  ink.pad([0, rise, front], g.body, g.jade)
  ink.pad([0, rise + g.neck, front], g.head, g.metal)
  for (const side of both) {
    ink.rod(g.notch.map(([x, y, r]) => [x * side, rise + y, front, r]), g.jade, g.iron)
    ink.line([side * radius, rise, front], [0, rise, front], g.line, g.metal)
  }
  const arms = both.map((side) => {
    const wing = group()
    wing.rod(g.quill.map(([x, y, r]) => [x * side, y, 0, r]), g.metal, g.bright)
    const part = wing.build('A brass wing')
    part.position.set(0, rise, back)
    return { part, side }
  })
  return ({ notes }) => {
    const open = notes?.visited.includes('survey')
    for (const { part, side } of arms) part.rotation.z = open ? 0 : -side * g.hinge
  }
}
