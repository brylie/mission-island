import { walks, platforms, margins } from './assets/geometry/curiosity.ts'
import { campArt } from './assets/geometry/bivouac.ts'
import { loft as awning } from './assets/geometry/bough-house.ts'
import { fold } from './assets/geometry/sky-fold.ts'
import { foldSolids } from './sky-fold.ts'
import { loft, loftLook } from './assets/geometry/boat-loft.ts'
import { greenTrees } from './assets/geometry/seabrook-gardens.ts'
import { lanternWater } from './assets/geometry/lantern-site.ts'
import { millWorks } from './assets/geometry/lantern-water.ts'
import { greenModel } from './assets/geometry/green-life.ts'
import { rooms, tallyStand } from './garden-sites.ts'
import { waitingRoom } from './assets/geometry/packet-office.ts'
import { millBounds } from './mill-hall.ts'
import { fireWatches, fireWatchRoofBounds } from './fire-watch.ts'
import { fireWatchBaseHeight, groundHeight } from './terrain.ts'
import { ledgeTop } from './ledge-top.ts'
import { onLanding, waterAt } from './lantern-water.ts'
import { distance, type Point } from './world.ts'
import { roofCut } from './roof-cut.ts'
import { doorDistance, roomBounds, solidBuildings, walkInRooms } from './walk-in-rooms.ts'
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
// The player can stand closer than the normal house buffer at the hatch.
// Keep the eye outside the box even with the shoulder touching the sill.
const hatchClearance = 0.317
function officeBounds() {
  const { site: room, roof } = waitingRoom
  const side = room.w / halfWidthDivisor + hatchClearance
  const front = room.d / halfWidthDivisor + hatchClearance
  const shed = { min: [room.x - side, 0, room.z - front], max: [room.x + side, room.h, room.z + front] }
  const cap = { min: [room.x - side - roof.overhang, roof.base - roofOrbitPadding, room.z - front - roof.overhang], max: [room.x + side + roof.overhang, room.h + roofOrbitPadding, room.z + front + roof.canopy] }
  return [shed, cap]
}
const board = {
  min: [tallyStand.x - tallyStand.w / halfWidthDivisor - roofOrbitPadding, buildingFloor, tallyStand.z - tallyStand.d / halfWidthDivisor - roofOrbitPadding],
  max: [tallyStand.x + tallyStand.w / halfWidthDivisor + roofOrbitPadding, tallyStand.h + roofOrbitPadding, tallyStand.z + tallyStand.d / halfWidthDivisor + roofOrbitPadding],
}
// The high end of a sideways garden orbit grazes the gable even
// though the player and their cushion are both outside the loft.
function loftRoof() {
  const { gable, bay, headY, ridgeY, ridge } = loftLook.wall
  const side = gable[0] + roofOrbitPadding
  const depth = ridge[2] / halfWidthDivisor + roofOrbitPadding
  return {
    min: [loft.x - side, headY - roofOrbitPadding, loft.z + bay - depth],
    max: [loft.x + side, ridgeY + roofOrbitPadding, loft.z + bay + depth],
  }
}
function rockShelter() {
  const { brow } = fold
  const base = groundHeight(fold)
  const bounds = foldSolids.map(({ x, z, w, d, h }) => ({
    min: [x - w / halfWidthDivisor - wallOrbitPadding, base, z - d / halfWidthDivisor - wallOrbitPadding],
    max: [x + w / halfWidthDivisor + wallOrbitPadding, base + h + fold.deck.top + roofOrbitPadding, z + d / halfWidthDivisor + wallOrbitPadding],
  }))
  const depth = brow.d / halfWidthDivisor + roofOrbitPadding
  const width = brow.w / halfWidthDivisor + roofOrbitPadding
  bounds.push({
    min: [fold.x + brow.x - width, base + brow.bottom - roofOrbitPadding, fold.z - depth],
    max: [fold.x + brow.x + width, base + brow.h + roofOrbitPadding, fold.z + depth],
  })
  return bounds
}

export function shelterDistance(at: Point) {
  const { camp } = platforms
  return Math.min(
    Math.max(at.x - fold.x, Math.abs(at.z - fold.z) - fold.deck.side, fold.x + fold.deck.back - at.x),
    Math.max(at.x - walks.camp.x - camp.right, Math.abs(at.z - walks.camp.z) - camp.side, walks.camp.x + camp.left - at.x),
    Math.max(Math.abs(at.x - walks.house.x) - platforms.house.right, Math.abs(at.z - walks.house.z) - platforms.house.side),
    distance(at, walks.arch) - platforms.tide.depth,
    ...walkInRooms.map((room) => doorDistance(room, at)),
  )
}

