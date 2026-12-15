import { shoreMeadow } from './geometry/sailmakers-walk'
import { cottageWalk } from './geometry/cottage-threshold'
import { windowGarden as garden } from './geometry/rooms'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { laneMarkingModel } from './geometry/route-profiles'
import { cuttingBeds, gardens as g } from './geometry/seabrook-gardens'
import { windRose } from './geometry/wind-rose'
import { roseInlay } from './wind-rose'
import { greenModel } from './geometry/green-life'
import { quay } from './geometry/quay'
import { facetBatch, type Corner } from './stone-facets'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import { quarterTurnRadians } from '../math/angles'
import { groundHeight } from '../terrain'

const sides = [-1, 1]
const half = 0.5
const { blossom: b, verge, path, crossing, post } = g
const { finishes } = greenModel
type Batch = ReturnType<typeof facetBatch>

function rgb(dye: string): Corner {
  const { r, g, b } = Color3.FromHexString(dye)
  return [r, g, b]
}

const foliage = g.greens.map(rgb)
const flowers = g.blooms.map((tones) => tones.map(rgb))

function spray(bank: Batch, origin: Corner, angle: number, reach: number, rise: number, width: number, dye: Corner) {
  const [x, y, z] = origin
  const dx = Math.cos(angle), dz = Math.sin(angle)
  const tip: Corner = [x + dx * reach, y + rise, z + dz * reach]
  const ridge: Corner = [x + dx * reach * half, y + rise * half + width, z + dz * reach * half]
  for (const side of sides) {
    const rim: Corner = [ridge[0] + side * width * dz, ridge[1] - width, ridge[2] - side * width * dx]
    bank.face(side > 0 ? [origin, rim, tip, ridge] : [origin, ridge, tip, rim], dye)
  }
}

function bed(bank: Batch, [east, north, length, turns, kind]: typeof quay.bank.clumps[number] | typeof cuttingBeds[number] | typeof cottageWalk.beds[number] | typeof shoreMeadow.flowers[number] | typeof windRose.bulbs[number], random: () => number) {
  const heading = turns * quarterTurnRadians
  const count = Math.ceil(verge.counts * length)
  for (let i = 0; i < count; i++) {
    const along = random() * length, across = (random() - half) * verge.spread
    const x = east + Math.cos(heading) * along + Math.sin(heading) * across
    const z = north - Math.sin(heading) * along + Math.cos(heading) * across
    const y = groundHeight({ x, z })
    const angle = random() * Math.PI
    const scale = random() + half
    const green = foliage[i % foliage.length]
    for (let j = 0; j < b.spike; j++) {
      spray(bank, [x, y, z], angle + j * g.branchAngle, verge.reach * scale, verge.height * scale, b.taper, foliage[(i + j) % foliage.length])
    }
    const height = y + b.height + random() * b.span * (kind ? 1 : half)
    const head: Corner = [x, height, z]
    spray(bank, [x, y, z], angle, 0, height - y, b.stem * half, green)
    const dye = flowers[kind][i % sides.length]
    for (let j = 0; j < b.petals; j++) {
      spray(bank, head, angle + j * quarterTurnRadians, b.petal, b.centre, b.taper, dye)
      if (kind === 1) spray(bank, [x, height - j * b.taper, z], angle + j * b.turn, b.petal, b.taper, b.stem, dye)
    }
  }
}

function border(m: MeshFactory, [x, z, length, turns, kind]: typeof cuttingBeds[number]) {
  const root = new TransformNode('Cutting garden', m.scene)
  const dye = kind % sides.length ? finishes.cream : finishes.spruce
  root.position.set(x, groundHeight({ x, z }), z)
  root.rotation.y = turns * quarterTurnRadians
  const spans = Math.ceil(length / post.spacing)
  for (let j = 0; j <= spans; j++) {
    const at = length * j / spans
    m.box(at, post.height * half, post.offset, post.width, post.height, post.width, dye, root)
    m.box(at, post.height, post.offset, post.width, post.width, post.width, dye, root).rotation.z = quarterTurnRadians * half
  }
  for (const y of post.rises) m.box(length * half, y, post.offset, length, post.rail, post.rail, dye, root)
  m.batchModel(root)
}

