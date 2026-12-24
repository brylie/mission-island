import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setup, player, tokens } from './support/game-harness.mjs'
import { islandSaveFile } from '../server/save.ts'
import { createGame } from '../server/game.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { atRail } from '../src/simulation/farm-range.ts'
import { samplePolyline } from '../src/road-shape.ts'
import { carryDirections } from '../src/farm-guide.ts'
import { toFarm } from '../src/farm-route.ts'
import { marketWalk } from '../src/worlds/starter/layout/routes.ts'
import { farmPlots } from '../src/farm.ts'
import { availableCompost, firstDishes, firstFarmstead, foodNames, growthRate, ingredients, lunchSpecial, pens, penStep, portions, recipes, secondsLeft, turnCompost } from '../src/farmstead.ts'
import { actionHint, interactRequest } from '../src/actions.ts'
import { interactions } from '../src/interaction-options.ts'
import { farmCards } from '../src/interactions/farm-stalls.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { farmsteadSolids, penFronts } from '../src/farm-solids.ts'
import { farmyard as yard } from '../src/worlds/starter/layout/sites.ts'
import { distance } from '../src/world.ts'

const press = (client, action, subject) => client.request('interact', { choice: { action, subject } })
function use(h, client, action) {
  const request = interactRequest(client.state, client.player)
  assert.equal(request.choice?.action, action, JSON.stringify([request, actionHint(client.state, client.player), client.player.x, client.player.z]))
  client.request(request.type, request)
  h.advance()
}

const stand = (p, x = 0, z = -1.32) => ({ x: p.x + x, z: p.z + z })
const front = (i) => stand(penFronts[i], -0.79, 0)
const bench = stand(yard.bench, 0, 1.39)
const pump = stand(yard.pump, -1.23, 0)
const table = stand(yard.table, 0, 1.4)
const kitchen = stand(yard.kitchen)
const market = stand(yard.stall)

function walk(h, client, x, z) {
  const goal = { x, z }
  for (let n = 0; n < 460 && distance(client.player, goal) > 0.17; n++) {
    const dx = x - client.player.x, dz = z - client.player.z
    const length = Math.hypot(dx, dz)
    h.hold(client, 1, { x: dx / length, z: dz / length })
  }
  h.input(client)
  h.advance()
  assert.ok(distance(client.player, goal) < 0.18, JSON.stringify({ x, z, from: [client.player.x, client.player.z] }))
}

function restartAt(t, h, ...points) {
  const saved = h.game.snapshotForSave()
  points.forEach((point, i) => void Object.assign(saved.crew[i].player, point))
  return setup(t, { saved })
}

