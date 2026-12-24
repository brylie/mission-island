import { starterMapLook as look } from './assets/geometry/starter-map'
import { inSkiff } from './actions'
import { defaultAppearance, shirtColor } from './crew-appearance'
import { farm, market } from './farm'
import { drawFarmMap } from './farm-order-ui'
import { farmTrail } from './farm-route'
import { activeJob, deliveryDrop, jobBoard } from './jobs'
import { drawOddJobs, oddJobFrame, oddJobMapLabel } from './odd-job-map'
import { oddWorkLook } from './assets/geometry/odd-jobs'
import { materialsWaypoint } from './materials-work'
import type { Player, Snapshot } from './protocol'
import { learnerVehicleIds, practiceStop } from './learner-vehicles'
import { practiceDots } from './assets/geometry/starter-cues'
import { practiceRouteView } from './practice-route'
import { drawRidgeMap } from './ridge-ui'
import { footpaths, roads, walkways } from './routes'
import { northernRegions, starterDiscoveries } from './scenery'
import { boundaryBuoys, buoyBoundaryPoint, coastBounds, coastSegments, coastalSurface, groundHeight, offshoreLimitMetres, waterLevel } from './terrain'
import { gradedRoads } from './roads'
import { type Point, crewHomes, ferryTerminal, harbor, lookout } from './world'
import { fireWatches } from './fire-watch'
import { radians } from './watch-bearings'
import { fireCentre } from './wildfire'
import { playerColors } from './assets/crew'

type MapDot = (x: number, z: number, color: string, radius: number) => void

const half = 0.5
const fullTurn = Math.PI + Math.PI
const coast = coastBounds()
const mapCentre = { x: (coast.east + coast.west) * half, z: (coast.north + coast.south) * half }
const mapWidth = coast.east - coast.west + look.margin
const mapHeight = coast.north - coast.south + look.margin
const boundaryRing = Array.from({ length: coastSegments }, (_, i) => buoyBoundaryPoint(i * fullTurn / coastSegments))
const rgbChannels = 4
const hexRadix = 16
const hexChannel = 2
const opaque = 255
const sandShare = 0.5

function rgb(hex: string) {
  return [1, 1 + hexChannel, 1 + hexChannel + hexChannel].map((start) => Number.parseInt(hex.slice(start, start + hexChannel), hexRadix))
}

// The land, painted once per map size from the ground itself, so coves, straits
// and islets show as they are.
const farmTrailWidth = 2.45
const landLayers = new Map<string, HTMLCanvasElement>()
const layersKept = 6
function landLayer(width: number, height: number, scale: number, centre: Point) {
  const key = `${width}x${height}@${scale}:${centre.x},${centre.z}`
  const cached = landLayers.get(key)
  if (cached) return cached
  const layer = document.createElement('canvas')
  Object.assign(layer, { width, height })
  const paint = layer.getContext('2d')
  if (!paint) return layer
  const image = paint.createImageData(width, height)
  const sand = rgb(look.land.sand), grass = rgb(look.land.grass), high = rgb(look.land.high)
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const point = { x: centre.x + (px + half - width * half) / scale, z: centre.z - (py + half - height * half) / scale }
      const ground = groundHeight(point)
      if (ground < waterLevel) continue
      const rise = Math.min(1, (ground - waterLevel) / look.land.reliefMetres)
      const base = coastalSurface(point, ground).sand >= sandShare ? sand : grass.map((c, k) => c + (high[k] - c) * rise)
      image.data.set([...base, opaque], (py * width + px) * rgbChannels)
    }
  }
  paint.putImageData(image, 0, 0)
  // Close-ups of finished jobs are let go, oldest first. The whole island is simply painted again.
  if (landLayers.size >= layersKept) landLayers.delete(landLayers.keys().next().value!)
  landLayers.set(key, layer)
  return layer
}

function drawShift(state: Snapshot, dot: MapDot, ring: MapDot) {
  const wildfire = state.events.fire
  if (wildfire?.located) {
    const centre = fireCentre(wildfire)
    ring(centre.x, centre.z, look.wildfire.ring, look.wildfire.ringRadius)
    dot(centre.x, centre.z, look.wildfire.color, look.wildfire.radius)
  }
  if (state.mission === 'fire') dot(lookout.x, lookout.z, look.fire.color, look.fire.radius)
  else {
    const drop = deliveryDrop(state)
    if (drop) {
      dot(harbor.x, harbor.z, look.harbor.color, look.harbor.radius)
      dot(drop.x, drop.z, look.delivery.color, look.delivery.radius)
    }
  }
}