export function villageGardens(m: MeshFactory) {
  const bank = facetBatch()
  const random = seededRandom(g.seed)
  for (const site of cuttingBeds) {
    bed(bank, site, random)
    border(m, site)
  }
  roseInlay(m)
  const greenRandom = seededRandom(windRose.seed)
  for (const site of windRose.bulbs) bed(bank, site, greenRandom)
  const beachRandom = seededRandom(quay.bank.seed)
  for (const site of quay.bank.clumps) bed(bank, site, beachRandom)
  const shoreRandom = seededRandom(shoreMeadow.seed)
  for (const site of shoreMeadow.flowers) bed(bank, site, shoreRandom)
  const cottageRandom = seededRandom(cottageWalk.wear.seed)
  for (const site of cottageWalk.beds) bed(bank, site, cottageRandom)
  bank.mesh(m, 'Ferry Green cottage gardens', petalPaint(m))
  for (const [x, z, heading] of g.approaches) {
    for (let i = 0; i < path.count; i++) {
      const along = path.step * i
      const slab = m.box(x + heading * along, 0, z + (1 - heading) * along, path.width, path.y, path.depth, finishes.cream)
      slab.rotation.y = heading * quarterTurnRadians + (random() - half) * path.tilt
    }
  }
  for (const [x, z, heading] of g.crossings) {
    for (let i = 0; i < crossing.count; i++) {
      const along = (i + half - crossing.count * half) * crossing.step
      m.box(x + heading * along, laneMarkingModel.y, z + (1 - heading) * along, crossing.width, crossing.y, crossing.depth, crossing.paint, undefined, false).rotation.y = heading * quarterTurnRadians
    }
  }
}

// Short bouquets at the window, with a second layer overhanging the box.
// The same folded vein and two-sided pigment as the cutting beds on the lane.
export function windowFlowers(m: MeshFactory, root: TransformNode, x: number, y: number, z: number, width: number, kind: keyof typeof garden.heads) {
  const bank = facetBatch()
  const random = seededRandom(Math.round(x * garden.stems) + garden.stems)
  const blooms = garden.heads[kind].map(rgb)
  const leaves = garden.leaves.map(rgb)
  const hearts = rgb(garden.heart)
  const step = (Math.PI + Math.PI) / garden.petals
  for (let i = 0; i < garden.stems; i++) {
    const x0 = x + ((i + half) / garden.stems - half) * (width - garden.spread)
    const z0 = z + (random() - half) * garden.spread
    const base: Corner = [x0, y, z0]
    const angle = garden.turn * i
    const green = leaves[i % leaves.length]
    for (let j = 0; j < garden.cluster; j++) {
      const height = garden.spike + garden.sprout * random()
      spray(bank, base, angle + j * garden.turn, (half + random()) * garden.reach, height, garden.blade, leaves[j % leaves.length])
    }
    if (i % garden.trail === 1) {
      const branch: Corner = [x0, y + garden.spike * half, z - garden.tendril]
      spray(bank, base, -quarterTurnRadians, z0 - branch[2], garden.spike * half, garden.bract, green)
      for (let j = 0; j < garden.trail; j++) {
        const facing = -quarterTurnRadians + j * garden.turn
        spray(bank, branch, facing, garden.reach, -garden.tendril * (random() + half), garden.blade, leaves[j % leaves.length])
      }
    }
    if (random() > garden.bloom) continue
    const height = garden.sprout + random() * garden.spike
    const peak: Corner = [x0, y + height, z0]
    spray(bank, base, angle, 0, height, garden.bract, green)
    for (let j = 0; j < garden.petals; j++) {
      const turn = angle + step * j
      spray(bank, peak, turn, garden.flower, garden.tilt * (1 + Math.sin(turn)), garden.bract, blooms[i % blooms.length])
      spray(bank, peak, turn, garden.bract, garden.bract, garden.bract * half, hearts)
    }
  }
  bank.mesh(m, 'Trailing flowers', petalPaint(m), root)
}

function petalPaint(m: MeshFactory) {
  const petals = m.paint('#fffefe')
  petals.backFaceCulling = false
  return petals
}