test('a solo farm hand mends, paints, loads, walks to the court and brings peelings back to the beds', (t) => {
  const h = setup(t, { players: [player(0, bench)], arrange(save) {
    Object.assign(save.world.farmstead.rack, { milk: 1, peas: 1 })
  } })
  const a = h.join(tokens[0])
  use(h, a, 'mend-bench')
  use(h, a, 'farm-book')
  assert.equal(a.messages.findLast((event) => event.type === 'farm-book')?.page, 'bench')
  press(a, 'paint-bench', 1)
  press(a, 'paint-bench', 0)
  press(a, 'mend-bench')
  press(a, 'take-basket')
  press(a, 'deliver-basket')
  a.request('seat')
  a.request('equip', { item: 'hoe' })
  h.advance()
  assert.equal(a.state.crewCoins, 3)
  assert.equal(a.state.farmstead.finish, 'marigold')
  assert.equal(a.state.basket.carrier, 0)
  assert.equal(a.player.equipped, null)
  assert.equal(a.player.seat, null)
  const delivery = samplePolyline([...marketWalk, ...toFarm], 4)
  for (const { x, z } of delivery.toReversed()) walk(h, a, x, z)
  const corner = carryDirections(a.state, a.player).card.instruction
  assert.doesNotMatch(corner, /E · /)
  assert.match(corner, /Farmers Market/)
  walk(h, a, market.x, market.z)
  assert.match(carryDirections(a.state, a.player).card.instruction, /E · Stock the pantry/)
  use(h, a, 'deliver-basket')
  press(a, 'deliver-basket')
  use(h, a, 'farm-book')
  assert.equal(a.state.crewCoins, 5)
  assert.equal(portions(a.state.farmstead.pantry), 2)
  assert.equal(portions(a.state.farmstead.rack), 0)
  walk(h, a, kitchen.x, kitchen.z)
  use(h, a, 'farm-book')
  press(a, 'start-dish', 0)
  press(a, 'finish-dish', 0)
  h.advance()
  assert.equal(portions(a.state.farmstead.pantry), 0)
  assert.match(actionHint(a.state, a.player)[1], /Finish in/)
  h.advanceUntil(() => a.state.islandTime >= a.state.farmstead.meal.until)
  use(h, a, 'finish-dish')
  walk(h, a, table.x, table.z)
  use(h, a, 'serve-dish')
  assert.equal(a.state.crewCoins, 10)
  use(h, a, 'clear-table')
  use(h, a, 'take-peelings')
  for (const { x, z } of delivery) {
    walk(h, a, x, z)
    if (z >= yard.compost.z) break
  }
  walk(h, a, yard.compost.x + 2.01, yard.compost.z)
  assert.equal(interactRequest(a.state, a.player).choice.action, 'park-basket')
  assert.match(carryDirections(a.state, a.player).card.instruction, /Bring the peelings/)
  walk(h, a, yard.compost.x + 1.32, yard.compost.z)
  assert.match(carryDirections(a.state, a.player).card.instruction, /E · Turn the peelings/)
  use(h, a, 'turn-peelings')
  use(h, a, 'sweep-leaves')
  press(a, 'sweep-leaves')
  h.advance()
  const { farmstead, islandTime } = a.state
  assert.equal(a.state.crewCoins, 12)
  assert.equal(farmstead.scraps, 0)
  assert.equal(farmstead.heap.length, 2)
  assert.equal(availableCompost(farmstead, islandTime), 0)
  assert.equal(availableCompost(farmstead, islandTime + 39), 2)
  assert.equal(lunchSpecial(farmstead), 1)
  assert.equal(a.state.basket, undefined)
})

test('co-op planting spends the last coin once, rotates, and pays for one shared enriched harvest', (t) => {
  const plot = farmPlots[0]
  const h = setup(t, { players: [player(0, plot, { seeds: 1 }), player(1, plot, { inventory: ['watering-can'], equipped: 'watering-can' })], arrange(save) {
    save.islandTime = 83
    save.crewCoins = 1
    save.world.farm[0] = 'tilled'
    save.world.farmstead.compost = 1
    save.world.farmstead.beds[0].last = 'peas'
  } })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  assert.match(actionHint(a.state, a.player)[1], /carrot.*B/)
  use(h, b, 'farm-book')
  press(a, 'spread-compost', 0)
  press(b, 'spread-compost', 0)
  press(a, 'sow-peas', 2)
  press(b, 'sow-squash', 0)
  press(a, 'sow-peas', 0)
  press(a, 'plant', 0)
  h.advance()
  assert.equal(a.state.crewCoins, 0)
  assert.equal(b.state.farmstead.compost, 0)
  assert.equal(a.player.seeds, 1)
  assert.equal(a.state.farmstead.beds[0].crop, 'squash')
  assert.match(actionHint(b.state, b.player)[1], /squash/)
  h.click(b)
  assert.match(actionHint(a.state, a.player)[1], /rotation/)
  const before = a.state.islandTime
  h.advanceUntil(() => b.state.farm[0] === 'ripe')
  assert.ok(b.state.islandTime - before < 24)
  press(a, 'harvest', 0)
  press(b, 'harvest', 0)
  h.advance()
  assert.equal(a.state.crewCoins, 1)
  assert.equal(b.state.farmstead.rack.squash, 2)
  assert.deepEqual(b.state.farmstead.beds[0], { crop: 'carrot', last: 'squash' })
  assert.equal(growthRate(b.state.farmstead, 0), 1.35)
  assert.equal(growthRate(firstFarmstead(), 0), 1)
  assert.equal(b.player.goods.carrots, 0)
})

