import { habitatResources, habitatSim as tuning } from '../assets/recipes/habitat-ecology.ts'
import { daySeconds, isNight } from '../weather.ts'
import type { Point } from '../world.ts'
import { depart, stepAnimal } from './habitat-animals.ts'
import { carryingCapacity, cellCentre, onEdge, resourceIds, speciesIds, type HabitatCell, type HabitatGrid, type ResourceId, type SpeciesId } from './habitat-grid.ts'
import { between, chooseCell, defaults, fullTurn, half, isUp, random, reasons, record, recruitStepS, rows, stepS, stockStepS, type Activity, type HabitatAnimal, type HabitatEnvironment, type HabitatOptions, type HabitatState, type Step } from './habitat-state.ts'

export { habitatPose, isUp, type HabitatAnimal, type HabitatState } from './habitat-state.ts'

// A living patch: food that is eaten and grows back, and animals that find it, hide, hunt, arrive
// and move on (docs/design/living-habitats.md). No animal has a set place. Each one is put down by
// the seed where the ground suits it, and from then on decides what to do from its hunger, the hour,
// the rain, the cover around it, the other animals and any walker. The state is plain data stepped
// at a fixed rate, so the same seed and the same surroundings always give the same run, and a host
// can own it, save it and send it.

const stockEvery = Math.round(stockStepS / stepS)
const recruitEvery = Math.round(recruitStepS / stepS)
const tickRoundingEpsilon = 1e-6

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
function habitatCondition(grid: HabitatGrid, state: HabitatState, id: SpeciesId) {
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
    id: state.nextId++,
    species,
    x: at.x,
    z: at.z,
    heading: random(state) * fullTurn,
    activity: 'idle',
    why: reasons.arrived,
    energy: between(state, tuning.startEnergy),
    until: state.time,
    home: { x: at.x, z: at.z },
    speed: 0,
    calmUntil: 0,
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
    seed,
    tick: 0,
    time: 0,
    rng: seed >>> 0,
    nextId: 1,
    animals: [],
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
