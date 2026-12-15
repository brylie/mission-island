import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { animalBehavior } from '../src/animals/animal-behavior.ts'
import { habitatSpecies, habitatStructure } from '../src/assets/recipes/habitat-ecology.ts'
import { buildHabitatGrid, carryingCapacity, cellAt, habitatIds, resourceIds, speciesIds } from '../src/habitat/habitat-grid.ts'
import { advanceHabitat, createHabitat, habitatPose, habitatSummary, isUp } from '../src/habitat/habitat-sim.ts'
import { daySeconds, weatherAt } from '../src/weather.ts'
import { habitatFromGround, highwoodGroundAt, highwoodHabitatAt } from '../src/worlds/starter/highwood-habitat.ts'
import { highwoodSample } from '../src/worlds/starter/highwood-habitat-source.ts'
import { highwoodHabitatIds } from '../src/worlds/starter/layout/highwood-habitats.ts'

const brackenSlope = { x: -255, z: 330 }
const classifierFingerprint = '1992e4ad36ed4556a3cfb2fae9cf3b297d594b1c3537f84b7ab231c35a08a9b1'
const patch = (edit) => buildHabitatGrid(brackenSlope, 96, 8, (point) => highwoodSample(point, edit))
const island = (time) => weatherAt(time)
const run = (grid, seed, seconds, environment = island, options) => advanceHabitat(grid, createHabitat(grid, seed), seconds, environment, options)
// A run longer than one call may catch up on is advanced a day at a time.
function runDays(grid, state, days, environment = island, options) {
  const end = state.time + days * daySeconds
  while (state.time < end - 0.05) advanceHabitat(grid, state, Math.min(end, state.time + daySeconds), environment, options)
  return state
}
const count = (state, species) => state.animals.filter((animal) => animal.species === species).length

test('the ecology tables cover every Highwood habitat and name real kit states', () => {
  assert.deepEqual([...habitatIds].sort(), [...highwoodHabitatIds].sort())
  for (const id of speciesIds) {
    const { states } = animalBehavior(id)
    for (const [activity, state] of Object.entries(habitatSpecies[id].poses)) assert.ok(states[state], `${id} shows ${activity} with a "${state}" state the kit has`)
    for (const habitat of Object.keys(habitatSpecies[id].suits)) assert.ok(habitat in habitatStructure, `${id} suits a real habitat, ${habitat}`)
  }
})

test('habitat is a pure function of the ground drivers, and an edit moves it the way the driver should', () => {
  // Pinned after cutting the two saddles at Cairn and replanting. A new landscape needs a new check because
  // the baked planting was grown from it. Shares are rounded to six places, since the last bits of a
  // float differ between machines.
  const hash = createHash('sha256')
  for (let z = -20.37; z <= 560; z += 20) for (let x = -560.37; x <= 120; x += 20) hash.update(Object.values(highwoodHabitatAt({ x, z })).map((share) => share.toFixed(6)).join())
  assert.equal(hash.digest('hex'), classifierFingerprint)
  for (const point of [brackenSlope, { x: -435, z: 306 }]) assert.deepEqual(highwoodSample(point).weights, highwoodHabitatAt(point))
  const ground = highwoodGroundAt(brackenSlope)
  assert.notDeepEqual(habitatFromGround({ ...ground, exposure: 1 }), habitatFromGround(ground), 'the rules read the drivers they are given')
  const share = (grid, habitat) => grid.cells.reduce((sum, cell) => sum + cell.weights[habitat], 0) / grid.cells.length
  const plain = patch()
  assert.ok(share(patch({ wetter: 0.4 }), 'wet') > share(plain, 'wet'), 'wetter soil grows more wet woodland')
  assert.ok(share(patch({ windier: 0.4 }), 'heath') + share(patch({ windier: 0.4 }), 'ridge') > share(plain, 'heath') + share(plain, 'ridge'), 'more wind opens heath and ridge')
  assert.ok(share(patch({ opened: 0.4 }), 'edge') > share(plain, 'edge'), 'an opened canopy makes more edge')
  assert.ok(share(patch({ opened: 0.4 }), 'pinewood') < share(plain, 'pinewood'))
})

