import { animalBehavior } from '../animals/animal-behavior.ts'
import { animalClips, clipSpeed } from '../animals/animal-pose.ts'
import { habitatNoise, habitatResources, habitatSim as tuning, habitatSpecies } from '../assets/recipes/habitat-ecology.ts'
import { daySeconds, isNight } from '../weather.ts'
import type { Point } from '../world.ts'
import { carryingCapacity, cellAt, cellCentre, cellIndex, onEdge, resourceIds, speciesIds, type HabitatCell, type HabitatGrid, type ResourceId, type SpeciesId } from './habitat-grid.ts'

// A living patch: food that is eaten and grows back, and animals that find it, hide, hunt, arrive
// and move on (docs/design/living-habitats.md). No animal has a set place. Each one is put down by
// the seed where the ground suits it, and from then on decides what to do from its hunger, the hour,
// the rain, the cover around it, the other animals and any walker. The state is plain data stepped
// at a fixed rate, so the same seed and the same surroundings always give the same run, and a host
// can own it, save it and send it.

export type Activity = keyof typeof habitatNoise

export interface HabitatAnimal extends Point {
  id: number
  species: SpeciesId
  heading: number
  activity: Activity
  // The reason for what it is doing, in words a person watching can read.
  why: string
  // 0 is starving, 1 is full.
  energy: number
  // When its present pause, plan or chase runs out, in patch seconds.
  until: number
  goal?: Point
  // The id of the animal it is striking at.
  prey?: number
  // The middle of the ground it uses. It drifts toward wherever the animal feeds.
  home: Point
  speed: number
}

export type HabitatEventKind = 'caught' | 'escaped' | 'arrived' | 'born' | 'left'
export interface HabitatEvent extends Point { time: number, kind: HabitatEventKind, species: SpeciesId }

export interface HabitatState {
  seed: number
  tick: number
  time: number
  rng: number
  nextId: number
  animals: HabitatAnimal[]
  // Food in each cell, by resource, in the grid's cell order.
  stocks: Record<ResourceId, number[]>
  tally: Record<HabitatEventKind, number>
  log: HabitatEvent[]
}

export interface HabitatEnvironment {
  hour: number
  rain: number
  walkers?: readonly Point[]
}

export interface HabitatOptions {
  // False makes every strike a near miss. The hunter is then taken to have fed beyond the patch.
  catches: boolean
}

interface SpeciesRow {
  name: string
  active: 'always' | 'night' | 'warm'
  warmRainBelow: number
  hungerPerDay: number
  restShare: number
  hungryBelow: number
  rangeM: number
  shelter?: { of: 'cover' | 'canopy', atLeast: number }
  shelterRain: number
  eats?: { resource: ResourceId, mealS: number, bitePerS: number, leastStock: number, coverPull: number }
  hunts?: { prey: SpeciesId, hearM: number, detectPerS: number, strikeM: number, coverSaves: number, rainDeafens: number, mealEnergy: number, chaseS: number, restS: number, perchS: number, preyEach: number }
  refugeM: number
  noticeM: number
  noticePerS: number
  spacingM: number
  recruit: { perDay: number, from: 'nest' | 'edge' | 'anywhere' }
  staysDays: number
  poses: Readonly<Record<Activity, string>>
}

interface Step {
  grid: HabitatGrid
  state: HabitatState
  env: HabitatEnvironment
  options: HabitatOptions
  // Who is striking at whom, by the prey's id.
  hunters: Map<number, HabitatAnimal>
  gone: Set<number>
}

const rows: Readonly<Record<SpeciesId, SpeciesRow>> = habitatSpecies
const { stepS, stockStepS, recruitStepS, half } = tuning
const stockEvery = Math.round(stockStepS / stepS)
const recruitEvery = Math.round(recruitStepS / stepS)
const fullTurn = Math.PI + Math.PI
const multiplier = 1_664_525
const increment = 1_013_904_223
const uint32Range = 0x1_0000_0000
const defaults: HabitatOptions = { catches: true }
// Left and right of straight away, when fanning out escape directions.
const sides = 2
const tickRoundingEpsilon = 1e-6

