import { greenTrees } from './assets/geometry/seabrook-gardens.ts'
import { lanternWater } from './assets/geometry/lantern-site.ts'
import { millWorks } from './assets/geometry/lantern-water.ts'
import { millBounds } from './mill-hall.ts'
import { fireWatches, fireWatchRoofBounds } from './fire-watch.ts'
import { fireWatchBaseHeight, groundHeight } from './terrain.ts'
import { ledgeTop } from './ledge-top.ts'
import { onLanding, waterAt } from './lantern-water.ts'
import { buildings, houseRoofRise, type Point } from './world.ts'
import { beachUmbrellas } from './worlds/starter/sites.ts'

type Lens = { x: number, y: number, z: number }
const halfWidthDivisor = 2
const wallOrbitPadding = 0.39
const buildingFloor = -0.2
const roofOrbitPadding = 0.2
const rayParallelTolerance = 0.0001

export function lensFloor(point: Point) {
  const deck = onLanding(point) ? lanternWater.deck.y : -Infinity
  return Math.max(waterAt(point), groundHeight(point), ledgeTop(point), deck)
}

function bridgeBounds(padding: number, roof: number) {
  const { x, z, y, w, d } = lanternWater.crossing
  const { rail, post, timber, width } = millWorks.trestle
  const end = w / halfWidthDivisor + padding
  const edge = d / halfWidthDivisor + width + padding
  return {
    min: [x - end, y - post - timber - roof, z - edge],
    max: [x + end, y + rail + roof, z + edge],
  }
}

// Include each roof overhang so the camera retracts before it reaches a wall or roof.
const rails = bridgeBounds(0, 0)
const bridge = bridgeBounds(wallOrbitPadding, roofOrbitPadding)
// The grass is walkable under a town tree. Stop the raised lens at the
// boughs, leaving a clear shoulder pivot below the crown.
const lowerLimb = 2.48
const boughSpan = 0.462
const crowns = greenTrees.map(([x, z, height]) => {
  const radius = height * boughSpan
  const base = groundHeight({ x, z })
  return { boughs: true, min: [x - radius, base + lowerLimb, z - radius], max: [x + radius, base + height + roofOrbitPadding, z + radius] }
})
const cameraObstacles = [
  ...crowns,
  bridge,
  ...millBounds(roofOrbitPadding),
  ...buildings.map(({ x, z, w, h, d }) => ({
    min: [x - w / halfWidthDivisor - wallOrbitPadding, buildingFloor, z - d / halfWidthDivisor - wallOrbitPadding],
    max: [x + w / halfWidthDivisor + wallOrbitPadding, h + houseRoofRise + roofOrbitPadding, z + d / halfWidthDivisor + wallOrbitPadding],
  })),
  ...beachUmbrellas.map(({ x, z, geometry: { canopy } }) => {
    const radius = canopy.baseDiameter / halfWidthDivisor
    const base = groundHeight({ x, z }) + canopy.centreY - canopy.height / halfWidthDivisor
    return { min: [x - radius, base - roofOrbitPadding, z - radius], max: [x + radius, base + canopy.height + roofOrbitPadding, z + radius] }
  }),
  ...fireWatches.map((site) => fireWatchRoofBounds(fireWatchBaseHeight(site), roofOrbitPadding, site)),
]

export function visibleArm(origin: Lens, destination: Lens) {
  const start = [origin.x, origin.y, origin.z]
  const direction = [destination.x - origin.x, destination.y - origin.y, destination.z - origin.z]
  let fraction = 1
  for (const box of cameraObstacles) {
    // At the approach a walker’s shoulder can already be in the buffer.
    // Leave room to look away. A ray back across the rail still has to stop.
    if (box === bridge && start.some((value, axis) =>
      (value > rails.max[axis] && direction[axis] >= 0)
      || (value < rails.min[axis] && direction[axis] <= 0))) continue
    const { min, max } = box
    // Jumping can put the pivot in the crown buffer. A lens already
    // under the branches can still pull away from the trunk.
    if ('boughs' in box && origin.x >= min[0] && origin.x <= max[0] && origin.z >= min[2] && origin.z <= max[2]) {
      const dx = origin.x - (min[0] + max[0]) / halfWidthDivisor
      const dz = origin.z - (min[2] + max[2]) / halfWidthDivisor
      if (dx * direction[0] + dz * direction[2] >= 0) continue
    }
    let entry = 0
    let exit = fraction
    for (const [axis, step] of direction.entries()) {
      if (Math.abs(step) < rayParallelTolerance) {
        if (start[axis] < min[axis] || start[axis] > max[axis]) {
          exit = -1
          break
        }
        continue
      }
      const near = (min[axis] - start[axis]) / step
      const far = (max[axis] - start[axis]) / step
      entry = Math.max(entry, Math.min(near, far))
      exit = Math.min(exit, Math.max(near, far))
      if (entry > exit) break
    }
    if (entry <= exit) fraction = Math.max(0, entry - rayParallelTolerance)
  }
  return fraction
}
