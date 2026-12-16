import { walkFloor } from './curiosity-sites.ts'
import { soundings } from './worlds/starter/layout/soundings.ts'
import { sounding } from './soundings.ts'
import { foldFloor } from './sky-fold.ts'
import { fold } from './assets/geometry/sky-fold.ts'
import { smoothstep } from './math/smoothstep.ts'
import { grounds, summerKit } from './assets/geometry/recreation.ts'
import { millDeck, poolDeck, waterAt, waterworks } from './lantern-water.ts'
import { closestWatch, fireWatch, fireWatchFloor } from './fire-watch.ts'
import { baseGroundHeight, coastBearing, coastRadiusAt, originalCoastRadius, naturalGroundHeight } from './natural-ground.ts'
import { terrainTile } from './assets/geometry/starter-landscape.ts'
import { roadDelta, underGradedRoad } from './roads.ts'
import { harborDock, onDock } from './world.ts'
import type { Point } from './world.ts'
import { sampleBeach } from './worlds/starter/beach-landforms.ts'
import { authoredShare } from './worlds/starter/generation/protection.ts'
import { bakedSurface } from './worlds/starter/highwood-terrain.ts'
import { shoreStations, waterLevel } from './worlds/starter/layout/terrain.ts'

// The ground players, wheels and physics stand on, and the water and shore over it. The natural
// ground lives in src/natural-ground.ts and the graded roads in src/roads.ts; this joins them.
export { authoredGroundHeight, boundaryBuoys, buoyBoundaryPoint, coastBounds, coastPoint, coastRadius, coastSegments, falls, fernfallProfile, fernfallSection, grove, headland, maxWadeDepth, meadowFoot, meadowHill, naturalGroundHeight, offshoreLimitMetres, originalCoastPoint, originalCoastRadius, pool, shoreProfile, streamX, tidePool, waterLevel, withinSkiffBoundary } from './natural-ground.ts'

const slopeSampleRadius = 0.08
const slopeSampleReachM = 0.4
// Generated shores read damp up to this height above the water.
const generatedWetReachM = 0.35

// The ground players, wheels and physics stand on: the natural ground with its roads graded in.
const hillFoot = 15
const shoulder = 35
const hillside = 6

// Grade first. A continuous monotone transform keeps the original drain
// directions and the switchbacks, with unit slope at the foot of the hills.
export function hillHeight(height: number) {
  const rise = Math.max(0, height - hillFoot)
  return height - rise * rise / (shoulder + rise)
}

export function islandHeight(point: Point) {
  return waterworks(point, hillHeight(naturalGroundHeight(point) + roadDelta(point)))
}

export function groundHeight(point: Point) {
  const height = islandHeight(point)
  if (height >= soundings.ceiling) return height
  const y = sounding(point).y
  return y > shoreStations.seabed.y ? Math.max(height, y) : height
}

function crossShoreSlope(point: Point, radius: number, rayLengthM: number) {
  if (Math.abs(radius - shoreStations.sandEdge.radius) > slopeSampleRadius) return 0
  const radialStep = slopeSampleReachM / rayLengthM
  const inland = radius - radialStep, seaward = radius + radialStep
  const near = inland / radius, far = seaward / radius
  const above = baseGroundHeight({ x: point.x * near, z: point.z * near }, inland)
  const below = baseGroundHeight({ x: point.x * far, z: point.z * far }, seaward)
  return Math.abs(above - below) / (slopeSampleReachM + slopeSampleReachM)
}

export function coastalSurface(point: Point, height?: number) {
  const beach = grounds.beach
  const apron = summerKit.apron
  const surface = coastLayers(point, height)
  const half = 0.5
  const dx = Math.abs(point.x - beach.x) - beach.w * half
  const dz = Math.abs(point.z - beach.z) - beach.d * half
  if (Math.max(dx, dz) > apron.feather + apron.fringe) return surface
  // Extend the beach onto the low terrace, so the court runs into
  // the existing sand and player prints and footsteps agree there.
  const gap = Math.hypot(Math.max(0, dx), Math.max(0, dz))
  const fringe = apron.fringe * (1 + apron.ebb * Math.sin(point.x * apron.ripple + point.z))
  const share = smoothstep(1 - (gap - fringe) / apron.feather)
  return { sand: Math.max(share, surface.sand), wet: surface.wet, duneGrass: surface.duneGrass * (1 - share), rock: Math.min(surface.rock, 1 - share) }
}

function coastLayers(point: Point, height?: number) {
  const bearing = coastBearing(point)
  const radius = coastRadiusAt(point, bearing)
  const keep = authoredShare(point, radius)
  const ground = height ?? groundHeight(point)
  const rayLengthM = radius > 0 ? Math.hypot(point.x, point.z) / radius : 0
  const authored = keep > 0 ? sampleBeach(point, { bearing, radius, rayLengthM }, ground, crossShoreSlope(point, radius, rayLengthM)) : undefined
  if (keep >= 1 && authored) return authored
  const baked = bakedSurface(point)
  const generated = {
    sand: baked.sand,
    rock: baked.rock,
    wet: 1 - Math.max(0, Math.min(1, (ground - waterLevel) / generatedWetReachM)),
    duneGrass: 0,
  }
  if (!authored) return generated
  return {
    sand: generated.sand + (authored.sand - generated.sand) * keep,
    rock: generated.rock + (authored.rock - generated.rock) * keep,
    wet: generated.wet + (authored.wet - generated.wet) * keep,
    duneGrass: authored.duneGrass * keep,
  }
}

export function waterDepth(point: Point) {
  return Math.max(0, waterAt(point) - groundHeight(point))
}

// Seat the first tread where the crew steps onto the tower.
export function fireWatchBaseHeight(site = fireWatch) {
  const { entrance } = site.geometry
  return groundHeight({ x: site.x + entrance.x, z: site.z + entrance.z })
}

// The near mesh uses the a-d diagonal in every metre square. Interpolate
// the three final graded vertices, not a smoothed point inside a rock cut.
function hillsideFloor(point: Point) {
  const height = groundHeight(point)
  if (height <= hillside || authoredShare(point, originalCoastRadius(point)) > 0 || underGradedRoad(point)) return height
  const cell = terrainTile.cellM
  const x = Math.floor(point.x / cell) * cell, z = Math.floor(point.z / cell) * cell
  const u = (point.x - x) / cell, v = (point.z - z) / cell
  const a = groundHeight({ x, z }), d = groundHeight({ x: x + cell, z: z + cell })
  if (u >= v) return a * (1 - u) + groundHeight({ x: x + cell, z }) * (u - v) + d * v
  return a * (1 - v) + groundHeight({ x, z: z + cell }) * (v - u) + d * u
}

export function walkingHeight(point: Point) {
  if (onDock(point)) return harborDock.top
  const deck = poolDeck(point) ?? millDeck(point) ?? walkFloor(point, groundHeight)
  if (deck !== undefined) return deck
  const board = foldFloor(point)
  if (board !== undefined) return groundHeight(fold) + board
  const tower = fireWatchFloor(point)
  return tower === undefined ? hillsideFloor(point) : Math.max(groundHeight(point), fireWatchBaseHeight(closestWatch(point)) + tower)
}
