import type { Snapshot } from './protocol.ts'
import { produceCounter } from './worlds/starter/farm-order-sites.ts'
import { farm, market } from './farm.ts'
import { binReach, penReach, tapReach } from './interactions/farmstead.ts'
import { penFronts } from './farm-solids.ts'
import { marketCounterAt, standReach } from './interactions/farm-stalls.ts'
import { samplePolyline, sampleRoad } from './road-shape.ts'
import { depotJunction, distanceToRoute, farmLane, harborRoad, juniperTrail } from './routes.ts'
import { routeUntil } from './wayfinding.ts'
import { crewHomes, distance, spawns, type Point } from './world.ts'
import { starterRoads } from './worlds/starter/layout/roads.ts'
import { marketWalk } from './worlds/starter/layout/routes.ts'
import { farmSizes } from './assets/geometry/farmstead.ts'
import { farmyard } from './worlds/starter/layout/sites.ts'

const forest = sampleRoad(starterRoads.find(({ id }) => id === 'fire-road')!)
const turn = farmLane.points[0]
const highwood = routeUntil(forest, turn)
// Cargo, the foot guide, barrow and map all take the same bend away
// from West Spur. Follow the actual gravel, including its rounded turns.
export const toFarm = [...highwood.slice(0, -1), ...farmLane.points]
const fromMarket = samplePolyline([...marketWalk, ...toFarm])
const fork = highwood.reduce((best, point) => distanceToRoute(point, juniperTrail.points) < distanceToRoute(best, juniperTrail.points) ? point : best)
const fromHome = samplePolyline([...routeUntil(juniperTrail.points, fork), ...toFarm.slice(toFarm.indexOf(fork))])
const half = 0.5
const courtyard = 7
const laneOffset = 1.65
const arch = 3.2
const yard = 17
const handoff = 6
const porch = 21
const stride = 4
const rejoin = 2
const corner = 0.9
const inFront = 1.15
const [west, street] = marketWalk
const tableEnd = farmyard.table.x - west.x
const east = { x: farmyard.table.x + tableEnd, z: west.z }
const path = juniperTrail.points[0]
const apron = farmLane.points.at(-1)!
const rowEnd = { x: farmyard.pump.x - laneOffset, z: (farmyard.pump.z + farmyard.stand.z) * half }
const laneEnd = { x: apron.x, z: rowEnd.z }
const byBin = { x: rowEnd.x, z: farmyard.compost.z - laneOffset }
const front = { x: market.x, z: street.z }
const fromFront = samplePolyline([front, ...toFarm])

// A partner joining a shift can go straight from home to Seabrook.
// Follow the depot road and pass the parked flatbed on the cottage side.
const between = { x: path.x, z: spawns[0].z }
const toDepot = routeUntil(routeUntil(harborRoad, toFarm[0]).reverse(), depotJunction)
// Leave the depot road for the grass before Blue's front door.
const verge = -35.8
const porchWalk = [{ x: verge, z: between.z }, spawns[0]]
const acrossTown = samplePolyline([...marketWalk, ...toDepot, ...porchWalk])
const toAwning = samplePolyline([front, ...toDepot, ...porchWalk])

function closest(road: readonly Point[], at: Point) {
  let index = 0, nearest = Infinity
  for (const [i, point] of road.entries()) {
    const dx = point.x - at.x
    const dz = point.z - at.z
    const gap = dx * dx + dz * dz
    if (gap < nearest) {
      nearest = gap
      index = i
    }
  }
  return index
}

// The map and the short run of gold lights on the ground use the same
// line in travel order. Stop outside the counter, clear of the furniture.
const atStall = { x: farmyard.stall.x, z: west.z }
const atTable = { x: farmyard.table.x, z: west.z }
const toKitchen = [atStall, ...marketWalk, ...toFarm].reverse()
const atBin = { x: farmyard.compost.x, z: byBin.z }
const toBin = [atTable, ...marketWalk, ...routeUntil(toFarm, byBin), atBin]
const toInes = [produceCounter, { x: produceCounter.x, z: street.z }, ...toFarm].reverse()

export function farmTrail({ basket, farmWork }: Pick<Snapshot, 'basket' | 'farmWork'>, id: number) {
  if (basket && 'carrier' in basket && basket.carrier === id) return 'goods' in basket ? toKitchen : toBin
  if (farmWork.barrow?.handler === id && farmWork.progress.load) return toInes
}

const passedLight = 2.75

export function firstFarmLight(points: readonly Point[], at: Point) {
  const i = closest(points, at)
  return points[i] && distance(points[i], at) < passedLight ? i + 1 : i
}

function nearHome(at: Point) {
  return crewHomes.some(({ chest }) => distance(at, chest) < porch)
}

const sameSpot = (a: Point, b: Point) => a.x === b.x && a.z === b.z

