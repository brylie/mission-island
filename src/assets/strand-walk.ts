import { tideWindow } from '../walks'
import { add, scale } from './trees/tree-mesh'
import { forestPatina as c } from './geometry/bough-house'
import { platforms, margins } from './geometry/curiosity'
import { wharf as f, sill as s } from './geometry/strand-walk'
import { both, half, turn, type Kit, type Move, type Props, type Vec3 } from './walk-kit'

const { landing: pier, tide } = platforms

function ticket(p: Props) {
  const [x, y, z] = f.tag
  const front = z + f.bevel
  p.box(f.tag, f.paper, c.brass)
  p.ring([x, y, front], f.trim, f.thin, c.ivory, false, half)
  p.rod(f.notch.map(([a, b]) => [x - a - f.stamp, y + b, front, f.thin]), f.iron)
  p.line([x, y + f.tide, z - f.stitch], [x, y - f.tide, z - f.stitch], f.bore, f.iron)
  p.ring(f.ring, f.radius, f.bore, f.iron)
  p.line([x, y + f.tide, z], [x, y + f.tide, z - f.tide], f.bore, f.iron)
  p.line([x, y - f.tide, z], [x, y - f.tide, z - f.tide], f.bore, f.iron)
  p.rod(f.rope, f.cord, f.fray)
}

export function forgottenLanding({ ink: p, ground, random }: Kit) {
  for (const [i, [x, z, end]] of pier.posts.entries()) {
    const bottom = ground(x, z) - f.sink, top = end - pier.level
    const stain = Math.min(f.tide - pier.level, top - f.wrap)
    const heart = f.hearts[i % f.hearts.length]
    p.rod([[x, bottom, z, f.toe], [x, stain, z, f.rim]], f.wet, f.stain)
    p.rod([[x, stain, z, f.rim], [x, top, z, f.head]], f.grey, heart, f.split)
    p.line([x, top, z], [x, top + f.bore, z], f.core, heart)
    p.ring([x, top - f.old, z], f.rim, f.stitch, f.iron, true)
    if (i > 1) continue
    for (let j = 0; j < f.loops; j++) {
      const y = top - f.tide - j * f.twist
      p.ring([x, y, z], f.collar + f.thin * random(), f.bevel, j ? f.cord : f.fray, true)
    }
  }
  const span = (pier.north - pier.south) / f.boards
  for (let i = 0; i < f.boards; i++) {
    const z = pier.north - (i + half) * span
    const x = pier.half + random() * f.chip
    const run = i === f.boards - 1 ? f.chip : f.edge
    const y = -f.plank * half
    p.beam([-x, y, z], [pier.half - run, y, z], span - f.edge, f.plank, f.hearts[i % f.hearts.length])
    for (const side of both) p.pad([side * f.span, 0, z], f.pin, f.iron)
    if (random() < half) {
      const dx = (random() - half) * pier.half
      p.line([dx, 0, z - f.band], [dx + f.sink, 0, z - f.band], f.thin, f.wet)
    }
  }
  for (const side of both) {
    p.beam([side * f.span, -f.cleat, pier.north], [side * f.span, -f.cleat, pier.south - f.wrap], f.stack, f.stack, f.wet)
  }
  ticket(p)
  for (let i = 0; i < f.bristles; i++) {
    const [x, y, z] = f.loose
    p.line(f.loose, [x + f.tail * random(), y, z + f.tail * (random() - half)], f.thin, f.fray)
  }
  for (let i = 0; i < f.steps; i++) {
    const x = Math.sin(i * f.swing) * f.curl + (i % both.length ? f.zig : -f.zig)
    const z = pier.north + f.track * i
    p.pad([x, ground(x, z), z], f.rock, f.shale[i % f.shale.length], f.twist + random() * f.swing)
  }
}

// Caps fan inwards. Every ledge has a slightly different fractured face and
// the lower beds run right down through the sea floor.
const between = (from: Vec3, to: Vec3, fraction: number) => add(from, scale(add(to, scale(from, -1)), fraction))

function shells({ random, ink }: Kit, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
  // Cluster on the actual sloping face, including the hidden seaward side.
  const centre = random()
  for (let j = 0; j < s.spots; j++) {
    const t = Math.max(0, Math.min(1, centre + (random() - half) * s.scatter))
    const p = between(between(a, b, t), between(d, c, t), s.spray + random() * s.crust)
    if (p[1] > 0) ink.pad(p, scale(s.limpets, s.scale + random() * s.crust), s.shells[j % s.shells.length])
  }
}

