import { windBirds as wind } from './assets/geometry/wind-birds.ts'
import { campArt } from './assets/geometry/bivouac.ts'
import { margins as m, platforms as p, walks } from './assets/geometry/curiosity.ts'
import type { Point } from './world.ts'

export type Walk = keyof typeof walks
export const walkIds = Object.keys(walks) as Walk[]
export const isWalk = (name: unknown): name is Walk => typeof name === 'string' && Object.hasOwn(walks, name)
const { house: hut, camp, landing, sight, tide } = p
const half = 0.5
const across = 2
const inside = (x: number, z: number, r: number) => x * x + z * z <= r * r
export function walkDatum(id: Walk, ground: number) {
  if (id === 'arch') return 0
  return id === 'house' || id === 'camp' || id === 'landing' ? p[id].level : ground
}

export function atWalk(key: Walk, offset: readonly [number, number] = walks[key].spot): Point {
  return { x: walks[key].x + offset[0], z: walks[key].z + offset[1] }
}

export const walkViews = walkIds.map((id) => {
  const { approach: a, name } = walks[id]
  const point = atWalk(id, a)
  return { id: 'walk-' + id, label: 'Walk · ' + name, point, heading: Math.atan2(-a[0], -a[1]) }
})

// Shared by the actual rail, tread, and feet. The treehouse borrows the
// higher west bank. The old pier ends before the two broken pairs of piles.
export function houseStep(x: number, foot: number) {
  const t = Math.max(0, Math.min(1, (x - hut.foot) / (hut.left - hut.foot)))
  return foot * (1 - t) + hut.level * t
}
export const houseStart = atWalk('house', [hut.foot, 0])

// An older save can have a parked vehicle or a crew member on what is
// now a trunk, a bridge or the underside of a raised deck. Clear once.
const footprint = (id: Walk, x: number, z: number, w: number, d = w) => ({ ...atWalk(id, [x, z]), w, d })
export const runnerFootprint = footprint('birds', 0, 0, wind.rail.width, wind.rail.depth)
export const walkFootprints = [
  footprint('house', 0, 0, hut.right - hut.left, across * hut.side),
  footprint('house', half * (hut.foot + hut.left), 0, hut.left - hut.foot, across * hut.path),
  footprint('camp', half * (camp.left + camp.porch), 0, camp.porch - camp.left, across * camp.side),
  footprint('landing', 0, half * (landing.north + landing.south), across * landing.half, landing.north - landing.south),
  ...landing.posts.map(([x, z]) => footprint('landing', x, z, across * m.pier)),
  ...[-1, 1].map((sign) => footprint('arch', sign * tide.support, 0, across * tide.pier, across * tide.depth)),
  ...p.pipes.map(([x, z, r]) => footprint('stones', x, z, across * r)),
  ...[sight.front, sight.back].map((z) => footprint('survey', 0, z, across * sight.base)),
  footprint('tree', 0, 0, across * m.oak),
  footprint('garden', 0, walks.garden.spot[1], across * m.moon),
]

export function inCamp(at: Point) {
  const x = at.x - walks.camp.x
  return x >= camp.left && x <= camp.right && Math.abs(at.z - walks.camp.z) < camp.side
}
export const campBeds = [-1, 1].map((sign) => ({
  ...camp.bed,
  ...atWalk('camp', [camp.bed.x, camp.bed.z * sign]),
}))

export function walkCeiling(at: Point) {
  if (inCamp(at)) return camp.ceiling
  if (inside(at.x - walks.arch.x, at.z - walks.arch.z, tide.pier)) return m.bed
  if (Math.abs(at.x - walks.house.x) < hut.right && Math.abs(at.z - walks.house.z) < hut.side) return m.bed
  return Infinity
}

export function walkFloor(at: Point, height: (point: Point) => number) {
  const [u, v] = tide.pool
  const x = at.x - walks.arch.x - u, z = at.z - walks.arch.z - v
  // A submerged apron graduates the step from swimming back to wading.
  if (inside(x, z, tide.shelf + tide.apron)) {
    const run = Math.max(0, Math.hypot(x, z) - tide.shelf)
    return Math.max(tide.bed - run * tide.descent, height(at))
  }
  return boardFloor(at, height)
}

export function boardFloor(at: Point, height: (point: Point) => number) {
  const x = at.x - walks.house.x, z = Math.abs(at.z - walks.house.z)
  if (x >= hut.left && x <= hut.right && z <= hut.side) return hut.level
  if (x >= hut.foot && x < hut.left && z < hut.path) return houseStep(x, height(houseStart))
  const cx = at.x - walks.camp.x
  if (cx >= camp.left && cx <= camp.porch && Math.abs(at.z - walks.camp.z) < camp.side) {
    return cx > camp.right ? Math.max(height(at), camp.level - camp.drop) : camp.level
  }
  const pier = at.z - walks.landing.z
  if (pier >= landing.south && pier <= landing.north && Math.abs(at.x - walks.landing.x) <= landing.half) return landing.level
}

function houseTop(x: number, z: number, pad: number, height: (point: Point) => number) {
  const [tx, tz, r] = hut.trunk
  const [fx, fz, limb] = hut.fork
  if (inside(x - tx, z - tz, r + pad) || inside(x - fx, z - fz, limb + pad)) return hut.level + m.tree
  const side = Math.abs(z), edge = hut.railWidth + pad
  if (x > hut.foot && x < hut.left && Math.abs(side - hut.path) < edge) return houseStep(x, height(houseStart)) + hut.rail
  if ((Math.abs(side - hut.side) < edge && Math.abs(x) < hut.right + pad)
    || (Math.abs(x - hut.left) < edge && side > hut.path - pad && side < hut.side + pad)
    || (Math.abs(x - hut.right) < edge && side < hut.side + pad)) return hut.level + hut.rail
  return -Infinity
}

