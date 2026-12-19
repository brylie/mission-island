import test from 'node:test'
import assert from 'node:assert/strict'
import { actionHint, interactRequest } from '../src/actions.ts'
import { fairlead, fishOption } from '../src/windfish.ts'
import { windfishStory } from '../src/windfish-story.ts'
import { windfish } from '../src/assets/geometry/windfish.ts'
import { diveSpace } from '../src/diving.ts'
import { hearDrum, renderDrum } from '../src/audio/drum.ts'
import { windAt } from '../src/island-wind.ts'
import { daySeconds } from '../src/weather.ts'
import { rowTogether, stepSkiff, surfaceAlongside } from '../server/skiff.ts'
import { toldTove, validWindfish } from '../server/windfish.ts'
import { waterLevel, walkingHeight } from '../src/terrain.ts'
import { interactions } from '../src/interaction-options.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const blue = fairlead(0), gold = fairlead(1)
const mask = { mask: 'dive', aim: 0 }
const lessons = ['tove-silver', 'tove-return']
const swimmer = (id, point) => player(id, point, { name: id ? 'Garnet' : 'Bay', y: waterLevel - 0.52, swimming: true })
const boat = { ...gold, x: gold.x + 1.79, heading: Math.PI / 2, speed: 0 }
const launch = (t, crew, afloat = false, kept = lessons) => setup(t, {
  players: crew,
  arrange(save) {
    save.islandTime = 80
    save.world.residents.tove = { ...save.world.residents.tove, kept, trust: kept.length }
    if (afloat) save.world.skiff = { ...boat }
  },
})
function take(socket, end) {
  const request = interactRequest(socket.state, socket.player)
  assert.deepEqual(request, { type: 'interact', choice: { action: 'take-fish-line', subject: end } })
  socket.request('interact', { choice: request.choice })
}
const loop = (s) => s.state.greenLife.windfish
const record = (g) => JSON.parse(JSON.stringify(g.snapshotForSave()))

test('a diver and paddler can both lead, see the same motion and tell Tove just once without losing another promise', (t) => {
  const h = launch(t, [swimmer(0, blue), player(1, boat, { name: 'Garnet', seat: 'port' })], true)
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.hold(a, 65, mask)
  assert.equal(actionHint(b.state, b.player)[0], 'E')
  take(b, 1)
  take(a, 0)
  for (let i = 0; i < 114; i++) {
    if (!(i % 5)) {
      h.input(a, { ...mask, x: -1 })
      h.input(b, { z: 1 })
    }
    h.advance()
    if (i === 34) {
      assert.deepEqual(loop(a), loop(b))
      assert.ok(loop(a).ends.every((p) => p.paid > 0 && p.paid < 1))
      assert.ok(loop(b).shared)
    }
  }
  assert.ok(loop(b).up)
  assert.equal(b.state.sheets, undefined)
  assert.ok(loop(b).ends[1].boat)
  assert.equal(fishOption(a.state, a.player), undefined)
  assert.ok(validWindfish(loop(a), a.state.islandTime))
  const back = setup(t, {
    saved: record(h.game),
    arrange(save) {
      const door = { x: 35, z: 16.8 }
      save.world.residents.tove.active = 'tove-chorus'
      for (const { player: p } of save.crew) Object.assign(p, door, { y: walkingHeight(door), seat: null, swimming: false, under: undefined })
    },
  })
  const one = back.join(tokens[0]), two = back.join(tokens[1])
  const purse = one.state.crewCoins
  for (const who of [two, one]) {
    const chat = interactions(who.state, who.player).find((o) => o.action === 'talk' && o.name.includes('Tove'))
    assert.ok(chat)
    who.request('interact', { choice: interactionChoice(chat) })
  }
  back.advance()
  assert.equal(one.state.crewCoins, purse + 5)
  assert.equal(two.state.residents.tove.trust, 3)
  assert.equal(two.state.residents.tove.active, 'tove-chorus')
  assert.match(windfishStory(two.state)[0].line, /Bay.+Garnet.+skiff/)
  assert.ok(toldTove(one.state.residents, loop(one)))
  assert.ok(validWindfish(loop(two), two.state.islandTime))
})