function drawWork(state: Snapshot, local: Player | undefined, dot: MapDot) {
  const marketOrder = activeJob(state)?.kind === 'market'
  dot(market.x, market.z, marketOrder ? look.market.activeColor : look.market.color, marketOrder ? look.market.activeRadius : look.market.radius)
  if (state.mission === 'complete' && !state.jobs.active && !state.oddJobs?.active) dot(jobBoard.x, jobBoard.z, look.jobBoard.color, look.jobBoard.radius)
  const supplies = local && materialsWaypoint(state, local)
  if (supplies) dot(supplies.x, supplies.z, look.supplies.color, look.supplies.radius)
  drawFarmMap(state, dot)
  drawRidgeMap(state, dot)
}

function drawFarmTrail(state: Snapshot, id: number, drawRoute: (points: readonly Point[], width: number, color: string) => void) {
  const trail = farmTrail(state, id)
  if (trail) drawRoute(trail, farmTrailWidth, '#ffda69')
}

function drawIslandPaths(drawRoute: (points: readonly { x: number, z: number }[], width: number, color: string) => void) {
  for (const { points, surface } of footpaths) {
    const { width, color } = look.paths[surface]
    drawRoute(points, width, color)
  }
  const { pavement, road, dirt } = look.paths
  for (const { points } of walkways) drawRoute(points, pavement.width, pavement.color)
  for (const path of roads) drawRoute(path, road.width, road.color)
  for (const { profile } of gradedRoads()) drawRoute(profile, dirt.edge.width, dirt.edge.color)
  for (const { profile } of gradedRoads()) drawRoute(profile, dirt.width, dirt.color)
}

// Learner vehicles carry a letter as well as their paint, and the stop for
// anyone aboard draws as a hollow ring.
function drawLearners(ink: CanvasRenderingContext2D, state: Snapshot, local: Player | undefined, mx: (x: number) => number, mz: (z: number) => number, freeDrive: boolean) {
  const { learners, practiceStop: ring } = look
  ink.textAlign = 'center'
  ink.textBaseline = 'middle'
  ink.font = learners.font
  for (const vehicleId of learnerVehicleIds) {
    const { x, z } = state.vehicles[vehicleId]
    ink.fillStyle = learners[vehicleId]
    ink.fillRect(mx(x) - learners.width * half, mz(z) - learners.height * half, learners.width, learners.height)
    ink.fillStyle = learners.letterColor
    ink.fillText(learners.letters[vehicleId], mx(x), mz(z))
  }
  if (!local?.seat || !local.vehicle || freeDrive) return
  const stop = practiceStop(local.vehicle, state.practice[local.vehicle])
  if (!stop) return
  const { road } = practiceRouteView(state.vehicles[local.vehicle], stop)
  ink.save()
  ink.lineCap = 'round'
  ink.setLineDash([0, practiceDots.mapGap])
  ink.beginPath()
  for (const point of road) ink.lineTo(mx(point.x), mz(point.z))
  for (const [color, width] of [[ring.outline, practiceDots.mapOutline], [ring.color, practiceDots.mapWidth]] as const) {
    ink.lineWidth = width
    ink.strokeStyle = color
    ink.stroke()
  }
  ink.restore()
  ink.lineWidth = ring.lineWidth
  for (const [color, grow] of [[ring.outline, ring.lineWidth], [ring.color, 0]] as const) {
    ink.strokeStyle = color
    ink.beginPath()
    ink.arc(mx(stop.x), mz(stop.z), ring.radius + grow * half, 0, fullTurn)
    ink.stroke()
  }
  ink.fillStyle = ring.color
  ink.beginPath()
  ink.arc(mx(stop.x), mz(stop.z), ring.dot, 0, fullTurn)
  ink.fill()
}

