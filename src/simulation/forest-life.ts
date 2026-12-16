import { birdTraces, cacheVisit, owlWatch, type BirdTrace } from './bird-traces.ts'
import { woodVisits, type WoodVisit } from './honey-wood.ts'
import type { Bite } from './nibbles.ts'
import { besideRun, browseRuns } from './browse-runs.ts'
import { runVisitor } from './run-visitor.ts'
import { canopyFlight } from './canopy-flight.ts'
import { mossBank } from '../assets/geometry/moss-bank.ts'
import { millFlight } from './mill-flight.ts'
import { gathering } from '../assets/geometry/green-life.ts'
import { stepS } from '../habitat/habitat-state.ts'
import { woodland, browseRun } from '../worlds/starter/layout/wildlife.ts'
import { succession } from '../green-life.ts'
import { buildHabitatGrid, cellAt, cellCentre, type SpeciesId } from '../habitat/habitat-grid.ts'
import { advanceHabitat, createHabitat, habitatPose, type HabitatAnimal, type HabitatState } from '../habitat/habitat-sim.ts'
import type { Snapshot, Weather } from '../protocol.ts'
import { groundHeight } from '../terrain.ts'
import { daySeconds } from '../weather.ts'
import { birdTrees, listeningSites, type BirdTree, type ListeningPlace } from '../woodland-sites.ts'
import { distance, type Point } from '../world.ts'
import { highwoodSample } from '../worlds/starter/highwood-habitat-source.ts'
import { roeTrail, type Hoofprint, type Visitor } from './roe-trail.ts'
import { treeBird, type TreeBird } from './tree-birds.ts'

const { ground: g, birds: b, roe } = woodland
export interface WoodAnimal extends Point {
  id: string
  species: SpeciesId | 'mountain-hare' | 'red-fox' | TreeBird | 'roe-deer' | 'crested-tit' | 'gull'
  tuft?: boolean
  y: number
  heading: number
  activity: string
  lean?: number
  spread?: number
  phrase?: number
  speed: number
}

export interface ForestFrame {
  animals: WoodAnimal[]
  tracks: Hoofprint[]
  signs?: BirdTrace[]
  wood?: WoodVisit[]
  bites?: Bite[]
}

const nearest = (trees: BirdTree[], at: Point) => trees.reduce((best, t) => distance(t.perch, at) < distance(best.perch, at) ? t : best)

// Follow an owl through the same hunt as in the habitat sandbox. Perches
// constrain where it stops to listen. Prey, alarm, hunger and catches belong
// to the ecology step, and an attack descends towards that actual vole.
function owlMotion(trees: BirdTree[], state: HabitatState, note: ReturnType<typeof owlWatch>) {
  const altitudes = new Map<number, number>()
  return (animal: HabitatAnimal, dt: number) => {
    const tree = nearest(trees, animal)
    const prey = state.animals.find((a) => a.id === animal.prey)
    const up = groundHeight(animal)
    const landing = !animal.speed && !prey && animal.activity !== 'feeding'
    const gap = distance(tree.perch, animal)
    const pace = b.owlPace * dt
    if (landing) {
      const t = Math.min(1, pace / Math.max(gap, Number.EPSILON))
      animal.heading = gap <= pace ? tree.heading : Math.atan2(tree.perch.x - animal.x, tree.perch.z - animal.z)
      animal.x += (tree.perch.x - animal.x) * t
      animal.z += (tree.perch.z - animal.z) * t
    }
    const target = landing ? tree.perch.y : up + (prey ? Math.min(b.owlHeight, b.chase + distance(prey, animal)) : animal.activity === 'feeding' ? 0 : b.owlHeight)
    const last = altitudes.get(animal.id) ?? target
    const y = Math.max(groundHeight(animal), last + Math.max(-pace, Math.min(pace, target - last)))
    altitudes.set(animal.id, y)
    const flying = animal.speed || (landing && gap > pace) || Math.abs(target - last) > pace
    note(animal.id, tree, animal.activity === 'feeding', landing && !flying, dt)
    return { y, activity: flying ? 'gliding' : habitatPose(animal) }
  }
}