const reasons = {
  shelter: 'making for shelter',
  food: 'looking for food',
  hungry: 'hungry',
  wander: 'moving about',
  ease: 'at ease',
  fed: 'well fed',
  perch: 'changing perch',
  listen: 'listening for prey',
  rustle: 'something rustling',
  missed: 'missed',
  lost: 'lost it',
  arrived: 'just arrived',
  starving: 'no food here: moving on',
  moving: 'moving on',
} as const

function random(state: HabitatState) {
  state.rng = (state.rng * multiplier + increment) >>> 0
  return state.rng / uint32Range
}

const between = (state: HabitatState, [low, high]: readonly [number, number]) => low + (high - low) * random(state)
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

// How fast each species travels in each activity, from the kit clip that activity shows, so feet keep their grip.
const paces = Object.fromEntries(speciesIds.map((id) => {
  const { states } = animalBehavior(id)
  const clips = animalClips(id)
  return [id, Object.fromEntries(Object.entries(rows[id].poses).map(([activity, state]) => [activity, clipSpeed(clips[states[state].clip])]))]
})) as Record<SpeciesId, Record<Activity, number>>

// How near a walker may come, from the kit's own reactions, so the two never disagree.
const wariness = Object.fromEntries(speciesIds.map((id) => {
  const { reactions } = animalBehavior(id)
  const within = (state: string) => reactions.find(({ to }) => to === state)?.when.threatWithinM ?? 0
  return [id, { fleeM: within(rows[id].poses.fleeing), alertM: within(rows[id].poses.alert) }]
})) as Record<SpeciesId, { fleeM: number, alertM: number }>

// The kit state that shows what an animal is doing.
export const habitatPose = (animal: HabitatAnimal) => rows[animal.species].poses[animal.activity]

export function isUp(id: SpeciesId, { hour, rain }: HabitatEnvironment) {
  const { active, warmRainBelow } = rows[id]
  if (active === 'night') return isNight(hour)
  if (active === 'warm') return !isNight(hour) && rain <= warmRainBelow
  return true
}

function settle(animal: HabitatAnimal, activity: Activity, why: string, until?: number) {
  animal.activity = activity
  animal.why = why
  animal.speed = 0
  animal.goal = undefined
  if (until !== undefined) animal.until = until
}

// One stride toward a point. True once there, or when water or the patch edge is in the way.
function move({ grid }: Step, animal: HabitatAnimal, goal: Point, speed: number) {
  const dx = goal.x - animal.x, dz = goal.z - animal.z
  const left = Math.hypot(dx, dz)
  if (left <= tuning.goalReachedM) return true
  const stride = Math.min(left, speed * stepS)
  const next = { x: animal.x + dx / left * stride, z: animal.z + dz / left * stride }
  if (!cellAt(grid, next)?.land) return true
  animal.heading = Math.atan2(dx, dz)
  animal.x = next.x
  animal.z = next.z
  animal.speed = speed
  return left - stride <= tuning.goalReachedM
}

// The best cell within reach by `score`, with a little chance counting for it, as a point somewhere
// inside that cell. Nearer cells count for more unless `nearest` is off, as it is for a flier
// choosing a perch. Undefined when nothing scores.
function chooseCell({ grid, state }: Step, animal: HabitatAnimal, centre: Point, radiusM: number, score: (cell: HabitatCell, index: number, at: Point) => number, nearest = true) {
  let best = -1, bestValue = 0
  grid.cells.forEach((cell, index) => {
    if (!cell.land) return
    const at = cellCentre(grid, index)
    if (distance(at, centre) > radiusM) return
    const value = score(cell, index, at) / (nearest ? 1 + distance(at, animal) / tuning.nearM : 1) * (1 - tuning.whim * random(state))
    if (value > bestValue) [best, bestValue] = [index, value]
  })
  if (best < 0) return undefined
  const at = cellCentre(grid, best)
  const spread = grid.cellM * (1 - tuning.half)
  return { x: at.x + (random(state) - half) * spread, z: at.z + (random(state) - half) * spread }
}

