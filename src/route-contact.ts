import { quayHeight } from './landing-surface.ts'
import { onRose, roseHeight } from './green-crossing.ts'
import { civic } from './assets/geometry/civic.ts'
import { civicStep, clinicRamp, schoolPaving } from './school-paving.ts'
import { cottageWalk } from './assets/geometry/cottage-threshold.ts'
import { roadCarriageways } from './roads.ts'
import { roadSurfaceModel, sidewalkLift, trailLift } from './assets/geometry/route-profiles.ts'
import { ribbonGeometry } from './math/ribbon.ts'
import { beachTrail, walkways } from './routes.ts'
import { groundHeight, walkingHeight } from './terrain.ts'
import { roomFloor } from './walk-in-rooms.ts'
import type { Point } from './world.ts'

const forecourt = civic.school.forecourt
const positionComponents = 3
const positionZIndex = 2
const triangleCornerCount = 3

type Vertex = Point & { y: number }

function surfaceRibbon(points: readonly Point[], width: number, height: number, followsTerrain = false) {
  const { positions, indices } = ribbonGeometry([points], width, height)
  const vertices: Vertex[] = []
  for (let i = 0; i < positions.length; i += positionComponents) {
    const point = { x: positions[i], z: positions[i + positionZIndex] }
    vertices.push({ ...point, y: positions[i + 1] + (followsTerrain ? groundHeight(point) : 0) })
  }
  return Array.from({ length: indices.length / triangleCornerCount }, (_, i) => {
    const [a, b, c] = indices.slice(i * triangleCornerCount, i * triangleCornerCount + triangleCornerCount).map((index) => vertices[index])
    return {
      a,
      b,
      c,
      minX: Math.min(a.x, b.x, c.x),
      maxX: Math.max(a.x, b.x, c.x),
      minZ: Math.min(a.z, b.z, c.z),
      maxZ: Math.max(a.z, b.z, c.z),
      area: (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z),
    }
  })
}

// Sidewalks and paths use ribbons. The highway and shoulder now share one
// continuous surface, including the mouths of the graded roads.
const paving = [
  ...walkways.flatMap(({ points, width }) => surfaceRibbon(points, width, sidewalkLift)),
  ...surfaceRibbon(beachTrail.points, beachTrail.width, trailLift, true),
]

export function routeContactHeight(point: Point) {
  const { x, z } = point
  let height = Math.max(walkingHeight(point), quayHeight(point), roomFloor(point))
  if (roadCarriageways(point).formation <= 0) height = Math.max(height, groundHeight(point) + roadSurfaceModel.lift)
  const civic = Math.max(civicStep(point), clinicRamp(point))
  if (civic > 0) height = Math.max(height, civic)
  if (onRose(point)) height = Math.max(height, roseHeight)
  if (schoolPaving(point)) height = Math.max(height, forecourt.y)
  const { west, east, kerb, back, height: flags } = cottageWalk.paving
  if (x >= west && x <= east && z >= kerb && z <= back) height = Math.max(height, flags)
  for (const { a, b, c, minX, maxX, minZ, maxZ, area } of paving) {
    if (x < minX || x > maxX || z < minZ || z > maxZ || !area) continue
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / area
    const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / area
    if (u >= 0 && v >= 0 && u + v <= 1) height = Math.max(height, a.y * u + b.y * v + c.y * (1 - u - v))
  }
  return height
}
