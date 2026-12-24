import { walkClearing } from '../curiosity-sites.ts'
import { yard } from './geometry/yard.ts'
import { shoreMeadow } from './geometry/sailmakers-walk.ts'
import { onRose } from '../green-crossing.ts'
import { clinicRamp, schoolPaving } from '../school-paving.ts'
import { pastureCell } from '../simulation/turf.ts'
import { juniperCenter } from '../juniper-habitat.ts'
import { farmClearings, juniperClearing, stockField } from '../worlds/starter/layout/sites.ts'
import { mossBank } from './geometry/moss-bank.ts'
import { millVerge } from '../mill-path.ts'
import { millDoor } from '../mill-hall.ts'
import { mill } from './geometry/old-mill.ts'
import { farmPlots, plotSize } from '../farm.ts'
import { onTrack } from '../goldfinch.ts'
import { workSurface } from '../penny-post.ts'
import { roadKinds } from './geometry/road-kinds.ts'
import { grounds } from './geometry/recreation.ts'
import { millFloor, onCircle, waterAt } from '../lantern-water.ts'
import { loftDeck } from '../boat-loft.ts'
import { westWear } from '../west-track.ts'
import { underFold } from '../sky-fold.ts'
import { greenFootprints, patios } from '../garden-sites.ts'
import { nearGradedRoad, roadClearance, roadFormation } from '../roads.ts'
import { distanceToRoute, footpaths, roads, walkways } from '../routes.ts'
import { clamp, valueNoise } from '../math/noise.ts'
import { seededRandom } from '../seeded-random.ts'
import { coastRadius, coastalSurface, groundHeight, waterLevel } from '../terrain.ts'
import { buildings, ferryTerminal, type Point } from '../world.ts'
import { onBeachTowel } from '../worlds/starter/sites.ts'
import { inFerryYard, rampDeck } from '../worlds/starter/ferry-terminal.ts'
import { vergeCover } from '../verge-cover.ts'
import { fringe } from './geometry/old-fields.ts'
import { cottageWalk } from './geometry/cottage-threshold.ts'
import { groundLayer as g } from './geometry/ground-layer.ts'
import { blendColor, shade } from './trees/tree-kit.ts'
import type { Rgb } from './trees/tree-mesh.ts'

const half = 0.5
const beachEdge = 0.91
const washLine = 0.24
const bankRise = 0.57
const pitches = Object.values(grounds)
const beds = farmPlots.map((p) => ({ ...p, w: plotSize, d: plotSize }))
const keepOff = [loftDeck, ...buildings, ...beds, ...farmClearings, ...greenFootprints]
// The southern paths are fixed. Index the whole width of each segment,
// including its end caps, once. Graded road drafts are still queried live.
const cell = (length: number) => Math.floor(length / g.span)
const routeCells = new Map<number, { edge: Point[], margin: number }[]>()
function indexPath(path: readonly Point[], margin: number) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i]
    const section = { edge: [a, b], margin }
    for (let x = cell(Math.min(a.x, b.x) - margin); x <= cell(Math.max(a.x, b.x) + margin); x++) {
      for (let z = cell(Math.min(a.z, b.z) - margin); z <= cell(Math.max(a.z, b.z) + margin); z++) {
        const key = x * g.offset + z
        const local = routeCells.get(key)
        if (local) local.push(section)
        else routeCells.set(key, [section])
      }
    }
  }
}

const paved = roadKinds.paved
for (const path of roads) indexPath(path, paved.width * half + paved.shoulderWidth + g.gutter)
for (const path of [...footpaths, ...walkways]) indexPath(path.points, path.width * half + g.clearance)

const { paving, wear } = cottageWalk
const lane = (paving.kerb + paving.back) * half
indexPath([{ x: paving.west, z: lane }, { x: paving.east, z: lane }], (paving.back - paving.kerb) * half + wear.width + g.gutter)
indexPath(wear.points.map(([x, z]) => ({ x, z })), wear.width + g.gutter)
const { colour: c, slope: s } = g