function bed(kit: Kit, [left, right, base, top, depth, offset, tint]: typeof s.beds[number]) {
  const { random, ink } = kit
  const x = (left + right) * half, width = (right - left) * half
  const bottom: Vec3 = [x, base + x * s.bedding, offset], roof: Vec3 = [x, top + x * s.bedding, offset]
  const tilt = s.lean * (random() - half)
  const ledge = s.ledge + (random() - half) * s.fault
  const shoulder = top - s.chip * (s.scale + random())
  const rib = (k: number, y: number, cut: number): Vec3 => {
    const [u, v] = s.facet[k]
    const fault = Math.sin(v + u * s.fracture) * s.fault
    const px = x + width * u * cut + s.shift * (random() - half)
    const py = y + s.bedding * px + s.slipFace * (random() - half) + u * tilt
    return [px, py, offset + v * cut * depth + fault + s.shift * (random() - half)]
  }
  const rings = s.facet.map((_, i) => [rib(i, base, ledge), rib(i, shoulder, 1), rib(i, top, s.ledge)])
  for (const [k, [a, b, d]] of rings.entries()) {
    const [e, f, g] = rings[(k + 1) % rings.length]
    const split = base > 0 && random() < s.split
    const strata = s.minerals[k % s.minerals.length]
    if (split) {
      const cut = between(a, b, s.seam), tip = between(e, f, random() * s.split)
      ink.face(a, e, tip, cut, strata)
      ink.face(cut, tip, f, b, tint)
    }
    else ink.face(a, e, f, b, tint)
    if (top < s.washLine && random() < s.crust) shells(kit, a, e, f, b)
    ink.face(b, f, g, d, split ? strata : tint)
    ink.face(d, g, roof, roof, tint)
    ink.face(e, a, bottom, bottom, tint)
  }
}

function sandstone(kit: Kit) {
  const { random, ink } = kit
  for (const slab of s.beds) bed(kit, slab)
  for (const [x, y] of s.top) {
    for (let k = 0; k < s.tufts; k++) {
      const t = turn * random()
      const a = x + s.wind * Math.cos(t), z = s.wind * Math.sin(t)
      const level = y + s.bedding * a
      ink.line([a, level - s.margin, z], [a + s.wind, level + random() * s.wind, z + s.wind * Math.sin(t)], s.curve, s.grass[k % s.grass.length], s.eddy)
    }
  }
}

function eelgrass({ random, ink, ground }: Kit) {
  for (let i = 0; i < s.weeds; i++) {
    const x = (random() - half) * tide.shoulder, z = s.toe - random() * s.shore, y = ground(x, z)
    for (let k = 0; k < s.blades; k++) {
      const u = x + s.margin * (random() - half)
      const h = Math.min(-y - tide.lap, s.margin + random() * s.reach)
      ink.rod([[x, y - s.margin, z, s.slip], [u, y + h * half, z, s.curve], [u + s.spray, y + h, z + s.dots, s.eddy]], s.seaGrass[k % s.seaGrass.length])
    }
    ink.pad([x, y, z], s.pebble, s.wet[i % s.wet.length])
  }
}

function seaStar(p: Props, [x, y, z]: Vec3) {
  p.pad([x, y, z], s.core, s.glow)
  for (let j = 0; j < s.rays; j++) {
    const a = turn * j / s.rays
    const dx = s.arm * Math.cos(a), dz = s.arm * Math.sin(a)
    p.rod([[x, y, z, s.dots], [x + dx * half, y, z + dz * half, s.curve], [x + dx, y, z + dz, s.taper]], s.umber, s.glow)
    p.pad([x + dx * half, y + s.curve, z + dz * half], s.dot, s.line)
  }
}

export function tideArch(kit: Kit): Move {
  sandstone(kit)
  eelgrass(kit)
  const { ink, group, random } = kit
  const [x, z] = tide.pool, y = s.basinFloor
  const base = tide.shelf + tide.apron
  const lip = tide.bed - tide.apron * tide.descent
  ink.rod([[x, s.toe, z, base], [x, lip, z, base], [x, y, z, s.rock[0]]], s.wet[0], s.wet[1])
  ink.pad([x, y, z], s.rock, s.wet[1])
  for (let i = 0; i < s.pebbles; i++) {
    const a = turn * (i + s.scatter * random()) / s.pebbles
    const u = x + Math.cos(a) * (s.rock[0] - s.spray + s.steep * (random() - half))
    const v = z + Math.sin(a) * (s.rock[2] + s.spray * (random() - half))
    const [w, h, d] = s.pebble
    const height = h * (s.scale + random() * s.crust)
    const top = y + s.under + random() * s.curve
    ink.pad([u, top, v], [w * (s.scale + random()), height, d * (s.scale + random())], s.wet[i % s.wet.length], a + Math.PI * half)
    if (random() > half) ink.pad([u, top + height, v], s.limpets, s.shells[i % s.shells.length])
  }
  const rays = group()
  seaStar(rays, [x, s.starHeight, z])
  const visitor = rays.build('Sea star at low water', false)
  const basin = group()
  basin.pad([x, 0, z], s.radius, s.water)
  basin.ring([x, s.lap, z], s.ring, s.eddy, s.ripple, true, s.gather)
  const wash = basin.build('The rising pool', false)
  return ({ time, seconds }) => {
    const { level, revealed } = tideWindow(seconds)
    visitor.setEnabled(revealed)
    wash.position.y = level - s.lap + s.ebb * Math.sin(time)
    wash.scaling.x = 1 + margins.low * Math.cos(time)
  }
}
