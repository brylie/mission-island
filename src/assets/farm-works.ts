import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { farmPlots } from '../farm'
import type { FarmWeek, FarmWork } from '../farm-week'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import { distance, type Point } from '../world'
import { farmyard } from '../worlds/starter/layout/sites'
import { painted } from './farm-produce'
import { workLook as w } from './geometry/farm-chores'

const sides = [-1, 1]

// Straw rings each crop. It leaves the rows open for the hoe.
function straw(m: MeshFactory, part: TransformNode, seed: number) {
  const b = w.straw
  const roll = seededRandom(b.seed + seed)
  for (let i = 0; i < b.count; i++) {
    const along = (roll() + roll() - 1) * b.edge
    const edge = sides[i % sides.length] * (b.edge - roll() * b.inset)
    const across = i % (sides.length + sides.length) < sides.length
    m.box(across ? along : edge, b.y + b.lift * roll(), across ? edge : along, ...b.size, b.hues[i % b.hues.length], part).rotation.y = Math.PI * roll()
  }
}

function hurdle(m: MeshFactory, part: TransformNode) {
  const h = w.hurdle
  for (let i = 0; i < h.rods; i++) m.box(-h.half + i * (h.half + h.half) / (h.rods - 1), h.y, h.offset, ...h.rod, h.bark, part)
  for (const [i, y] of h.rows.entries()) m.box(0, y, h.offset + sides[i % sides.length] * h.sway, ...h.weave, h.hues[i % h.hues.length], part)
}

function compostLid(m: MeshFactory, part: TransformNode) {
  const b = w.lid
  m.box(0, b.y, b.z, ...b.size, b.wood, part).rotation.x = b.tilt
  const fork = m.box(b.forkX, b.forkY, b.forkZ, ...b.shaft, b.wood, part)
  fork.rotation.z = b.forkTilt
  m.box(0, b.barY, 0, ...b.bar, b.iron, fork)
  for (const x of b.tines) m.box(x, b.tineY, 0, ...b.tine, b.iron, fork)
}

function nestBox(m: MeshFactory, part: TransformNode) {
  const n = w.nest
  m.box(n.x, n.y, n.z, ...n.box, n.wood, part)
  m.box(n.x, n.y + n.roofY, n.z, ...n.roof, n.roofHue, part).rotation.z = n.roofTilt
  m.box(n.x + n.holeX, n.y, n.z, ...n.hole, n.dark, part)
  m.box(n.x + n.strawX, n.y + n.strawY, n.z, ...n.straw, n.hay, part)
}

function benches(m: MeshFactory, part: TransformNode) {
  const b = w.seats
  for (const side of sides) {
    m.box(0, b.y, side * b.z, ...b.seat, b.wood, part)
    m.box(0, b.y, side * (b.z + b.trimZ), ...b.trim, b.leather, part)
    for (const x of b.legs) m.box(x, b.legY, side * b.z, ...b.leg, b.leather, part)
  }
}

export const builds: Record<FarmWork, { at: Point, spots: readonly Point[], draw: (m: MeshFactory, part: TransformNode, i: number) => void }> = {
  mulch: { at: farmyard.beds, spots: farmPlots, draw: straw },
  windbreak: { at: farmyard.beds, spots: farmPlots, draw: hurdle },
  lid: { at: farmyard.compost, spots: [farmyard.compost], draw: compostLid },
  nest: { at: farmyard.pens[2], spots: [farmyard.pens[2]], draw: nestBox },
  benches: { at: farmyard.table, spots: [farmyard.table], draw: benches },
}

export function farmWorksModels(m: MeshFactory) {
  const built = new Map<FarmWork, TransformNode[]>()
  return ({ works }: FarmWeek, camera: Point) => {
    for (const id of works) {
      const { at, spots, draw } = builds[id]
      const near = distance(camera, at) < w.reach
      if (near && !built.has(id)) built.set(id, spots.map((spot, i) => {
        const part = painted(m, 'Farm improvement · ' + id, (root) => void draw(m, root, i))
        part.position.set(spot.x, groundHeight(spot), spot.z)
        return part
      }))
      for (const part of built.get(id) ?? []) part.setEnabled(near)
    }
  }
}