// Keeps to a plan: picks a goal when the reason is new or the plan has run out, then travels. True while under way.
function headFor(step: Step, animal: HabitatAnimal, why: string, pick: () => Point | undefined, activity: Activity = 'travelling') {
  const { time } = step.state
  if (animal.why !== why || !animal.goal || time >= animal.until) {
    animal.goal = pick()
    animal.until = time + tuning.travelLimitS
  }
  if (!animal.goal) return false
  animal.activity = activity
  animal.why = why
  if (!move(step, animal, animal.goal, paces[animal.species][activity])) return true
  animal.goal = undefined
  animal.speed = 0
  return false
}

const crowding = ({ state }: Step, animal: HabitatAnimal, at: Point, spacingM: number) =>
  1 + state.animals.filter((other) => other !== animal && other.species === animal.species && distance(other, at) < spacingM).length

function record({ state }: Step, kind: HabitatEventKind, { species, x, z }: HabitatAnimal) {
  state.tally[kind]++
  state.log.push({ time: state.time, kind, species, x, z })
  if (state.log.length > tuning.logLength) state.log.shift()
}

// Away from a threat: the best cover within reach for an animal that hides, or open ground the far side of it.
function flee(step: Step, animal: HabitatAnimal, threat: Point, why: string) {
  const { grid, state } = step
  const { refugeM } = rows[animal.species]
  const away = (at: Point) => distance(at, threat) > distance(animal, threat) ? 1 : tuning.whim
  const refuge = refugeM > 0 ? chooseCell(step, animal, animal, refugeM, (cell, _, at) => cell.cover * away(at)) : undefined
  const bearing = Math.atan2(animal.x - threat.x, animal.z - threat.z)
  const open = Array.from({ length: tuning.escapeDirections }, (_, i) => {
    // Straight away first, then fanning out to either side.
    const angle = bearing + Math.ceil(i / sides) * (i % sides ? 1 : -1) * fullTurn / tuning.escapeDirections
    return { x: animal.x + Math.sin(angle) * tuning.fleeRunM, z: animal.z + Math.cos(angle) * tuning.fleeRunM }
  }).find((point) => cellAt(grid, point)?.land)
  animal.activity = 'fleeing'
  animal.why = why
  animal.prey = undefined
  animal.goal = refuge ?? open
  animal.until = state.time + tuning.fleeS
}

function nearestWalker(animal: HabitatAnimal, walkers: readonly Point[] = []) {
  let nearest: Point | undefined
  for (const walker of walkers) if (!nearest || distance(animal, walker) < distance(animal, nearest)) nearest = walker
  return nearest
}

// A walker or a hunter close by. True when the animal has reacted and does nothing else this step.
function startle(step: Step, animal: HabitatAnimal) {
  const { state, env, hunters } = step
  const row = rows[animal.species]
  const running = animal.activity === 'fleeing' && state.time < animal.until
  const hunter = hunters.get(animal.id)
  if (hunter && !running && distance(animal, hunter) <= row.noticeM && random(state) < row.noticePerS * stepS) {
    flee(step, animal, hunter, `a ${rows[hunter.species].name.toLowerCase()} close`)
    return true
  }
  // A cold butterfly cannot fly: it sits tight whoever comes.
  if (row.active === 'warm' && !isUp(animal.species, env)) return false
  const walker = nearestWalker(animal, env.walkers)
  if (!walker || running) return false
  const away = distance(animal, walker)
  const { fleeM, alertM } = wariness[animal.species]
  if (away <= fleeM) {
    flee(step, animal, walker, `a walker within ${fleeM} m`)
    return true
  }
  if (away > alertM) return false
  settle(animal, 'alert', `a walker within ${alertM} m`, state.time + tuning.alertS)
  animal.heading = Math.atan2(walker.x - animal.x, walker.z - animal.z)
  animal.prey = undefined
  return true
}