test('a patch offers cover, canopy and food from its habitats, and water offers nothing', () => {
  const grid = patch()
  for (const cell of grid.cells) {
    assert.ok(cell.cover >= 0 && cell.cover <= 1 && cell.canopy >= 0 && cell.canopy <= 1)
    for (const id of speciesIds) assert.ok(cell.suits[id] >= 0 && cell.suits[id] <= 1)
  }
  const sea = buildHabitatGrid({ x: 900, z: 900 }, 32, 8, (point) => highwoodSample(point))
  assert.ok(sea.cells.every((cell) => !cell.land && resourceIds.every((id) => cell.capacity[id] === 0)))
  for (const id of speciesIds) assert.equal(carryingCapacity(sea, id), 0)
  assert.equal(createHabitat(sea, 1).animals.length, 0, 'nothing is put down on water')
})

test('the same seed gives the same run, and the state survives being saved and loaded', () => {
  const grid = patch()
  const first = run(grid, 11, 300)
  assert.deepEqual(run(grid, 11, 300), first)
  const saved = (state) => JSON.parse(JSON.stringify(state))
  const resumed = advanceHabitat(grid, saved(run(grid, 11, 150)), 300, island)
  assert.deepEqual(saved(resumed), saved(first), 'a saved patch carries on exactly where it stopped')
  // Saved and loaded every two seconds through a night of hunting, chases included.
  const night = () => ({ hour: 23, rain: 0 })
  const straight = run(grid, 4, 400, night)
  let hopped = createHabitat(grid, 4), chases = 0
  for (let time = 2; time <= 400; time += 2) {
    hopped = saved(advanceHabitat(grid, hopped, time, night))
    chases += hopped.animals.some((animal) => animal.prey !== undefined) ? 1 : 0
  }
  assert.ok(chases > 0, 'a chase was in flight at a save')
  assert.deepEqual(hopped, saved(straight))
})

test('animals are put down by the seed where the ground suits them, never in the same places twice', () => {
  const grid = patch()
  const places = (seed) => createHabitat(grid, seed).animals.map(({ species, x, z }) => `${species} ${x.toFixed(1)} ${z.toFixed(1)}`)
  assert.notDeepEqual(places(1), places(2))
  for (const seed of [1, 2, 3, 4, 5]) {
    const state = createHabitat(grid, seed)
    for (const id of speciesIds) assert.equal(count(state, id), carryingCapacity(grid, id))
    for (const animal of state.animals) {
      const cell = cellAt(grid, animal)
      assert.ok(cell.land && cell.suits[animal.species] > 0, `${animal.species} starts on ground that suits it`)
    }
  }
})

test('over six days nothing explodes or dies out, food stays in bounds, and every animal stays on land', () => {
  const grid = patch()
  for (const seed of [3, 8]) {
    const state = createHabitat(grid, seed)
    const seen = Object.fromEntries(speciesIds.map((id) => [id, 0]))
    for (let quarter = 0; quarter < 24; quarter++) {
      advanceHabitat(grid, state, state.time + daySeconds / 4, island)
      for (const id of speciesIds) {
        assert.ok(count(state, id) <= carryingCapacity(grid, id) + 1, `${id} stays near what the patch carries`)
        seen[id] += count(state, id)
      }
      for (const id of resourceIds) assert.ok(state.stocks[id].every((stock, index) => stock >= 0 && stock <= grid.cells[index].capacity[id] + 1e-9), `${id} stays within what each cell holds`)
      for (const animal of state.animals) {
        assert.ok(cellAt(grid, animal)?.land, `${animal.species} is on land`)
        assert.ok(animal.energy >= 0 && animal.energy <= 1)
        assert.ok(habitatPose(animal) in animalBehavior(animal.species).states)
      }
    }
    for (const id of speciesIds) assert.ok(seen[id] > 0, `${id} was on the patch`)
    assert.ok(seen['bank-vole'] / 24 >= 2, 'voles persist under the owl')
    const { tally } = state
    assert.ok(tally.caught > 0 && tally.born + tally.arrived > 0 && tally.left > 0, 'the owl hunts, and animals arrive and move on')
    assert.ok(habitatSummary(grid, state).food.seeds < 0.8, 'voles eat the seed down from where it started')
  }
})

