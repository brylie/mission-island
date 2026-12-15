import { westFooting } from '../../../west-track.ts'
import { distanceToRoute } from '../../../routes.ts'
import { underFold } from '../../../sky-fold.ts'
import { lanternWater as water } from '../../../assets/geometry/lantern-site.ts'
import { poolRadius, walkRadius } from '../../../lantern-water.ts'
import { plantingLayers, type Planting, type PlantingLayer } from '../highwood-planting.ts'
import { fbm } from '../../../math/gradient-noise.ts'
import { seededRandom } from '../../../seeded-random.ts'
import { groundHeight, originalCoastRadius, waterLevel } from '../../../terrain.ts'
import { plantFits, sightlineAlong } from '../highwood-clearings.ts'
import { plantRests } from '../../../plant-seat.ts'
import type { Point } from '../../../world.ts'
import { authoredShare } from './protection.ts'
import { highwoodExposure, highwoodHabitatAt, type HighwoodHabitat } from '../highwood-habitat.ts'
import { bakedSurface } from '../highwood-terrain.ts'
import { highwoodRouteClearanceM, highwoodAuthoredLimit, highwoodSightlineEyeClearM, highwoodClumping, highwoodExposedAbove, highwoodLeanJitter, highwoodLogLie, highwoodMaximumCover, highwoodPlantingLayers, highwoodPlantingLimits, highwoodPlantingSeed, highwoodScaleSpread, highwoodTemplateVariants } from '../layout/highwood-planting.ts'
import { highwoodGeneration } from '../layout/island-generation.ts'
import { plantingEncoding } from '../../../assets/geometry/island-preview.ts'
import { ridgeWind } from '../ridge-scout.ts'

// Plants Highwood: every tree, shrub and piece of deadwood, from the habitat
// classifier and the stand tables. scripts/plant-highwood.mjs runs it and bakes
// the result, so the game decodes a list instead of classifying at load.

const landMarginM = 0.3
const half = 0.5
const noiseRange = 0.7
const fullTurn = Math.PI + Math.PI
const slopeSpanM = 1
// Exposed forms lean toward +x; this heading turns +x to point the way the wind blows.
const downwind = Math.atan2(ridgeWind.x, ridgeWind.z) - Math.PI * half

function pick<T extends string>(random: () => number, weights: Partial<Record<T, number>>) {
  const entries = Object.entries(weights) as [T, number][]
  let roll = random() * entries.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [id, weight] of entries) if ((roll -= weight) < 0) return id
  return entries[entries.length - 1][0]
}

function slope({ x, z }: Point) {
  const dx = groundHeight({ x: x + slopeSpanM, z }) - groundHeight({ x: x - slopeSpanM, z })
  const dz = groundHeight({ x, z: z + slopeSpanM }) - groundHeight({ x, z: z - slopeSpanM })
  return Math.hypot(dx, dz) / (slopeSpanM + slopeSpanM)
}

// Cheap checks first: most cells in the grid are sea or the authored south.
function onHighwoodLand(point: Point) {
  return groundHeight(point) > waterLevel + landMarginM && authoredShare(point, originalCoastRadius(point)) < highwoodAuthoredLimit
    && bakedSurface(point).sand <= highwoodPlantingLimits.sand
}

function clearForPlant(point: Point, layer: PlantingLayer, habitat: HighwoodHabitat) {
  if (layer !== 'understory' && slope(point) > highwoodPlantingLimits.treeSlope) return false
  // Nothing stands in a corridor right by the viewpoint. Further along, low plants may, and so
  // may a creek bank's alders and willows.
  const along = sightlineAlong(point)
  if (along !== undefined && along <= highwoodSightlineEyeClearM) return false
  if (along !== undefined && layer !== 'understory' && !(habitat === 'wet' && layer === 'canopy')) return false
  return plantFits(point, layer)
}

// How much a clump raises or lowers a layer's cover at a point, as a multiplier.
function clumpCover(layer: PlantingLayer, point: Point) {
  const clumping = layer === 'deadwood' ? undefined : highwoodClumping[layer]
  if (!clumping) return 1
  const patch = fbm(point.x, point.z, highwoodClumping.seed + plantingLayers.indexOf(layer), clumping) / noiseRange
  return Math.max(0, 1 + clumping.strength * patch)
}

function scaleSpread(layer: PlantingLayer) {
  return layer === 'deadwood' ? highwoodScaleSpread : highwoodClumping[layer].scaleSpread
}

