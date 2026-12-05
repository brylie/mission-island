import { corridorOverlay, habitatOverlay, highwoodHabitatOverlay, highwoodOfferOverlay, protectedOverlay, slopeOverlay, solidsOverlay, streamOverlay, watershedOverlay } from '../assets/recipes/debug-overlays.ts'
import { highwoodStreams } from '../assets/geometry/highwood-streams.ts'
import { roadSurface } from '../assets/geometry/route-profiles.ts'
import { barrierSolids, deckSolids } from '../ferry-repair.ts'
import { juniperCenter, juniperLayout } from '../juniper-habitat.ts'
import { footpaths, roads } from '../routes.ts'
import { coastBounds, coastRadius, groundHeight } from '../terrain.ts'
import type { Point } from '../world.ts'
import { starterSolids } from '../worlds/starter/colliders.ts'
import { habitatSpecies } from '../assets/recipes/habitat-ecology.ts'
import { habitatCellFrom, speciesIds, type HabitatCell } from '../habitat/habitat-grid.ts'
import { dominantHabitat, highwoodHabitatAt } from '../worlds/starter/highwood-habitat.ts'
import { highwoodSample, onHighwood } from '../worlds/starter/highwood-habitat-source.ts'
import { streamReaches, watershedAt } from '../worlds/starter/highwood-streams.ts'
import { highwoodHabitatIds } from '../worlds/starter/layout/highwood-habitats.ts'
import { ridgeCourseLayout } from '../worlds/starter/layout/sites.ts'
import { fieldLayer, rampColor, type OverlayLayer, type OverlayPrimitive } from './registry.ts'

const half = 0.5
const halfTurnDegrees = 180
const radiansToDegrees = halfTurnDegrees / Math.PI
const ringSegments = 32
const fullTurn = Math.PI + Math.PI

export function ring(center: Point, radius: number, segments = ringSegments): Point[] {
  return Array.from({ length: segments }, (_, i) => ({ x: center.x + radius * Math.cos(i * fullTurn / segments), z: center.z + radius * Math.sin(i * fullTurn / segments) }))
}

// Offsets a polyline sideways, for the edges of a road or path corridor.
function sideline(points: readonly Point[], offsetM: number): Point[] {
  return points.map((point, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1
    return { x: point.x - (b.z - a.z) / length * offsetM, z: point.z + (b.x - a.x) / length * offsetM }
  })
}

interface Box extends Point { halfWidth: number, halfDepth: number, cos: number, sin: number }

function boxOutline(box: Box, color: string): OverlayPrimitive {
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
    const lx = u * box.halfWidth, lz = v * box.halfDepth
    return { x: box.x + lx * box.cos + lz * box.sin, z: box.z - lx * box.sin + lz * box.cos }
  })
  return { kind: 'line', points: corners, color, closed: true }
}

function slopeDegrees(point: Point) {
  const step = slopeOverlay.sampleStepM
  const dx = groundHeight({ x: point.x + step, z: point.z }) - groundHeight({ x: point.x - step, z: point.z })
  const dz = groundHeight({ x: point.x, z: point.z + step }) - groundHeight({ x: point.x, z: point.z - step })
  return Math.atan(Math.hypot(dx, dz) / (step + step)) * radiansToDegrees
}

export const slopeLayer = fieldLayer({
  id: 'slope',
  label: 'Terrain slope',
  description: 'Ground slope in degrees: green is flat, red is steep.',
  bounds: coastBounds(),
  cellM: slopeOverlay.cellM,
  sample: (point) => coastRadius(point) <= 1 ? slopeDegrees(point) : undefined,
  ramp: slopeOverlay.ramp,
})

export const habitatLayer: OverlayLayer = {
  id: 'habitat',
  label: 'Habitat patches',
  description: 'Juniper Hollow cover and forage patches, coloured by kind, inside the habitat boundary.',
  live: false,
  create: () => () => [
    { kind: 'line', points: ring(juniperCenter, habitatOverlay.boundaryRadiusM), color: habitatOverlay.boundaryColor, closed: true },
    ...juniperLayout.patches.map((patch): OverlayPrimitive => ({
      kind: 'ring',
      x: juniperCenter.x + patch.x,
      z: juniperCenter.z + patch.z,
      radius: habitatOverlay.patchRadiusM,
      color: (habitatOverlay.colors as Record<string, string>)[patch.kind] ?? habitatOverlay.fallback,
    })),
  ],
}

export const solidsLayer: OverlayLayer = {
  id: 'solids',
  label: 'Walking solids and colliders',
  description: 'Blue: solids the crew walks against and cargo collides with. Pink: ferry deck and barrier colliders used by cargo physics.',
  live: false,
  create: () => () => [
    ...starterSolids.map((solid) => boxOutline(solid, solidsOverlay.walking)),
    ...[...barrierSolids, ...deckSolids].map((solid) => boxOutline(solid, solidsOverlay.cargo)),
  ],
}

export const corridorLayer: OverlayLayer = {
  id: 'corridors',
  label: 'Road and footpath corridors',
  description: 'Road shoulders in grey and footpath edges in tan, with white centrelines.',
  live: false,
  create: () => () => [
    ...roads.flatMap((path): OverlayPrimitive[] => {
      const reach = (roadSurface.width + roadSurface.shoulderWidth) * half
      return [{ kind: 'line', points: sideline(path, reach), color: corridorOverlay.road }, { kind: 'line', points: sideline(path, -reach), color: corridorOverlay.road }, { kind: 'line', points: path, color: corridorOverlay.centre }]
    }),
    ...footpaths.flatMap(({ points, width }): OverlayPrimitive[] => [
      { kind: 'line', points: sideline(points, width * half), color: corridorOverlay.footpath },
      { kind: 'line', points: sideline(points, -width * half), color: corridorOverlay.footpath },
      { kind: 'line', points, color: corridorOverlay.centre },
    ]),
  ],
}