function drawSail(ink: CanvasRenderingContext2D, target: Point | undefined, mx: (x: number) => number, mz: (z: number) => number) {
  if (target) {
    const { size, fill, edge, width } = look.sail
    const x = mx(target.x), y = mz(target.z)
    ink.beginPath()
    ink.moveTo(x, y)
    ink.lineTo(x, y - size - size)
    ink.lineTo(x + size, y - size - size)
    ink.lineTo(x + size * half, y - size - size * half)
    ink.lineTo(x + size, y - size)
    ink.lineTo(x, y - size)
    ink.lineWidth = width
    ink.strokeStyle = edge
    ink.fillStyle = fill
    ink.stroke()
    ink.fill()
  }
}

function drawMarks(ink: CanvasRenderingContext2D, state: Snapshot, mx: (x: number) => number, mz: (z: number) => number) {
  const { size, outline, lineWidth, centre, centreRadius } = look.crewMark
  ink.lineWidth = lineWidth
  ink.strokeStyle = outline
  for (const mark of state.marks) {
    const x = mx(mark.x), y = mz(mark.z)
    ink.fillStyle = playerColors[mark.playerId % playerColors.length]
    ink.beginPath()
    ink.moveTo(x, y - size)
    ink.lineTo(x + size, y)
    ink.lineTo(x, y + size)
    ink.lineTo(x - size, y)
    ink.closePath()
    ink.fill()
    ink.stroke()
    ink.fillStyle = centre
    ink.beginPath()
    ink.arc(x, y, centreRadius, 0, fullTurn)
    ink.fill()
  }
}

const { map: { ring: searchRing, place: placeName, urgent } } = oddWorkLook

// A light fill and a dark edge under the ring keep it readable on every land colour.
function drawSearch(ink: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  ink.beginPath()
  ink.arc(x, y, Math.max(searchRing.least, radius), 0, fullTurn)
  ink.fillStyle = searchRing.fill
  ink.fill()
  for (const [color, width] of [[look.paths.dirt.edge.color, searchRing.under], [urgent, searchRing.width]] as const) {
    ink.strokeStyle = color
    ink.lineWidth = width
    ink.stroke()
  }
}

// The map has closed in, so it says where.
function drawPlaceName(ink: CanvasRenderingContext2D, name: string) {
  ink.font = placeName.font
  ink.textAlign = 'center'
  ink.textBaseline = 'bottom'
  ink.lineWidth = placeName.edgeWidth
  ink.strokeStyle = placeName.edge
  ink.fillStyle = placeName.color
  const { width, height } = ink.canvas
  ink.strokeText(name, width * half, height - placeName.inset)
  ink.fillText(name, width * half, height - placeName.inset)
}

const mapName = 'Map with crew, truck and skiff positions'
function describe(map: HTMLCanvasElement, work: string) {
  const label = work ? `${mapName}. ${work}` : mapName
  if (map.getAttribute('aria-label') !== label) map.setAttribute('aria-label', label)
}

function drawBearings(ink: CanvasRenderingContext2D, state: Snapshot, mx: (x: number) => number, mz: (z: number) => number, ring: MapDot) {
  // Even the westernmost sightline must reach the far shore. Let the
  // canvas trim it, so the end of a lone line never gives the range away.
  const bearingReach = Math.hypot(mapWidth, mapHeight)
  if (state.events.fire) for (const watch of fireWatches) {
    ring(watch.x, watch.z, look.wildfire.ring, look.wildfire.radius)
    const degrees = state.events.fire.bearings?.[watch.id]
    if (degrees === undefined) continue
    ink.beginPath()
    ink.moveTo(mx(watch.x), mz(watch.z))
    ink.lineTo(mx(watch.x + Math.sin(radians(degrees)) * bearingReach), mz(watch.z + Math.cos(radians(degrees)) * bearingReach))
    ink.stroke()
  }
}

// The whole island, the water around it from the skiff, or the ground of the odd job the player is on.
function viewOf(map: HTMLCanvasElement, id: number, afloat: boolean | undefined, state: Snapshot | undefined) {
  const { width, height } = map
  const offshore = afloat ? offshoreLimitMetres + offshoreLimitMetres : 0
  const wholeScale = Math.min(width / (mapWidth + offshore), height / (mapHeight + offshore))
  const frame = state && !afloat ? oddJobFrame(state, id, wholeScale, map) : undefined
  if (!frame) return { scale: wholeScale, centre: mapCentre }
  return { frame, scale: Math.min(width / frame.width, height / frame.height), centre: frame.centre }
}

