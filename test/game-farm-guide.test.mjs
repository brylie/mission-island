import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGame } from '../server/game.ts'
import { actionHint, interactRequest } from '../src/actions.ts'
import { clothingCounter, farmPlots } from '../src/farm.ts'
import { followJobs, followLunch } from '../src/farm-guide.ts'
import { jobVia } from '../src/farm-route.ts'
import { interactions } from '../src/interaction-options.ts'
import { distance, spawns } from '../src/world.ts'
import { farmyard, oddJobSpots } from '../src/worlds/starter/layout/sites.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const instruction = (state, member, focus) => followLunch(state, member, focus).card.instruction
const bench = { x: farmyard.bench.x, z: farmyard.bench.z - 1.45 }

test('a returned crew can use the bench without gripping a barrow or diverting a carrot to an earlier order', (t) => {
  for (const stage of ['qualified', 'harvest', 'complete']) {
    const h = setup(t, {
      players: [player(0, bench, { goods: { fish: 0, carrots: 1 } })],
      arrange(save) {
        save.world.produce = { stage, load: stage === 'harvest' ? 4 : 0, delivered: stage === 'harvest' ? 1 : 0 }
        Object.assign(save.world.farmstead.rack, { milk: 1, peas: 1 })
      },
    })
    const a = h.join(tokens[0])
    assert.match(instruction(a.state, a.player), /E · Repair the bench/)
    for (const action of ['mend-bench', 'farm-book']) {
      const request = interactRequest(a.state, a.player)
      assert.equal(request.choice?.action, action)
      a.request(request.type, request)
      h.advance()
    }
    assert.equal(a.messages.findLast((event) => event.type === 'farm-book')?.page, 'bench')
    assert.equal(a.state.farmWork.barrow.handler, null)
    assert.equal(a.state.farmWork.progress.load, stage === 'harvest' ? 4 : 0)
    assert.equal(a.player.goods.carrots, 1)
    assert.equal(a.state.crewCoins, 2)
  }
})

test('the guide waits for the intended harvest and table, even inside two interaction circles', () => {
  const state = createGame().tick()
  const at = player(0, { x: -42.84, z: 121.32 })
  assert.equal(interactRequest(state, at).choice.subject, 5)
  assert.doesNotMatch(instruction(state, at), /E ·/)
  at.x -= 0.1
  assert.equal(interactRequest(state, at).choice.subject, 4)
  assert.match(instruction(state, at), /E · Harvest peas/)

  state.farmstead.meal = { stage: 'plated', dish: 0, until: 0 }
  Object.assign(at, { x: 37.28, z: -3.12 })
  assert.equal(interactRequest(state, at).choice.action, 'farm-book')
  assert.doesNotMatch(instruction(state, at), /E ·/)
  at.z = -3.95
  assert.match(instruction(state, at), /E · Share lunch/)
  const other = { ...at, z: -3.12 }
  const aim = interactions(state, other).find(({ action }) => action === 'farm-book')
  assert.ok(aim)
  assert.doesNotMatch(instruction(state, at, aim), /E ·/)
})

test('the chest pin ends with the tool action at either cottage, including a player who skipped the chest', () => {
  const state = createGame().tick()
  state.farm[4] = 'grass'
  state.farmstead.pantry.milk = 1
  for (const [id, home] of spawns.entries()) {
    const at = player(id, farmPlots[0])
    assert.deepEqual(actionHint(state, at), ['', 'Borrow a hoe at your cottage tool chest'])
    state.farm[0] = 'planted'
    assert.deepEqual(actionHint(state, at), ['', 'Borrow a watering can at your cottage tool chest'])
    state.farm[0] = 'grass'
    Object.assign(at, home)
    assert.equal(interactRequest(state, at).choice.action, 'chest')
    assert.match(instruction(state, at), /E · Borrow tools/)
    assert.equal(distance(followLunch(state, at).target, home), 0)
  }
})