test('water and pen work can come in either order. The dairy receives milk before a sealed bottle reaches the bench', (t) => {
  for (const [i, pen] of pens.entries()) {
    const h = setup(t, { players: [player(0, front(i)), player(1, pump)] })
    const a = h.join(tokens[0]), b = h.join(tokens[1])
    press(b, 'collect-pen', i)
    press(a, 'feed-pen', i)
    if (i) use(h, b, 'fill-troughs')
    use(h, a, 'call-pen')
    press(a, 'tend-pen', i)
    assert.equal(a.state.farmstead.herd[i].step, 'prepare')
    h.advanceUntil(() => atRail(a.state.farmstead, i))
    use(h, a, 'tend-pen')
    use(h, a, 'feed-pen')
    const heard = (client) => client.messages.filter((m) => m.type === 'farm-news' && m.cause?.event === pen.id)
    press(a, 'feed-pen', i)
    assert.equal(heard(a).length, 1)
    assert.deepEqual(heard(a), heard(b))
    if (!i) {
      assert.match(actionHint(a.state, a.player)[1], /water/)
      use(h, b, 'fill-troughs')
    }
    press(a, 'collect-pen', i)
    h.advance()
    assert.equal(a.state.crewCoins, 0)
    assert.equal(a.state.farmstead.herd[i].step, 'settle')
    h.advanceUntil(() => penStep(a.state.farmstead.herd[i], a.state.islandTime) === 'collect')
    use(h, a, 'collect-pen')
    press(a, 'collect-pen', i)
    press(a, 'pack-milk', i)
    h.advance()
    assert.equal(b.state.crewCoins, 1)
    if (pen.product !== 'eggs') {
      assert.equal(a.state.farmstead.rack[pen.product], 0)
      assert.match(actionHint(a.state, a.player)[1], /dairy/)
      const after = restartAt(t, h, bench, bench)
      const c = after.join(tokens[0]), d = after.join(tokens[1])
      use(after, c, 'mend-bench')
      press(d, 'pack-milk', i)
      after.advanceUntil(() => penStep(c.state.farmstead.herd[i], c.state.islandTime) === 'bottled')
      press(c, 'pack-milk', i)
      press(d, 'pack-milk', i)
      after.advance()
      assert.equal(c.state.farmstead.rack[pen.product], 1)
      assert.equal(d.state.farmstead.herd[i].step, 'rest')
    }
    else assert.equal(a.state.farmstead.rack.eggs, 1)
    assert.equal(penStep({ step: 'rest', until: 30, watered: false }, 31), 'prepare')
  }
})

test('a dropped basket changes hands. Interrupted loads stay at their source and later additions do not teleport to the market', (t) => {
  const h = setup(t, { players: [player(0, bench), player(1, bench, { goods: { fish: 1, carrots: 1 } })], arrange(save) {
    save.world.farmstead.finish = 'lagoon'
    save.world.farmstead.rack.eggs = 1
  } })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  press(a, 'take-basket')
  press(b, 'take-basket')
  press(b, 'pack-carrot')
  h.advance()
  assert.equal(portions(a.state.basket.goods), 1)
  assert.equal(portions(b.state.farmstead.rack), 2)
  const saved = h.game.snapshotForSave()
  assert.ok(!('basket' in saved.world))
  assert.equal(portions(createGame({ save: saved }).tick().farmstead.rack), 2)
  use(h, a, 'park-basket')
  assert.ok(distance(a.player, a.state.basket.parked) > 0.5)
  assert.ok(canOccupyGround(a.state.basket.parked, 0.49, -0.1))
  assert.ok(!interactions(b.state, b.player).some(({ action }) => action === 'farm-book'), 'the bench reticle cannot steal a parked basket')
  use(h, b, 'lift-basket')
  assert.equal(a.state.basket.carrier, 1)
  b.close()
  h.advance()
  assert.equal(a.state.basket, undefined)
  press(a, 'take-basket')
  h.advance()
  walk(h, a, toFarm.at(-1).x, toFarm.at(-1).z)
  use(h, a, 'park-basket')
  const c = h.join(tokens[1])
  use(h, c, 'fetch-basket')
  press(a, 'lift-basket')
  press(c, 'take-basket')
  h.advance()
  assert.equal(portions(a.state.basket.goods), 2)
  c.request('respawn')
  h.advance()
  assert.equal(a.state.basket, undefined)
  assert.deepEqual(c.player.goods, { fish: 1, carrots: 0 })
  assert.equal(c.state.crewCoins, 0)
})

