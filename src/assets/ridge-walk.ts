import { stoneSong } from '../walks'
import { platforms } from './geometry/curiosity'
import { brass as g, rockChoir as c } from './geometry/ridge-walk'
import { type Kit, type Move, type Props, type Vec3, half, both, turn } from './walk-kit'

const { sight, pipes } = platforms
type Pipe = typeof pipes[number]

function outcrop({ ink, ground, random }: Kit, pipe: Pipe, index: number) {
  const [x, z, r, h, dx, dz, angle] = pipe
  const y = ground(x, z)
  const point = (t: number, across = 0, depth = 0): Vec3 => [
    x + dx * t + r * (across * Math.cos(angle) - depth * Math.sin(angle)),
    y + h * t,
    z + dz * t + r * (depth * Math.cos(angle) + across * Math.sin(angle)),
  ]
  // Keep the joins between courses continuous, but give each stone its
  // own crown and worn edges. Don't displace the centre of the wind hole.
  const sides = c.faces.map(([u, v]) => [
    u + (random() - half) * c.chip,
    v + (random() - half) * c.chip,
    (random() - half) * c.fault,
  ])
  const tilt = Math.sin(index + angle) * c.tilt
  function slab(a: number, b: number, low: number, high: number, offset = 0, width = 1) {
    const ring = sides.map(([u, v, ridge]) => {
      const row = (t: number, k: number) => {
        const y = t + (u * c.vein + v * c.cut) * c.lower + ridge + tilt * (offset + u * width)
        const x = t > c.lintel ? (t - c.lintel) * c.offset : 0
        return point(y, x + offset + u * width * k, v * c.depth * k)
      }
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
  slab(c.peak, 1, 1, c.top * c.profile[index])
  return point
}

export function singingStones(kit: Kit): Move {
  const { random, ink } = kit
  const tails = pipes.map((pipe, index) => {
    const point = outcrop(kit, pipe, index)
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
    const length = c.lengths[index]
    p.box([0, -length, 0], [c.strip, c.stripe, c.seam], c.gold)
    const edge = c.strip * half, fold = (length + c.stride) * half
    const fabric = c.silk[index]
    for (const sign of both) {
      const left = sign * edge
      const a: Vec3 = [-left, -c.stride, 0], b: Vec3 = [left, -c.stride, 0]
      const d: Vec3 = [left - c.corner, -fold, -c.tip], e: Vec3 = [-left - c.corner, -fold, -c.tip]
      const f: Vec3 = [left, -length, 0], g: Vec3 = [-left, -length, 0]
      p.face(a, b, d, e, fabric)
      p.face(e, d, f, g, fabric)
      const tip: Vec3 = [left, -length - c.tatter, c.corner]
      const v: Vec3 = [0, -length - c.tip, c.corner]
      const mid: Vec3 = [0, -length, 0]
      p.face(mid, f, tip, v, fabric)
      p.face(v, tip, f, mid, fabric)
    }
    p.pad([0, -c.stride, 0], [c.knot, c.corner, c.corner], c.thread)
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

function swallow(p: Props) {
  const { rise, front, radius } = sight
  p.pad([0, rise, front], g.body, g.jade)
  p.pad([0, rise, front - g.enamel], g.breast, g.jewel)
  p.pad([0, rise + g.crown, front], g.head, g.jade)
  p.rod(g.beak.map(([x, y, radius]) => [x, rise + y, front, radius]), g.metal, g.bright)
  for (const side of both) {
    p.pad([side * g.enamel, rise + g.crown, front - g.enamel], [g.eye, g.eye, g.eye], g.bright)
    p.rod(g.tail.map(([x, y, r]) => [side * x, rise + y, front, r]), g.jade, g.jewel)
    p.line([side * radius, rise, front], [0, rise, front], g.wire, g.metal)
  }
}

function wingBlade(wing: Props, side: number) {
  const line = g.quill.map(([x, y, low]) => {
    const top: Vec3 = [x * side, y, 0], base: Vec3 = [x * side, low, 0]
    return { top, base }
  })
  for (const [i, { top, base }] of line.entries()) {
    const prev = line[i - 1]
    if (!prev) continue
    wing.face(prev.top, top, base, prev.base, g.vane[i - 1])
    wing.face(prev.top, prev.base, base, top, g.vane[i - 1])
    wing.line(prev.top, top, g.pin, g.bright)
    wing.line(prev.base, base, g.spindle, g.copper)
    wing.line(prev.base, top, g.wire, g.bright)
  }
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
  swallow(ink)
  const arms = both.map((side) => {
    const wing = group()
    wingBlade(wing, side)
    const part = wing.build('A brass wing')
    part.position.set(0, rise, back)
    return { part, side }
  })
  return ({ notes }) => {
    const open = notes?.visited.includes('survey')
    for (const { part, side } of arms) part.rotation.z = open ? 0 : -side * g.hinge
  }
}