// The heading that lays a log (along its template's +x) across the slope at a point,
// or undefined where the ground along it rises or falls too far.
function logHeading(point: Point, roll: number, scale: number) {
  const dx = groundHeight({ x: point.x + slopeSpanM, z: point.z }) - groundHeight({ x: point.x - slopeSpanM, z: point.z })
  const dz = groundHeight({ x: point.x, z: point.z + slopeSpanM }) - groundHeight({ x: point.x, z: point.z - slopeSpanM })
  // Along the contour, either way; on flat ground any way.
  const flat = Math.hypot(dx, dz) === 0
  // A log runs along (cos h, -sin h); across the gradient (dx, dz) that is (-dz, dx).
  const along = flat ? roll * fullTurn : Math.atan2(-dx, -dz) + (roll < half ? 0 : Math.PI)
  const direction = { x: Math.cos(along), z: -Math.sin(along) }
  // The log tilts to the ground at its far end; reject ground that bulges or dips away from that line.
  const root = groundHeight(point)
  // Check the whole length the scaled log will lie along.
  const { samples, reliefM } = highwoodLogLie
  const lengthM = highwoodLogLie.lengthM * scale
  const end = groundHeight({ x: point.x + direction.x * lengthM, z: point.z + direction.z * lengthM })
  for (let i = 1; i < samples; i++) {
    const share = i / samples
    const at = { x: point.x + direction.x * lengthM * share, z: point.z + direction.z * lengthM * share }
    if (Math.abs(groundHeight(at) - (root + (end - root) * share)) > reliefM) return
  }
  return along
}

// Test the packed heading along the entire log, including the end opposite its root.
function logBlocksWalkOrTrunk(log: Planting, planted: readonly Planting[]) {
  const { turnSteps } = plantingEncoding
  const scale = log.scale
  const heading = Math.round(log.heading / fullTurn * turnSteps) / turnSteps * fullTurn
  const lengthM = highwoodLogLie.lengthM * scale
  const end = { x: log.x + Math.cos(heading) * lengthM, z: log.z - Math.sin(heading) * lengthM }
  for (let i = 0; i <= highwoodLogLie.samples; i++) {
    const t = i / highwoodLogLie.samples
    const at = { x: log.x + (end.x - log.x) * t, z: log.z + (end.z - log.z) * t }
    if (distanceToRoute(at, westFooting) < highwoodRouteClearanceM) return true
  }
  return planted.some((plant) => plant.layer === 'canopy' && segmentDistance(plant, log, end) < highwoodLogLie.trunkClearM)
}

function segmentDistance(p: Point, a: Point, b: Point) {
  const dx = b.x - a.x, dz = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)))
  return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t)
}

function plantLayer(layer: PlantingLayer, out: Planting[]) {
  const { cellM, stands } = highwoodPlantingLayers[layer]
  const { west, south, cell, columns, rows } = highwoodGeneration.grid
  const { positionStepM } = plantingEncoding
  const random = seededRandom(highwoodPlantingSeed * (plantingLayers.indexOf(layer) + 1))
  for (let z = south; z < south + rows * cell; z += cellM) {
    for (let x = west; x < west + columns * cell; x += cellM) {
      // Draw every roll for every cell, so a change in one place never reshuffles the rest.
      const rolls = { x: random(), z: random(), habitat: random(), cover: random(), species: random(), age: random(), variant: random(), heading: random(), scale: random() }
      const point = { x: x + rolls.x * cellM, z: z + rolls.z * cellM }
      if (!onHighwoodLand(point)) continue
      const habitat = pick<HighwoodHabitat>(() => rolls.habitat, highwoodHabitatAt(point))
      const stand = stands[habitat]
      if (rolls.cover >= Math.min(highwoodMaximumCover, stand.cover * clumpCover(layer, point)) || !stand.mix.length || !clearForPlant(point, layer, habitat)) continue
      const choice = stand.mix[Number(pick(() => rolls.species, Object.fromEntries(stand.mix.map((entry, index) => [index, entry.weight]))))]
      const exposed = highwoodExposure(point) > highwoodExposedAbove
      // Check footing with the radius the packed plant will actually have.
      const { scaleStep } = plantingEncoding
      const scale = 1 + Math.round((rolls.scale - half) * (scaleSpread(layer) + scaleSpread(layer)) / scaleStep) * scaleStep
      const lying = choice.species === highwoodLogLie.species ? logHeading(point, rolls.heading, scale) : undefined
      if (choice.species === highwoodLogLie.species && lying === undefined) continue
      const plant: Planting = {
        ...point,
        layer,
        species: choice.species,
        age: pick<Planting['age']>(() => rolls.age, choice.ages),
        exposure: exposed ? 'exposed' : 'sheltered',
        variant: Math.floor(rolls.variant * highwoodTemplateVariants),
        heading: lying ?? (exposed ? downwind + (rolls.heading - half) * (highwoodLeanJitter + highwoodLeanJitter) : rolls.heading * fullTurn),
        scale,
      }
      // A shrub on ground too broken to lie on is left out (plant-seat.ts). That and the road
      // clearances are judged where the bake stores the plant, in steps of `positionStepM`, which is where it is drawn.
      const stored = { ...plant, x: west + Math.round((plant.x - west) / positionStepM) * positionStepM, z: south + Math.round((plant.z - south) / positionStepM) * positionStepM }
      if (lying !== undefined && logBlocksWalkOrTrunk(stored, out)) continue
      if (plantRests(stored) && plantFits(stored, layer)) out.push(stored)
    }
  }
}

