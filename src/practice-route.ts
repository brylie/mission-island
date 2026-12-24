import { practiceStopRadiusM } from './learner-vehicles.ts'
import { buildRoadNetwork } from './road-network.ts'
import { samplePolyline } from './road-shape.ts'
import { farmLane } from './routes.ts'
import { starterTrailLayout } from './worlds/starter/layout/routes.ts'
import { distance, type Point, type Pose } from './world.ts'
import { harborJobSites, learnerVehicleLayout } from './worlds/starter/layout/places.ts'
import { starterRoads } from './worlds/starter/layout/roads.ts'

interface Node extends Point {
  links: Node[]
  metres: number
  next?: Node
}

function closest(nodes: Node[], point: Point) {
  let best = nodes[0], gap = Infinity
  for (const node of nodes) {
    const dx = node.x - point.x, dz = node.z - point.z
    const squared = dx * dx + dz * dz
    if (squared < gap) {
      best = node
      gap = squared
    }
  }
  return best
}

function join(a: Node, b: Node) {
  a.links.push(b)
  b.links.push(a)
}

function chain(points: readonly Point[]) {
  const nodes = points.map(({ x, z }): Node => ({ x, z, links: [], metres: Infinity }))
  nodes.forEach((node, i) => {
    if (i) join(node, nodes[i - 1])
  })
  return nodes
}

// Only the junctions used by road grading connect neighbouring roads.
// The gravel branch starts on the Highwood fire road, beyond Pinewoods.
function drivingGraph() {
  const network = buildRoadNetwork(starterRoads)
  const roads = network.roads.map((road) => chain(road.samples))
  for (const { branch, end, host, hostSample } of network.junctions) {
    join(roads[branch].at(end === 'start' ? 0 : -1)!, roads[host][hostSample])
  }
  const lane = chain(samplePolyline(farmLane.points))
  const bay = chain(samplePolyline([...starterTrailLayout.machinery.points]))
  const highwood = network.roads.findIndex(({ id }) => id === 'fire-road')
  join(lane[0], closest(roads[highwood], lane[0]))
  join(bay[0], closest(lane, bay[0]))
  const nodes = [...roads.flat(), ...lane, ...bay]
  const { park, stops } = learnerVehicleLayout.tractor
  for (const point of [park, harborJobSites.farmDrop, ...stops]) {
    const entrance = closest(nodes, point)
    if (distance(point, entrance) <= practiceStopRadiusM) continue
    const lane = chain(samplePolyline([entrance, point]))
    join(entrance, lane[0])
    nodes.push(...lane)
  }
  return nodes
}

let graph: Node[] | undefined
let destination: Point | undefined
let path: Node[] = []
let lastX = Infinity, lastZ = Infinity

// Propagate distances back from a new stop once. Missing a turn then just
// means picking up the next pointer at a different spot on the same graph.
function routeFrom(vehicle: Point, stop: Point) {
  graph ??= drivingGraph()
  if (destination !== stop) {
    destination = stop
    path = []
    for (const node of graph) {
      node.metres = Infinity
      node.next = undefined
    }
    const end = closest(graph, stop)
    end.metres = distance(end, stop)
    const queue = [end]
    for (const node of queue) {
      for (const link of node.links) {
        const via = node.metres + distance(node, link)
        if (via >= link.metres) continue
        link.metres = via
        link.next = node
        queue.push(link)
      }
    }
  }
  if (path.length && vehicle.x === lastX && vehicle.z === lastZ) return path
  lastX = vehicle.x
  lastZ = vehicle.z
  const start = closest(graph, vehicle)
  if (path[0] !== start) {
    path = []
    for (let node: Node | undefined = start; node; node = node.next) path.push(node)
  }
  return path
}

const bendSpanM = 7
const turnThreshold = 0.45
const reverseThreshold = 2.26
const rejoinM = 6
const heading = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z)
const turn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

function cue(vehicle: Pose, stop: Point, road: Node[]) {
  const start = road[0]
  if (distance(vehicle, stop) <= practiceStopRadiusM) return 'Stop in the ring'
  if (distance(start, vehicle) > rejoinM || !Number.isFinite(start.metres)) return 'Rejoin the dots'
  let before = start, ahead = 0
  for (const point of road) {
    while (ahead < road.length - 1 && point.metres - road[ahead].metres < bendSpanM) ahead++
    const after = road[ahead]
    if (point.metres <= practiceStopRadiusM) break
    while (before.next && before.next.metres - point.metres >= bendSpanM) before = before.next
    const gap = start.metres - point.metres
    const incoming = gap < bendSpanM ? vehicle.heading : heading(before, point)
    const outgoing = heading(point, after === point ? stop : after)
    const angle = turn(outgoing - incoming)
    if (Math.abs(angle) < turnThreshold) continue
    const action = Math.abs(angle) > reverseThreshold ? '↶ Turn around' : angle > 0 ? '→ Right' : '← Left'
    return gap < bendSpanM ? action : `${action} in ${Math.round(gap)} m`
  }
  return `Ring in ${Math.round(start.metres)} m`
}

export function practiceRouteView(vehicle: Pose, stop: Point) {
  const road = routeFrom(vehicle, stop)
  return { road, cue: cue(vehicle, stop, road) }
}
