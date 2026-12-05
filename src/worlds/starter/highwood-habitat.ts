import { fbm } from '../../math/gradient-noise.ts'
import { smoothstep } from '../../math/smoothstep.ts'
import type { Point } from '../../world.ts'
import { bakedHeight, bakedShoreMetres, bakedSurface } from './highwood-terrain.ts'
import { highwoodHabitatIds, highwoodHabitatNoise as noise, highwoodHabitatRules as rules, highwoodHabitatSlopeSpanM as span } from './layout/highwood-habitats.ts'
import { highwoodPlaces } from './layout/island-generation.ts'
import { ridgeWind } from './ridge-scout.ts'

// Highwood's habitat at a point, from the baked ground: soil water, height,
// slope, bare rock and wind exposure decide what grows, as they do in a real
// pinewood (docs/field-guide/highwood-habitats.md). Each habitat gets a weight
// from 0 to 1 and the weights sum to 1, so stands blend at their edges. The
// host and every screen call this with the same bake, so they agree.

export type HighwoodHabitat = typeof highwoodHabitatIds[number]
export type HabitatWeights = Record<HighwoodHabitat, number>

const noiseRange = 0.7
const half = 0.5
const brackenSeed = 1
const birchSeed = 2
const gapSeed = 3
const crestDirections = 8
const bankRings = 4
// Each ring turns by this share of a sector against the one inside it.
const ringTurn = 0.37
const fullTurn = Math.PI + Math.PI
const windLength = Math.hypot(ridgeWind.x, ridgeWind.z)
const wind = { x: ridgeWind.x / windLength, z: ridgeWind.z / windLength }

const rise = (value: number, [start, full]: readonly [number, number]) => smoothstep((value - start) / (full - start))
// A patch value from 0 to 1 that varies smoothly across the ground.
const patch = (point: Point, seed: number, octaves: Parameters<typeof fbm>[3]) => half + half * fbm(point.x, point.z, noise.seed + seed, octaves) / noiseRange

function gradient(point: Point) {
  const dx = (bakedHeight({ x: point.x + span, z: point.z }) - bakedHeight({ x: point.x - span, z: point.z })) / (span + span)
  const dz = (bakedHeight({ x: point.x, z: point.z + span }) - bakedHeight({ x: point.x, z: point.z - span })) / (span + span)
  return { dx, dz, slope: Math.hypot(dx, dz) }
}

// The wettest ground within a bank's width, so a creek's banks read as wet woodland.
// Drainage lines are one bake cell wide; rings at several radii, turned off the grid
// axes, keep the reading the same wherever the point falls between bake nodes.
function wetness(point: Point) {
  let wettest = bakedSurface(point).moisture
  for (let ring = 1; ring <= bankRings; ring++) {
    const radius = rules.wet.bankM * ring / bankRings
    for (let i = 0; i < crestDirections; i++) {
      const angle = (i + ring * ringTurn) * fullTurn / crestDirections
      wettest = Math.max(wettest, bakedSurface({ x: point.x + Math.cos(angle) * radius, z: point.z + Math.sin(angle) * radius }).moisture)
    }
  }
  return wettest
}

// How far a point stands above the ground around it: crests and knolls catch the wind.
function crest(point: Point, height: number) {
  let around = 0
  for (let i = 0; i < crestDirections; i++) {
    const angle = i * fullTurn / crestDirections
    around += bakedHeight({ x: point.x + Math.cos(angle) * rules.exposure.crestRadiusM, z: point.z + Math.sin(angle) * rules.exposure.crestRadiusM })
  }
  return height - around / crestDirections
}

// Wind exposure from 0 (sheltered) to 1: high ground, slopes facing into the prevailing wind, and crests.
export function highwoodExposure(point: Point) {
  const height = bakedHeight(point)
  const { dx, dz, slope } = gradient(point)
  // Ground that rises along the wind's direction faces into it.
  const windward = slope > 0 ? (dx * wind.x + dz * wind.z) : 0
  const { exposure } = rules
  const lift = rise(height, exposure.height)
  const facing = rise(windward, exposure.windward)
  const top = rise(crest(point, height), exposure.crest)
  return Math.min(1, lift * (1 - exposure.windwardShare - exposure.crestShare) + facing * exposure.windwardShare + top * exposure.crestShare + lift * top * exposure.crestShare)
}

// What the ground is like at a point, before anything is said about what grows there. Habitat is a
// pure function of these drivers, so a tool can shift one (wetter soil, an opened canopy) and watch
// the habitats respond (docs/design/living-habitats.md).
export interface HighwoodGround {
  heightM: number
  // Rise per metre.
  slope: number
  // The wettest soil within a bank's width, 0 to 1.
  wetness: number
  exposure: number
  rock: number
  // Metres inland from the shore.
  shoreM: number
  // Patch values from 0 to 1 that decide where bracken, birch and canopy gaps fall.
  brackenPatch: number
  birchPatch: number
  gapPatch: number
  // The pull of Birch Flats, 0 away from it.
  grove: number
}

export function highwoodGroundAt(point: Point): HighwoodGround {
  return {
    heightM: bakedHeight(point),
    slope: gradient(point).slope,
    wetness: wetness(point),
    exposure: highwoodExposure(point),
    rock: bakedSurface(point).rock,
    shoreM: bakedShoreMetres(point),
    brackenPatch: patch(point, brackenSeed, noise.bracken),
    birchPatch: patch(point, birchSeed, noise.birch),
    gapPatch: patch(point, gapSeed, noise.gaps),
    grove: Math.max(0, 1 - Math.hypot(point.x - highwoodPlaces.birchFlats.x, point.z - highwoodPlaces.birchFlats.z) / rules.birch.placeRadiusM) * rules.birch.placeShare,
  }
}

export function habitatFromGround({ heightM, slope, wetness: soil, exposure, rock, shoreM, brackenPatch, birchPatch, gapPatch, grove }: HighwoodGround): HabitatWeights {
  // Each habitat claims a share of what the ones before it left.
  let left = 1
  const claim = (amount: number) => {
    const taken = left * Math.max(0, Math.min(1, amount))
    left -= taken
    return taken
  }
  const shore = claim(1 - rise(shoreM, rules.shore.inland))
  const wet = claim(rise(soil, rules.wet.moisture) * (1 - rise(heightM, rules.wet.highest)))
  const ridge = claim(Math.max(rise(exposure, rules.ridge.exposure), rise(rock, rules.ridge.rock)))
  const heath = claim(Math.max(rise(exposure, rules.heath.exposure), rise(rock, rules.heath.rock)))
  const gentle = rise(slope, rules.bracken.slope) * (1 - rise(slope, rules.bracken.steepest))
  // Bracken wants deep, well-drained soil and keeps off waterlogged banks.
  const bracken = claim(gentle * rise(brackenPatch, rules.bracken.patch) * (1 - rise(soil, rules.bracken.wetness)))
  const birch = claim(Math.min(1, grove + rise(birchPatch, rules.birch.patch)))
  const edge = claim(rise(gapPatch, rules.gaps.patch))
  return { pinewood: left, edge, heath, ridge, wet, bracken, birch, shore }
}

export const highwoodHabitatAt = (point: Point) => habitatFromGround(highwoodGroundAt(point))

export function dominantHabitat(weights: HabitatWeights) {
  let best: HighwoodHabitat = 'pinewood'
  for (const id of highwoodHabitatIds) if (weights[id] > weights[best]) best = id
  return best
}
