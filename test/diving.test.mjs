import test from 'node:test'
import assert from 'node:assert/strict'
import { itemStarts } from '../src/world.ts'
import { onFootOption } from '../src/journal/sightings.ts'
import { actionHint, canBoardSkiff } from '../src/actions.ts'
import { lensSubject } from '../src/reticle-target.ts'
import { createCoastalSchool } from '../src/simulation/coastal-school.ts'
import { diveSpace, allowedSwim, diveDepth, finsReady, swimmingStroke } from '../src/diving.ts'
import { waterDepth, waterLevel } from '../src/terrain.ts'
import { kelpCove } from '../src/worlds/starter/layout/wildlife.ts'
import { setup, player, tokens } from './support/game-harness.mjs'

const reef = { x: 39, z: -49 }
const equipped = ['tove-silver', 'tove-return']
const swimmer = (id, point) => player(id, point, { y: waterLevel - 0.52, swimming: true })
const shore = (t, kept = equipped) => setup(t, {
  players: [swimmer(0, reef), swimmer(1, kelpCove)],
  arrange(save) {
    save.world.residents.tove = { ...save.world.residents.tove, kept, trust: kept.length }
  },
})

test('the first silver page earns surface gliding, the second makes room for both to dive', (t) => {
  const unknown = { residents: {} }
  assert.equal(allowedSwim(unknown, { mask: 'dive' }, false).mask, undefined)
  const h = shore(t, ['tove-silver'])
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  assert.equal(finsReady(a.state), false)
  assert.equal(allowedSwim(a.state, { mask: 'hold' }, false).mask, 'glide')
  h.hold(a, 24, { mask: 'dive', x: 1 })
  assert.equal(b.state.players[0].under, 0)
  assert.ok(a.player.x > reef.x && a.player.x < reef.x + 1.6)
  h.input(a, { mask: 'jump' })
  h.advance(2)
  assert.equal(a.player.under, undefined)
})

test('a moving diver holds depth independently, can pause an ascent and surfaces on lost input', (t) => {
  const h = shore(t)
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.hold(a, 24, { mask: 'dive' })
  const depth = a.player.under
  assert.ok(depth > 0)
  const stroke = swimmingStroke(new Set(['KeyW']), Math.PI / 2, 'hold')
  for (let i = 0; i < 4; i++) {
    h.input(b, { mask: 'dive' })
    h.hold(a, 6, stroke)
  }
  assert.ok(a.player.x > reef.x)
  assert.equal(b.state.players[0].under, depth)
  assert.ok(b.player.under > 0)
  h.hold(a, 6, { mask: 'glide' })
  const shallower = a.player.under
  assert.ok(shallower > 0 && shallower < depth)
  h.hold(a, 30, { mask: 'hold' })
  assert.equal(a.player.under, shallower)
  assert.equal(b.player.under, undefined)
  a.close()
  h.advance(2)
  assert.equal(b.state.players[0].under, undefined)
})

test('a dive is visible to the second camera, survives a pause and cannot strand a returning player below the surface', (t) => {
  const h = shore(t)
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  assert.ok(finsReady(b.state))
  h.hold(a, 107, { mask: 'dive' })
  assert.ok(a.player.under > 3)
  assert.equal(a.player.under, b.state.players[0].under)
  const deep = a.player.under
  h.hold(a, 20, { mask: 'dive' })
  assert.equal(a.player.under, deep)
  const checkpoint = h.game.snapshotForSave()
  h.hold(a, 12, { mask: 'glide' })
  assert.ok(a.player.under > 0 && a.player.under < deep)
  h.input(a)
  h.advance(2)
  assert.equal(a.player.under, undefined)
  const restarted = setup(t, { saved: checkpoint })
  const again = restarted.join(tokens[0])
  assert.equal(again.player.under, undefined)
  assert.ok(finsReady(again.state))
  restarted.hold(again, 18, { mask: 'dive' })
  assert.ok(again.player.under > 0)
})

test('changing depth over a sloped shelf keeps the lens clear and swimming diagonally preserves pace', () => {
  const keys = new Set(['KeyW', 'KeyD'])
  const { x, z, mask } = swimmingStroke(keys, Math.PI / 2, 'dive')
  assert.ok(x > 0 && z < 0 && Math.abs(1 - Math.hypot(x, z)) < 1e-8)
  const at = { ...reef, under: 3.1, swimming: true }
  for (let i = 0; i < 50; i++) {
    at.x -= 0.08
    at.z += 0.12
    const held = diveDepth(at, 'hold', 1 / 30)
    at.under = diveDepth(at, mask, 1 / 30)
    assert.ok(held <= at.under)
    assert.ok(at.under >= 0 && at.under + 1 < waterDepth(at))
  }
  assert.equal(diveDepth({ ...at, swimming: false }, mask, 1 / 30), undefined)
})
test('swimmers slide wide of each other and keep a way out on a shared approach', (t) => {
  const h = shore(t)
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.hold(a, 48, { mask: 'glide' })
  const east = { x: reef.x + 1.4, z: reef.z, under: 0, connected: true, swimming: true, id: 1 }
  const west = { ...reef, under: 0, connected: true, swimming: true, id: 0 }
  const goal = { ...reef, x: reef.x + 0.09 }
  const slip = diveSpace(west, [west, east], goal)
  assert.ok(slip.z !== west.z)
  assert.ok(Math.hypot(slip.x - east.x, slip.z - east.z) >= 1.37)
  assert.equal(diveSpace(west, [{ ...east, connected: false }], goal), goal)
  assert.equal(diveSpace(west, [{ ...east, under: 1.9 }], goal), goal)
  assert.equal(diveSpace(west, [{ ...east, x: west.x }], goal), goal)
  assert.ok(b.player.connected)
})