export function woodlandPatch(site: ListeningPlace, day: number, memory = birdTraces()) {
  const trees = birdTrees(site)
  const grid = buildHabitatGrid(site, g.side, g.cell, highwoodSample)
  // The general vegetation survey is coarser than a particular crown.
  for (const tree of trees) {
    const cell = cellAt(grid, tree.perch)
    if (cell) cell.canopy = 1
  }
  const seed = site.seed + day
  const state = createHabitat(grid, seed)
  // Keep the outside roosts for the owl through take-off and landing.
  const dayTrees = trees.slice(0, Math.max(minimumTrees, trees.length - roostCount))
  const roosts = trees.length > minimumTrees ? trees.slice(dayTrees.length) : trees
  for (const animal of state.animals) {
    if (trees.length && animal.species === 'tawny-owl') {
      const perch = nearest(roosts, animal).perch
      animal.x = perch.x
      animal.z = perch.z
    }
  }
  const shelter = grid.cells.flatMap((cell, i) => distance(cellCentre(grid, i), gathering.blowdown) < g.fallenReach ? [{ cell, base: cell.cover }] : [])
  const deer = site.deer ? roeTrail({ ...site, seed }, grid) : undefined
  const drumming = trees.length > minimumTrees ? treeBird(dayTrees, 'woodpecker', seed) : undefined
  const singing = trees.length > minimumTrees ? treeBird(dayTrees, 'jay', seed, cacheVisit(memory, site.id + '/jay', seed)) : undefined
  const owl = owlMotion(roosts, state, owlWatch(memory, site.id))
  let time = 0

  function step(dt: number, visitors: Visitor[], weather: Weather, cover: boolean): ForestFrame {
    time += dt
    for (const { cell, base } of shelter) cell.cover = cover ? Math.max(g.shelterFloor, base) : base
    advanceHabitat(grid, state, time, () => ({ ...weather, walkers: visitors }))
    const animals: WoodAnimal[] = []
    const id = (local: string | number) => site.id + '/' + local
    for (const animal of state.animals) {
      if (animal.species === 'tawny-owl' && !trees.length) continue
      const pose = animal.species === 'tawny-owl' ? owl(animal, dt) : { y: groundHeight(animal), activity: habitatPose(animal) }
      const { species, speed, x, z, heading } = animal
      animals.push({ id: id(animal.id), species, speed, x, z, heading, ...pose })
    }
    let alarm = false
    if (drumming && singing) {
      const jay = singing.update(time, weather, visitors, drumming.tree())
      const woodpecker = drumming.update(time, weather, visitors, singing.tree())
      alarm = jay.activity === 'flying' && visitors.some((v) => distance(v, jay) < roe.feel)
      animals.push({ id: id('jay'), ...jay }, { id: id('woodpecker'), ...woodpecker })
    }
    const trail = deer?.(time, dt, visitors, weather, alarm)
    if (trail) animals.push({ id: id('doe'), species: 'roe-deer', ...trail.deer })
    return { animals, tracks: trail?.tracks.map((p) => ({ ...p, time: time - p.time })) ?? [] }
  }
  return { step, trees, grid, state }
}

const minimumTrees = 3
const roostCount = 2
type World = Pick<Snapshot, 'weather' | 'greenLife' | 'islandTime'> & {
  players: readonly Pick<Snapshot['players'][number], 'id' | 'x' | 'z' | 'connected' | 'sleeping' | 'seat'>[]
}

function addBites(frame: ForestFrame, bites?: Bite[]) {
  if (bites?.length) (frame.bites ??= []).push(...bites)
}

// Either player can wake a site. Pause it outside earshot, once all its cast are out of view.
export function createForestLife(study?: ListeningPlace[], memory = birdTraces()) {
  const sites = study ?? listeningSites()
  let flight = study ? undefined : canopyFlight(sites, memory)
  let routes = study ? [] : browseRuns()
  const residents = () => routes.map((site) => ({ site, step: runVisitor(site) }))
  let runs = residents()
  function refreshRuns() {
    if (!study && routes !== browseRuns()) {
      flight = canopyFlight(sites, memory)
      routes = browseRuns()
      runs = residents()
    }
  }
  const crest = millFlight()
  const logs = study ? () => [] : woodVisits()
  const patches = new Map<string, ReturnType<typeof woodlandPatch>>()
  const previous = new Map<number, Point>()
  const roaming = new Map<string, Point[]>()
  return (world: World, dt: number = stepS, observing = false): ForestFrame | undefined => {
    const visitors = world.players.filter((p) => p.connected && !p.sleeping).map((p) => {
      const stride = distance(p, previous.get(p.id) ?? p)
      const speed = stride > g.cell ? 0 : stride / dt
      previous.set(p.id, { x: p.x, z: p.z })
      const noise = p.seat ? roe.engine : Math.min(speed, roe.noiseLimit) * roe.hearing
      return { x: p.x, z: p.z, noise }
    })
    memory.tick(world.islandTime)
    const wood = logs(visitors, world.islandTime, world.weather, dt, observing)
    let frame: ForestFrame | undefined
    if (visitors.some((p) => distance(p, mossBank.head) < mossBank.wake)) {
      const guest = crest(dt, world.islandTime, world.weather, observing ? [] : visitors, world.greenLife?.rill)
      if (guest) frame = { animals: [guest], tracks: [] }
    }
    refreshRuns()
    const birds = flight?.(dt, visitors, world.weather, observing)
    if (birds?.length) {
      frame ??= { animals: [], tracks: [] }
      frame.animals.push(...birds)
    }
    for (const { site, step } of runs) {
      if (!step || !visitors.some((p) => besideRun(p, site, browseRun.wake))) continue
      const next = step(dt, observing ? [] : visitors, world.weather, world.islandTime)
      frame ??= { animals: [], tracks: [] }
      addBites(frame, next.bites)
      frame.animals.push(next.animal)
      frame.tracks.push(...next.tracks)
    }
    for (const site of sites) {
      const signs = roaming.get(site.id)
      if (!visitors.some((p) => distance(site, p) < g.wake || signs?.some((q) => distance(p, q) < g.wake))) continue
      let patch = patches.get(site.id)
      if (!patch) {
        patch = woodlandPatch(site, Math.floor(world.islandTime / daySeconds), memory)
        patches.set(site.id, patch)
      }
      const { shelter } = succession(world.islandTime, world.greenLife?.gathered)
      const next = patch.step(dt, observing ? [] : visitors, world.weather, shelter)
      const deer = next.animals.find((a) => a.species === 'roe-deer')
      if (deer) roaming.set(site.id, [deer, ...next.tracks])
      frame ??= { animals: [], tracks: [] }
      frame.animals.push(...next.animals)
      frame.tracks.push(...next.tracks)
    }
    return withWood(frame, wood, memory.nearby(visitors))
  }
}

function withWood(frame: ForestFrame | undefined, wood: WoodVisit[], signs: BirdTrace[]) {
  if (signs.length) return { animals: [], tracks: [], ...frame, wood, signs }
  if (!wood.length) return frame
  return { animals: [], tracks: [], ...frame, wood }
}