function walkObstacles() {
  const { camp, house, tide } = platforms
  const boxes: { min: number[], max: number[] }[] = []
  const block = ({ x, z }: Point, left: number, right: number, y: number, top: number, from: number, to: number) => {
    boxes.push({ min: [x + left, y, z + from], max: [x + right, top, z + to] })
  }
  const ceiling = camp.level + camp.eaves
  const roof = camp.side + campArt.eave
  block(walks.camp, camp.left - campArt.lap, camp.right + campArt.front, ceiling - roofOrbitPadding, camp.level + camp.peak, -roof, roof)
  block(walks.camp, camp.left - camp.wall, camp.left + camp.wall, camp.level, ceiling, -camp.side, camp.side)
  for (const sign of [-1, 1]) {
    const z = sign * camp.side
    block(walks.camp, camp.left, camp.right, camp.level, ceiling, z - camp.wall, z + camp.wall)
    const x = sign * tide.support
    block(walks.arch, x - tide.pier, x + tide.pier, tide.bed, tide.lintel, -tide.depth, tide.depth)
  }
  block(walks.arch, -tide.width, tide.width, margins.body, tide.lintel, -tide.depth, tide.depth)
  block(walks.house, -awning.mast, awning.mast, house.level + awning.top - roofOrbitPadding, house.level + house.swing[1] + roofOrbitPadding, house.swing[2], house.side)
  const [x, z, r] = house.trunk
  block(walks.house, x - r, x + r, house.level, house.level + margins.tree, z - r, z + r)
  const h = groundHeight(walks.tree)
  block(walks.tree, -margins.oak, margins.oak, h, h + margins.tree, -margins.oak, margins.oak)
  for (const [px, pz, radius, height] of platforms.pipes) {
    const y = groundHeight(walks.stones)
    block(walks.stones, px - radius, px + radius, y, y + height, pz - radius, pz + radius)
  }
  return boxes
}

const cameraObstacles = [
  ...walkObstacles(),
  ...rockShelter(),
  loftRoof(),
  ...crowns,
  ...rooms.map(({ floor }) => {
    const { overhang, shade, slope, rafter } = greenModel.berth
    const width = floor.w / halfWidthDivisor + roofOrbitPadding
    const depth = (floor.d + overhang) / halfWidthDivisor + roofOrbitPadding
    const edge = Math.abs(slope) * depth + rafter + roofOrbitPadding
    return { min: [floor.x - width, shade - edge, floor.z - depth], max: [floor.x + width, shade + edge, floor.z + depth] }
  }),
  bridge,
  ...millBounds(roofOrbitPadding),
  ...officeBounds(),
  board,
  ...roomBounds(roofOrbitPadding),
  ...solidBuildings.map(({ frontage, x, z, w, h, d }) => ({
    min: [x - w / halfWidthDivisor - wallOrbitPadding, buildingFloor, z - d / halfWidthDivisor - wallOrbitPadding],
    max: [x + w / halfWidthDivisor + wallOrbitPadding, h + roofCut({ frontage, d }).rise + roofOrbitPadding, z + d / halfWidthDivisor + wallOrbitPadding],
  })),
  ...beachUmbrellas.map(({ x, z, geometry: { canopy } }) => {
    const radius = canopy.baseDiameter / halfWidthDivisor
    const base = groundHeight({ x, z }) + canopy.centreY - canopy.height / halfWidthDivisor
    return { min: [x - radius, base - roofOrbitPadding, z - radius], max: [x + radius, base + canopy.height + roofOrbitPadding, z + radius] }
  }),
  ...fireWatches.map((site) => fireWatchRoofBounds(fireWatchBaseHeight(site), roofOrbitPadding, site)),
]

export function visibleArm(origin: Lens, destination: Lens, purpose: 'camera' | 'aim' = 'camera') {
  const start = [origin.x, origin.y, origin.z]
  const direction = [destination.x - origin.x, destination.y - origin.y, destination.z - origin.z]
  let fraction = 1
  for (const box of cameraObstacles) {
    // The reticle must reach the control centres on the tally itself.
    // The swinging camera still stops at the frame and the rear stays solid.
    if (box === board && purpose === 'aim' && origin.z > tallyStand.z) continue
    if ('glass' in box && purpose === 'aim') continue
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