// How much of each ground layer covers a point, from its habitat weights:
// needle litter under pine, heather on heath and the exposed ridge, moss in wet
// woodland, bracken on its slopes. Sea and the authored south carry none.
export function groundCoverAt(point: Point) {
  if (!onHighwoodLand(point)) return { litter: 0, heath: 0, moss: 0, bracken: 0 }
  const habitat = highwoodHabitatAt(point)
  return {
    litter: Math.min(1, habitat.pinewood + habitat.edge * half + habitat.birch * half),
    heath: Math.min(1, habitat.heath + habitat.ridge),
    moss: habitat.wet,
    bracken: habitat.bracken,
  }
}

// Recruitment pockets in the cut banks and at the edge of two clearings.
// Plant onto the actual graded slope and skip the swimming shelf and doors.
function recruits(out: Planting[]) {
  const d = water.succession, random = seededRandom(d.seed)
  const { positionStepM, scaleStep } = plantingEncoding
  const scatter = (x: number) => Math.round((x + d.spacing * random()) / positionStepM) * positionStepM
  const patch = (x: number, z: number) => Math.sin(x * d.grouping + Math.cos(z)) * Math.cos(z * d.grouping + Math.sin(x))
  const place = (p: Point) => {
    const pool = poolRadius(p), rise = groundHeight(p) - water.level
    const bank = pool < water.blend
    if (p.z < water.hall.z && Math.abs(p.x - water.hall.x) < d.clearing) return
    if (bank && p.x > water.x && Math.abs(p.z - water.z) < d.entry * water.north) return
    if (Math.hypot(p.x - water.labyrinth.x, p.z - water.labyrinth.z) < walkRadius + d.clearing) return
    const shade = patch(p.x, p.z)
    if (random() > (bank ? d.thinning : d.pole) + shade * d.thinning || !plantFits(p, 'understory') || rise < 0) return
    const roll = random()
    const sapling = roll < d.pole
    const species = sapling ? (rise < d.toes ? 'willow' : 'pine-sapling') : roll < d.leafy ? 'bilberry' : 'bracken'
    const plant: Planting = {
      ...p,
      species,
      age: sapling ? 'young' : 'mature',
      layer: 'understory',
      exposure: 'sheltered',
      variant: Math.floor(random() * highwoodTemplateVariants),
      heading: random() * fullTurn,
      scale: Math.round((d.low + random() * d.vary) / scaleStep) * scaleStep,
    }
    if (plantRests(plant)) out.push(plant)
  }
  for (const [cx, cz, w, depth] of d.beds) {
    for (let x = -w; x < w; x += d.spacing) for (let z = -depth; z < depth; z += d.spacing) {
      if (Math.hypot(x / w, z / depth) < 1) place({ x: scatter(cx + x), z: scatter(cz + z) })
    }
  }
}

export function plantHighwood(): Planting[] {
  const out: Planting[] = []
  for (const layer of plantingLayers) plantLayer(layer, out)
  recruits(out)
  // Clear a footprint only after drawing all candidates. Changing a
  // shelter must not move the rest of the forest or its perch anchors.
  return out.filter((p) => !underFold(p))
}
