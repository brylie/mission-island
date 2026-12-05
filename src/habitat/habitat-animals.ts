import { habitatNoise, habitatSim as tuning } from '../assets/recipes/habitat-ecology.ts'
import { daySeconds, isNight } from '../weather.ts'
import type { Point } from '../world.ts'
import { cellAt, cellCentre, cellIndex, onEdge, type HabitatCell, type HabitatGrid } from './habitat-grid.ts'
import { chooseCell, crowding, distance, fullTurn, half, headFor, isUp, move, paces, random, between, reasons, record, rows, settle, sides, stepS, wariness, type Activity, type HabitatAnimal, type SpeciesRow, type Step } from './habitat-state.ts'

// What one animal does in one step (docs/design/living-habitats.md). In order: it reacts to a
// hunter or a walker, keeps running if it is fleeing, moves on if it is starving, rests when it
// is not its hour, shelters from rain, then hunts or feeds if it is hungry, and otherwise idles.

// Away from a threat. It looks along a fan of directions, straight away first: an animal that hides
// takes the one with the best cover, counting ground toward the threat hardly at all, and others
// take the first that is land.
function flee(step: Step, animal: HabitatAnimal, threat: Point, why: string) {
  const { grid, state } = step
  const { refugeM } = rows[animal.species]
  const bearing = Math.atan2(animal.x - threat.x, animal.z - threat.z)
  const runM = refugeM > 0 ? refugeM : tuning.fleeRunM
  const ways = Array.from({ length: tuning.escapeDirections }, (_, i) => {
    // How many places round the fan this way is from straight away. Less than a quarter turn counts as away.
    const turn = Math.ceil(i / sides)
    const angle = bearing + turn * (i % sides ? 1 : -1) * fullTurn / tuning.escapeDirections
    const point = { x: animal.x + Math.sin(angle) * runM, z: animal.z + Math.cos(angle) * runM }
    const cell = cellAt(grid, point)
    return { point, land: cell?.land ?? false, worth: (cell?.cover ?? 0) * (turn * sides * sides < tuning.escapeDirections ? 1 : tuning.towardThreat) }
  }).filter(({ land }) => land)
  const refuge = refugeM > 0 ? ways.reduce<typeof ways[number] | undefined>((best, way) => !best || way.worth > best.worth ? way : best, undefined) : ways[0]
  animal.activity = 'fleeing'
  animal.why = why
  animal.prey = undefined
  animal.goal = refuge?.point
  // It runs for as long as the ground takes to cover, then thinks again.
  animal.until = state.time + runM / paces[animal.species].fleeing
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
  // It watches a walker for a while, then gets used to one who comes no nearer and goes back to its day.
  const watching = animal.activity === 'alert' && state.time < animal.until
  if (!watching && state.time < animal.calmUntil) return false
  if (!watching) animal.calmUntil = state.time + tuning.alertS + tuning.calmS
  settle(animal, 'alert', `a walker within ${alertM} m`, watching ? undefined : state.time + tuning.alertS)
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

// The next cell to walk to on the shortest way over land to the patch's edge, searched outward from
// the animal's own cell. Undefined when it stands on the edge already, or water shuts it in.
function wayOut(grid: HabitatGrid, animal: Point) {
  const start = cellIndex(grid, animal)
  if (start < 0 || onEdge(grid, start)) return undefined
  const first = new Map([[start, start]])
  for (const at of first.keys()) {
    const column = at % grid.columns
    for (const next of [at - grid.columns, at + grid.columns, ...(column > 0 ? [at - 1] : []), ...(column < grid.columns - 1 ? [at + 1] : [])]) {
      if (first.has(next) || !grid.cells[next]?.land) continue
      // Each cell remembers the first step that led to it.
      first.set(next, at === start ? next : first.get(at) ?? next)
      if (onEdge(grid, next)) return cellCentre(grid, first.get(next) ?? next)
    }
  }
  return undefined
}

// Sets off for the nearest edge of the patch it can reach over land, to rejoin the wider island.
export function depart({ grid }: Step, animal: HabitatAnimal, why: string) {
  animal.goal = wayOut(grid, animal)
  animal.activity = 'leaving'
  animal.why = why
  animal.prey = undefined
}

// Walks out a cell at a time. It is gone once it stands on the edge, or when water shuts it in
// and there is no way to walk: then it is taken to have flown or swum.
function leave(step: Step, animal: HabitatAnimal) {
  if (animal.goal && !move(step, animal, animal.goal, paces[animal.species].leaving)) return
  animal.goal = wayOut(step.grid, animal)
  if (animal.goal) return
  step.gone.add(animal.id)
  record(step, 'left', animal)
}

function resting(animal: HabitatAnimal) {
  return animal.activity === 'resting' || animal.activity === 'sheltering'
}

export function stepAnimal(step: Step, animal: HabitatAnimal) {
  const { env } = step
  const row = rows[animal.species]
  animal.energy = Math.max(0, animal.energy - row.hungerPerDay * (resting(animal) ? row.restShare : 1) * stepS / daySeconds)
  const asleep = () => shelter(step, animal, 'resting', row.active === 'night' ? 'daylight' : isNight(env.hour) ? 'darkness' : 'cloud and rain')
  // A butterfly caught by dark or rain comes down whatever it was doing, even leaving; the others carry on.
  if (row.active === 'warm' && !isUp(animal.species, env)) return asleep()
  if (animal.activity === 'leaving') return leave(step, animal)
  if (startle(step, animal)) return
  if (animal.activity === 'fleeing' && step.state.time < animal.until) {
    if (animal.goal && move(step, animal, animal.goal, paces[animal.species].fleeing)) settle(animal, 'fleeing', animal.why)
    return
  }
  if (animal.energy <= tuning.leavingBelow) return depart(step, animal, reasons.starving)
  if (!isUp(animal.species, env)) return asleep()
  // A starving animal feeds through the rain, and one that is eating finishes its meal first.
  if (env.rain >= row.shelterRain && animal.energy >= tuning.starvingBelow && animal.activity !== 'feeding') return shelter(step, animal, 'sheltering', 'heavy rain')
  if (row.hunts && hunt(step, animal, row.hunts)) return
  if (row.eats && graze(step, animal, row.eats)) return
  idle(step, animal)
}