const garden = mossBank.runs
const apron = 0.74
const nearSpring = 6
const shortBank = 0.43
function bankHeight(p: Point) {
  const lip = garden[0].foot
  const dx = p.x - lip.x, dz = p.z - lip.z
  if (dx <= 0 || dx >= nearSpring || Math.abs(dz) > nearSpring) return 1
  const radius = Math.hypot(dx, dz)
  return Math.max(clamp((radius - apron - apron) / apron), shortBank * shortBank)
}
function belowSpring(p: Point) {
  const x = p.x - mossBank.head.x
  const z = p.z - mossBank.head.z
  if (x < -apron || x > nearSpring || Math.abs(z) > nearSpring) return false
  if (Math.hypot(p.x - mossBank.crank.x, p.z - mossBank.crank.z) < apron) return true
  const low = garden[1].foot
  const high = garden[0].foot
  return p.x <= high.x + apron && p.z >= low.z - apron && p.z <= mossBank.head.z + apron
}

function mown(p: Point) {
  const { west, south, columns, rows, unit } = yard
  for (const plot of patios) {
    if (p.z >= plot.south - g.gap && p.z <= plot.south + plot.rows * plot.unit + g.gap
      && p.x >= plot.west - g.gap && p.x <= plot.west + plot.columns * plot.unit + g.gap) return true
  }
  return p.x > west - unit && p.x < west + columns * unit + unit && p.z > south - unit && p.z < south + rows * unit + unit
}

function civicPaving(p: Point) {
  return mown(p) || onRose(p) || schoolPaving(p) || clinicRamp(p) > 0
}

function onRoadMargin(p: Point, formation?: number) {
  if (formation !== undefined) return formation <= g.gutter
  return nearGradedRoad(p) && roadClearance(p) < g.clearance
}

export function canGrow(p: Point, formation?: number) {
  if (walkClearing(p) || civicPaving(p) || belowSpring(p)) return false
  if (onRoadMargin(p, formation)) return false
  if (p.z < ferryTerminal.z && p.z > rampDeck.far && Math.abs(p.x - ferryTerminal.x) < ferryTerminal.width * half + g.gap) return false
  if (Math.abs(p.x - millDoor.x) < mill.deck.w * half + g.gap && Math.abs(p.z - millDoor.z) < mill.deck.d + g.gap) return false
  if (!millVerge(p) || millFloor(p) || onCircle(p, g.gutter) || workSurface(p) || onTrack(p)) return false
  if (pitches.some((b) => Math.abs(b.x - p.x) < b.w * half + g.clearance && Math.abs(b.z - p.z) < b.d * half + g.clearance)) return false
  if (p.z > stockField.north || p.x < -g.rural) return !underFold(p)
  const edges = routeCells.get(cell(p.x) * g.offset + cell(p.z))
  return !edges?.some(({ edge, margin }) => distanceToRoute(p, edge) <= margin)
    && (formation ?? roadFormation(p)) > g.gutter
    && !inFerryYard(p, g.gap) && !onBeachTowel(p)
    && !keepOff.some((b) => Math.abs(b.x - p.x) < b.w * half + g.gap && Math.abs(b.z - p.z) < b.d * half + g.gap)
}

// The terrain already has a signed formation distance at each vertex.
// Reuse it for the turf mask without asking the road grader for clearance.
export function turfCover(p: Point, height: number, formation: number) {
  if (height <= waterAt(p) || !canGrow(p, formation)) return 0
  return westWear(p, half) * millVerge(p)
}

function seaGrass({ x, z }: Point) {
  const bed = shoreMeadow.meadow
  const dx = (x - bed.x) / bed.east, dz = (z - bed.z) / bed.north
  if (Math.abs(dx) >= 1 || Math.abs(dz) >= 1) return 0
  return clamp((1 - Math.hypot(dx, dz)) * bed.fade)
}

const blot = (x: number, z: number, size: number, seed: number) => valueNoise(x / size, z / size, 1, seed, 1, false)
// The dairy and vegetable beds sit on a tended field. Feather its
// shorter turf into the tall Highwood grass at the fence and headland.
function headland(x: number, z: number) {
  const { west, east, north, south, feather } = g.farm
  return clamp(Math.max(west - x, x - east, south - z, z - north) / feather)
}