export function drawIslandMap(map: HTMLCanvasElement, id: number, state?: Snapshot, freeDrive = false, target?: Point) {
  const ink = map.getContext('2d')
  if (!ink) return
  const { width, height } = map
  const local = state?.players.find((player) => player.id === id)
  const afloat = local && inSkiff(local.seat)
  const { frame, scale, centre } = viewOf(map, id, afloat, state)
  const mx = (x: number) => width * half + (x - centre.x) * scale
  const mz = (z: number) => height * half - (z - centre.z) * scale
  const dot = (x: number, z: number, color: string, radius: number) => {
    ink.fillStyle = color
    ink.beginPath()
    ink.arc(mx(x), mz(z), radius, 0, fullTurn)
    ink.fill()
  }
  const traceBoundary = () => {
    ink.beginPath()
    for (const [i, { x, z }] of boundaryRing.entries()) {
      if (i === 0) ink.moveTo(mx(x), mz(z))
      else ink.lineTo(mx(x), mz(z))
    }
    ink.closePath()
  }
  ink.fillStyle = look.water
  ink.fillRect(0, 0, width, height)
  if (afloat) {
    traceBoundary()
    ink.strokeStyle = look.boundary.color
    ink.lineWidth = look.boundary.lineWidth
    ink.stroke()
    for (const { x, z } of boundaryBuoys) dot(x, z, look.boundary.buoy.color, look.boundary.buoy.radius)
  }
  ink.drawImage(landLayer(width, height, scale, centre), 0, 0)
  for (const region of northernRegions) {
    dot(region.at.x, region.at.z, region.color, region.spread * scale * look.regionSpread)
  }
  for (const region of starterDiscoveries) if (local?.discoveries?.includes(region.id)) {
    dot(region.site.x, region.site.z, look.discovery.color, look.discovery.radius)
  }
  ink.lineJoin = 'round'
  ink.lineCap = 'round'
  const drawRoute = (points: readonly Point[], width: number, color: string) => {
    ink.lineWidth = width
    ink.strokeStyle = color
    ink.beginPath()
    for (const [i, { x, z }] of points.entries()) {
      if (i === 0) ink.moveTo(mx(x), mz(z))
      else ink.lineTo(mx(x), mz(z))
    }
    ink.stroke()
  }
  drawIslandPaths(drawRoute)
  ink.fillStyle = look.north.color
  ink.font = look.north.font
  ink.textAlign = 'center'
  ink.textBaseline = 'top'
  ink.fillText(look.north.text, width * half, look.north.inset)
  if (!state) return
  drawFarmTrail(state, id, drawRoute)
  const ring = (x: number, z: number, color: string, radius: number) => {
    ink.strokeStyle = color
    ink.lineWidth = look.wildfire.ringWidth
    ink.beginPath()
    ink.arc(mx(x), mz(z), radius, 0, fullTurn)
    ink.stroke()
  }
  drawBearings(ink, state, mx, mz, ring)
  drawShift(state, dot, ring)
  ink.fillStyle = look.truck.color
  ink.fillRect(mx(state.truck.x) - look.truck.width * half, mz(state.truck.z) - look.truck.height * half, look.truck.width, look.truck.height)
  drawLearners(ink, state, local, mx, mz, freeDrive)
  if (state.skiff) dot(state.skiff.x, state.skiff.z, look.skiff.color, look.skiff.radius)
  dot(farm.x, farm.z, look.farm.color, look.farm.radius)
  dot(ferryTerminal.x, ferryTerminal.z, look.ferry.color, look.ferry.radius)
  drawWork(state, local, dot)
  drawOddJobs(state, id, dot, (at, metres) => drawSearch(ink, mx(at.x), mz(at.z), metres * scale))
  const home = crewHomes[id]
  if (home) dot(home.chest.x, home.chest.z, look.chest.color, look.chest.radius)
  for (const player of state.players) {
    if (!player.connected) continue
    dot(player.x, player.z, look.player.border, look.player.radius)
    dot(player.x, player.z, shirtColor(player.appearance ?? defaultAppearance, player.appearanceBase ?? player.id).color, look.player.fillRadius)
  }
  drawSail(ink, target, mx, mz)
  drawMarks(ink, state, mx, mz)
  if (frame) drawPlaceName(ink, frame.name)
  describe(map, oddJobMapLabel(state, id))
}