test('each animal keeps its own hours and its own weather', () => {
  const grid = patch()
  assert.equal(isUp('tawny-owl', { hour: 12, rain: 0 }), false)
  assert.equal(isUp('tawny-owl', { hour: 23, rain: 0 }), true)
  assert.equal(isUp('pearl-bordered-fritillary', { hour: 12, rain: 0 }), true)
  assert.equal(isUp('pearl-bordered-fritillary', { hour: 12, rain: 0.5 }), false)
  assert.equal(isUp('bank-vole', { hour: 3, rain: 0 }), true)
  const noon = run(grid, 5, 120, () => ({ hour: 12, rain: 0 }))
  assert.ok(noon.animals.filter((a) => a.species === 'tawny-owl').every((a) => a.activity === 'resting' || a.activity === 'travelling'), 'the owl roosts by day')
  assert.equal(noon.tally.caught + noon.tally.escaped, 0, 'nothing is hunted by day')
  // Half a minute in: long enough to reach shelter, too soon for any vole to be starving.
  const storm = run(grid, 5, 30, () => ({ hour: 12, rain: 1 }))
  assert.ok(storm.animals.filter((a) => a.species === 'bank-vole').every((a) => a.activity === 'sheltering' || a.why === 'making for shelter'), 'voles shelter from heavy rain')
  assert.ok(storm.animals.filter((a) => a.species === 'pearl-bordered-fritillary').every((a) => a.activity === 'resting'), 'butterflies sit out the rain')
  for (const vole of storm.animals.filter((a) => a.activity === 'sheltering')) assert.ok(cellAt(grid, vole).cover >= habitatSpecies['bank-vole'].shelter.atLeast)
})

test('the owl hunts voles at night: some are caught and some escape into cover', () => {
  const grid = patch()
  const night = () => ({ hour: 23, rain: 0 })
  const state = runDays(grid, createHabitat(grid, 4), 3, night)
  assert.ok(state.tally.caught > 0, 'voles are caught')
  assert.ok(state.tally.escaped > 0, 'and cover saves some')
  assert.ok(state.log.every((event) => event.kind !== 'caught' || event.species === 'bank-vole'))
  const spared = runDays(grid, createHabitat(grid, 4), 3, night, { catches: false })
  assert.equal(spared.tally.caught, 0, 'with catches off every strike is a near miss')
  assert.ok(spared.tally.escaped > 0)
  assert.ok(spared.animals.some((a) => a.species === 'tawny-owl' && a.energy > 0.2), 'and the owl is not starved by its near misses')
})