export function groundCommunity(at: Point, y: number, grade: number, clearance: number) {
  const { x, z } = at
  const { litter, moss, bracken, heath, field, under } = vergeCover(at)
  const { sand, rock } = coastalSurface(at, y)
  const hill = z > g.rural || x < -g.rural
  const wild = hill || (z > g.rural * half && x < 0)
  const wide = blot(x, z, g.broad, g.theme)
  const patch = blot(x, z, g.tight, g.clump)
  const friends = blot(x, z, g.motif, g.shelter)
  const fringeHeight = headland(x, z)
  const wet = hill && clearance < g.upland && fringeHeight === 1
  const bare = clamp((grade - s.rock) / (s.cliff - s.rock) + rock)
  const richness = clamp(g.gapLight * wide + g.scattered * patch + (patch - half) * g.lean + bracken * g.thicket + moss * g.scattered + g.freckle)
  // Thin the tall rushes at the sea's wash. Leave the freshwater
  // pond, raised creek banks and their cover untouched.
  const wash = y < waterLevel + washLine + bankRise && coastRadius(at) >= beachEdge ? clamp((y - waterLevel - washLine) / bankRise) : 1
  const verge = millVerge(at) * westWear(at, patch) * wash
  // Keep the grazing lawn low enough to see ears above it. The taller
  // simulation plants and ferns still give real cover. Feather the margins.
  const gap = Math.hypot(x - juniperCenter.x, z - juniperCenter.z)
  const clearing = juniperClearing.sightline.centreRadius
  const rim = clamp((gap - clearing) / (juniperClearing.radius - clearing))
  const swathe = seaGrass(at)
  const { meadow } = fringe
  const shoulder = clamp(field + under * meadow.aisle) * clamp(friends + patch - meadow.gully)
  const abundance = (g.grazed.spacing + (1 - g.grazed.spacing) * rim) * verge * clamp(shoulder * meadow.density + richness + swathe * shoreMeadow.meadow.density + g.tuft - sand - bare * g.lean)
  const canopy = (g.grazed.stub + (1 - g.grazed.stub) * rim) * verge * (wild ? g.root.meadow : g.root.short + shoulder * meadow.raise + swathe * shoreMeadow.meadow.height) * (wet ? g.root.wet : 1) * (1 - g.root.cut * litter - s.shrink * heath) * (1 - bare * g.open)
  const growth = canopy * (g.farm.cut + (1 - g.farm.cut) * fringeHeight)
  const glow = g.thicket + g.contrast * patch + g.freckle * wide
  const floor = blendColor(c.fern, c.moss, wide)
  const bright = blendColor(c.green, c.gold, clamp((friends - g.scattered) / g.open))
  const dim = blendColor(floor, c.dusk, litter)
  const tone = wet ? c.rush : blendColor(blendColor(bright, dim, clamp(bracken + litter + moss)), c.heath, heath)
  return { x, z, y, grade, wet, litter, heath, moss, bracken, bare, wild, abundance, richness, friends, growth, glow, tone }
}
type Community = ReturnType<typeof groundCommunity>

export interface Plant extends Community { height: number, width: number, angle: number, hue: Rgb, dx: number, dz: number }

export function* plantRows(column: number, row: number, visit: (p: Plant, random: () => number) => void, scatterSeed: number = g.seed, low = false) {
  const across = low ? g.lightFan.across : g.across
  const x0 = column * g.span, z0 = row * g.span
  const steps = g.span / s.probe
  const heights = Array.from({ length: steps + 1 }, (_, i) => Array.from({ length: steps + 1 }, (_, j) => groundHeight({ x: x0 + i * s.probe, z: z0 + j * s.probe })))
  const seed = column * g.offset + row + scatterSeed
  const scatter = seededRandom(seed), random = seededRandom(seed + g.details), herbs = seededRandom(seed + g.stems)
  for (let i = 0; i < across; i++) {
    if (i && i % g.batchRows === 0) yield
    for (let j = 0; j < across; j++) {
      const x = x0 + (i + scatter()) * g.span / across, z = z0 + (j + scatter()) * g.span / across
      const at = { x, z }, chance = scatter()
      if (!canGrow(at)) continue
      const y = groundHeight(at), dry = y - waterAt(at)
      if (dry < 0) continue
      const a = Math.floor((x - x0) / s.probe), b = Math.floor((z - z0) / s.probe)
      const dx = (heights[a + 1][b] - heights[a][b]) / s.probe
      const dz = (heights[a][b + 1] - heights[a][b]) / s.probe
      const spot = groundCommunity(at, y, Math.hypot(dx, dz), dry)
      if (chance > spot.abundance && pastureCell(at) < 0) continue
      const restless = random()
      const height = bankHeight(at) * spot.growth * (g.root.min + g.root.high * spot.richness * (g.open + restless * g.lean))
      const width = g.width.min + g.width.extra * spot.richness * random()
      const hue = shade(spot.tone, (spot.glow + g.scattered) * (g.lean + random() * g.scattered))
      const angle = (Math.PI + Math.PI) * random()
      visit({ ...spot, height, width, hue, angle, dx, dz }, herbs)
    }
  }
}