test('the ratchet survives letting go, a missing diver and a host restart. One swimmer can finish both lines', (t) => {
  const h = launch(t, [swimmer(0, gold), swimmer(1, gold)])
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  take(a, 1)
  take(b, 1)
  h.hold(a, 20, { x: 1 })
  assert.equal(b.state.sheets[1].by, 0)
  const progress = loop(a).ends[1].paid
  a.close()
  h.advance(2)
  assert.equal(b.state.sheets, undefined)
  assert.equal(loop(b).ends[1].paid, progress)
  const again = setup(t, { saved: record(h.game) })
  const s = again.join(tokens[1])
  take(s, 1)
  again.hold(s, 70, { x: -1 })
  assert.equal(loop(s).ends[1].paid, 1)
  assert.equal(loop(s).up, undefined)
  for (let i = 0; i < 80 && s.player.x < blue.x - 0.1; i++) again.hold(s, 1, { x: 1 })
  again.hold(s, 80, mask)
  take(s, 0)
  again.hold(s, 112, { ...mask, z: -1 })
  assert.ok(loop(s).up)
  assert.match(windfishStory(s.state)[0].line, /Garnet.+both lines/)
  assert.equal(loop(s).shared, undefined)
})

test('a partner who lets go after a shared start is remembered when one swimmer finishes both drums', (t) => {
  const h = launch(t, [swimmer(0, blue), swimmer(1, gold)])
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.hold(a, 65, mask)
  take(a, 0)
  take(b, 1)
  for (let i = 0; i < 21; i++) {
    h.input(a, { ...mask, x: -1 })
    h.input(b, { x: 1 })
    h.advance()
  }
  assert.ok(loop(a).shared)
  a.close()
  h.hold(b, 67, { x: 1 })
  assert.equal(loop(b).ends[1].paid, 1)
  for (let i = 0; i < 120 && b.player.x > blue.x + 0.1; i++) h.hold(b, 1, { x: -1 })
  h.hold(b, 80, mask)
  take(b, 0)
  h.hold(b, 110, { ...mask, x: -1 })
  assert.ok(loop(b).up)
  assert.ok(loop(b).ends.every((end) => end.by === 1))
  assert.match(windfishStory(b.state)[0].line, /together.+Garnet/)
})

test('the swimming loan changes where a stopped skiff can let a friend off. A moving or unearned exit still waits', (t) => {
  for (const knows of [true, false]) {
    const h = launch(t, [player(0, boat, { seat: 'port' })], true, knows ? lessons : [])
    const a = h.join(tokens[0])
    h.hold(a, 20, { z: 1 })
    a.request('seat')
    h.advance()
    assert.equal(a.player.seat, 'port')
    h.hold(a, 50, { z: 1 })
    h.hold(a, 50)
    const request = interactRequest(a.state, a.player)
    assert.equal(request.type, knows ? 'seat' : 'interact')
    assert.match(actionHint(a.state, a.player)[1], knows ? /Leave skiff/ : /Paddle ashore/)
    // A direct F request must obey the same restriction as the E prompt.
    a.request('seat')
    h.advance()
    assert.equal(a.player.swimming, knows)
    assert.equal(a.player.seat, knows ? null : 'port')
    if (knows) {
      a.request('seat')
      h.advance()
      assert.equal(a.player.seat, 'port')
    }
  }
})

test('the lender remembers only finished work, and the sail needs both a breeze and someone paddling', () => {
  const end = { by: 1, paid: 1 }
  const done = { ends: [end, end], up: 14, told: 16 }
  assert.ok(validWindfish(done, 20))
  assert.equal(validWindfish({ ...done, up: 21 }, 20), false)
  assert.equal(validWindfish({ ...done, ends: [end, { paid: 0 }] }, 20), false)
  assert.equal(validWindfish({ ...done, ends: [{ ...end, boat: true }, end] }, 20), false)
  assert.equal(toldTove({ tove: { kept: lessons } }, done), false)
  const forward = { z: 1, x: 0 }
  const sail = { z: 0, x: 0, sprint: true }
  function run(heading, fish, commands, islandTime = 56) {
    const state = { skiff: { ...boat, x: 37, z: -60, heading }, greenLife: { windfish: fish }, islandTime, weather: { rain: 0 } }
    for (let tick = 0; tick < 80; tick++) rowTogether(state, commands, 1 / 30)
    return state.skiff.speed
  }
  const along = windAt(56).heading
  const bare = run(along, undefined, [forward, sail])
  assert.ok(run(along, done, [forward, sail]) > bare)
  assert.equal(run(along + Math.PI, done, [forward, sail]), bare)
  assert.equal(run(along, done, [sail]), 0)
  const later = daySeconds * 2 + 56
  const west = windAt(later).heading
  assert.ok(run(west, done, [forward, sail], later) > bare)
  assert.equal(run(west + Math.PI, done, [forward, sail], later), bare)
  assert.ok(run(west, done, [forward, sail], later) > run(along, done, [forward, sail], later))
})

