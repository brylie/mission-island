import type { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { createPoseBlender } from '../animals/animal-behavior'
import { createAnimal } from '../animals/animal-rig'
import { habitatResources, habitatSandbox, habitatSim, habitatSpecies } from '../assets/recipes/habitat-ecology'
import { mixHex } from '../debug-overlays/registry'
import { buildHabitatGrid, cellAt, cellCentre, resourceIds, speciesIds, type HabitatCell, type HabitatGrid, type ResourceId, type SpeciesId } from '../habitat/habitat-grid'
import { advanceHabitat, createHabitat, habitatPose, habitatSummary, type HabitatAnimal, type HabitatState } from '../habitat/habitat-sim'
import type { MeshFactory } from '../island-meshes'
import type { Weather } from '../protocol'
import { groundHeight } from '../terrain'
import { daySeconds, weatherAt } from '../weather'
import type { Point } from '../world'
import { highwoodSample } from '../worlds/starter/highwood-habitat-source'
import { control, range, type Entry, type Values } from './subject'

// A patch of real Highwood ground run as a living habitat (docs/design/living-habitats.md): food
// grows and is eaten, and voles, an owl and fritillaries find it, hide, hunt, arrive and move on.
// Change the seed, the hour, the rain, a walker or the ground itself and watch what follows
// (docs/workbench.md#run-a-living-habitat).

const { sites, areaM, cellM, hours, edit, walker, tile, pin, ramps, habitatColors, speciesColors, followRadiusM, percent } = habitatSandbox
const { stepS, half } = habitatSim
type SiteId = keyof typeof sites
type View = (cell: HabitatCell, index: number, state: HabitatState) => string

const fullTurn = Math.PI + Math.PI
const coordinatesPerVertex = 3
const cornersPerCell = 4
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const
const cellTriangles = [0, 1, cornersPerCell - 1, 1, cornersPerCell - 1 - 1, cornersPerCell - 1] as const
const clockWeather = 'clock'
const wholePatch = 'patch'
const noView = 'none'
const suitsPrefix = 'suits:'

// The stage's sky follows the patch's own clock, which runs faster than the Workbench's.
let sky: Weather = { hour: hours.noon, rain: 0 }

const siteOf = (values: Values) => sites[String(values.site) as SiteId] ?? sites.brackenSlope
const shade = ([from, to]: readonly [string, string], share: number) => mixHex(from, to, share)
const name = (id: SpeciesId) => habitatSpecies[id].name

const views: Record<string, View> = {
  habitat: (cell) => habitatColors[cell.habitat],
  cover: (cell) => shade(ramps.cover, cell.cover),
  canopy: (cell) => shade(ramps.canopy, cell.canopy),
  wetness: (cell) => shade(ramps.wetness, cell.wetness),
  ...Object.fromEntries(resourceIds.map((id): [string, View] => [id, (_, index, state) => shade(ramps[id], state.stocks[id][index])])),
  ...Object.fromEntries(speciesIds.map((id): [string, View] => [suitsPrefix + id, (cell) => shade(ramps.suits, cell.suits[id])])),
}
const liveViews = new Set<string>(resourceIds)

const viewChoices = {
  habitat: 'Habitat',
  cover: 'Ground cover',
  canopy: 'Canopy',
  wetness: 'Soil water',
  ...Object.fromEntries(resourceIds.map((id) => [id, 'Food: ' + habitatResources[id].label.toLowerCase()])),
  ...Object.fromEntries(speciesIds.map((id) => [suitsPrefix + id, 'Suits the ' + name(id).toLowerCase()])),
  [noView]: 'Nothing',
}

// Flat tiles that follow the ground, one per cell, coloured by the chosen view.
function createTiles(meshes: MeshFactory, parent: TransformNode, grid: HabitatGrid, base: number, onIsland: boolean) {
  const positions: number[] = [], indices: number[] = []
  const reach = grid.cellM * half * (1 - tile.gapShare)
  grid.cells.forEach((_, index) => {
    const centre = cellCentre(grid, index)
    const first = positions.length / coordinatesPerVertex
    for (const [u, v] of corners) {
      const point = { x: centre.x + u * reach, z: centre.z + v * reach }
      positions.push(point.x, groundHeight(point) - base + tile.liftM, point.z)
    }
    indices.push(...cellTriangles.map((corner) => first + corner))
  })
  const mesh = new Mesh('Habitat tiles', meshes.scene)
  const colors = new Float32Array(grid.cells.length * cornersPerCell * cornersPerCell)
  Object.assign(new VertexData(), { positions, indices, colors }).applyToMesh(mesh, true)
  const material = new StandardMaterial('Habitat tiles', meshes.scene)
  Object.assign(material, { disableLighting: true, emissiveColor: Color3.White(), backFaceCulling: false, alpha: onIsland ? tile.fieldAlpha : tile.alpha })
  Object.assign(mesh, { material, parent, isPickable: false, useVertexColors: true, hasVertexAlpha: false })
  return (view: string, state: HabitatState) => {
    mesh.setEnabled(view in views)
    if (!(view in views)) return
    grid.cells.forEach((cell, index) => {
      const { r, g, b } = Color3.FromHexString(cell.land ? views[view](cell, index, state) : habitatSandbox.sea)
      for (let corner = 0; corner < cornersPerCell; corner++) colors.set([r, g, b, 1], (index * cornersPerCell + corner) * cornersPerCell)
    })
    mesh.updateVerticesData(VertexBuffer.ColorKind, colors)
  }
}

// One posed model and one pin for each animal on the patch, made when it arrives and removed when it goes.
function createBodies(meshes: MeshFactory, parent: TransformNode, base: number) {
  const bodies = new Map<number, ReturnType<typeof create>>()
  function create(animal: HabitatAnimal) {
    const rig = createAnimal(meshes, animal.species)
    rig.root.parent = parent
    const marker = new TransformNode('Habitat pin', meshes.scene)
    marker.parent = parent
    const color = meshes.paint(speciesColors[animal.species], true)
    meshes.box(0, pin.heightM * half, 0, pin.widthM, pin.heightM, pin.widthM, color, marker, false)
    const head = meshes.sphere(0, pin.heightM, 0, pin.headM, pin.headM, pin.headM, color, marker, false)
    const alarm = meshes.sphere(0, pin.heightM, 0, pin.headM, pin.headM, pin.headM, meshes.paint(pin.hunting, true), marker, false)
    return { rig, marker, head, alarm, poseFor: createPoseBlender(animal.species), from: { x: animal.x, z: animal.z }, to: { x: animal.x, z: animal.z }, heading: animal.heading, at: { x: animal.x, y: 0, z: animal.z } }
  }
  return {
    at: (id: number) => bodies.get(id)?.at,
    draw(state: HabitatState, stepped: boolean, share: number, clock: number, delta: number, pins: boolean) {
      for (const animal of state.animals) {
        const body = bodies.get(animal.id) ?? create(animal)
        bodies.set(animal.id, body)
        if (stepped) [body.from, body.to] = [body.to, { x: animal.x, z: animal.z }]
        // Drawn one step behind and eased between steps, so ten decisions a second move smoothly.
        const x = body.from.x + (body.to.x - body.from.x) * share, z = body.from.z + (body.to.z - body.from.z) * share
        const turn = Math.atan2(Math.sin(animal.heading - body.heading), Math.cos(animal.heading - body.heading))
        body.heading += turn * (1 - Math.exp(-delta / habitatSandbox.turnSmoothingS))
        body.at = { x, y: groundHeight({ x, z }) - base, z }
        body.rig.pose(body.poseFor(habitatPose(animal), clock, animal.speed))
        body.rig.root.position.set(x, body.at.y, z)
        body.rig.root.rotation.y = body.heading
        body.marker.position.set(x, body.at.y, z)
        body.marker.setEnabled(pins)
        const tense = animal.activity === 'hunting' || animal.activity === 'fleeing'
        body.head.setEnabled(!tense)
        body.alarm.setEnabled(tense)
      }
      for (const [id, body] of bodies) {
        if (state.animals.some((animal) => animal.id === id)) continue
        body.rig.root.dispose(false, true)
        body.marker.dispose(false, true)
        bodies.delete(id)
      }
    },
  }
}

function walkerAt(values: Values, centre: Point, clock: number): Point | undefined {
  if (values.walker === 'still') return centre
  if (values.walker !== 'circuit') return undefined
  const angle = clock / walker.circuitS * fullTurn
  return { x: centre.x + Math.cos(angle) * areaM * walker.radiusShare, z: centre.z + Math.sin(angle) * areaM * walker.radiusShare }
}

function environment(values: Values, walkers: readonly Point[]) {
  return (time: number) => {
    const clock = weatherAt(time)
    const held = hours[String(values.hour) as keyof typeof hours] as number | undefined
    const rain = values.weather === clockWeather ? clock.rain : values.weather === 'rain' ? 1 : 0
    return { hour: held ?? clock.hour, rain, walkers }
  }
}

const share = (value: number) => Math.round(value * percent) + '%'

function clockText(time: number, hour: number, rain: number) {
  const minutes = Math.floor(hour % 1 * habitatSandbox.minutesPerHour)
  const pad = (value: number) => String(value).padStart(1 + 1, '0')
  return `Day ${Math.floor(time / daySeconds) + 1}, ${pad(Math.floor(hour))}:${pad(minutes)} · ${rain > 0 ? 'rain ' + share(rain) : 'dry'}`
}

function describe(grid: HabitatGrid, state: HabitatState, weather: Weather, followed: HabitatAnimal | undefined) {
  const summary = habitatSummary(grid, state)
  const doing = (id: SpeciesId) => {
    const counts = new Map<string, number>()
    for (const animal of state.animals) if (animal.species === id) counts.set(animal.activity, (counts.get(animal.activity) ?? 0) + 1)
    return [...counts].map(([activity, count]) => `${count} ${activity}`).join(', ') || 'none here'
  }
  const { caught, escaped, born, arrived, left } = state.tally
  const last = state.log.at(-1)
  const here = followed && cellAt(grid, followed)
  return [
    clockText(state.time, weather.hour, weather.rain),
    ...speciesIds.map((id) => `${name(id)} ${summary.species[id].here} of ${summary.species[id].room}: ${doing(id)}`),
    resourceIds.map((id: ResourceId) => `${habitatResources[id].label} ${share(summary.food[id])}`).join(' · '),
    `Caught ${caught} · near misses ${escaped} · born ${born} · arrived ${arrived} · moved on ${left}`,
    ...(last ? [`Last: a ${name(last.species).toLowerCase()} ${last.kind === 'left' ? 'moved on' : last.kind === 'caught' ? 'was caught' : last.kind}`] : []),
    ...(followed && here ? [`Following ${name(followed.species).toLowerCase()} #${followed.id}: ${followed.activity} (${followed.why}) · energy ${share(followed.energy)} · ${here.habitat}, cover ${share(here.cover)}`] : []),
  ].join('\n')
}

export const habitatSandboxEntry: Entry = {
  id: 'habitat-sandbox',
  name: 'Living habitat sandbox',
  group: 'Habitats',
  source: 'src/habitat/habitat-sim.ts',
  description: 'A 96 m patch of Highwood run as a living habitat. Food grows and is eaten; bank voles, a tawny owl and pearl-bordered fritillaries are put down by the seed where the ground suits them, then feed, hide, hunt, arrive and move on. Change the hour, the rain, a walker or the ground and watch what follows. Open it in the field view to see it on the island.',
  readout: 'Living habitat',
  cameraRadius: habitatSandbox.camera.radiusM,
  cameraBeta: habitatSandbox.camera.beta,
  fieldSite: (values) => {
    const { name: place, ...at } = siteOf(values)
    return { name: place, offset: { ...at, y: groundHeight(at) } }
  },
  weather: () => sky,
  controls: [
    control('site', 'Ground', 'brackenSlope', Object.fromEntries(Object.entries(sites).map(([id, { name: place }]) => [id, place[0].toUpperCase() + place.slice(1)])), true),
    { type: 'number', key: 'seed', label: 'Seed', value: 1, min: 0, max: habitatSandbox.maxSeed, step: 1, rebuild: true },
    control('speed', 'Speed', '8', { 0: 'Paused', ...habitatSandbox.speeds }),
    control('hour', 'Hour', clockWeather, { [clockWeather]: 'Follow the day', dawn: 'Hold at dawn', noon: 'Hold at noon', dusk: 'Hold at dusk', night: 'Hold at night' }),
    control('weather', 'Weather', clockWeather, { [clockWeather]: 'Island weather', dry: 'Always dry', rain: 'Heavy rain' }),
    control('walker', 'Walker', 'none', { none: 'Nobody', circuit: 'Walks a circuit', still: 'Stands in the middle' }),
    control('hunts', 'A hunt ends in', 'catch', { catch: 'A catch or an escape', escape: 'Always an escape' }),
    control('view', 'Colour the ground by', 'habitat', viewChoices),
    control('follow', 'Camera follows', wholePatch, { [wholePatch]: 'The whole patch', ...Object.fromEntries(speciesIds.map((id) => [id, 'A ' + name(id).toLowerCase()])) }),
    { type: 'checkbox', key: 'pins', label: 'Pin each animal', value: true },
    range('wetter', 'Soil water shift', 0, edit.min, edit.max, edit.step, true),
    range('windier', 'Wind exposure shift', 0, edit.min, edit.max, edit.step, true),
    range('opened', 'Canopy gaps shift', 0, edit.min, edit.max, edit.step, true),
  ],
  create(meshes, initial, _reportError, observe, field) {
    const site = siteOf(initial)
    const base = groundHeight(site)
    const groundEdit = { wetter: Number(initial.wetter), windier: Number(initial.windier), opened: Number(initial.opened) }
    const grid = buildHabitatGrid(site, areaM, cellM, (point) => highwoodSample(point, groundEdit))
    const state = createHabitat(grid, Number(initial.seed))
    // Everything hangs from one node moved to the site's origin, so animals that arrive later land in the right place.
    const stage = new TransformNode('Habitat sandbox', meshes.scene)
    const world = new TransformNode('Habitat world', meshes.scene)
    world.parent = stage
    world.position.set(-site.x, 0, -site.z)
    const paint = createTiles(meshes, world, grid, base, Boolean(field))
    const bodies = createBodies(meshes, world, base)
    const figure = meshes.box(0, 0, 0, walker.widthM, walker.heightM, walker.widthM, walker.color, world, false)
    let clock = 0, painted = '', paintedAt = -Infinity, following = wholePatch
    return ({ delta }, values) => {
      clock += delta * Number(values.speed)
      const visitor = walkerAt(values, site, clock)
      const surroundings = environment(values, visitor ? [visitor] : [])
      const before = state.tick
      advanceHabitat(grid, state, clock, surroundings, { catches: values.hunts !== 'escape' })
      // The simulation caps how far one frame may catch up; the clock waits for it.
      if (clock - state.time > stepS) clock = state.time
      const { hour, rain } = surroundings(state.time)
      sky = { hour, rain }
      const view = String(values.view)
      if (view !== painted || (liveViews.has(view) && state.time - paintedAt >= tile.refreshS)) {
        paint(view, state)
        painted = view
        paintedAt = state.time
      }
      bodies.draw(state, state.tick !== before, Math.min(1, (clock - state.time) / stepS), clock, delta, Boolean(values.pins))
      figure.setEnabled(Boolean(visitor))
      if (visitor) figure.position.set(visitor.x, groundHeight(visitor) - base + walker.heightM * half, visitor.z)
      const followed = state.animals.find(({ species }) => species === values.follow)
      const camera = meshes.scene.activeCamera as ArcRotateCamera | null
      const at = followed && bodies.at(followed.id)
      if (camera) camera.lowerRadiusLimit = habitatSandbox.closestRadiusM
      if (camera && followed && at) {
        const origin = stage.getAbsolutePosition()
        camera.target.set(origin.x + at.x - site.x, origin.y + at.y, origin.z + at.z - site.z)
        if (following !== followed.species) camera.radius = followRadiusM[followed.species]
      }
      following = followed?.species ?? wholePatch
      observe(describe(grid, state, sky, followed))
    }
  },
}