test('the second worker only heads to market when this load completes the special', () => {
  const state = createGame().tick()
  const { rack } = state.farmstead
  rack.peas = 1
  state.basket = { carrier: 0, goods: { ...rack } }
  const at = player(1, bench)
  rack.milk++
  assert.match(instruction(state, at), /Next load at the bench/)
  state.basket = { carrier: 0, peelings: 1 }
  assert.match(instruction(state, at), /bringing back the peelings/)
  state.basket = { carrier: 0, goods: { ...rack } }
  assert.notEqual(followLunch(state, at).target, farmyard.bench)
  Object.assign(at, farmyard.stall, { z: farmyard.stall.z - 1.3 })
  assert.match(instruction(state, at), /Meet your crewmate at the Farmers Market/)
})

test('a carrier cannot spend the shared bank through either clothing command until the basket is down', () => {
  let state
  const messages = []
  const game = createGame({
    playtest: { checkpoint: 'farm-delivery', seats: 1, revision: 1 },
    prepare(s) {
      state = s
      state.crewCoins = 5
      s.farmstead.finish = 'lagoon'
    },
  })
  const a = game.join(tokens[0], (msg) => messages.push(msg))
  game.tick()
  a.dispatch({ type: 'interact', choice: { action: 'take-basket' } })
  assert.equal(state.basket.carrier, 0)
  const carrier = state.players[0]
  Object.assign(carrier, { x: clothingCounter.x, z: clothingCounter.z + 1.05, heading: 0 })
  for (const type of ['buy-angler', 'buy-clothing']) {
    a.dispatch({ type, item: 'angler' })
    assert.equal(messages.at(-1).result, 'away')
    assert.equal(state.crewCoins, 5)
  }
  a.dispatch({ type: 'interact', choice: { action: 'park-basket' } })
  assert.ok(state.basket.parked)
  a.dispatch({ type: 'buy-clothing', item: 'angler' })
  assert.equal(messages.at(-1).result, 'bought')
  assert.equal(state.crewCoins, 2)
})

test('the job pin walks straight to a spot in sight and takes the road to a far one', () => {
  const spots = Object.entries(oddJobSpots).flatMap(([id, places]) => places.map((at, i) => ({ name: id + ' ' + i, at })))
  const starts = [farmyard.slate, { x: farmyard.table.x, z: farmyard.table.z - 1.5 }, ...oddJobSpots.ruts, spawns[0]]
  for (const start of starts) {
    for (const { name, at } of spots) {
      const straight = distance(start, at)
      let [here, walked] = [{ ...start }, 0]
      while (distance(here, at) > 1 && walked < straight * 2 + 20) {
        const target = jobVia(here, at)?.target ?? at
        const gap = distance(here, target)
        const step = Math.min(0.5, gap)
        here = { x: here.x + (target.x - here.x) / gap * step, z: here.z + (target.z - here.z) / gap * step }
        walked += step
      }
      const trip = `${name} from ${Math.round(start.x)}, ${Math.round(start.z)}: ${Math.round(walked)} m for ${Math.round(straight)} m`
      assert.ok(distance(here, at) <= 1, 'never arrived at ' + trip)
      if (straight < 45) assert.ok(walked <= straight + 1, trip)
      else assert.ok(jobVia(start, at), 'no road for ' + trip)
    }
  }
})

test('the job card names the signpost ahead, then the press once it is underfoot', () => {
  let state
  const game = createGame({
    playtest: { checkpoint: 'farm-week', seats: 1, revision: 1 },
    prepare(s) {
      state = s
      Object.assign(s.farmstead.week, { slate: [{ id: 'posts', done: [true, false, false] }], day: 8 })
    },
  })
  game.join(tokens[0], () => {})
  const [player] = state.players
  const line = (at) => {
    Object.assign(player, at)
    return followJobs(state, player).card.instruction
  }
  const bend = oddJobSpots.posts[2]
  assert.match(line({ x: bend.x, z: bend.z - 9 }), /The farm bend$/)
  assert.match(line({ x: bend.x, z: bend.z - 1 }), /Paint the weathered post$/)
})
