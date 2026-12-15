import type { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { createPoseBlender } from '../animals/animal-behavior'
import { createAnimal } from '../animals/animal-rig'
import { highwoodHabitatOverlay } from '../assets/recipes/debug-overlays'
import { habitatResources, habitatSandbox, habitatSim, habitatSpecies } from '../assets/recipes/habitat-ecology'
import { mixHex } from '../debug-overlays/registry'
import { buildHabitatGrid, cellAt, cellCentre, resourceIds, speciesIds, type HabitatCell, type HabitatGrid, type ResourceId, type SpeciesId } from '../habitat/habitat-grid'
import { advanceHabitat, createHabitat, habitatPose, habitatSummary, type HabitatAnimal, type HabitatState } from '../habitat/habitat-sim'
import type { MeshFactory } from '../island-meshes'
import type { Weather } from '../protocol'
import { bankAngles } from '../animals/bank-angles'
import { groundHeight } from '../terrain'
import { daySeconds, weatherAt } from '../weather'
import type { Point } from '../world'
import { highwoodSample } from '../worlds/starter/highwood-habitat-source'
import { highwoodHabitatIds } from '../worlds/starter/layout/highwood-habitats'
import { control, range, type Entry, type Values } from './subject'

// A patch of real Highwood ground run as a living habitat (docs/design/living-habitats.md): food
// grows and is eaten, and voles, an owl and fritillaries find it, hide, hunt, arrive and move on.
// Change the seed, the hour, the rain, a walker or the ground itself and watch what follows
// (docs/workbench.md#run-a-living-habitat).

const { sites, areaM, cellM, hours, edit, walker, tile, pin, ramps, speciesColors, followRadiusM, percent } = habitatSandbox
const { stepS, half } = habitatSim
type SiteId = keyof typeof sites
type View = (cell: HabitatCell, index: number, state: HabitatState) => string
// The site's middle in world metres. Everything is drawn relative to it, so the patch sits at the stage's origin.
type Origin = Point & { y: number }
// Height above the site's middle. On the island it follows the terrain; in the studio the patch is laid flat as a map.
type Relief = (point: Point) => number

const fullTurn = Math.PI + Math.PI
const coordinatesPerVertex = 3
const colorChannels = 4
const blue = 2
const two = 2
const clockWeather = 'clock'
const wholePatch = 'patch'
const noView = 'none'
const suitsPrefix = 'suits:'
const rimName = 'Habitat pin rim'

// The stage's sky follows the patch's own clock, which runs faster than the Workbench's.
let sky: Weather = { hour: hours.noon, rain: 0 }
// What the camera last followed. Kept across rebuilds, so leaving an animal for the whole patch is noticed after the ground changes.
let following = wholePatch

const siteOf = (values: Values) => sites[String(values.site) as SiteId] ?? sites.brackenSlope
const shade = ([from, to]: readonly [string, string], share: number) => mixHex(from, to, share)
const name = (id: SpeciesId) => habitatSpecies[id].name

const views: Record<string, View> = {
  // The island's own Highwood habitat palette, so the sandbox and the overlay read alike.
  habitat: (cell) => highwoodHabitatOverlay.ramp[highwoodHabitatIds.indexOf(cell.habitat)][1],
  cover: (cell) => shade(ramps.cover, cell.cover),
  canopy: (cell) => shade(ramps.canopy, cell.canopy),
  wetness: (cell) => shade(ramps.wetness, cell.wetness),
  ...Object.fromEntries(resourceIds.map((id): [string, View] => [id, (cell, index, state) => shade(ramps[id], cell.capacity[id] > 0 ? state.stocks[id][index] / cell.capacity[id] : 0)])),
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

// Tiles that follow the ground, one per cell, coloured by the chosen view. Each tile is cut into
// strips fine enough to lie on the island's terrain mesh rather than sink into its slopes.
function createTiles(meshes: MeshFactory, parent: TransformNode, grid: HabitatGrid, origin: Origin, relief: Relief, onIsland: boolean) {
  const positions: number[] = [], indices: number[] = []
  const reach = grid.cellM * half * (1 - tile.gapShare)
  const strips = Math.max(1, Math.round(grid.cellM / tile.stripM))
  const perSide = strips + 1
  const perCell = perSide * perSide
  grid.cells.forEach((_, index) => {
    const centre = cellCentre(grid, index)
    const first = positions.length / coordinatesPerVertex
    for (let i = 0; i < perCell; i++) {
      const u = (i % perSide) / strips * two - 1, v = Math.floor(i / perSide) / strips * two - 1
      const point = { x: centre.x + u * reach, z: centre.z + v * reach }
      positions.push(point.x - origin.x, relief(point) + tile.liftM, point.z - origin.z)
    }
    for (let i = 0; i < strips * strips; i++) {
      const corner = first + Math.floor(i / strips) * perSide + i % strips
      indices.push(corner, corner + 1, corner + perSide, corner + 1, corner + perSide + 1, corner + perSide)
    }
  })
  const mesh = new Mesh('Habitat tiles', meshes.scene)
  const colors = new Float32Array(grid.cells.length * perCell * colorChannels)
  Object.assign(new VertexData(), { positions, indices, colors }).applyToMesh(mesh, true)
  const material = new StandardMaterial('Habitat tiles', meshes.scene)
  // The depth offset lets the film lie a hand's breadth above the terrain without sinking into it, so a vole stands clear of it.
  Object.assign(material, { disableLighting: true, emissiveColor: Color3.White(), backFaceCulling: false, alpha: onIsland ? tile.fieldAlpha : tile.alpha, zOffset: tile.depthOffset })
  Object.assign(mesh, { material, parent, isPickable: false, useVertexColors: true, hasVertexAlpha: false })
  return (view: string, state: HabitatState) => {
    mesh.setEnabled(view in views)
    if (!(view in views)) return
    grid.cells.forEach((cell, index) => {
      const { r, g, b } = Color3.FromHexString(cell.land ? views[view](cell, index, state) : habitatSandbox.sea)
      for (let corner = 0; corner < perCell; corner++) {
        const at = (index * perCell + corner) * colorChannels
        colors[at] = r
        colors[at + 1] = g
        colors[at + blue] = b
        colors[at + colorChannels - 1] = 1
      }
    })
    mesh.updateVerticesData(VertexBuffer.ColorKind, colors)
  }
}

// A flat colour that reads the same at noon and at night, drawn over the trees.
function flat(meshes: MeshFactory, name: string, color: string) {
  const material = new StandardMaterial(name, meshes.scene)
  Object.assign(material, { disableLighting: true, emissiveColor: Color3.FromHexString(color) })
  return material
}

// A pin's head tells the species by shape as well as colour: a ball, a block or a diamond. A dark
// rim round it, a larger copy showing only its inside faces, keeps a pale head clear of pale ground.
function pinHead(meshes: MeshFactory, shape: string, material: StandardMaterial, parent: TransformNode) {
  const head = shape === 'ball'
    ? meshes.sphere(0, pin.heightM, 0, pin.headM, pin.headM, pin.headM, material, parent, false)
    : meshes.box(0, pin.heightM, 0, pin.headM, pin.headM, pin.headM, material, parent, false)
  if (shape === 'diamond') head.rotation.set(pin.diamondTurn, 0, pin.diamondTurn)
  const rim = head.clone('Habitat pin rim', head)
  rim.position.setAll(0)
  rim.rotation.setAll(0)
  rim.scaling.setAll(pin.rimScale)
  rim.material = meshes.scene.getMaterialByName(rimName) ?? Object.assign(flat(meshes, rimName, pin.rim), { cullBackFaces: false })
  head.renderingGroupId = rim.renderingGroupId = 1
  return head
}

// One posed model and one pin for each animal on the patch, made when it arrives and removed when it goes.
function createBodies(meshes: MeshFactory, parent: TransformNode, origin: Origin, relief: Relief) {
  const colors = Object.fromEntries(speciesIds.map((id) => [id, flat(meshes, 'Habitat pin ' + id, speciesColors[id])])) as Record<SpeciesId, StandardMaterial>
  const tense = flat(meshes, 'Habitat pin alarm', pin.hunting)
  const bodies = new Map<number, ReturnType<typeof create>>()
  function create(animal: HabitatAnimal) {
    const rig = createAnimal(meshes, animal.species)
    rig.root.parent = parent
    const marker = new TransformNode('Habitat pin', meshes.scene)
    marker.parent = parent
    const color = colors[animal.species]
    const stem = meshes.box(0, (pin.baseM + pin.heightM) * half, 0, pin.widthM, pin.heightM - pin.baseM, pin.widthM, color, marker, false)
    const head = pinHead(meshes, pin.shapes[animal.species], color, marker)
    const alarm = pinHead(meshes, pin.shapes[animal.species], tense, marker)
    alarm.scaling.scaleInPlace(pin.alarmScale)
    for (const mesh of [stem, head, alarm]) mesh.renderingGroupId = 1
    return { rig, marker, head, alarm, poseFor: createPoseBlender(animal.species), from: { x: animal.x, z: animal.z }, to: { x: animal.x, z: animal.z }, heading: animal.heading, at: { x: animal.x, y: 0, z: animal.z } }
  }
  return {
    at: (id: number) => bodies.get(id)?.at,
    // `pinSize` is the camera's distance, so a pin stays the same size on screen from the whole patch down to one vole.
    draw(state: HabitatState, stepped: boolean, share: number, clock: number, delta: number, pinSize: number) {
      for (const animal of state.animals) {
        const body = bodies.get(animal.id) ?? create(animal)
        bodies.set(animal.id, body)
        if (stepped) [body.from, body.to] = [body.to, { x: animal.x, z: animal.z }]
        // Drawn one step behind and eased between steps, so ten decisions a second move smoothly.
        const x = body.from.x + (body.to.x - body.from.x) * share, z = body.from.z + (body.to.z - body.from.z) * share
        const turn = Math.atan2(Math.sin(animal.heading - body.heading), Math.cos(animal.heading - body.heading))
        body.heading += turn * (1 - Math.exp(-delta / habitatSandbox.turnSmoothingS))
        body.at = { x: x - origin.x, y: relief({ x, z }), z: z - origin.z }
        body.rig.pose(body.poseFor(habitatPose(animal), clock, animal.speed))
        body.rig.root.position.set(body.at.x, body.at.y, body.at.z)
        body.rig.root.rotation.y = body.heading
        if (animal.species === 'bank-vole') {
          const { pitch, roll } = bankAngles({ x, z }, body.heading, relief)
          body.rig.root.rotation.x = pitch
          body.rig.root.rotation.z = roll
        }
        body.marker.position.set(body.at.x, body.at.y, body.at.z)
        body.marker.setEnabled(pinSize > 0)
        body.marker.scaling.setAll(pinSize)
        const alarmed = animal.activity === 'hunting' || animal.activity === 'fleeing'
        body.head.setEnabled(!alarmed)
        body.alarm.setEnabled(alarmed)
      }
      for (const [id, body] of bodies) {
        if (state.animals.some((animal) => animal.id === id)) continue
        // Materials are shared between animals, so only the meshes go.
        body.rig.root.dispose()
        body.marker.dispose()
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

// The walker is placed for each step's own time, so a fast run meets the same animals as a slow one.
function environment(values: Values, site: Point) {
  return (time: number) => {
    const clock = weatherAt(time)
    const held = hours[String(values.hour) as keyof typeof hours] as number | undefined
    const rain = values.weather === clockWeather ? clock.rain : values.weather === 'rain' ? 1 : 0
    const visitor = walkerAt(values, site, time)
    return { hour: held ?? clock.hour, rain, walkers: visitor ? [visitor] : [] }
  }
}

const share = (value: number) => Math.round(value * percent) + '%'

function clockText(time: number, hour: number, rain: number) {
  const minutes = Math.floor(hour % 1 * habitatSandbox.minutesPerHour)
  const pad = (value: number) => String(value).padStart(two, '0')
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

// Says in words what the colours and pins mean, so nothing depends on colour alone.
function legend(view: string) {
  const ground = view in viewChoices && view !== noView ? `Ground: ${viewChoices[view as keyof typeof viewChoices].toLowerCase()}${view === 'habitat' ? ` (${highwoodHabitatIds.map((id) => `${habitatSandbox.habitatColors[id]} ${id}`).join(', ')})` : ', dark is none and bright is most'}` : 'Ground: not coloured'
  return `${ground}\nPins: ${speciesIds.map((id) => `${pin.shapes[id]} ${name(id).toLowerCase()}`).join(', ')}; red and larger is hunting or fleeing; the tall yellow pin is the walker`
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
    const origin = { x: site.x, y: groundHeight(site), z: site.z }
    const groundEdit = { wetter: Number(initial.wetter), windier: Number(initial.windier), opened: Number(initial.opened) }
    const grid = buildHabitatGrid(site, areaM, cellM, (point) => highwoodSample(point, groundEdit))
    const state = createHabitat(grid, Number(initial.seed))
    // Everything hangs from one node, so animals that arrive after the stage is set up land in the right place.
    const stage = new TransformNode('Habitat sandbox', meshes.scene)
    const relief: Relief = field ? (point) => groundHeight(point) - origin.y : () => 0
    const paint = createTiles(meshes, stage, grid, origin, relief, Boolean(field))
    const bodies = createBodies(meshes, stage, origin, relief)
    const figure = meshes.box(0, 0, 0, walker.widthM, walker.heightM, walker.widthM, walker.color, stage, false)
    const flag = new TransformNode('Habitat walker pin', meshes.scene)
    flag.parent = stage
    const yellow = flat(meshes, 'Habitat walker pin', walker.color)
    for (const mesh of [meshes.box(0, pin.heightM * half, 0, pin.widthM, pin.heightM, pin.widthM, yellow, flag, false), pinHead(meshes, 'ball', yellow, flag)]) mesh.renderingGroupId = 1
    let clock = 0, painted = '', sincePaint = 0, fresh = true
    return ({ delta }, values) => {
      clock += delta * Number(values.speed)
      const visitor = walkerAt(values, site, clock)
      const surroundings = environment(values, site)
      const before = state.tick
      advanceHabitat(grid, state, clock, surroundings, { catches: values.hunts !== 'escape' })
      // The simulation caps how far one frame may catch up; the clock waits for it.
      if (clock - state.time > stepS) clock = state.time
      const { hour, rain } = surroundings(state.time)
      sky = { hour, rain }
      const view = String(values.view)
      // Repainted on the wall clock, so a fast run does not repaint every frame.
      sincePaint += delta
      if (view !== painted || (liveViews.has(view) && sincePaint >= tile.refreshS)) {
        paint(view, state)
        painted = view
        sincePaint = 0
      }
      const followed = state.animals.find(({ species }) => species === values.follow)
      const camera = meshes.scene.activeCamera as ArcRotateCamera | null
      const pinSize = values.pins ? (camera?.radius ?? habitatSandbox.camera.radiusM) * pin.perMetreAway : 0
      bodies.draw(state, state.tick !== before, Math.min(1, (clock - state.time) / stepS), clock, delta, pinSize)
      figure.setEnabled(Boolean(visitor))
      flag.setEnabled(Boolean(visitor) && pinSize > 0)
      if (visitor) {
        figure.position.set(visitor.x - origin.x, relief(visitor) + walker.heightM * half, visitor.z - origin.z)
        flag.position.set(visitor.x - origin.x, relief(visitor) + walker.heightM, visitor.z - origin.z)
        flag.scaling.setAll(pinSize * walker.pinScale)
      }
      const at = followed && bodies.at(followed.id)
      if (camera) camera.lowerRadiusLimit = habitatSandbox.closestRadiusM
      if (camera && followed && at) {
        const anchor = stage.getAbsolutePosition()
        camera.target.set(anchor.x + at.x, anchor.y + at.y, anchor.z + at.z)
        // A rebuilt stage has a new camera at the patch's distance, so the close view is set again.
        if (following !== followed.species || fresh) camera.radius = followRadiusM[followed.species]
      }
      // Back to the whole patch, or the followed animal has gone: the patch's own view, whatever the camera held when this stage was built.
      if (camera && !followed && following !== wholePatch) {
        camera.target.copyFrom(stage.getAbsolutePosition())
        camera.radius = Math.min(habitatSandbox.camera.radiusM, camera.upperRadiusLimit ?? habitatSandbox.camera.radiusM)
      }
      following = followed?.species ?? wholePatch
      fresh = false
      observe(describe(grid, state, sky, followed) + '\n' + legend(view))
    }
  },
}
