import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { laneMarkingModel } from './geometry/route-profiles'
import { cuttingBeds, gardens as g } from './geometry/seabrook-gardens'
import { greenModel } from './geometry/green-life'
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
    bank.face(side < 0 ? [origin, rim, tip, ridge] : [origin, ridge, tip, rim], dye)
  }
}

function bed(bank: Batch, [east, north, length, turns, kind]: typeof cuttingBeds[number], random: () => number) {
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
  const petals = m.paint('#fffefe')
  petals.backFaceCulling = false
  bank.mesh(m, 'Ferry Green cottage gardens', petals)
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