// Rests where it is if the ground gives the shelter it wants, or makes for the nearest that does.
function shelter(step: Step, animal: HabitatAnimal, activity: Activity, why: string) {
  const { shelter: need, rangeM } = rows[animal.species]
  const here = cellAt(step.grid, animal)
  animal.prey = undefined
  if (need && here && here[need.of] < need.atLeast
    && headFor(step, animal, reasons.shelter, () => chooseCell(step, animal, animal, rangeM, (cell) => cell[need.of] >= need.atLeast ? cell[need.of] : 0))) return
  settle(animal, activity, why)
}

function graze(step: Step, animal: HabitatAnimal, eats: NonNullable<SpeciesRow['eats']>) {
  const { grid, state } = step
  const row = rows[animal.species]
  const feeding = animal.activity === 'feeding'
  if (animal.energy >= (feeding ? tuning.fullEnergy : row.hungryBelow)) return false
  const stock = state.stocks[eats.resource]
  const index = cellIndex(grid, animal)
  const here = grid.cells[index]
  if (!here) return false
  // An animal that hides only eats under cover, until it is starving and stops minding.
  const starving = animal.energy < tuning.starvingBelow
  const hides = row.shelter?.of === 'cover' && !starving ? row.shelter.atLeast : 0
  const worth = (cell: HabitatCell, at: number) => cell.cover >= hides && stock[at] >= eats.leastStock
  const underWay = animal.why === reasons.food && animal.goal
  if (!underWay && worth(here, index)) {
    settle(animal, 'feeding', reasons.hungry)
    stock[index] -= Math.min(stock[index], eats.bitePerS * stepS)
    animal.energy = Math.min(1, animal.energy + stepS / eats.mealS)
    animal.home.x += (animal.x - animal.home.x) * tuning.homeDriftPerS * stepS
    animal.home.z += (animal.z - animal.home.z) * tuning.homeDriftPerS * stepS
    return true
  }
  // Rich food, good cover and room to itself all pull.
  const pull = starving ? 0 : eats.coverPull
  return headFor(step, animal, reasons.food, () => chooseCell(step, animal, animal.home, row.rangeM, (cell, at, centre) =>
    worth(cell, at) ? stock[at] * (1 - pull + pull * cell.cover) / crowding(step, animal, centre, row.spacingM) : 0))
}

function strike(step: Step, hunter: HabitatAnimal, prey: HabitatAnimal, hunts: NonNullable<SpeciesRow['hunts']>) {
  const { grid, state, options } = step
  const cover = cellAt(grid, prey)?.cover ?? 0
  const saved = !options.catches || random(state) < cover * hunts.coverSaves
  hunter.prey = undefined
  step.hunters.delete(prey.id)
  if (!saved) {
    step.gone.add(prey.id)
    record(step, 'caught', prey)
    hunter.energy = Math.min(1, hunter.energy + hunts.mealEnergy)
    settle(hunter, 'feeding', `caught a ${rows[prey.species].name.toLowerCase()}`, state.time + hunts.restS)
    return
  }
  record(step, 'escaped', prey)
  flee(step, prey, hunter, 'a near miss')
  if (!options.catches) hunter.energy = Math.min(1, hunter.energy + hunts.mealEnergy)
  settle(hunter, 'idle', reasons.missed, state.time + hunts.restS)
}

// Flies at the animal it heard. True while the chase lasts.
function chase(step: Step, hunter: HabitatAnimal, hunts: NonNullable<SpeciesRow['hunts']>) {
  const { state } = step
  const prey = state.animals.find(({ id }) => id === hunter.prey && !step.gone.has(id))
  if (!prey || state.time >= hunter.until) {
    hunter.prey = undefined
    settle(hunter, 'idle', reasons.lost, state.time + hunts.restS)
    return
  }
  hunter.activity = 'hunting'
  hunter.why = `heard a ${rows[prey.species].name.toLowerCase()}`
  move(step, hunter, prey, paces[hunter.species].hunting)
  if (distance(hunter, prey) <= Math.max(hunts.strikeM, tuning.goalReachedM)) strike(step, hunter, prey, hunts)
}