test('a cook and seller compete for one portion. Each recipe debits once and survives a restart through shared service', (t) => {
  for (const [i, recipe] of recipes.entries()) {
    const h = setup(t, { players: [player(0, kitchen), player(1, market)], arrange(save) {
      for (const key of recipe.needs) save.world.farmstead.pantry[key] = 1
      if (i < firstDishes) return
      // Every lesson learned, so the later dishes are on the page too.
      const { served, week } = save.world.farmstead
      served.fill(1, 0, firstDishes)
      Object.assign(week, { filled: 9, practice: { mend: 9, clean: 9, paint: 9 } })
      for (const care of week.bond) care.rounds = 9
    } })
    const cook = h.join(tokens[0]), seller = h.join(tokens[1])
    const cards = farmCards('kitchen', cook.state, cook.player)
    assert.ok(!cards[i].blocked && cards[i].detail.includes(foodNames[recipe.needs[0]]))
    assert.ok(interactions(cook.state, cook.player).some((o) => o.action === 'start-dish' && o.subject === i))
    press(seller, 'start-dish', i)
    press(cook, 'start-dish', i)
    press(cook, 'start-dish', i)
    press(seller, 'sell-portion', ingredients.indexOf(recipe.needs[0]))
    h.advance()
    assert.equal(portions(seller.state.farmstead.pantry), 0)
    assert.equal(seller.state.crewCoins, 0)
    assert.equal(cook.state.farmstead.meal.dish, i)
    const ready = h.game.snapshotForSave()
    ready.islandTime += 7
    const next = setup(t, { saved: ready })
    use(next, next.join(tokens[0]), 'finish-dish')
    const after = restartAt(t, next, table, table)
    const c = after.join(tokens[0]), d = after.join(tokens[1])
    for (const action of ['serve-dish', 'clear-table']) {
      press(c, action, i)
      press(d, action, i)
      after.advance()
    }
    assert.equal(c.state.farmstead.served[i], 1)
    assert.equal(d.state.farmstead.scraps, 1)
    assert.equal(d.state.crewCoins, [6, 6, 6, 8, 8, 6, 6, 7, 8, 9][i])
    assert.equal(c.state.farmstead.meal, undefined)
  }
})

test('old carrots, vehicles and walkers migrate once. Reject bad food counters and impossible animal phases on disk', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'juniper-farm-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = islandSaveFile(dir, 5173)
  const h = setup(t, { players: [player(0, kitchen, { seeds: 1 })] })
  const save = h.game.snapshotForSave()
  delete save.world.farmstead
  delete save.farmCourt
  save.world.farm[2] = 'watered'
  Object.assign(save.world.truck, yard.stall)
  Object.assign(save.crew[0].player, yard.pens[0])
  file.write(save)
  const old = prepareJuniperSave(file.load())
  assert.equal(prepareJuniperSave(old), old)
  assert.ok(canOccupyGround(old.world.truck, 3.3, 0))
  assert.ok(canOccupyGround(old.crew[0].player, 0.4, 0))
  const restored = createGame({ save: old }).tick()
  assert.equal(restored.farm[2], 'watered')
  assert.deepEqual(restored.farmstead, { ...firstFarmstead(), week: { ...firstFarmstead().week, day: 0, seed: restored.farmstead.week.seed } })
  for (const props of farmsteadSolids) assert.ok(!canOccupyGround(props, 0.2, 0))
  const good = h.game.snapshotForSave()
  turnCompost(good.world.farmstead, good, 2)
  good.world.farmstead.herd[0] = { step: 'settle', watered: true, until: 6 }
  file.write(good)
  const world = createGame({ save: file.load(), dayMinutes: 60 }).tick()
  assert.equal(secondsLeft(world, world.farmstead.herd[0].until), 6)
  assert.equal(secondsLeft(world, world.farmstead.heap[0]), 36)
  for (const damage of [
    (f) => f.beds.pop(),
    (f) => f.beds[1].crop = 'beet',
    (f) => f.herd[0].watered = false,
    (f) => f.rack.peas = -1,
    (f) => f.pantry.eggs = 0.5,
    (f) => f.heap.push('abc'),
    (f) => f.finish = 'lime',
    (f) => f.meal = { dish: recipes.length, stage: 'plated', until: 0 },
  ]) {
    const bad = globalThis.structuredClone(good)
    damage(bad.world.farmstead)
    file.write(bad)
    assert.throws(() => file.load(), /Could not load island save/)
  }
})
