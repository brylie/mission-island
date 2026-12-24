import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { seededRandom } from '../seeded-random'
import { batchJoint } from '../animals/joint-batch'
import type { Bed, Ingredient, Vegetable } from '../farmstead'
import type { PlotStage } from '../farm'
import type { MeshFactory } from '../island-meshes'
import { harvest as h } from './geometry/farm-produce'

const sides = [-1, 1]
const half = 0.5
const turn = Math.PI + Math.PI

// Pigments are baked before placing a group, so only pieces that actually
// change separately (fruit, foliage, trellis, etc.) cost a separate draw.
export function painted(m: MeshFactory, name: string, draw: (root: TransformNode) => void, parent?: TransformNode) {
  const part = new TransformNode(name, m.scene)
  draw(part)
  batchJoint(m, part)
  if (parent) part.parent = parent
  return part
}

export function pumpkin(m: MeshFactory, root: TransformNode, x: number, y: number, z: number, s: number) {
  const p = h.squash
  for (let i = 0; i < p.lobes; i++) {
    const angle = turn * i / p.lobes
    const lobe = m.sphere(x + Math.sin(angle) * s * p.radius, y + p.y * s, z + Math.cos(angle) * s * p.radius, ...p.size, p.rind[i % p.rind.length], root, true, h.segments)
    lobe.rotation.y = angle
    lobe.scaling.scaleInPlace(s)
  }
  m.cylinder(x, y + (p.y + p.top) * s, z, p.stalk[0] * s, p.stalk[1] * s, p.stalk[2] * s, p.sides, p.hue, root).rotation.z = p.tilt
}

function pod(m: MeshFactory, root: TransformNode, x: number, y: number, z: number, angle: number, face = 1) {
  const p = h.pod
  m.sphere(x, y, z, ...p.body, p.hull, root, true, h.segments).rotation.z = angle
  for (const v of p.centres) m.sphere(x - Math.sin(angle) * v, y + Math.cos(angle) * v, z + face * p.face, ...p.kernel, p.pea, root, true, h.segments)
}

function milk(m: MeshFactory, root: TransformNode, x: number, y: number, z: number, goat: boolean) {
  const b = h.bottle
  const ink = b.bands[goat ? 1 : 0]
  m.cylinder(x, y + b.foot, z, b.base, b.base, b.height, b.sides, b.glass, root)
  m.cylinder(x, y + b.shoulder, z, b.top, b.base, b.top, b.sides, b.glass, root)
  m.cylinder(x, y + b.shoulder + b.neck * half, z, b.top, b.top, b.neck, b.sides, b.glass, root)
  m.cylinder(x, y + b.lid, z, b.lip, b.lip, b.seal, b.sides, ink, root)
  m.cylinder(x, y + b.foot, z, b.wrap, b.wrap, b.label, b.sides, ink, root)
}

export function eggNest(m: MeshFactory, root: TransformNode, x: number, y: number, z: number) {
  const e = h.eggs
  for (const [i, [dx, dy, dz]] of e.nest.entries()) {
    m.sphere(x + dx, y + dy, z + dz, ...e.large, e.colours[i], root, true, h.segments).rotation.z = (i - 1) * e.lean
  }
}

export function produce(m: MeshFactory, root: TransformNode, id: Ingredient, x: number, y: number, z: number) {
  if (id === 'milk' || id === 'goatMilk') return milk(m, root, x, y, z, id === 'goatMilk')
  if (id === 'eggs') return eggNest(m, root, x, y, z)
  if (id === 'squash') return pumpkin(m, root, x, y, z, h.squashBed.young)
  if (id === 'peas') {
    for (const side of sides) pod(m, root, x + side * h.pod.face, y + h.pod.body[1] * half, z, -side * h.peaBed.droop, -1)
    return
  }
  const p = h.carrot
  const centre = y + p.root[2] * half
  m.cylinder(x, centre, z, ...p.root, p.sides, p.orange, root)
  for (const side of sides) {
    m.sphere(x + side * p.spread, centre + p.tip, z, ...p.tuft, h.leaf[0], root, true, h.segments).rotation.z = -side * p.tilt
  }
}

function trellis(m: MeshFactory, root: TransformNode) {
  const { cane, rail, twine } = h.peaBed
  for (const x of cane.ends) {
    for (const side of sides) m.box(x, cane.y, side * cane.foot * half, cane.radius, cane.h, cane.radius, cane.hue, root).rotation.x = -side * cane.angle * half
  }
  m.box(0, rail.height, 0, ...rail.size, rail.hue, root)
  for (const y of twine.rows) {
    for (const side of sides) m.box(0, y, side * (twine.depth - twine.slope * y), ...twine.size, twine.hue, root)
  }
}