// Listens from where it sits. Noisy prey in the open is heard soonest, and rain drowns it out.
function listen(step: Step, hunter: HabitatAnimal, hunts: NonNullable<SpeciesRow['hunts']>) {
  const { state, env } = step
  let audible = false
  for (const prey of state.animals) {
    if (prey.species !== hunts.prey || step.gone.has(prey.id) || distance(hunter, prey) > hunts.hearM) continue
    audible = true
    if (random(state) >= hunts.detectPerS * habitatNoise[prey.activity] * (1 - hunts.rainDeafens * env.rain) * stepS) continue
    hunter.prey = prey.id
    hunter.goal = undefined
    hunter.until = state.time + hunts.chaseS
    step.hunters.set(prey.id, hunter)
    return true
  }
  return audible
}

function hunt(step: Step, hunter: HabitatAnimal, hunts: NonNullable<SpeciesRow['hunts']>) {
  const { state } = step
  const row = rows[hunter.species]
  if (hunter.prey !== undefined) {
    chase(step, hunter, hunts)
    return true
  }
  const busy = hunter.activity === 'feeding' || hunter.why === reasons.missed || hunter.why === reasons.lost
  if (busy && state.time < hunter.until) return true
  if (hunter.energy >= row.hungryBelow) return false
  const moving = hunter.why === reasons.perch && hunter.goal
  const waiting = hunter.why === reasons.listen || hunter.why === reasons.rustle
  if (moving || (waiting && state.time >= hunter.until)) {
    // It hunts where its prey lives, and a new perch is out of earshot of the last.
    const fresh = (at: Point) => distance(at, hunter) > hunts.hearM * half
    if (headFor(step, hunter, reasons.perch, () => chooseCell(step, hunter, hunter.home, row.rangeM, (cell, _, at) => fresh(at) ? cell.suits[hunts.prey] : 0, false))) return true
    settle(hunter, 'idle', reasons.listen, state.time + hunts.perchS)
    return true
  }
  const audible = listen(step, hunter, hunts)
  if (hunter.prey !== undefined) return true
  settle(hunter, audible ? 'listening' : 'idle', audible ? reasons.rustle : reasons.listen, waiting ? undefined : state.time + hunts.perchS)
  return true
}

function idle(step: Step, animal: HabitatAnimal) {
  const { state, grid } = step
  const row = rows[animal.species]
  const wander = () => chooseCell(step, animal, animal.home, row.rangeM, (cell, _, at) => cell.suits[animal.species] / crowding(step, animal, at, row.spacingM))
  if (animal.why === reasons.wander && animal.goal) {
    if (!headFor(step, animal, reasons.wander, wander)) settle(animal, 'idle', reasons.ease, state.time + between(state, tuning.pauseS))
    return
  }
  const paused = animal.activity === 'idle' || animal.activity === 'resting'
  if (paused && state.time < animal.until) return
  if (random(state) < tuning.moveShare && headFor(step, animal, reasons.wander, wander)) return
  const here = cellAt(grid, animal)
  const sheltered = row.shelter && here && here[row.shelter.of] >= row.shelter.atLeast
  if (sheltered && animal.energy > tuning.wellFed && random(state) < tuning.restShare) settle(animal, 'resting', reasons.fed, state.time + between(state, tuning.restS))
  else settle(animal, 'idle', reasons.ease, state.time + between(state, tuning.pauseS))
}

// Sets off for the nearest side of the patch, to rejoin the wider island.
function depart({ grid }: Step, animal: HabitatAnimal, why: string) {
  const east = grid.west + grid.columns * grid.cellM, north = grid.south + grid.rows * grid.cellM
  const inset = grid.cellM * half
  const exits = [
    { x: grid.west + inset, z: animal.z }, { x: east - inset, z: animal.z },
    { x: animal.x, z: grid.south + inset }, { x: animal.x, z: north - inset },
  ]
  animal.goal = exits.reduce((best, side) => distance(animal, side) < distance(animal, best) ? side : best)
  animal.activity = 'leaving'
  animal.why = why
  animal.prey = undefined
}

function leave(step: Step, animal: HabitatAnimal) {
  if (animal.goal && !move(step, animal, animal.goal, paces[animal.species].leaving)) return
  step.gone.add(animal.id)
  record(step, 'left', animal)
}

