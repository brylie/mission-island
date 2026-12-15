import { boughs, leafTiles } from '../geometry/boughs.ts'
import { addFrond, normalize, type MeshData, type Vec3 } from './tree-mesh.ts'
import { blendColor, shade, type FoliagePad } from './tree-kit.ts'
import { centered, mix, type Stream, type TreeSpecies } from './tree-catalog.ts'

const turn = Math.PI + Math.PI
const stripTriangles = 4
const half = 0.5
const { color, branch } = boughs
const variants = 3
const pairs = 2

function habit(species: TreeSpecies, needles: boolean) {
  switch (species) {
    case 'heather': return { shape: boughs.hedge, tile: leafTiles.heath, count: pairs }
    case 'juniper': return { shape: boughs.shrub, tile: leafTiles.heath, count: pairs }
    case 'willow':
    case 'birch':
    case 'birch-sapling': return { shape: species === 'willow' ? boughs.willow : boughs.birch, tile: leafTiles.pendant, count: pairs }
    default: return { shape: needles ? boughs.pine : boughs.birch, tile: needles ? leafTiles.needle : leafTiles.leaf, count: variants }
  }
}

const primary = 5

// Roll about the shoot itself so looking up doesn't collapse a whole
// bole of leaves onto one stretched sliver along a hanging branch.
function filigree(root: Vec3, tip: Vec3, width: number, roll: number) {
  const x = tip[0] - root[0], y = tip[1] - root[1], z = tip[2] - root[2]
  const bearing = Math.atan2(x, z)
  const [dx, dy, dz] = normalize([x, y, z])
  const p = Math.sin(bearing), q = Math.cos(bearing)
  const rollSin = Math.sin(roll), rollCos = Math.cos(roll)
  const length = Math.hypot(x, y, z)
  return {
    across: [q * rollCos - p * dy * rollSin, Math.hypot(dx, dz) * rollSin, -p * rollCos - q * dy * rollSin] as Vec3,
    width: Math.min(width, length * branch.fold),
  }
}

function pose(pad: FoliagePad, shrub: boolean, far: boolean, sample: number): Vec3 {
  const [x, , z] = pad.center
  if (shrub) return [x * half, 0, z * half]
  if (!far) return pad.sockets?.[sample % pad.sockets.length] ?? pad.root ?? pad.center
  return pad.center
}

// The first five sprays carry a denser branching pattern through the
// middle of each pad. At range they stand for the whole volume.
export function addSprays(mesh: MeshData, pads: FoliagePad[], remaining: number, random: Stream, needles: boolean, species: TreeSpecies, far: boolean, shrub = false) {
  const budget = far ? pairs : stripTriangles
  const limit = far ? branch.distant : shrub ? branch.shrub : branch.main
  const count = Math.min(limit, Math.floor(remaining / (budget * pads.length)))
  const { shape, tile, count: variants } = habit(species, needles)
  const { span, arc, lift, lean } = shape
  for (const pad of pads) {
    const { center: [x, y, z], radius: [rx, ry, rz], flatten, crest } = pad
    const phase = random() * turn
    const size = (rx + rz) * half
    for (let i = 0; i < count; i++) {
      const root = pose(pad, shrub, far, i)
      const core = i < primary || far
      const a = phase + i * branch.spin + centered(random, branch.jitter)
      const h = core ? branch.spokes[i] : centered(random, 1) * branch.spread
      const reach = (far ? branch.far : 1) * Math.sqrt(1 - h * h * lean) * (span + centered(random, branch.jitter))
      const rise = h * (h < 0 ? 1 - flatten : 1) + lift
      const roll = core ? branch.rolls[i] : centered(random, branch.roll)
      const end: Vec3 = [x + Math.sin(a) * rx * reach, y + ry * rise, z + Math.cos(a) * rz * reach]
      const extent = size * (core ? branch.volume : branch.width) * (1 + centered(random, branch.jitter))
      const { width, across } = filigree(root, end, extent, roll)
      const shoulder: Vec3 = [
        mix(root[0], end[0], branch.shoulder),
        mix(root[1], end[1], branch.shoulder) + arc * Math.min(ry, width),
        mix(root[2], end[2], branch.shoulder),
      ]
      const tint = crest ? blendColor(pad.color, crest.color, Math.max(0, rise)) : pad.color
      const light = color.sun + h * color.lift
      const image = core ? (crest ? leafTiles.bloom : needles ? leafTiles.pine : leafTiles.crown) : tile + Math.floor(random() * variants)
      const stem = { point: root, width }
      const tip = { point: end, width }
      const spine = far ? [stem, tip] : [stem, { point: shoulder, width }, tip]
      addFrond(mesh, spine, across, (t) => shade(tint, mix(color.shadow, light, t)), image)
    }
  }
}