test('the drums click from their own depths, a single breach rings and a rejoin plays no history', () => {
  const calls = []
  const engine = { state: () => 'running', now: () => 1, play: (cue, { position }) => calls.push([cue.job.traits.kind, position.y]) }
  const listen = hearDrum(engine)
  const fish = { ends: [{ paid: 0.21 }, { paid: 0 }] }
  const ear = { ...windfish.site, y: waterLevel }
  listen(ear, fish)
  listen(ear, fish)
  assert.equal(calls.length, 0)
  fish.ends[0].paid = 0.56
  listen(ear, fish)
  fish.ends[1].paid = 0.22
  listen(ear, fish)
  assert.deepEqual(calls.map(([kind]) => kind), ['blue', 'ochre'])
  assert.ok(calls[0][1] < waterLevel - 2)
  assert.ok(calls[1][1] > waterLevel)
  for (const end of fish.ends) end.paid = 1
  fish.up = 4
  assert.ok(listen(ear, fish, 4.1) > 0)
  assert.ok(!calls.some(([kind]) => kind === 'vane'))
  for (let i = 5; i < 80; i++) listen(ear, fish, i)
  assert.equal(calls.filter(([kind]) => kind === 'vane').length, 1)
  listen(ear, fish, 80, true, ear)
  listen(ear, fish, 80, false, ear)
  listen(ear, fish, 80, true, ear)
  const joined = hearDrum(engine)
  joined(ear, fish, 80, true, ear)
  assert.equal(calls.filter(([kind]) => kind === 'canvas').length, 1)
  for (const [kind] of calls) {
    const sound = renderDrum(kind, 1)
    assert.ok(sound.some((x) => x > 0.1))
    assert.ok(sound.every((x) => Math.abs(x) < 1))
    assert.notDeepEqual(sound, renderDrum(kind, 2))
  }
})

test('the post deflects a mask and stops the hull, leaving an easy way to back out', () => {
  const p = { ...windfish.site, z: windfish.site.z + 1.16, swimming: true, under: 2.98 }
  const slip = diveSpace(p, [], { x: p.x, z: p.z - 0.04 })
  assert.notEqual(slip.x, p.x)
  assert.ok(slip.z >= p.z)
  const skiff = { ...windfish.site, z: windfish.site.z + 4, speed: 0, heading: Math.PI }
  for (let i = 0; i < 50; i++) stepSkiff(skiff, [{ x: 0, z: 1 }], 1 / 30)
  assert.ok(skiff.z - windfish.site.z > 2.8)
  const stopped = skiff.z
  for (let i = 0; i < 20; i++) stepSkiff(skiff, [{ x: 0, z: -1 }], 1 / 30)
  assert.ok(skiff.z > stopped)
})

test('resurfacing leaves room for the post, even when the opposite rail is occupied', () => {
  const { x, z } = windfish.site
  const hull = { x: x + 1.6, z, heading: 0, speed: 0 }
  const guest = { x: hull.x + 1.49, z, swimming: true, connected: true }
  for (const busy of [false, true]) {
    const p = { x: hull.x - 0.1, z, swimming: true, connected: true }
    surfaceAlongside(p, hull, busy ? [p, guest] : [p])
    assert.ok(Math.hypot(p.x - x, p.z - z) >= windfish.mooring.clearance)
    assert.ok(p.x > hull.x)
    if (busy) assert.ok(Math.abs(p.z - z) > 1.1)
  }
})