function byWater(at: Point, destination: Point, side: number, alongside: boolean) {
  const bin = sameSpot(destination, farmyard.compost)
  if (distance(at, destination) < (bin ? binReach : tapReach)) return
  if (bin && !alongside && Math.abs(at.x - farmyard.pump.x) < laneOffset - corner) return { x: side, z: rowEnd.z }
  if (Math.abs(at.z - destination.z) > corner) return { x: side, z: destination.z }
}

// The pump and the bin form one short island between the beds and the
// lane. Stay on the same side until level with a tap, or finish crossing
// at the north end before turning south towards the hens.
function aroundPump(at: Point, destination: Point, uphill: boolean, toPen: boolean) {
  if (distance(at, farm) > yard || at.z < byBin.z) return
  const west = at.x < farmyard.pump.x
  const alongside = at.z < rowEnd.z - corner
  const side = farmyard.pump.x + (west ? -laneOffset : laneOffset)
  if (!uphill) return west && alongside ? byBin : undefined
  if (sameSpot(destination, farmyard.compost) || sameSpot(destination, farmyard.pump))
    return byWater(at, destination, side, alongside)
  if (destination.x < rowEnd.x) {
    if (!west && alongside) return laneEnd
    if (at.x > rowEnd.x + corner) return rowEnd
  }
  else if (toPen) {
    if (west && alongside) return rowEnd
    if (!alongside && at.x < farmyard.pump.x + corner) return laneEnd
  }
  else if (alongside && destination.z > rowEnd.z) return { x: side, z: rowEnd.z }
}

const benchSide = farmSizes.bench.w * half + corner
const benchEnd = farmSizes.bench.d * half + corner

// The sheep path passes behind the packing bench. A basket packed from
// that side first needs to clear the end of the bench.
function pastBench(at: Point, destination: Point) {
  const { bench } = farmyard
  if (destination.z >= bench.z || at.z <= bench.z - benchEnd || Math.abs(at.x - bench.x) > benchSide + corner) return
  const side = distance(destination, farm) < yard && destination.x < bench.x ? -1 : 1
  const end = bench.x + benchSide * side
  if (at.z > bench.z && side * (at.x - bench.x) < benchSide - half * corner)
    return { target: { x: end, z: at.z }, line: 'Round the packing bench' }
  if (Math.abs(at.x - bench.x) >= benchSide - half * corner && (destination.x - at.x) * (bench.x - at.x) > 0)
    return { target: { x: at.x, z: bench.z - benchEnd }, line: 'Past the end of the bench' }
}

function nearBend(at: Point, destination: Point, uphill: boolean, toCourt: boolean, toFront: boolean) {
  const toPen = uphill && penFronts.some((front) => sameSpot(front, destination))
  if (toPen && distance(at, farm) < yard && at.x > apron.x && Math.abs(at.z - destination.z) > corner && distance(at, destination) >= penReach)
    return { target: { x: destination.x - inFront, z: destination.z }, line: 'Along the feeding rails' }
  const cornerOfBeds = aroundPump(at, destination, uphill, toPen)
  if (cornerOfBeds) return { target: cornerOfBeds, line: 'Pass the pump beside the beds' }
  if (!uphill && at.z > farmyard.bench.z && at.x < apron.x - corner) return { target: apron, line: 'Join the gravel lane' }
  const home = nearHome(destination)
  if (uphill && nearHome(at) && at.z < 0 && Math.abs(at.x - path.x) > corner) return { target: between, line: 'Between the cottages' }
  if (home && at.z < 0 && at.z > between.z + half && Math.abs(at.x - path.x) < arch)
    return { target: between, line: 'Between the cottages' }
  return marketBend(at, uphill || home || toFront, toCourt, toFront)
}

function marketBend(at: Point, fromCourt: boolean, toCourt: boolean, toFront: boolean) {
  if (toFront && at.x <= west.x + corner && at.z < market.z + corner && at.x >= west.x - arch)
    return { target: street, line: 'Past the end of the market' }
  if (toCourt && at.z >= market.z && at.z < street.z && at.x > west.x + corner)
    return { target: { x: west.x, z: at.z }, line: 'Past the end of the market' }
  if ((fromCourt && at.z < farmyard.sign.z && at.x > west.x + corner)
    || (toCourt && at.z > west.z + corner && at.z < street.z && Math.abs(at.x - west.x) < arch))
    return { target: west, line: 'Round the west corner of the market' }
}

// Once past the west post, stay in the aisle until the right counter
// is within reach. Cutting diagonally grazes the neighbouring stall.
function inCourtyard(at: Point) {
  return distance(at, farmyard.table) < courtyard
    && (at.z <= west.z + corner || (at.x > west.x + corner && at.z < farmyard.stall.z))
}