test('in a gap between fish the glasses stay quiet and looking at either fish names one page', () => {
  const at = { x: 1, y: 0, z: 0 }
  const shoal = { action: 'record', subject: 0, at, radius: 0.34, members: [{ ...at, x: 0 }, { ...at, x: 2 }] }
  const aim = (x) => ({ origin: { x, y: 0, z: -8 }, direction: { x: 0, y: 0, z: 1 }, reach: 9 })
  assert.equal(lensSubject([shoal], [], aim(1)).note, undefined)
  for (const x of [0, 2]) {
    const hit = lensSubject([shoal], [], aim(x))
    assert.equal(hit.note.at.x, x)
    assert.equal(hit.note.subject, 0)
    assert.equal(lensSubject([], [shoal], aim(x)).known.at.x, x)
  }
})

test('members of a school follow the shelf in depth and camera readings never change their course', () => {
  const depth = () => 2.8
  const one = createCoastalSchool(5, reef, depth)
  const two = createCoastalSchool(5, reef, depth)
  for (let tick = 0; tick < 280; tick++) {
    one.step([])
    two.step([])
    for (const fish of one.frame().fish) assert.ok(fish.depth > 0 && fish.depth < depth() - 0.3)
  }
  const values = one.frame().fish.map((f) => f.depth)
  assert.ok(Math.max(...values) - Math.min(...values) > 0.24)
  assert.deepEqual(one.frame(), two.frame())
})

test('closing the mask makes a skiff above a diver available again', (t) => {
  const h = shore(t)
  const a = h.join(tokens[0])
  h.hold(a, 95, { mask: 'dive' })
  const atBoat = () => ({ ...a.state, skiff: { ...a.state.skiff, ...reef, speed: 0 } })
  assert.equal(canBoardSkiff(atBoat(), a.player), false)
  h.input(a)
  h.advance(2)
  assert.equal(canBoardSkiff(atBoat(), a.player), true)
})

test('a surface swimmer can retrieve a ring and swim it ashore, never drag it below or see a false recording prompt', (t) => {
  const ring = itemStarts.findIndex((start) => start.kind === 'ring-buoy' && 'slot' in start)
  const h = setup(t, {
    players: [swimmer(0, reef)],
    arrange(save) {
      save.world.residents.tove = { ...save.world.residents.tove, kept: equipped, trust: 2 }
      Object.assign(save.world.items[ring], { ...reef, y: waterLevel, stowed: undefined })
    },
  })
  const a = h.join(tokens[0])
  assert.equal(onFootOption(a.player, { action: 'record' }), false)
  assert.equal(actionHint(a.state, a.player)[0], 'V')
  a.request('interact', { choice: { action: 'pick-up', subject: ring } })
  h.advance()
  assert.equal(a.state.items[ring].holder, 0)
  assert.match(actionHint(a.state, a.player)[1], /ashore/)
  h.hold(a, 16, { mask: 'dive', z: 1 })
  assert.equal(a.player.under, undefined)
  assert.ok(a.player.z > reef.z)
  assert.equal(a.state.items[ring].holder, 0)
})

test('a diver can glide below the keel, surface outside the rail and climb aboard', (t) => {
  const h = setup(t, {
    players: [swimmer(0, { x: reef.x - 3, z: reef.z })],
    arrange(save) {
      save.world.residents.tove = { ...save.world.residents.tove, kept: equipped, trust: 2 }
      save.world.skiff = { ...reef, heading: 0, speed: 0 }
    },
  })
  const a = h.join(tokens[0])
  assert.equal(a.state.skiff.x, reef.x)
  h.hold(a, 90, { mask: 'dive' })
  for (let i = 0; i < 80 && a.player.x < reef.x - 0.15; i++) h.hold(a, 1, { mask: 'dive', x: 1 })
  assert.ok(Math.abs(a.player.x - reef.x) < 0.2)
  assert.ok(a.player.under > 2)
  h.input(a, { x: 0, z: 0 })
  h.advance(2)
  assert.ok(Math.abs(a.player.x - reef.x) > 1.35)
  assert.ok(canBoardSkiff(a.state, a.player))
  a.request('seat')
  h.advance()
  assert.ok(a.player.seat)
})