// The Windstone reserve from the biome brief: launch clearance, the approach lane, the landing circle and the walk back.
function approachLane(): Point[] {
  const { launch, meadow, approach } = ridgeCourseLayout
  const length = Math.hypot(meadow.x - launch.x, meadow.z - launch.z)
  const along = { x: (meadow.x - launch.x) / length, z: (meadow.z - launch.z) / length }
  const side = { x: -along.z * approach.halfWidth, z: along.x * approach.halfWidth }
  const start = { x: meadow.x + along.x * approach.start, z: meadow.z + along.z * approach.start }
  return [{ x: start.x + side.x, z: start.z + side.z }, { x: meadow.x + side.x, z: meadow.z + side.z }, { x: meadow.x - side.x, z: meadow.z - side.z }, { x: start.x - side.x, z: start.z - side.z }]
}

export const protectedLayer: OverlayLayer = {
  id: 'protected',
  label: 'Protected areas',
  description: 'Windstone launch clearance, landing approach and meadow circle, and the walk back to the launch.',
  live: false,
  create: () => () => {
    const { launch, meadow, returnTrail, landingRadius } = ridgeCourseLayout
    return [
      { kind: 'line', points: ring(launch, protectedOverlay.launchClearanceM), color: protectedOverlay.launch, closed: true },
      { kind: 'line', points: approachLane(), color: protectedOverlay.approach, closed: true },
      { kind: 'line', points: ring(meadow, landingRadius), color: protectedOverlay.meadow, closed: true },
      { kind: 'line', points: [meadow, returnTrail, launch], color: protectedOverlay.returnTrail },
    ]
  },
}

export const highwoodHabitatLayer = fieldLayer({
  id: 'highwood-habitat',
  label: 'Highwood habitats',
  description: 'Dominant habitat on Highwood\'s generated ground: dark green pinewood, light green edges, purple heath, grey ridge, blue wet woodland, orange bracken, white birch, yellow shore.',
  bounds: coastBounds(),
  cellM: highwoodHabitatOverlay.cellM,
  sample: (point) => onHighwood(point) ? highwoodHabitatIds.indexOf(dominantHabitat(highwoodHabitatAt(point))) : undefined,
  ramp: highwoodHabitatOverlay.ramp,
})

// What Highwood's ground offers the living habitat, read the same way the simulation reads it.
const offerLayer = (id: string, label: string, description: string, ramp: keyof typeof highwoodOfferOverlay & ('cover' | 'canopy' | 'wetness' | 'suits'), value: (cell: HabitatCell) => number) => fieldLayer({
  id,
  label,
  description,
  bounds: coastBounds(),
  cellM: highwoodOfferOverlay.cellM,
  sample: (point) => onHighwood(point) ? value(habitatCellFrom(highwoodSample(point))) : undefined,
  ramp: highwoodOfferOverlay[ramp],
})

export const highwoodOfferLayers = [
  offerLayer('highwood-cover', 'Highwood ground cover', 'How well the ground hides a small animal: dark is bare, brown and olive are thin cover such as pinewood floor, green to pale is dense cover such as bracken.', 'cover', (cell) => cell.cover),
  offerLayer('highwood-canopy', 'Highwood canopy', 'How much of the sky the trees close: pale is open, dark green is closed pinewood.', 'canopy', (cell) => cell.canopy),
  offerLayer('highwood-soil-water', 'Highwood soil water', 'Soil water, which decides wet woodland and how fast food regrows: sand is dry, blue is waterlogged.', 'wetness', (cell) => cell.wetness),
  ...speciesIds.map((id) => offerLayer(`highwood-suits-${id}`, `Suits the ${habitatSpecies[id].name.toLowerCase()}`, `Where Highwood suits the ${habitatSpecies[id].name.toLowerCase()}: dark is unsuitable, yellow is best. The living habitat puts animals down by this.`, 'suits', (cell) => cell.suits[id])),
]

const streamGrid = highwoodStreams
const streamBounds = {
  west: streamGrid.west,
  south: streamGrid.south,
  east: streamGrid.west + (streamGrid.basinColumns - 1) * streamGrid.basinCellM,
  north: streamGrid.south + (streamGrid.basinRows - 1) * streamGrid.basinCellM,
}

export const watershedLayer = fieldLayer({
  id: 'watersheds',
  label: 'Watersheds',
  description: 'Each colour is the ground that drains to one stream mouth; the borders between colours are the divides.',
  bounds: streamBounds,
  cellM: watershedOverlay.cellM,
  sample: (point) => {
    const basin = watershedAt(point)
    return basin ? (basin - 1) % watershedOverlay.paletteSize + 1 : undefined
  },
  ramp: watershedOverlay.ramp,
})

export const streamLayer: OverlayLayer = {
  id: 'streams',
  label: 'Streams',
  description: 'The baked stream network, darker blue where more ground drains to it.',
  live: false,
  create: () => () => streamReaches.map((reach): OverlayPrimitive => {
    const end = streamReaches[reach.down]?.points[0]
    return { kind: 'line', points: end ? [...reach.points, end] : reach.points, color: rampColor(streamOverlay.ramp, reach.outletAreaM2) }
  }),
}
