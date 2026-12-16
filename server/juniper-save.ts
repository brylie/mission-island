import { lanternWater as pond } from '../src/assets/geometry/lantern-site.ts'
import { inPool, overRace, onLanding } from '../src/lantern-water.ts'
import { runnerFootprint, walkFootprints } from '../src/curiosity-sites.ts'
import { foldSolids } from '../src/sky-fold.ts'
import { loftFootprints } from '../src/boat-loft.ts'
import { approachBirch, gardens, junctionRowan, shoreTrees } from '../src/assets/geometry/seabrook-gardens.ts'
import { walkFootings } from '../src/assets/geometry/sailmakers-walk.ts'
import { waitingRoom } from '../src/assets/geometry/packet-office.ts'
import { bench, countingDesk } from '../src/mill-hall.ts'
import { marketCover } from '../src/outfitter-site.ts'
import { lockerSolids } from '../src/oilskin-locker.ts'
import { postSolids } from '../src/post-perches.ts'
import { pastureSolids } from '../src/pasture-solids.ts'
import { passageSolids } from '../src/passage-solids.ts'
import { playgroundSolids } from '../src/playgrounds.ts'
import { greenFootprints, printStand, tallyStand } from '../src/garden-sites.ts'
import { fireWatches } from '../src/fire-watch.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { groundHeight, walkingHeight } from '../src/terrain.ts'
import { distance, offset, type Point } from '../src/world.ts'
import { greenHomes, retiredWatch as oldWatch } from '../src/worlds/starter/layout/places.ts'
import { stackedOn } from './crate-seat.ts'
import { layouts } from './juniper-layout.ts'
import type { IslandSave } from './save.ts'

const half = 0.5
const truckRadius = 3.3
const learnerRadius = 2.8
const looseRadius = 0.65
const marchStep = 1
const maxSearch = 46
const directions = 16
const newObstacles = [...playgroundSolids, ...[approachBirch, junctionRowan].map(([x, z]) => ({ x, z, w: gardens.trunkWidth, d: gardens.trunkWidth }))]
const oldStairLength = 9
const oldCabReach = 2.6
const footprints = [
  ...greenHomes,
  ...greenFootprints,
  ...fireWatches.map(({ x, z, geometry: { stairOuter, deck } }) => ({
    x,
    z: z + (stairOuter[2] + deck.area[3]) * half,
    w: deck.area[1] - deck.area[0],
    d: deck.area[3] - stairOuter[2],
  })),
]

const waterfront = [...walkFootings, ...shoreTrees.map(([x, z]) => ({ x, z, w: gardens.trunkWidth, d: gardens.trunkWidth }))]
const newLots = [
  ['windRail', [runnerFootprint]],
  ['walkSites', walkFootprints],
  ['westFold', foldSolids],
  ['packetOffice', [waitingRoom.site, tallyStand]],
  ['countingDesk', [countingDesk, bench]],
  ['printStand', [printStand]],
  ['shoreWalk', waterfront],
  ['outfitter', [marketCover]],
  ['lockers', lockerSolids],
  ['counter', postSolids],
  ['croft', pastureSolids],
  ['passage', passageSolids],
  ['playgrounds', newObstacles],
] as const

function needsRoom(point: Point, radius: number, layout?: IslandSave) {
  const close = ({ x, z, w, d }: { x: number, z: number, w: number, d: number }) =>
    Math.abs(point.x - x) <= w * half + radius && Math.abs(point.z - z) <= d * half + radius
  if (newLots.some(([flag, lots]) => !layout?.[flag] && lots.some(close))) return true
  if (!layout?.mill && (close(pond.hall) || inPool(point) || overRace(point) || onLanding(point))) return true
  return (!layout?.loft && loftFootprints.some(close)) || (!layout?.green && footprints.some(close))
}

function oldSteps(point: Point) {
  return Math.abs(point.x - oldWatch.x) <= oldCabReach && point.z >= oldWatch.z - oldStairLength && point.z <= oldWatch.z + oldCabReach
}

// Only the first restore of an earlier layout can move a parked vehicle. Translate
// seats and the complete bed stack with it. Avoid both the new walls and parked neighbours.
export function prepareJuniperSave(original?: IslandSave) {
  if (!original || layouts.every((key) => original[key])) return original
  const save = structuredClone(original)
  for (const key of layouts) save[key] = true
  const { truck, vehicles, items } = save.world
  const crew = save.crew.map(({ player }) => player)
  const fleet = [truck, ...Object.values(vehicles ?? {})]
  const loose = items.filter((item) => item.holder === null && !item.delivered && !item.stowed)
  const crates = loose.filter((item) => item.kind === 'crate')
  const riding = stackedOn(loose.filter((item) => item.onBed), crates)
  const moved = new Set<Point>()
  const pads: { point: Point, radius: number }[] = fleet.map((point) => ({ point, radius: point === truck ? truckRadius : learnerRadius }))

  for (const point of [...loose, ...crew]) pads.push({ point, radius: looseRadius })

  function clear(point: Point, radius: number, together: (Point & { y?: number })[]) {
    if (!needsRoom(point, radius, original)) return
    const group = new Set<Point>(together)
    for (let gap = marchStep; gap <= maxSearch; gap += marchStep) {
      for (let i = 0; i < directions; i++) {
        const heading = Math.PI + i * (Math.PI + Math.PI) / directions
        const at = offset({ ...point, heading }, 0, gap)
        if (needsRoom(at, radius) || !canOccupyGround(at, radius, 0)
          || pads.some((pad) => !group.has(pad.point) && distance(pad.point, at) < pad.radius + radius)) continue
        const dx = at.x - point.x, dz = at.z - point.z, dy = groundHeight(at) - groundHeight(point)
        for (const body of together) {
          body.x += dx
          body.z += dz
          if (body.y !== undefined) body.y += dy
          moved.add(body)
        }
        return
      }
    }
  }

  clear(truck, truckRadius, [truck, ...riding, ...crew.filter((p) => p.onBed || p.truckSurface || (!p.vehicle && (p.seat === 'driver' || p.seat === 'passenger')))])
  for (const [id, vehicle] of Object.entries(vehicles ?? {})) {
    if (vehicle) clear(vehicle, learnerRadius, [vehicle, ...crew.filter((p) => p.vehicle === id)])
  }
  // Move the lowest member first even if the top was the first crate
  // picked up. stackedOn then keeps the tower together for the journey.
  for (const body of [...loose.toSorted((a, b) => a.y - b.y), ...crew]) {
    if (moved.has(body) || ('kind' in body && riding.has(body))) continue
    if (!original.green && oldSteps(body)) body.y = walkingHeight(body) + ('kind' in body ? looseRadius : 0)
    if ('seat' in body && body.seat) continue
    if ('kind' in body && body.kind === 'crate') clear(body, looseRadius, [...stackedOn([body], crates)])
    else clear(body, looseRadius, [body])
    // Feet translated off an old lid no longer have a case under them.
    if ('seat' in body && body.grounded && moved.has(body)) body.y = walkingHeight(body)
  }
  return save
}
