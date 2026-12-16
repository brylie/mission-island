import { streamWater as look } from './assets/recipes/stream-water.ts'
import { onFord } from './road-grading.ts'
import { underGradedRoad } from './roads.ts'
import { groundHeight, hillHeight, naturalGroundHeight, waterLevel } from './terrain.ts'
import type { Point } from './world.ts'
import { streamReaches } from './worlds/starter/highwood-streams.ts'

// The line each stream reach's water follows. The water players see (stream-view.ts) and the water
// the host keeps them out of (stream-flow.ts) share it, so neither ends short of the other.

// Compare the channel and the road in the same hill coordinates. At a covered
// crossing a stream passes through the bank even where the fill is shallow.
export function streamBed(point: Point) {
  const ground = groundHeight(point)
  const natural = hillHeight(naturalGroundHeight(point))
  if (!onFord(point) && underGradedRoad(point)) return Math.min(natural, ground - look.culvertFillM)
  return ground - natural > look.culvertFillM ? natural : ground
}

const quarter = 0.25
const threeQuarters = 0.75
// A line of this many points has no corner to cut.
const straightLine = 2

// Chaikin corner cutting: rounds the stored cell-by-cell course into a smooth line, keeping its ends.
function rounded(points: readonly Point[], passes: number): Point[] {
  let line = [...points]
  for (let pass = 0; pass < passes && line.length > straightLine; pass++) {
    const next = [line[0]]
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1]
      next.push({ x: a.x * threeQuarters + b.x * quarter, z: a.z * threeQuarters + b.z * quarter }, { x: a.x * quarter + b.x * threeQuarters, z: a.z * quarter + b.z * threeQuarters })
    }
    next.push(line[line.length - 1])
    line = next
  }
  return line
}

// A course that reaches the sea, carried on down the lowest ground until it is under the tide, so
// the water meets the surf rather than ending on the beach.
function toSea(points: readonly Point[]): Point[] {
  const line = [...points]
  for (let step = 0; step < look.mouthSteps; step++) {
    const at = line[line.length - 1]
    if (groundHeight(at) < waterLevel - look.mouthDepthM) break
    let next = at
    for (const x of [-1, 0, 1]) {
      for (const z of [-1, 0, 1]) {
        const near = { x: at.x + x * look.mouthStepM, z: at.z + z * look.mouthStepM }
        if (groundHeight(near) < groundHeight(next)) next = near
      }
    }
    if (next === at) break
    line.push(next)
  }
  return line
}

// By reach, from its head to the next reach's head or the sea.
export const streamLines: readonly (readonly Point[])[] = streamReaches.map((reach) => {
  const below = streamReaches[reach.down]?.points[0]
  return rounded(below ? [...reach.points, below] : toSea(reach.points), look.smoothingPasses)
})