function peaPlants(m: MeshFactory, root: TransformNode, fruit: boolean) {
  const p = h.peaBed
  for (const [plant, x] of p.plants.entries()) {
    for (const side of sides) {
      const z = (y: number) => side * (p.twine.depth - y * p.slope)
      if (!fruit) m.box(x, p.stemY, z(p.stemY), ...p.stem, h.vine, root).rotation.x = -side * p.slope
      for (const [i, y] of p.nodes.entries()) {
        const facing = i % sides.length ? side : -side
        const hue = h.leaf[(i + plant) % h.leaf.length]
        if (fruit) {
          if (facing === side && i) pod(m, root, x - facing * p.curl, y - p.droop * half, z(y) + side * p.stemOffset, facing * p.angle, side)
          continue
        }
        m.sphere(x + facing * p.curl, y, z(y), ...p.wing, hue, root, true, h.segments).rotation.z = facing * p.angle
        m.sphere(x - facing * p.curl, y + p.offset, z(y), ...p.tip, hue, root, true, h.segments).rotation.z = -facing * p.angle
        if (facing !== side || i === 0) continue
        m.sphere(x, y + p.offset, z(y) + side * p.curl, ...p.bud, h.flower, root, true, h.segments)
        m.sphere(x, y, z(y) + side * p.curl, ...p.petal, p.shade, root, true, h.segments)
      }
    }
  }
}

function squashPlants(m: MeshFactory, root: TransformNode) {
  const p = h.squashBed
  for (const [j, [yaw, length]] of p.runners.entries()) {
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    m.box(sin * length * half, h.mulch.top, cos * length * half, p.blade, p.blade, length, h.vine, root).rotation.y = yaw
    for (const [i, d] of p.leaves.entries()) {
      const x = sin * length * d
      const z = cos * length * d
      const hue = h.leaf[(j + i) % h.leaf.length]
      m.cylinder(x, p.height, z, ...p.petiole, h.squash.sides, h.vine, root)
      m.sphere(x, p.y, z, ...p.centre, hue, root, true, h.segments).rotation.set(p.lean, yaw, 0)
      for (const side of sides) {
        const leaf = m.sphere(x + cos * side * p.fork, p.y, z - sin * side * p.fork, ...p.lobes, hue, root, true, h.segments)
        leaf.rotation.set(p.lean, yaw, side * p.lobeTilt)
      }
    }
    m.cylinder(sin * length, p.y, cos * length, ...p.blossom, h.squash.sides, p.petal, root).rotation.set(p.blossomAngle, yaw, 0)
  }
}

function plant(m: MeshFactory, parent: TransformNode, crop: Vegetable) {
  const peas = crop === 'peas'
  const frame = peas ? painted(m, 'Hazel trellis', (part) => trellis(m, part), parent) : undefined
  const leaves = painted(m, crop + ' vines', (part) => peas ? peaPlants(m, part, false) : squashPlants(m, part), parent)
  const fruit = painted(m, crop + ' harvest', (part) => {
    if (peas) peaPlants(m, part, true)
    else for (const [x, y, z, s] of h.squashBed.fruit) pumpkin(m, part, x, y, z, s)
  }, parent)
  return (visible: boolean, stage: PlotStage) => {
    const young = stage === 'planted'
    frame?.setEnabled(visible)
    leaves.setEnabled(visible)
    leaves.scaling.y = !young ? 1 : peas ? h.peaBed.young : h.squashBed.young
    fruit.setEnabled(visible && stage === 'ripe')
  }
}

function unworkedBed(m: MeshFactory, parent: TransformNode, seed: number) {
  const s = h.sod
  const roll = seededRandom(s.seed + seed)
  return painted(m, 'Clover and tussocks', (root) => {
    for (let i = 0; i < s.clusters; i++) {
      const x = (roll() - half) * s.margin / half
      const z = (roll() - half) * s.margin / half
      const spin = turn * roll()
      const clover = i % s.clover === 0
      m.sphere(x, s.ground, z, ...s.shade, s.shadeHue, root, false, h.segments).rotation.y = spin
      for (const side of [-1, 0, 1]) {
        const angle = spin + side * s.bend
        const hue = s.hues[(i + side + 1) % s.hues.length]
        const leaf = clover ? s.leaf : s.tuft
        const tuft = m.sphere(x + side * s.spread, s.rise, z + Math.sin(angle) * s.spread, leaf[0], leaf[1], leaf[2], hue, root, false, h.segments)
        tuft.rotation.set(0, angle, side * s.bend)
      }
    }
  }, parent)
}

export function gardenVines(m: MeshFactory, parent: TransformNode, index: number) {
  const turf = unworkedBed(m, parent, index)
  const crops = new Map<Vegetable, ReturnType<typeof plant>>()
  let compost: TransformNode | undefined
  return (stage: PlotStage, bed?: Bed) => {
    turf.setEnabled(stage === 'grass')
    if (bed?.dressed && !compost) {
      const { chips, top, size, hues } = h.mulch
      compost = painted(m, 'Compost', (root) => {
        for (const [i, [x, z]] of chips.entries()) m.sphere(x, top, z, ...size, hues[i % hues.length], root, true, h.segments).rotation.y = i
      }, parent)
    }
    compost?.setEnabled(Boolean(bed?.dressed))
    const crop = bed?.crop
    if (crop && crop !== 'carrot' && !crops.has(crop)) crops.set(crop, plant(m, parent, crop))
    for (const [id, show] of crops) show(id === crop && stage !== 'tilled' && stage !== 'grass', stage)
  }
}
