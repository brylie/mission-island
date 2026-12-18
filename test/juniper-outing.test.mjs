import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { createGame } from '../server/game.ts'
import { interactions } from '../src/interaction-options.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { hasMask } from '../src/journal/sightings.ts'
import { conversationLines } from '../src/residents/favors.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { walkingHeight } from '../src/terrain.ts'
import { crateSize, distance } from '../src/world.ts'
import { greenHomes } from '../src/worlds/starter/layout/places.ts'
import { outletNear } from '../src/stream-flow.ts'
import { alderMarsh, kelpCove } from '../src/worlds/starter/layout/wildlife.ts'
import { tove } from '../src/worlds/starter/residents/tove.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const library = { x: 35, z: 16.8 }
const beach = { x: 33.5, z: -38 }
function use(client, action, name) {
  const options = interactions(client.state, client.player)
  const option = options.find((opt) => opt.action === action && name.test(opt.name))
  assert.ok(option, JSON.stringify(options.map(({ action, name }) => [action, name])))
  client.request('interact', { choice: interactionChoice(option) })
}
function returnTo(t, saved, point) {
  const h = setup(t, {
    saved,
    arrange(save) {
      for (const { player: p } of save.crew) Object.assign(p, point, { x: point.x + (p.id ? 0.4 : -0.4), y: walkingHeight(point) })
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  return { h, a, b }
}

test('the shore observer can answer the librarian for the crew, once, and both can borrow the mask after a restart', (t) => {
  const start = setup(t, {
    players: [player(0, library), player(1, beach)],
    arrange(save) {
      save.islandTime = 80
      delete save.world.residents.tove
    },
  })
  const librarian = start.join(tokens[0]), observer = start.join(tokens[1])
  start.advance()
  const bank = observer.state.crewCoins
  assert.equal(hasMask(observer.state), false)
  use(librarian, 'accept-favor', /Tove/)
  start.advance()
  assert.equal(observer.state.residents.tove.active, 'tove-silver')
  assert.equal(interactions(librarian.state, librarian.player).some(({ action }) => action === 'hand-over'), false)
  use(observer, 'record', /fish school/i)
  start.advance()
  assert.equal(librarian.state.journal.entries['sight:school'].first.by, 1)
  const { h, a, b } = returnTo(t, start.game.snapshotForSave(), library)
  use(b, 'hand-over', /Tove/)
  use(a, 'hand-over', /Tove/)
  h.advance()
  assert.equal(a.state.crewCoins, bank + 3)
  assert.equal(b.state.residents.tove.trust, 1)
  assert.deepEqual(b.state.residents.tove.kept, ['tove-silver'])
  assert.match(conversationLines(tove, a.state).join(' '), /snorkel/)
  use(a, 'accept-favor', /Tove/)
  h.advance()
  const dive = returnTo(t, h.game.snapshotForSave(), kelpCove)
  dive.h.advance(6)
  assert.ok(hasMask(dive.a.state) && hasMask(dive.b.state))
  assert.equal(dive.b.player.swimming, true)
  use(dive.b, 'record', /kelp/)
  dive.h.advance()
  assert.equal(dive.a.state.journal.entries['sight:kelp'].first.by, 1)
  assert.equal(dive.b.state.residents.tove.active, 'tove-return')
  assert.equal(dive.a.state.crewCoins, bank + 3)
  const second = returnTo(t, dive.h.game.snapshotForSave(), library)
  use(second.b, 'hand-over', /Tove/)
  use(second.a, 'hand-over', /Tove/)
  second.h.advance()
  assert.equal(second.a.state.crewCoins, bank + 9)
  assert.deepEqual(second.b.state.residents.tove.kept, ['tove-silver', 'tove-return'])
  assert.match(conversationLines(tove, second.a.state).join(' '), /hold Shift to dive or Space to rise/)
  assert.equal(second.b.state.journal.entries['sight:school/regrouping'], undefined)
})

test('the new street moves an old cab, rider, loose gear and bed stack once, leaving the neighbouring crew alone', () => {
  const legacy = createGame().snapshotForSave()
  delete legacy.green
  const { x, z } = greenHomes[0]
  Object.assign(legacy.world.truck, { x, z, heading: 0 })
  const driver = player(0, { x, z }, { seat: 'driver' })
  const other = player(1)
  legacy.crew = [driver, other].map((p) => ({ token: tokens[p.id], player: p, reserved: true }))
  const [base, upper, loose] = legacy.world.items
  Object.assign(base, { x, z, y: 1.6, onBed: true })
  Object.assign(upper, { x, z, y: 1.6 + crateSize })
  Object.assign(loose, { x: greenHomes[2].x, z: greenHomes[2].z })
  const saved = prepareJuniperSave(legacy)
  assert.ok(canOccupyGround(saved.world.truck, 3.3, 0))
  assert.ok(canOccupyGround(saved.world.items[2], 0.65, 0))
  assert.equal(saved.crew[0].player.seat, 'driver')
  assert.equal(distance(saved.world.truck, saved.crew[0].player), 0)
  assert.equal(distance(saved.world.items[0], saved.world.truck), 0)
  assert.equal(distance(saved.world.items[1], saved.world.truck), 0)
  assert.deepEqual(saved.crew[1].player, other)
  assert.equal(saved, prepareJuniperSave(saved))
  assert.equal(legacy.world.truck.z, z)
})

test('the legacy truck avoids a stationary crate and walker on the first two landing pads', () => {
  const legacy = createGame().snapshotForSave()
  delete legacy.green
  Object.assign(legacy.world.truck, { x: 37, z: 68, heading: 0 })
  const crate = Object.assign(legacy.world.items[0], { x: 37, z: 62, delivered: false, onBed: false, holder: null })
  const walker = player(0, { x: 43, z: 62 })
  legacy.crew = [{ token: tokens[0], player: walker, reserved: true }]
  const save = prepareJuniperSave(legacy)
  assert.ok(distance(save.world.truck, crate) >= 3.95)
  assert.ok(distance(save.world.truck, walker) >= 3.95)
  assert.ok(distance(save.world.truck, legacy.world.truck) > 0)
  assert.deepEqual(save.world.items[0], crate)
  assert.deepEqual(save.crew[0].player, walker)
  assert.equal(prepareJuniperSave(save), save)
})

test('Alder reeds follow the forest catchment down to the sea after a terrain bake', () => {
  const reach = outletNear(alderMarsh.outlet)
  assert.equal(reach.down, -1)
  assert.ok(distance(reach.points.at(-1), alderMarsh.outlet) <= 4)
  assert.ok(reach.outletAreaM2 > 100_000)
})

test('a court post, backstop and net poles leave room for an old loaded truck, its driver and a learner', async () => {
  const { post, netPosts, backstops } = await import('../src/playgrounds.ts')
  for (const old of [true, false]) {
    const legacy = createGame().snapshotForSave()
    delete legacy.playgrounds
    if (old) {
      delete legacy.green
      delete legacy.loft
      delete legacy.mill
    }
    const { x, z } = old ? post : backstops[1]
    Object.assign(legacy.world.truck, { x, z, heading: 0 })
    legacy.world.vehicles = { pickup: { x: netPosts[0].x, z: netPosts[0].z, heading: 0 } }
    const driver = player(0, { x, z }, { seat: 'driver' })
    const learner = player(1, netPosts[0], { seat: 'driver', vehicle: 'pickup' })
    legacy.crew = [driver, learner].map((p) => ({ token: tokens[p.id], player: p, reserved: true }))
    Object.assign(legacy.world.items[0], { x, z, y: 1.6, onBed: true })
    Object.assign(legacy.world.items[1], { x, z, y: 1.6 + crateSize })
    const saved = prepareJuniperSave(legacy)
    const { truck, vehicles, items } = saved.world
    assert.ok(saved.playgrounds && canOccupyGround(truck, 3.3, 0))
    assert.ok(canOccupyGround(vehicles.pickup, 2.8, 0))
    assert.ok(distance(truck, { x, z }) > 3.3 && distance(vehicles.pickup, netPosts[0]) > 2.8)
    for (const body of [saved.crew[0].player, items[0], items[1]]) assert.equal(distance(body, truck), 0)
    assert.equal(distance(saved.crew[1].player, vehicles.pickup), 0)
    assert.equal(legacy.world.truck.x, x)
    assert.equal(prepareJuniperSave(saved), saved)
  }
})
