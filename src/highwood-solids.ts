import { graniteOutcropShape } from './assets/geometry/granite-outcrops.ts'
import type { TreeTemplateOptions } from './assets/trees/tree-catalog.ts'
import { treeCollision } from './assets/trees/tree-collision.ts'
import { groundHeight } from './terrain.ts'
import type { Point } from './world.ts'
import { highwoodGraniteRocks } from './highwood-outcrops.ts'
import { rockBlockLean } from './granite-blocks.ts'
import { standingPlants } from './highwood-standing.ts'
import { onRoadsChange } from './roads.ts'
import { logRise, plantTemplateOptions } from './worlds/starter/highwood-planting.ts'

// Highwood's solid trunks, snags, fallen logs and granite rocks for walking, indexed by a grid
// so each step checks only the few nearby, not every tree in the forest. Soft
// plants (shrubs, saplings' leaves, bracken) are left out: you walk through them.
// The canopy trees are indexed the same way for wind shelter and crown rustle.
// The understory layer is soft by design, even a young willow grown as a tree.

interface Trunk { kind: 'upright', x: number, z: number, radius: number, top: number }
interface Log { kind: 'lying', x: number, z: number, dx: number, dz: number, length: number, radius: number, top: number, rise: number }
// A granite block: a rectangle `halfLength` by `halfWidth` along (dx, dz), its corners
// rounded by `radius`, so walkers meet its worn corners rather than square ones. Its top leans
// by `tiltU` per metre along it and `tiltV` across, as the drawn block does.
interface Block { kind: 'block', x: number, z: number, dx: number, dz: number, halfLength: number, halfWidth: number, radius: number, top: number, tiltU: number, tiltV: number }
type Solid = Trunk | Log | Block

const cellM = 4
const half = 0.5
// Crowns for sound: pines hush, broadleaves flutter.
interface Crown { x: number, z: number, height: number, leafy: boolean, foot: number, radius: number }
const needleSpecies = new Set(['scots-pine', 'pine-sapling', 'pine-snag'])
const key = (i: number, j: number) => `${i},${j}`

function file(cells: Map<string, Solid[]>, solid: Solid, reach: number) {
  const [x0, z0, x1, z1] = solid.kind !== 'lying'
    ? [solid.x - reach, solid.z - reach, solid.x + reach, solid.z + reach]
    : [Math.min(solid.x, solid.x + solid.dx * solid.length) - reach, Math.min(solid.z, solid.z + solid.dz * solid.length) - reach, Math.max(solid.x, solid.x + solid.dx * solid.length) + reach, Math.max(solid.z, solid.z + solid.dz * solid.length) + reach]
  for (let i = Math.floor(x0 / cellM); i <= Math.floor(x1 / cellM); i++) {
    for (let j = Math.floor(z0 / cellM); j <= Math.floor(z1 / cellM); j++) {
      const list = cells.get(key(i, j)) ?? []
      list.push(solid)
      cells.set(key(i, j), list)
    }
  }
}

// The grids, filed on first use from the standing plants and the granite rocks, and again after
// the roads change.
let grids: { cells: Map<string, Solid[]>, crowns: Map<string, Crown[]> } | undefined
function fileSolids() {
  const cells = new Map<string, Solid[]>()
  const crowns = new Map<string, Crown[]>()
  for (const plant of standingPlants()) {
    if (plant.layer === 'understory') continue
    const collision = treeCollision(plantTemplateOptions(plant, 'near') as TreeTemplateOptions)
    if (!collision.solid) continue
    const ground = groundHeight(plant)
    const radius = collision.radius * plant.scale
    if (plant.layer === 'canopy' && collision.shape === 'upright') {
      const list = crowns.get(key(Math.floor(plant.x / cellM), Math.floor(plant.z / cellM))) ?? []
      list.push({ x: plant.x, z: plant.z, height: collision.height * plant.scale, leafy: !needleSpecies.has(plant.species), foot: ground, radius })
      crowns.set(key(Math.floor(plant.x / cellM), Math.floor(plant.z / cellM)), list)
    }
    if (collision.shape === 'upright') file(cells, { kind: 'upright', x: plant.x, z: plant.z, radius, top: ground + collision.height * plant.scale }, radius)
    else {
      // A lying log runs along the template's +x, turned by the plant's heading.
      const dx = Math.cos(plant.heading), dz = -Math.sin(plant.heading)
      const length = collision.length * plant.scale
      // The log follows the ground from its root to its far end, so its top rises along it.
      file(cells, { kind: 'lying', x: plant.x, z: plant.z, dx, dz, length, radius, top: ground + (collision.axisHeight + collision.radius) * plant.scale, rise: logRise(plant, length) }, radius)
    }
  }

  // Granite outcrops and clitter: each block is a rounded rectangle on its footprint, its top
  // leaning as the drawn block's does, so a stack steps up block by block and the drawn rock,
  // which stays inside it, is solid everywhere.
  for (const rock of highwoodGraniteRocks()) {
    for (const [index, slab] of rock.slabs.entries()) {
      const halfLength = slab.length * half, halfWidth = slab.width * half
      const radius = Math.min(halfLength, halfWidth) * graniteOutcropShape.solidCornerShare
      const block: Block = { kind: 'block', x: rock.x + slab.dx, z: rock.z + slab.dz, dx: Math.cos(slab.heading), dz: Math.sin(slab.heading), halfLength, halfWidth, radius, top: rock.ground + slab.base + slab.height, ...rockBlockLean(rock, index) }
      file(cells, block, Math.hypot(halfLength, halfWidth))
    }
  }
  return { cells, crowns }
}
const solidGrids = () => grids ??= fileSolids()
onRoadsChange(() => {
  grids = undefined
})