function resting(animal: HabitatAnimal) {
  return animal.activity === 'resting' || animal.activity === 'sheltering'
}

function stepAnimal(step: Step, animal: HabitatAnimal) {
  const { env } = step
  const row = rows[animal.species]
  animal.energy = Math.max(0, animal.energy - row.hungerPerDay * (resting(animal) ? row.restShare : 1) * stepS / daySeconds)
  if (animal.activity === 'leaving') return leave(step, animal)
  if (startle(step, animal)) return
  if (animal.activity === 'fleeing' && step.state.time < animal.until) {
    if (animal.goal && move(step, animal, animal.goal, paces[animal.species].fleeing)) settle(animal, 'fleeing', animal.why)
    return
  }
  if (animal.energy <= tuning.leavingBelow) return depart(step, animal, reasons.starving)
  if (!isUp(animal.species, env)) return shelter(step, animal, 'resting', row.active === 'night' ? 'daylight' : isNight(env.hour) ? 'darkness' : 'cloud and rain')
  if (env.rain >= row.shelterRain) return shelter(step, animal, 'sheltering', 'heavy rain')
  if (row.hunts && hunt(step, animal, row.hunts)) return
  if (row.eats && graze(step, animal, row.eats)) return
  idle(step, animal)
}

function regrow({ grid, state, env }: Step) {
  for (const id of resourceIds) {
    const { regrowPerDay, nightShare, dryShare } = habitatResources[id]
    const light = isNight(env.hour) ? nightShare : 1
    const stock = state.stocks[id]
    grid.cells.forEach((cell, index) => {
      const most = cell.capacity[id]
      stock[index] = Math.min(most, stock[index] + most * regrowPerDay * light * (dryShare + (1 - dryShare) * cell.wetness) * stockStepS / daySeconds)
    })
  }
}

// How well the patch can feed a species just now, from 0 to 1: the food left where it lives, or the prey about.
export function habitatCondition(grid: HabitatGrid, state: HabitatState, id: SpeciesId) {
  const { eats, hunts } = rows[id]
  if (hunts) return Math.min(1, state.animals.filter(({ species }) => species === hunts.prey).length / hunts.preyEach)
  if (!eats) return 1
  let left = 0, most = 0
  grid.cells.forEach((cell, index) => {
    left += state.stocks[eats.resource][index] * cell.suits[id]
    most += cell.capacity[eats.resource] * cell.suits[id]
  })
  return most > 0 ? left / most : 0
}

function weightedCell({ grid, state }: Step, weight: (cell: HabitatCell, index: number) => number) {
  const weights = grid.cells.map((cell, index) => cell.land ? weight(cell, index) : 0)
  let roll = random(state) * weights.reduce((sum, value) => sum + value, 0)
  const index = weights.findIndex((value) => value > 0 && (roll -= value) <= 0)
  if (index < 0) return undefined
  const at = cellCentre(grid, index)
  const spread = grid.cellM * (1 - tuning.half)
  return { x: at.x + (random(state) - half) * spread, z: at.z + (random(state) - half) * spread }
}

function place({ state }: Step, species: SpeciesId, at: Point): HabitatAnimal {
  const animal: HabitatAnimal = {
    id: state.nextId++, species, x: at.x, z: at.z, heading: random(state) * fullTurn, activity: 'idle', why: reasons.arrived,
    energy: between(state, tuning.startEnergy), until: state.time, home: { x: at.x, z: at.z }, speed: 0,
  }
  state.animals.push(animal)
  return animal
}

// A newcomer: born beside a well-fed parent, or come in from the wider island where the ground suits it.
function arrive(step: Step, id: SpeciesId) {
  const { grid, state } = step
  const { recruit } = rows[id]
  const parent = recruit.from === 'nest' ? state.animals.find(({ species, energy }) => species === id && energy > tuning.wellFed) : undefined
  const nest = parent && chooseCell(step, parent, parent, tuning.bornNearM + grid.cellM * half, (cell) => cell.cover)
  const at = nest ?? weightedCell(step, (cell, index) => recruit.from === 'anywhere' || onEdge(grid, index) ? cell.suits[id] : 0)
  if (at) record(step, nest ? 'born' : 'arrived', place(step, id, at))
}

