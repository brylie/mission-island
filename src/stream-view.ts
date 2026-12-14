import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { createStreamMaterial, streamShade } from './stream-material.ts'
import type { Scene } from '@babylonjs/core/scene'
import { streamWater as look } from './assets/recipes/stream-water.ts'
import { formingDischarge, reachFlowAt, reachHydrology, runoffShareAt, steadyReachFlow, streamFlow } from './stream-flow.ts'
import { inPool, waterAt } from './lantern-water.ts'
import { onFord } from './road-grading.ts'
import { streamLines } from './stream-lines.ts'
import { groundHeight, naturalGroundHeight, waterLevel } from './terrain.ts'
import type { Point } from './world.ts'
import { streamReaches } from './worlds/starter/highwood-streams.ts'

// Draws Highwood's streams as water ribbons along the baked network, in their own water
// shader (stream-material.ts). Each ribbon is as wide as its reach's flow and stands on the bed as deep as it, so a
// storm swells the streams the players see, and the water dulls with silt as it rises.

const half = 0.5
// Across the water: its left edge, its body either side of the middle, and its right edge.
const sides = [-1, -look.bodyShare, 0, look.bodyShare, 1] as const
const verticesPerPoint = sides.length
const coordinates = 3
// The last point that has another after it is this many from the end.
const beforeLast = 2

interface Course {
  reach: number
  points: readonly Point[]
  // Metres along the course from its first point.
  along: number[]
  // Catchment at each point, rising from the reach's head to its outlet.
  areas: number[]
  // Bed height under each point.
  beds: number[]
  // The water's least height over the bed at each point.
  leastDepths: number[]
  onFord: boolean[]
  // How far each point is into its meeting with the sea: 0 inland to 1 at the tide line.
  tidal: number[]
  // How much of the stream's water is still itself: 1 on land to 0 where it ends under the sea.
  fresh: number[]
  // Unit vector across the course at each point.
  across: Point[]
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))

function lengths(points: readonly Point[]) {
  const out = [0]
  for (let i = 1; i < points.length; i++) out.push(out[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z))
  return out
}

function courseOf(index: number): Course {
  const reach = streamReaches[index]
  const below = streamReaches[reach.down]
  const points = streamLines[index]
  const along = lengths(points)
  const total = along[along.length - 1] || 1
  const areas = along.map((metres) => reach.headAreaM2 + (reach.outletAreaM2 - reach.headAreaM2) * metres / total)
  // The bed is the ground, except under a road's fill, where a culvert carries the water through on
  // the natural ground. It never rises downstream: each point stands at least as high as the next.
  const beds = points.map((point) => {
    const ground = groundHeight(point), natural = naturalGroundHeight(point)
    return Math.max(waterLevel - look.mouthSinkM, ground - natural > look.culvertFillM ? natural : ground)
  })
  for (let i = beds.length - beforeLast; i >= 0; i--) beds[i] = Math.max(beds[i], beds[i + 1])
  const toTide = points.map((point) => (below ? look.mouthRiseM : groundHeight(point) - waterLevel))
  const tidal = toTide.map((rise) => clamp01(1 - rise / look.mouthRiseM))
  const fresh = toTide.map((rise) => clamp01(1 + rise / look.mouthDepthM))
  const leastDepths = points.map((point) => (onFord(point) ? look.fordDepthM : look.minimumDepthM))
  const across = points.map((_, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1
    return { x: -(b.z - a.z) / length, z: (b.x - a.x) / length }
  })
  return { reach: index, points, along, areas, beds, leastDepths, onFord: points.map(onFord), tidal, fresh, across }
}

