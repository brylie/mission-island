import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain'
import { seededRandom } from '../seeded-random'
import { createSurfaceMaterial } from '../materials'
import { facetBatch, type Corner } from './stone-facets'
import { westJoint as w } from './geometry/west-ledge'
import { fold } from './geometry/sky-fold'
import { emptyMesh, type MeshData, type Vec3 } from './trees/tree-mesh'
import { seedLeaf } from './trees/seed-leaf'
import { shade } from './trees/tree-kit'
import { recoveryMesh } from './returning-light'

const s = w.scar
const half = 0.5
const across = 2
type Mark = typeof w.ledges[number]
const patina = ([x, y, z]: Corner): Corner => {
  const damp = Math.cos(z * Math.PI + x * s.high + y * s.lean) * s.grain
  const raised = Math.max(0, Math.sin(y * Math.PI + x * s.tint + z * s.high))
  return [1 + damp, s.tint + s.lichen * raised, s.scale + damp * half]
}

function course(a: Mark, lift: number, reach: number, phase: number): Corner[] {
  const [x, z, bottom, h, width, depth, shear, fall] = a
  return w.rim.map(([u, v], i) => {
    const grain = Math.sin(i + phase * Math.PI)
    const stretch = reach + s.grain * grain + s.frost * Math.sin(i - lift)
    const drift = (lift - half) * shear
    const shift = s.cleft * Math.cos(phase + s.row) + s.wave * Math.sin(i + phase * s.high)
    const level = bottom + h * (lift + Math.sin(lift * Math.PI) * shift) + fall * (v + grain * half) + u * s.lean
    return [x + width * u * stretch + drift, level - fold.deck.top, z + depth * v * stretch]
  })
}

function brokenFace(batch: ReturnType<typeof facetBatch>, a: Mark, phase: number) {
  const [, , , thickness] = a
  const tone = a[a.length - 1]
  let last: Corner[] | undefined
  for (const [lift, reach, hue] of w.rings) {
    const ring = course(a, lift, reach, phase)
    const colour = tone * (hue + Math.max(0, 1 - thickness) * (1 - hue))
    if (!last) batch.face([...ring].reverse(), s.dark)
    else {
      for (let i = 0; i < ring.length; i++) {
        const next = (i + 1) % ring.length
        const local = colour * (s.row + s.glint * Math.sin(Math.PI * i + phase))
        batch.face([last[i], last[next], ring[next], ring[i]], local)
      }
    }
    last = ring
  }
  batch.face(last!, tone + s.glint)
}

function tuck(leaves: MeshData, foot: Vec3, span: number, random: () => number) {
  const phase = random() * Math.PI
  for (let i = 0; i < w.spray; i++) {
    const angle = phase + Math.PI * across * i / w.spray
    const reach = span * (w.growth + random() * w.shake)
    seedLeaf(leaves, foot, angle, reach, shade(w.flecks, w.shake + random() * w.shake))
  }
}

export function shelterStone(m: MeshFactory, part: TransformNode) {
  const batch = facetBatch(s.scale, patina)
  const random = seededRandom(w.stoneSeed)
  const plants = emptyMesh()
  const floor = groundHeight(fold) + fold.deck.top
  for (const [i, mark] of w.ledges.entries()) {
    brokenFace(batch, mark, i)
    // Keep the roots on a real top triangle rather than a guessed height.
    const edge = w.rings[w.rings.length - 1]
    const rim = course(mark, edge[0], edge[1], i)
    const [a, b] = rim
    if (i % across || i === 0) continue
    const at: Vec3 = [(a[0] + b[0]) * half, (a[1] + b[1]) * half + w.heel, (a[2] + b[2]) * half]
    tuck(plants, at, w.growth, random)
  }
  for (const [x, z] of w.clumps) {
    const y = groundHeight({ x: x + fold.x, z: z + fold.z }) - floor
    tuck(plants, [x, y + w.heel, z], w.growth + random() * w.stride, random)
  }
  batch.mesh(m, 'Ledges above the glade', createSurfaceMaterial(m.scene, 'stone', w.slab, w.weather), part)
  const leaves = recoveryMesh(m, plants, true)
  leaves.parent = part
}