// You can serve from either side. From the far side pass the end of
// the table first, then turn into the aisle in front of the stalls.
function pastTable(at: Point, destination: Point) {
  if (destination.z < west.z || at.z >= west.z - corner || !inCourtyard(at)) return
  const end = at.x < farmyard.table.x ? west : east
  const behind = at.z < farmyard.table.z && Math.abs(at.x - farmyard.table.x) < tableEnd - corner
  return { target: behind ? { x: end.x, z: at.z } : end, line: 'Round the long table' }
}

function alongAisle(at: Point, destination: Point) {
  if (Math.abs(at.x - destination.x) <= inFront) return
  const place = destination.z < west.z ? 'table' : destination.x < farmyard.kitchen.x ? 'stall' : 'kitchen'
  if (place === 'table' ? distance(at, destination) < standReach : marketCounterAt(at) === place) return
  const names = { table: 'long table', stall: 'Farmers Market', kitchen: 'Market Kitchen' }
  return { target: { x: destination.x, z: west.z }, line: 'Along the stalls to the ' + names[place] }
}

function roadName(target: Point, local: boolean, branch: boolean) {
  if (target.z > turn.z) return 'Island Farm lane'
  if (local) return target.x < toFarm[0].x ? 'Harbor Depot road' : 'High Street'
  if (branch && target.z < fork.z) return 'Juniper trail'
  return target.x < toFarm[0].x ? 'Highwood fire road' : 'High Street'
}

function directions(at: Point, destination: Point, uphill: boolean, home: boolean, toFront: boolean, parked: boolean) {
  const branch = home || (uphill && (nearHome(at) || (at.x < 0 && distance(at, fromHome[closest(fromHome, at)]) < rejoin)))
  const from = branch ? fromHome : toFront || (uphill && distance(at, market) < courtyard && at.z > 0) ? fromFront : fromMarket
  const village = toFront ? toAwning : acrossTown
  const local = !uphill && distance(at, village[closest(village, at)]) < distance(at, from[closest(from, at)])
  const road = local ? village : from
  const i = closest(road, at)
  const end = closest(road, destination)
  if (end === i && Math.abs(road[i].z - at.z) < rejoin) return
  const advance = distance(at, road[i]) > rejoin ? 0 : Math.min(stride, Math.abs(end - i))
  const target = road[i + Math.sign(end - i) * advance]
  if (distance(at, target) < 1) return
  const name = roadName(target, local, branch)
  const task = parked ? 'To the basket' : uphill ? 'To the farm' : home ? 'To the cottages' : 'To Seabrook'
  return { target, line: name + ' · ' + task }
}

const trailJunction = closest(fromHome, fork)

// For a handoff partway along the road, use the same turns as a
// delivery towards that end. Someone coming from the cottages stays
// on Juniper trail until they reach the junction with Highwood.
function basketApproach(at: Point, parked: Point) {
  const stop = closest(fromMarket, parked)
  if (distance(fromMarket[stop], parked) > handoff || parked.z > byBin.z || parked.z < farmyard.sign.z) return parked
  const here = closest(fromMarket, at)
  const trail = closest(fromHome, at)
  const onTrail = trail < trailJunction && distance(at, fromHome[trail]) < distance(at, fromMarket[here])
  return here < stop || onTrail ? farm : farmyard.stall
}

// Aim a few steps up the route. Keep each corner until the player can
// see around the building, even if the destination pin is metres away.
export function farmVia(at: Point, stop: Point, parked = false) {
  if (parked && distance(at, stop) < handoff) return
  const destination = parked ? basketApproach(at, stop) : stop
  const uphill = distance(destination, farm) < yard
  const toCourt = distance(destination, farmyard.kitchen) < courtyard
  const home = nearHome(destination)
  const toFront = distance(destination, market) < arch
  if (!uphill && !toCourt && !home && !toFront) return
  const bench = pastBench(at, destination)
  if (bench) return bench
  const table = pastTable(at, destination)
  if (table) return table
  if (toCourt && inCourtyard(at)) return alongAisle(at, destination)
  const bend = nearBend(at, destination, uphill, toCourt, toFront)
  if (bend) return bend
  if (distance(at, destination) < handoff || (uphill && at.z >= byBin.z && distance(at, farm) < yard)) return
  return directions(at, destination, uphill, home, toFront, parked)
}

// Odd jobs stand on open ground around the yard, beside the market court and
// along the road. Walk straight to one in sight. From farther away take the
// road towards its end of the island first.
const openGround = 45

export function jobVia(at: Point, spot: Point) {
  if (distance(at, spot) < openGround) return
  const { bench, stall } = farmyard
  const beside = [bench, stall].find((hub) => distance(hub, spot) < openGround)
  // A signpost partway along the road is on the way to one end or the other.
  return farmVia(at, beside ?? basketApproach(at, spot))
}