function turnOver(step: Step) {
  const { grid, state, env } = step
  for (const id of speciesIds) {
    const row = rows[id]
    const here = state.animals.filter(({ species, activity }) => species === id && activity !== 'leaving')
    for (const animal of here) if (random(state) < recruitStepS / (row.staysDays * daySeconds)) depart(step, animal, reasons.moving)
    const condition = habitatCondition(grid, state, id)
    const room = carryingCapacity(grid, id) * condition
    if (here.length >= room || condition <= tuning.leanCondition || !isUp(id, env)) continue
    if (random(state) < row.recruit.perDay * recruitStepS / daySeconds * (1 - here.length / room)) arrive(step, id)
  }
}

function stepHabitat(grid: HabitatGrid, state: HabitatState, env: HabitatEnvironment, options: HabitatOptions) {
  state.tick++
  state.time = state.tick * stepS
  const hunters = new Map(state.animals.flatMap((animal): [number, HabitatAnimal][] => animal.prey === undefined ? [] : [[animal.prey, animal]]))
  const step: Step = { grid, state, env, options, hunters, gone: new Set() }
  for (const animal of [...state.animals]) if (!step.gone.has(animal.id)) stepAnimal(step, animal)
  if (step.gone.size) state.animals = state.animals.filter(({ id }) => !step.gone.has(id))
  if (state.tick % stockEvery === 0) regrow(step)
  if (state.tick % recruitEvery === 0) turnOver(step)
}

// A new patch: food most of the way to full, and each species put down by the seed where the ground suits it.
export function createHabitat(grid: HabitatGrid, seed: number): HabitatState {
  const state: HabitatState = {
    seed, tick: 0, time: 0, rng: seed >>> 0, nextId: 1, animals: [],
    stocks: Object.fromEntries(resourceIds.map((id) => [id, grid.cells.map((cell) => cell.capacity[id] * tuning.startStock)])) as Record<ResourceId, number[]>,
    tally: { caught: 0, escaped: 0, arrived: 0, born: 0, left: 0 },
    log: [],
  }
  const step: Step = { grid, state, env: { hour: 0, rain: 0 }, options: defaults, hunters: new Map(), gone: new Set() }
  for (const id of speciesIds) {
    for (let i = carryingCapacity(grid, id); i > 0; i--) {
      const at = weightedCell(step, (cell) => cell.suits[id])
      if (at) place(step, id, at)
    }
  }
  return state
}

// Runs the patch forward to `toTime` in fixed steps, asking for the hour, rain and walkers at each one.
export function advanceHabitat(grid: HabitatGrid, state: HabitatState, toTime: number, environment: (time: number) => HabitatEnvironment, options: HabitatOptions = defaults) {
  const steps = Math.min(Math.floor((toTime - state.time) / stepS + tickRoundingEpsilon), Math.round(tuning.maxCatchUpS / stepS))
  for (let i = 0; i < steps; i++) stepHabitat(grid, state, environment(state.time), options)
  return state
}

// What a person watching would want counted: who is here, what each is doing, and how much food is left.
export function habitatSummary(grid: HabitatGrid, state: HabitatState) {
  const count = (id: SpeciesId, activity?: Activity) => state.animals.filter((animal) => animal.species === id && (!activity || animal.activity === activity)).length
  const food = (id: ResourceId) => {
    const most = grid.cells.reduce((sum, cell) => sum + cell.capacity[id], 0)
    return most > 0 ? state.stocks[id].reduce((sum, value) => sum + value, 0) / most : 0
  }
  return {
    species: Object.fromEntries(speciesIds.map((id) => [id, { here: count(id), room: carryingCapacity(grid, id), condition: habitatCondition(grid, state, id) }])) as Record<SpeciesId, { here: number, room: number, condition: number }>,
    food: Object.fromEntries(resourceIds.map((id) => [id, food(id)])) as Record<ResourceId, number>,
    count,
  }
}