test('a walker startles what it comes near, and a cold butterfly sits tight', () => {
  const grid = patch()
  const state = runDays(grid, createHabitat(grid, 6), 0.25, () => ({ hour: 12, rain: 0 }))
  const vole = state.animals.find((a) => a.species === 'bank-vole')
  const walker = { x: vole.x + 1, z: vole.z }
  advanceHabitat(grid, state, state.time + 0.5, () => ({ hour: 12, rain: 0, walkers: [walker] }))
  assert.equal(vole.activity, 'fleeing')
  assert.match(vole.why, /walker/)
  const from = { x: vole.x, z: vole.z }
  advanceHabitat(grid, state, state.time + 2, () => ({ hour: 12, rain: 0, walkers: [walker] }))
  assert.ok(Math.hypot(vole.x - from.x, vole.z - from.z) > 0.5, 'it bolts')
  assert.ok(Math.hypot(vole.x - walker.x, vole.z - walker.z) > 1, 'away from the walker')
  const cold = runDays(grid, createHabitat(grid, 6), 0.1, () => ({ hour: 23, rain: 0 }))
  const butterfly = cold.animals.find((a) => a.species === 'pearl-bordered-fritillary')
  advanceHabitat(grid, cold, cold.time + 1, () => ({ hour: 23, rain: 0, walkers: [{ x: butterfly.x + 0.5, z: butterfly.z }] }))
  assert.equal(butterfly.activity, 'resting', 'a butterfly cannot fly in the cold of night')
  const warm = createHabitat(grid, 6)
  const flier = warm.animals.find((a) => a.species === 'pearl-bordered-fritillary')
  const beside = { x: flier.x + 0.3, z: flier.z }
  advanceHabitat(grid, warm, 0.5, () => ({ hour: 12, rain: 0, walkers: [beside] }))
  assert.equal(flier.activity, 'fleeing')
  advanceHabitat(grid, warm, 1.5, () => ({ hour: 23, rain: 0, walkers: [beside] }))
  assert.equal(flier.activity, 'resting', 'one caught by dark in mid flight comes down')
  flier.energy = 0
  advanceHabitat(grid, warm, 3, () => ({ hour: 23, rain: 0 }))
  assert.equal(flier.activity, 'resting', 'and a spent one waits for the warmth before it moves on')
})

test('animals keep to land on a patch with water in it', () => {
  const grid = buildHabitatGrid({ x: -340, z: 260 }, 96, 8, (point) => highwoodSample(point))
  assert.ok(grid.cells.some((cell) => !cell.land), 'the patch has water')
  const state = createHabitat(grid, 5)
  for (let quarter = 0; quarter < 12; quarter++) {
    advanceHabitat(grid, state, state.time + daySeconds / 4, island)
    for (const animal of state.animals) assert.ok(cellAt(grid, animal)?.land, `${animal.species} is on land`)
  }
})

test('an animal that moves on takes the side it can reach over land', () => {
  // Water along the west and south sides, a little way in; open ground to the north and east.
  const weights = Object.fromEntries(habitatIds.map((id) => [id, id === 'bracken' ? 1 : 0]))
  const grid = buildHabitatGrid({ x: 0, z: 0 }, 96, 8, ({ x, z }) => ({ land: !(x > -40 && x < -32) && !(z > -40 && z < -32), weights, wetness: 0.5 }))
  const state = createHabitat(grid, 3)
  const vole = state.animals.find((a) => a.species === 'bank-vole')
  Object.assign(vole, { x: -28, z: -28, home: { x: -28, z: -28 }, energy: 0 })
  state.animals = [vole]
  let last = { x: vole.x, z: vole.z }
  for (let second = 1; second <= 400 && state.animals.includes(vole); second++) {
    advanceHabitat(grid, state, second, () => ({ hour: 12, rain: 0 }))
    last = { x: vole.x, z: vole.z }
  }
  assert.ok(!state.animals.includes(vole), 'it leaves')
  assert.ok(last.x > 40 || last.z > 40, `by a far side it can walk to, not at the water (${last.x.toFixed(0)}, ${last.z.toFixed(0)})`)
})

