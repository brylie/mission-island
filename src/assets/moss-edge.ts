import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { batchJoint } from '../animals/joint-batch'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { waterLead as w, mossBank } from './geometry/moss-bank'
import { makeBank } from './mill-carpet'
import { assembly } from './garden-room'
import { shoreStone } from './shore-stone'
import { groundHeight } from '../terrain'
import { distance } from '../world'
import { millNook } from '../mill-nook'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { bedAge, mossGrowth, type Rill } from '../moss-rill'
import { smoothstep } from '../math/smoothstep'

const { carpet: mat, hollow: h } = w
const half = 0.5
const turn = Math.PI + Math.PI
const verdant = 2
const folds = 6
const rim = 14
const radius = 0.073
const collar = 0.22
const embed = 0.038
const sill = 0.026
const filament = 0.003
const lichen = 0.008
const budding = 0.84
const force = 0.09
const small = 0.16
const scatter = 0.72
const shallow = 0.015
const lean = 0.61
const minHeight = 0.1
const matrixStride = 16
const lift = 5

export function pineHollow(m: MeshFactory, island: TransformNode) {
  const seat = millNook()
  if (!seat) return
  const { mouth } = seat
  const rest = assembly(m, 'Old woodpecker hollow', (trunk) => {
    const ring = h.width * half
    const random = seededRandom(mat.seed)
    m.sphere(0, 0, -sill, radius + embed, h.height + embed, radius, m.paintSurface('wood', h.snag), trunk, false, rim)
    m.sphere(0, 0, filament, h.width, h.height, lichen, h.dark, trunk, false, rim)
    for (let i = 0; i < rim; i++) {
      const a = i / rim * turn
      const x = Math.sin(a) * (ring + lichen)
      const y = Math.cos(a) * h.height * half
      const width = h.lip * (1 + random())
      const gap = random() * lichen
      m.box(x, y, gap, width, filament + gap, lichen, i % folds ? h.snag : h.fresh, trunk, false).rotation.z = -a + random() * small
    }
    const ledge = h.step + h.lip
    m.cylinder(0, -h.up - h.lip * half, 0, h.lip, sill, ledge + ledge, folds, h.snag, trunk).rotation.x = Math.PI * half
    m.sphere(0, -h.up - h.lip * half, ledge, h.lip, h.lip, lichen, h.fresh, trunk, false, folds)
  })
  const lining = assembly(m, 'Moss strands', (tuft) => {
    for (let i = 0; i < folds; i++) {
      const a = i * turn / folds
      m.cylinder(Math.cos(a) * h.lip, -sill + lichen * Math.sin(a), lichen, filament, lichen, sill, folds, w.moss[i % w.moss.length], tuft, false).rotation.z = a
    }
  })
  rest.position.set(mouth.x, mouth.y, mouth.z)
  rest.rotation.y = mouth.heading
  rest.parent = island
  lining.parent = rest
  return (visible: boolean) => lining.setEnabled(visible)
}

function leafSpray(m: MeshFactory, patch: TransformNode, x: number, y: number, z: number, side: number) {
  for (let i = 0; i < mat.leaves; i++) {
    const a = i * turn / mat.leaves
    const length = mat.blade * (1 + force * Math.sin(a + x))
    const dx = Math.sin(a) * mat.petal, dz = Math.cos(a) * mat.petal
    m.sphere(x + dx, y + mat.petal, z + dz, mat.petal, length, shallow, w.moss[i % w.moss.length], patch, false, folds).rotation.set(lean, a, 0)
    m.sphere(x + dx, y + mat.blade, z + dz, mat.petal, filament, mat.petal + lichen, w.flower[side], patch, false, folds).rotation.set(-force, a, 0)
  }
  m.cylinder(x, y + mat.blade * half, z, filament, filament, mat.blade, folds, w.moss[0], patch, false)
  m.sphere(x, y + mat.blade, z, mat.petal, lichen, mat.petal, w.brass, patch, false, folds)
}

function mossBed(m: MeshFactory, island: TransformNode, index: number) {
  const bed = mossBank.runs[index].foot
  const landing = millNook()?.lots[index]
  const random = seededRandom(mat.seed + index)
  const patches = Array.from({ length: mat.tufts }, (_, i) => {
    const angle = random() * turn
    const ratio = Math.sqrt(random())
    const x = bed.x + Math.sin(angle) * mat.width * ratio
    const z = bed.z + Math.cos(angle) * mat.depth * ratio
    const y = groundHeight({ x, z })
    const rock = mat.radius * (scatter + random())
    return { x, y, z, rock, i, ratio, angle }
  })
  const stones = assembly(m, 'Water-polished ledge', (bank) => {
    for (const p of patches) {
      if (p.ratio < budding || (landing && distance(p, landing) < mat.radius)) continue
      shoreStone(m, p, p.rock, p.rock * scatter, p.rock, p.angle, m.paintSurface('stone', w.stones[p.i % w.stones.length]), bank, true)
    }
  })
  stones.parent = island
  const paint = makeBank(m, island, bed, landing)
  const roots = patches.filter((p) => p.ratio < scatter && (!landing || distance(p, landing) > collar)).slice(0, mat.flowers)
  const flowers = new TransformNode('Along the channel', m.scene)
  leafSpray(m, flowers, 0, 0, 0, index)
  batchJoint(m, flowers)
  const blooms = flowers.getChildMeshes().find((part) => part instanceof Mesh)
  const data = Float32Array.from(roots.flatMap(({ x, y, z, angle }) => {
    const c = Math.cos(angle), s = Math.sin(angle)
    return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, x, y + mat.min - lichen, z, 1]
  }))
  blooms?.thinInstanceSetBuffer('matrix', data, matrixStride, false)
  flowers.parent = island
  let last = -1
  return (rill: Rill, now: number) => {
    const growth = mossGrowth(bedAge(rill, index, now))
    paint(growth.green > small ? verdant : growth.wash > force ? 1 : 0)
    const open = smoothstep((growth.green - small) / budding)
    if (open === last) return
    last = open
    flowers.setEnabled(open > minHeight && roots.length > 0)
    for (let i = lift; i < data.length; i += matrixStride) data[i] = Math.max(open, minHeight)
    blooms?.thinInstanceBufferUpdated('matrix')
  }
}

export function beds(m: MeshFactory, island: TransformNode) {
  const patches = mossBank.runs.map((_, i) => mossBed(m, island, i))
  return (state: Rill, now: number) => {
    for (const show of patches) show(state, now)
  }
}