export function createStreamView(scene: Scene) {
  const courses = streamReaches.map((reach) => courseOf(reach.index))
  const pointCount = courses.reduce((sum, course) => sum + course.points.length, 0)
  const positions = new Float32Array(pointCount * verticesPerPoint * coordinates)
  const indices: number[] = []
  let base = 0
  for (const course of courses) {
    for (let i = 0; i + 1 < course.points.length; i++) {
      const a = (base + i) * verticesPerPoint, b = a + verticesPerPoint
      for (let k = 0; k + 1 < verticesPerPoint; k++) indices.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1)
    }
    base += course.points.length
  }
  const mesh = new Mesh('Highwood streams', scene)
  const data = new VertexData()
  data.positions = positions
  data.indices = indices
  data.applyToMesh(mesh, true)
  const shades = new Float32Array(pointCount * verticesPerPoint * streamShade.size)
  mesh.setVerticesData(streamShade.name, shades, true, streamShade.size)
  const water = createStreamMaterial(scene)
  mesh.material = water.material
  mesh.isPickable = false
  let drawn = { at: -Infinity, sky: NaN }

  // Lays every ribbon for one set of reach flows, with the silt each one carries.
  function lay(flowOf: (reach: number) => { dischargeM3s: number }) {
    let at = 0, shade = 0
    for (const course of courses) {
      const { dischargeM3s } = flowOf(course.reach)
      const outletArea = reachHydrology[course.reach].areaM2
      course.points.forEach((point, i) => {
        const area = course.areas[i]
        const flow = streamFlow(area, dischargeM3s * area / outletArea)
        const shown = flow.widthM >= look.minimumWidthM
        const silt = Math.min(1, flow.dischargeM3s / formingDischarge(area) / look.turbidFlow)
        // Into the sea the water spreads, drops to the tide's level and fades into it.
        const { tidal, fresh } = course
        const spread = 1 + (1 - fresh[i]) * look.mouthSpread
        const halfWidth = shown ? Math.max(flow.widthM, look.drawnWidthM) * half * spread + look.wetMarginM : 0
        const depth = Math.max(course.leastDepths[i], flow.depthM) * (1 - tidal[i])
        const surface = Math.max(course.beds[i] + depth, waterLevel + look.overSeaM)
        const y = inPool(point) ? Math.min(surface, waterAt(point) - look.overSeaM) : surface
        for (const side of sides) {
          const x = point.x + course.across[i].x * halfWidth * side, z = point.z + course.across[i].z * halfWidth * side
          // Over a ford the water has no banks, so its edges come down to the ground.
          const edge = course.onFord[i] && Math.abs(side) === 1
          positions[at++] = x
          positions[at++] = edge ? Math.min(y, groundHeight({ x, z }) + look.minimumDepthM) : y
          positions[at++] = z
          shades[shade++] = side
          shades[shade++] = course.along[i]
          shades[shade++] = silt
          shades[shade++] = fresh[i]
        }
      })
    }
    mesh.updateVerticesData(VertexBuffer.PositionKind, positions)
    mesh.updateVerticesData(streamShade.name, shades)
    // The mesh was made with every vertex at the origin; its bounds must follow the water, or
    // the camera culls it as a speck at the origin.
    mesh.refreshBoundingInfo()
  }

  // Live: the island clock's storm. Fixed sky: a steady storm at the rain share's rate.
  return (sky: { clock: number } | { rain: number }, time: number, daylight: number, rain: number) => {
    water.pose(time, daylight, rain)
    // Due again after a while, at once if time runs back, and whenever a fixed sky changes; a fixed
    // sky that hasn't changed needs no new water.
    const fixed = 'rain' in sky ? sky.rain : undefined
    if (fixed === undefined ? time >= drawn.at && time < drawn.at + look.refreshSeconds : fixed === drawn.sky) return
    drawn = { at: time, sky: fixed ?? NaN }
    if ('clock' in sky) {
      const share = runoffShareAt(sky.clock)
      lay((reach) => reachFlowAt(reach, sky.clock, share))
    }
    else {
      lay((reach) => steadyReachFlow(reach, sky.rain * look.previewPeakMmH))
    }
  }
}