test('an animal with water straight ahead every way walks round it to move on', () => {
  // A ring of water round the middle, open only at its north-east corner.
  const weights = Object.fromEntries(habitatIds.map((id) => [id, id === 'bracken' ? 1 : 0]))
  const ring = ({ x, z }) => Math.max(Math.abs(x), Math.abs(z)) > 24 && Math.max(Math.abs(x), Math.abs(z)) < 32 && !(x > 16 && z > 16)
  const grid = buildHabitatGrid({ x: 0, z: 0 }, 96, 8, (point) => ({ land: !ring(point), weights, wetness: 0.5 }))
  const state = createHabitat(grid, 3)
  const vole = state.animals.find((a) => a.species === 'bank-vole')
  Object.assign(vole, { x: -4, z: -4, home: { x: -4, z: -4 }, energy: 0 })
  state.animals = [vole]
  let last = { x: vole.x, z: vole.z }
  for (let second = 1; second <= 600 && state.animals.includes(vole); second++) {
    advanceHabitat(grid, state, second, () => ({ hour: 12, rain: 0 }))
    last = { x: vole.x, z: vole.z }
    assert.ok(cellAt(grid, vole)?.land)
  }
  assert.ok(!state.animals.includes(vole), 'it leaves')
  assert.ok(Math.max(Math.abs(last.x), Math.abs(last.z)) > 40, `from the edge of the patch, not the shore (${last.x.toFixed(0)}, ${last.z.toFixed(0)})`)
})

test('a patch with too little food draws no newcomers until it recovers', () => {
  const grid = patch()
  const state = createHabitat(grid, 9)
  state.animals = []
  state.stocks.seeds.fill(0)
  state.stocks.nectar.fill(0)
  advanceHabitat(grid, state, 60, () => ({ hour: 12, rain: 0 }))
  assert.equal(state.animals.length, 0, 'nothing arrives on bare ground')
  runDays(grid, state, 4)
  assert.ok(count(state, 'bank-vole') > 0, 'voles come back once the seed has regrown')
})

test('a hungry animal with no food in reach keeps looking instead of standing still', () => {
  const grid = patch()
  const state = createHabitat(grid, 2)
  const dry = () => ({ hour: 12, rain: 0 })
  let moving = 0, hungry = 0
  for (let second = 1; second <= 120; second++) {
    state.stocks.seeds.fill(0)
    advanceHabitat(grid, state, second, dry)
    for (const vole of state.animals.filter((a) => a.species === 'bank-vole' && a.energy < habitatSpecies['bank-vole'].hungryBelow && a.activity !== 'leaving')) {
      hungry++
      if (vole.activity === 'travelling') moving++
    }
  }
  assert.ok(hungry > 50 && moving / hungry > 0.2, `hungry voles wander (${moving} of ${hungry} samples on the move)`)
})

test('animals get used to a walker who stands still, and a starving one feeds through the rain', () => {
  const grid = patch()
  const state = createHabitat(grid, 6)
  const vole = state.animals.find((a) => a.species === 'bank-vole')
  const walker = { x: vole.x + 3.5, z: vole.z }
  let alert = 0
  for (let second = 1; second <= 200; second++) {
    advanceHabitat(grid, state, second, () => ({ hour: 12, rain: 0, walkers: [walker] }))
    if (Math.hypot(vole.x - walker.x, vole.z - walker.z) < 5 && vole.activity === 'alert') alert++
  }
  assert.ok(alert > 0 && alert < 100, `the vole watches, then goes back to its day (alert for ${alert} of 200 s)`)
  const storm = createHabitat(grid, 6)
  for (const animal of storm.animals) animal.energy = 0.1
  advanceHabitat(grid, storm, 1, () => ({ hour: 12, rain: 1 }))
  const voles = storm.animals.filter((a) => a.species === 'bank-vole')
  assert.ok(voles.some((a) => a.activity === 'feeding' || a.why === 'looking for food'), 'starving voles feed in the rain')
  assert.ok(voles.every((a) => a.activity !== 'sheltering'), 'and none of them sits the rain out')
  let flips = 0
  const fed = voles.find((a) => a.activity === 'feeding')
  for (let tenth = 1, was = fed.activity; tenth <= 100; tenth++) {
    advanceHabitat(grid, storm, 1 + tenth / 10, () => ({ hour: 12, rain: 1 }))
    if (fed.activity !== was) flips++
    was = fed.activity
  }
  assert.ok(flips <= 2, `it finishes its meal instead of darting in and out of shelter (${flips} changes in 10 s)`)
})
