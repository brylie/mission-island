import { animalBehavior } from '../animals/animal-behavior.ts'
import { animalClips, clipSpeed } from '../animals/animal-pose.ts'
import { habitatNoise, habitatSim as tuning, habitatSpecies } from '../assets/recipes/habitat-ecology.ts'
import { isNight } from '../weather.ts'
import type { Point } from '../world.ts'
import { cellAt, cellCentre, speciesIds, type HabitatCell, type HabitatGrid, type ResourceId, type SpeciesId } from './habitat-grid.ts'

// The living habitat's state and the small moves every animal shares: a seeded roll, a stride,
// choosing ground, keeping to a plan (docs/design/living-habitats.md). The state is plain data, so
// a host can own it, save it and send it.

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
  // It has grown used to a walker who keeps their distance, and takes no notice until this time.
  calmUntil: number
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

export interface SpeciesRow {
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

export interface Step {
  grid: HabitatGrid
  state: HabitatState
  env: HabitatEnvironment
  options: HabitatOptions
  // Who is striking at whom, by the prey's id.
  hunters: Map<number, HabitatAnimal>
  gone: Set<number>
}

export const rows: Readonly<Record<SpeciesId, SpeciesRow>> = habitatSpecies
export const { stepS, stockStepS, recruitStepS, half } = tuning
export const fullTurn = Math.PI + Math.PI
const multiplier = 1_664_525
const increment = 1_013_904_223
const uint32Range = 0x1_0000_0000
export const defaults: HabitatOptions = { catches: true }
// Left and right of straight away, when fanning out escape directions.
export const sides = 2

export const reasons = {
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

export function random(state: HabitatState) {
  state.rng = (state.rng * multiplier + increment) >>> 0
  return state.rng / uint32Range
}

export const between = (state: HabitatState, [low, high]: readonly [number, number]) => low + (high - low) * random(state)
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)

// How fast each species travels in each activity, from the kit clip that activity shows, so feet keep their grip.
export const paces = Object.fromEntries(speciesIds.map((id) => {
  const { states } = animalBehavior(id)
  const clips = animalClips(id)
  return [id, Object.fromEntries(Object.entries(rows[id].poses).map(([activity, state]) => [activity, clipSpeed(clips[states[state].clip])]))]
})) as Record<SpeciesId, Record<Activity, number>>

// How near a walker may come, from the kit's own reactions, so the two never disagree.
export const wariness = Object.fromEntries(speciesIds.map((id) => {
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

export function settle(animal: HabitatAnimal, activity: Activity, why: string, until?: number) {
  animal.activity = activity
  animal.why = why
  animal.speed = 0
  animal.goal = undefined
  if (until !== undefined) animal.until = until
}

// One stride toward a point. True once there, or when water or the patch edge is in the way.
export function move({ grid }: Step, animal: HabitatAnimal, goal: Point, speed: number) {
  const dx = goal.x - animal.x, dz = goal.z - animal.z
  const left = Math.hypot(dx, dz)
  // Standing still until a stride is taken, so an animal stopped by water is not posed as moving.
  animal.speed = 0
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
export function chooseCell({ grid, state }: Step, animal: HabitatAnimal, centre: Point, radiusM: number, score: (cell: HabitatCell, index: number, at: Point) => number, nearest = true) {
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
export function headFor(step: Step, animal: HabitatAnimal, why: string, pick: () => Point | undefined, activity: Activity = 'travelling') {
  const { time } = step.state
  if (animal.why !== why || !animal.goal || time >= animal.until) {
    // With nowhere to go, whatever it was doing is left alone, so it can wander and look again.
    const goal = pick()
    if (!goal) return false
    animal.goal = goal
    animal.until = time + tuning.travelLimitS
  }
  animal.activity = activity
  animal.why = why
  if (!move(step, animal, animal.goal, paces[animal.species][activity])) return true
  animal.goal = undefined
  animal.speed = 0
  return false
}

export const crowding = ({ state }: Step, animal: HabitatAnimal, at: Point, spacingM: number) =>
  1 + state.animals.filter((other) => other !== animal && other.species === animal.species && distance(other, at) < spacingM).length

export function record({ state }: Step, kind: HabitatEventKind, { species, x, z }: HabitatAnimal) {
  state.tally[kind]++
  state.log.push({ time: state.time, kind, species, x, z })
  if (state.log.length > tuning.logLength) state.log.shift()
}
