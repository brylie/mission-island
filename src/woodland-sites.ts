import { treeFaces } from './bark-contact.ts'
import type { TreeTemplateOptions } from './assets/trees/tree-catalog.ts'
import { generateTreeGeometry } from './assets/trees/tree-geometry.ts'
import type { SpinePoint } from './assets/trees/tree-mesh.ts'
import { standingPlants } from './highwood-standing.ts'
import { plantSeat } from './plant-seat.ts'
import { groundHeight } from './terrain.ts'
import { seededRandom } from './seeded-random.ts'
import { distance, offset, type Point } from './world.ts'
import { dominantHabitat, habitatFromGround, highwoodGroundAt } from './worlds/starter/highwood-habitat.ts'
import { onHighwood } from './worlds/starter/highwood-habitat-source.ts'
import { plantTemplateOptions, type Planting } from './worlds/starter/highwood-planting.ts'
import { listeningPlaces, woodland } from './worlds/starter/layout/wildlife.ts'

const { ground: g, bark } = woodland
const half = 0.5
export interface ListeningPlace extends Point { id: string, seed: number, deer: boolean }
export interface FlightPoint extends Point { y: number }
export interface Seat extends FlightPoint { radius: number }
export interface BirdTree { plant: Planting, stem: Seat[], line: Seat[], perch: Seat, heading: number }

export function weighWood(point: Point) {
  const ground = highwoodGroundAt(point)
  const weights = habitatFromGround(ground)
  const wood = weights.birch + weights.pinewood + weights.edge
  const suitable = onHighwood(point) && ground.rock < g.rockLimit && ground.slope < g.maxSlope
  const score = suitable ? wood * (1 - ground.rock) * (1 - ground.exposure * half) * (1 - ground.wetness * half) : 0
  return { score, habitat: dominantHabitat(weights), slope: ground.slope, wetness: ground.wetness, wood }
}

// Reproducible scattered survey points. Keep the same roll per position as
// authors adjust density. The site seed, independent of order, drives the cast.
export function listeningSites(seed: number = g.seed, density: number = g.density): ListeningPlace[] {
  const sites: ListeningPlace[] = [...listeningPlaces]
  const random = seededRandom(seed)
  for (let x = g.west; x < g.east; x += g.step) {
    for (let z = g.south; z < g.north; z += g.step) {
      const centre = { x: x + random() * g.scatter, z: z + random() * g.scatter }
      const roll = random(), deer = random(), siteSeed = Math.floor(random() * g.seed)
      if (sites.some((p) => distance(p, centre) < g.margin)) continue
      const { score } = weighWood(centre)
      if (roll < score * density) sites.push({ ...centre, id: 'wild-' + x + '-' + z, seed: siteSeed, deer: deer < score })
    }
  }
  return sites
}

export function treeSeat(plant: Planting, centre: Point): BirdTree | undefined {
  const geometry = generateTreeGeometry(plantTemplateOptions(plant, 'near') as TreeTemplateOptions)
  if (!geometry.anchors) return
  const { y } = plantSeat(plant)
  function transform({ point: [x, up, z], radius }: SpinePoint): Seat {
    return { ...offset(plant, x * plant.scale, z * plant.scale), y: y + up * plant.scale, radius: radius * plant.scale }
  }
  const stem = geometry.anchors.trunk.map(transform)
  // Stand on the upper surface of a substantial lower limb facing
  // the opening. Prefer limbs that extend toward the viewer.
  const heading = Math.atan2(centre.x - plant.x, centre.z - plant.z)
  const limbs = geometry.anchors.limbs.flatMap((line) => line.slice(1).map(transform))
    .filter((p) => p.y > y + bark.perchMin && p.radius > bark.branchWidth && distance(p, plant) > bark.tip)
  const cost = (p: Seat) => (p.y - y) * half + distance(p, centre) - distance(p, plant) * half
  const best = limbs[0]?.y < y + bark.openBelow ? limbs[0] : limbs.sort((a, b) => cost(a) - cost(b))[0]
  if (!best || !stem.length) return
  const face = treeFaces(geometry.bark, plant, y, heading)
  const line = climbingLine(plant, heading, stem, face)
  if (line.length <= 1) return
  return { plant, stem, line, heading, perch: { ...best, y: best.y + face(best, true) } }
}

export function birdTrees(point: Point) {
  const trees: BirdTree[] = []
  const candidates = standingPlants().filter((p) => p.layer === 'canopy' && p.age !== 'young' && distance(p, point) < g.canopyRange)
  for (const plant of candidates.sort((a, b) => distance(a, point) - distance(b, point))) {
    if (trees.some((t) => distance(t.plant, plant) < g.minSpacing)) continue
    const tree = treeSeat(plant, point)
    if (tree) trees.push(tree)
    if (trees.length === g.maxTrees) break
  }
  return trees
}

function section(stem: Seat[], y: number) {
  const index = Math.max(1, stem.findIndex((p) => p.y >= y))
  const a = stem[index - 1], b = stem[index]
  const t = (y - a.y) / (b.y - a.y)
  const mix = (start: number, end: number) => start + (end - start) * t
  return { x: mix(a.x, b.x), z: mix(a.z, b.z), y, radius: mix(a.radius, b.radius) }
}

// Cache only a narrow vertical strip of contact points. The mesh used
// to align the claws can be collected once the tree has been surveyed.
const margin = woodland.birds.jump
const detail = 6
function climbingLine(plant: Planting, heading: number, stem: Seat[], face: ReturnType<typeof treeFaces>) {
  const base = groundHeight(plant) + bark.base - margin
  const height = Math.min(stem[stem.length - 1].y - base, bark.climb + margin + margin)
  const count = Math.floor(height * detail / woodland.birds.jump)
  return Array.from({ length: count + 1 }, (_, i) => {
    const point = section(stem, base + i * woodland.birds.jump / detail)
    const radius = face(point)
    return { ...offset({ ...point, heading }, 0, radius), y: point.y, radius }
  })
}

const brace = 0.103

export function grip(tree: BirdTree, height: number) {
  const { line, heading } = tree
  const y = Math.min(groundHeight(tree.plant) + height, line[line.length - 1].y)
  const here = section(line, y), low = section(line, y - brace), high = section(line, y + brace)
  const forward = (low.x - high.x) * Math.sin(heading) + (low.z - high.z) * Math.cos(heading)
  return { x: here.x, y, z: here.z, heading: heading + Math.PI, lean: Math.atan2(forward, brace + brace) }
}