// Distance from a point to a solid, and the solid's top there.
function contact(solid: Solid, point: Point) {
  if (solid.kind === 'upright') return { reach: Math.hypot(point.x - solid.x, point.z - solid.z), top: solid.top }
  if (solid.kind === 'block') {
    // Distance to the rectangle shrunk by the corner radius; the radius is added back by the caller.
    const ox = point.x - solid.x, oz = point.z - solid.z
    const u = ox * solid.dx + oz * solid.dz, v = oz * solid.dx - ox * solid.dz
    const along = Math.abs(u) - (solid.halfLength - solid.radius)
    const across = Math.abs(v) - (solid.halfWidth - solid.radius)
    // The top's height at the nearest point of the footprint.
    const onU = Math.max(-solid.halfLength, Math.min(solid.halfLength, u)), onV = Math.max(-solid.halfWidth, Math.min(solid.halfWidth, v))
    return { reach: Math.hypot(Math.max(0, along), Math.max(0, across)), top: solid.top + onU * solid.tiltU + onV * solid.tiltV }
  }
  const along = Math.max(0, Math.min(solid.length, (point.x - solid.x) * solid.dx + (point.z - solid.z) * solid.dz))
  return { reach: Math.hypot(point.x - solid.x - solid.dx * along, point.z - solid.z - solid.dz * along), top: solid.top + solid.rise * along }
}

// The highest Highwood solid under a walker of the given padding, or -Infinity.
export function highwoodSolidTop(point: Point, padding: number) {
  let top = -Infinity
  const { cells } = solidGrids()
  const i = Math.floor(point.x / cellM), j = Math.floor(point.z / cellM)
  const reach = Math.ceil(padding / cellM)
  for (let di = -reach; di <= reach; di++) {
    for (let dj = -reach; dj <= reach; dj++) {
      for (const solid of cells.get(key(i + di, j + dj)) ?? []) {
        const { reach, top: here } = contact(solid, point)
        if (reach < solid.radius + padding) top = Math.max(top, here)
      }
    }
  }
  return top
}

// Highwood's canopy trees within `reach` metres of a point, from the grid cells around it.
export function highwoodCrownsWithin(point: Point, reach: number) {
  const found: Crown[] = []
  const { crowns } = solidGrids()
  const i = Math.floor(point.x / cellM), j = Math.floor(point.z / cellM), span = Math.ceil(reach / cellM)
  for (let di = -span; di <= span; di++) {
    for (let dj = -span; dj <= span; dj++) {
      for (const crown of crowns.get(key(i + di, j + dj)) ?? []) if (Math.hypot(crown.x - point.x, crown.z - point.z) < reach) found.push(crown)
    }
  }
  return found
}

// A point along the tilted collision axis for nearby wildlife reactions.
// Close-up attachments use the actual curved bark and its planting matrix.
export function logPoint(plant: import('./worlds/starter/highwood-planting.ts').Planting, t: number) {
  const shape = treeCollision(plantTemplateOptions(plant, 'near') as TreeTemplateOptions)
  if (shape.shape !== 'lying') return { x: plant.x, z: plant.z }
  const length = shape.length * plant.scale
  const along = length * t * Math.cos(Math.atan(logRise(plant, length)))
  return { x: plant.x + Math.cos(plant.heading) * along, z: plant.z - Math.sin(plant.heading) * along }
}