function campTop(x: number, z: number, pad: number) {
  const rail = camp.wall + pad
  if (Math.abs(x - camp.left) < rail && Math.abs(z) <= camp.side + rail) return camp.level + camp.eaves
  if (Math.abs(Math.abs(z) - camp.side) < rail && x >= camp.left - rail && x <= camp.right + rail) return camp.level + camp.eaves
  const [u, , v] = campArt.shelf
  if (Math.abs(x - u) <= campArt.case[0] * half + pad && Math.abs(z - v) <= campArt.case[2] * half + pad) return camp.level + campArt.case[1]
  if (inside(x - campArt.stump[0], z - campArt.stump[1], campArt.flat + pad)) return camp.level + campArt.bench
  if (Math.abs(x - camp.bed.x) < camp.bed.w * half + pad && Math.abs(Math.abs(z) - camp.bed.z) < camp.bed.d * half + pad) return camp.level + camp.bed.h
  return -Infinity
}

function atArchSupport(x: number, z: number, pad: number) {
  return inside((Math.abs(x) - tide.support) / (tide.pier + pad), z / (tide.depth + pad), 1)
}

function pileTop(x: number, z: number, pad: number) {
  for (const [px, pz, y] of landing.posts) if (inside(x - px, z - pz, m.pier + pad)) return y
  return -Infinity
}

export function shoalAt(point: Point, pad: number, keel: number) {
  const x = point.x - walks.landing.x, z = point.z - walks.landing.z
  const a = point.x - walks.arch.x, b = point.z - walks.arch.z
  return (Math.abs(x) < landing.half + pad && z > landing.south - pad && z < landing.north + pad)
    || pileTop(x, z, pad) >= keel || atArchSupport(a, b, pad)
    || inside(a - tide.pool[0], b - tide.pool[1], tide.shelf + pad)
}

function top(id: Walk, x: number, z: number, pad: number, height: (point: Point) => number) {
  switch (id) {
    case 'birds':
      if (Math.abs(x) < half * wind.rail.width + pad && Math.abs(z) < half * wind.rail.depth + pad) return height(walks.birds) + wind.rail.top
      break
    case 'house': return houseTop(x, z, pad, height)
    case 'camp': return campTop(x, z, pad)
    case 'tree':
      if (inside(x, z, m.oak + pad)) return height(walks.tree) + m.tree
      break
    case 'landing': return pileTop(x, z, pad)
    case 'stones':
      for (const [px, pz, r, h] of p.pipes) if (inside(x - px, z - pz, r + pad)) return height(atWalk(id, [px, pz])) + h
      break
    case 'garden':
      if (inside(x, z - walks.garden.spot[1], m.moon + pad)) return height(atWalk(id)) + m.cover
      break
    case 'survey':
      for (const s of [sight.front, sight.back]) if (inside(x, z - s, sight.base + pad)) return height(walks.survey) + sight.rise
      break
    case 'arch':
      if (atArchSupport(x, z, pad)) return tide.lintel
  }
  return -Infinity
}

// Keep remote landmarks out of the expensive per-step terrain probes.
export function walkTop(at: Point, pad: number, height: (point: Point) => number) {
  for (const id of walkIds) {
    const x = at.x - walks[id].x
    if (Math.abs(x) > m.region + pad) continue
    const z = at.z - walks[id].z
    if (Math.abs(z) <= m.region + pad) return top(id, x, z, pad, height)
  }
  return -Infinity
}

// Keep the baked understory rooted in place. Shorten only the bracken
// whose outer leaves would reach through the shelter or its doorstep.
export function besideCamp<T extends Point & { scale: number }>(p: T) {
  const x = p.x - walks.camp.x
  const dx = Math.max(0, camp.left - x, x - camp.porch)
  if (dx >= camp.frond) return p
  const dz = Math.max(0, Math.abs(p.z - walks.camp.z) - camp.side)
  const room = Math.hypot(dx, dz) / camp.frond
  return room < 1 ? { ...p, scale: p.scale * room } : p
}

export function walkClearing(at: Point) {
  const dx = Math.abs(at.x - walks.birds.x), dz = Math.abs(at.z - walks.birds.z)
  const rim = half * wind.rail.width + wind.rail.clear
  if (dx < rim && dz < wind.rail.apron && Math.hypot(dx / rim, dz / wind.rail.apron) < 1) return true
  const tree = walks.tree, house = walks.house, garden = walks.garden
  const dock = at.z - walks.landing.z
  if (dock > landing.south - m.cover && dock < landing.north + m.cover && Math.abs(at.x - walks.landing.x) < landing.half + m.cover) return true
  if (inside(at.x - tree.x, at.z - tree.z, m.anchor) || inside(at.x - garden.x, at.z - garden.z, m.porch)) return true
  if (Math.abs(at.x - house.x) < across && Math.abs(at.z - house.z) < hut.side) return true
  if (Math.abs(at.x - walks.camp.x) < camp.porch && Math.abs(at.z - walks.camp.z) < camp.side) return true
  if (inside(at.x - walks.arch.x, at.z - walks.arch.z, m.anchor)) return true
  return inside(at.x - walks.survey.x, at.z - walks.survey.z, m.path) || inside(at.x - walks.stones.x, at.z - walks.stones.z, m.path)
}
