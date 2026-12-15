import assert from 'node:assert/strict'
import test from 'node:test'
import { bay, kestrel } from '../src/assets/geometry/bay-bells.ts'
import { baySounds, harbourVoice, harbourMix } from '../src/audio/bay-bells.ts'
import { kestrelSound as sound } from '../src/assets/audio/bay-bells.ts'
import { loft } from '../src/assets/geometry/boat-loft.ts'
import { calendarRate } from '../src/weather.ts'
import { bellGuide, buoyPosition, settleBuoy, packetPosition, validTune, welcoming } from '../src/bay-bells.ts'
import { deckTop, ferryStages, isFerryRepair, tallyLines } from '../src/ferry-repair.ts'
import { waterDepth, withinSkiffBoundary } from '../src/terrain.ts'
import { createBayBells } from '../server/bay-bells.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const [kite, star, sun] = bay.stations
const pad = { x: kite.boardX, z: bay.deckZ + 0.94 }
const complete = () => ({
  restoredAt: 0,
  stage: ferryStages.length,
  haul: 0,
  ledger: ferryStages.map(({ coins, crates }) => ({ coins: [coins, 0], crates: [0, crates] })),
})
function working(save) {
  Object.assign(save.world, {
    mission: 'complete',
    jobs: { completed: 4, active: null },
    ferryRepair: complete(),
  })
}

test('the last plank lights the bell, the skiff answers and both parts survive a saved handover', (t) => {
  const approach = { x: kite.x, z: kite.z + 8.5, heading: Math.PI }
  const h = setup(t, {
    players: [player(0, pad, { y: deckTop(pad) }), player(1, approach, { seat: 'port' })],
    arrange(save) {
      working(save)
      save.world.skiff = approach
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  const shine = (bell) => a.request('interact', { choice: { action: 'ferry-call', subject: bell } })
  shine(2)
  h.advance()
  assert.equal(a.state.ferryRepair.tune, undefined, 'cannot use a distant call plate')
  shine(0)
  h.advance()
  const lit = b.state.ferryRepair.tune.signal
  assert.match(bellGuide(b.state.ferryRepair.tune), /Kite is lit/)
  shine(0)
  h.advance()
  assert.deepEqual(b.state.ferryRepair.tune.signal, lit)
  h.hold(b, 68, { z: 1 })
  h.hold(b, 28)
  const score = a.state.ferryRepair.tune
  assert.equal(score.notes.length, 1)
  assert.deepEqual(score.notes[0], { at: score.notes[0].at, bell: 0, by: 1, guided: 0, paddle: true })
  assert.equal(score.signal, undefined)
  assert.deepEqual(score, b.state.ferryRepair.tune)
  const file = h.game.snapshotForSave()
  const resumed = setup(t, { saved: file })
  const c = resumed.join(tokens[1])
  resumed.advance(60)
  assert.deepEqual(c.state.ferryRepair.tune, score)
  assert.ok(isFerryRepair(c.state.ferryRepair, c.state.islandTime))
})

test('either swimmer can lead, both can paddle, a new tune changes the flags but preserves the first welcome', () => {
  const a = player(0, pad, { swimming: true, name: 'Flo' }), b = player(1, pad, { swimming: true, name: 'Robin' })
  const state = { mission: 'complete', jobs: { completed: 4 }, players: [a, b], ferryRepair: complete(), islandTime: 50, skiff: { ...pad } }
  const news = []
  const bells = createBayBells(state, (notice) => news.push(notice.text))
  const tick = () => {
    state.islandTime++
    bells.tick()
  }
  tick()
  const visit = (who, at) => {
    Object.assign(who, { x: at.x, z: at.z })
    tick()
    tick()
  }
  visit(a, sun)
  visit(b, kite)
  visit(a, star)
  const { tune } = state.ferryRepair
  assert.deepEqual(tune.first.map((n) => n.by), [0, 1, 0])
  assert.equal(news.length, 3)
  assert.match(news.at(-1), /Sun · Kite · Star.*Kestrel/)
  assert.match(tallyLines(state).lines.join(' '), /First welcome.*Sun · Kite · Star/)
  assert.ok(validTune(tune, 0, state.islandTime))
  a.connected = false
  tick()
  a.connected = true
  tick()
  assert.deepEqual(tune.notes, [], 'rejoining at Star cannot play the first note')
  visit(b, star)
  a.connected = true
  a.swimming = b.swimming = false
  a.seat = 'starboard'
  b.seat = 'port'
  b.rowing = true
  tick()
  visit(state.skiff, sun)
  visit(state.skiff, kite)
  assert.deepEqual(tune.first.map((n) => n.bell), [2, 0, 1])
  assert.deepEqual(tune.refrain.map((n) => n.bell), [1, 2, 0])
  assert.equal(tune.refrain.at(-1).by, 1)
  assert.equal(tune.refrain.at(-1).tandem, 0)
  assert.equal(news.length, 6)
  assert.ok(validTune(tune, 0, state.islandTime))
  assert.ok(!validTune(tune, undefined, state.islandTime))
  assert.ok(!validTune(tune, 0, 50))
  assert.ok(!validTune({ ...tune, notes: [tune.refrain[2], tune.refrain[2]] }, 0, state.islandTime))
  assert.ok(!validTune({ notes: [{ by: 0, bell: 0, paddle: true, at: 1, tandem: 0 }] }, 0, 5))
  assert.ok(!validTune({ signal: { by: 1, bell: 4, at: 0 }, notes: [] }, 0, 5))
})

test('each bell is in the playable bay, and the complete ferry hull stays in its own channel', () => {
  for (const bell of bay.stations) {
    for (let angle = 0; angle < Math.PI * 2; angle += 0.07) {
      const probe = { x: bell.x + Math.cos(angle) * bay.wake, z: bell.z + Math.sin(angle) * bay.wake }
      assert.ok(withinSkiffBoundary(probe))
      assert.ok(waterDepth(probe) > 0.8)
    }
    assert.ok(deckTop({ x: bell.boardX, z: bay.deckZ }) > 0)
  }
  for (let time = 0; time < Math.PI * 2 / bay.ferry.rate; time += 0.1) {
    const pos = packetPosition(time)
    for (const [x, , , beam] of kestrel.hull) {
      for (const side of [-beam, beam]) {
        const point = {
          x: pos.x + x * Math.cos(pos.yaw) + side * Math.sin(pos.yaw),
          z: pos.z - x * Math.sin(pos.yaw) + side * Math.cos(pos.yaw),
        }
        assert.ok(!withinSkiffBoundary(point))
      }
    }
  }
})

test('the first welcome is remembered at the loft and only a fresh crossing cues the answer', () => {
  for (const dayMinutes of [8, 15, 60]) {
    const notes = [2, 0, 1].map((bell, i) => ({ bell, by: 1, paddle: true, at: 33 + i * 4 }))
    const score = { notes: [], first: notes, refrain: notes }
    const state = { ferryRepair: { ...complete(), tune: score }, dayMinutes, islandTime: 41 }
    const output = []
    const listen = baySounds({ now: () => 1, play: (voice, event) => output.push({ voice, event }) }, (i) => i)
    const deck = { ...pad, y: 1.6 }
    listen(deck, state)
    assert.equal(output.length, 0, 'returning to the game is quiet')
    state.islandTime += calendarRate(dayMinutes) * 7
    assert.ok(welcoming(state, deck))
    assert.ok(!welcoming(state, { x: 41, z: 31 }))
    state.islandTime += calendarRate(dayMinutes) * 3
    assert.ok(!welcoming(state, deck))
    const house = { ...loft, y: 1.86 }
    listen(house, state, deck)
    assert.equal(output.length, 0, 'camera alone cannot play a welcome')
    listen(deck, state, house)
    listen(deck, state, house)
    assert.deepEqual(output.map(({ voice }) => voice), [sound.first + 2, sound.first, sound.first + 1])
    output.length = 0
    const latest = [...notes].reverse().map((n, i) => ({ ...n, at: 62 + i * 5 }))
    score.refrain = latest
    state.islandTime = latest.at(-1).at
    listen(deck, state)
    listen(deck, state)
    assert.deepEqual(output.map(({ voice }) => voice), [sound.first + 2, sound.flute + 1, sound.flute, sound.flute + 2])
    assert.ok(Math.abs(output.at(-1).event.at - (1 + sound.answer + 2 * sound.pulse)) < 1e-8)
    output.length = 0
    listen(house, state)
    assert.deepEqual(output.map(({ voice }) => voice), [sound.first + 2, sound.first, sound.first + 1])
  }
})

test('the three resonators, echoes and ship voices have distinct bounded tails', () => {
  const tones = new Set()
  for (let i = sound.first; i < sound.flute + bay.stations.length; i++) {
    const voice = harbourVoice(i)
    assert.ok(voice.length > 30000)
    assert.ok(voice.every((sample) => Number.isFinite(sample) && Math.abs(sample) <= 1))
    assert.ok(Math.abs(voice.at(-1)) < 0.001)
    tones.add(voice.slice(100, 110).join(' '))
  }
  assert.equal(tones.size, 9)
})

test('two swimmers crossing together finish just once, without starting another song', () => {
  const players = [player(0, pad, { swimming: true }), player(1, pad, { swimming: true })]
  const state = { players, ferryRepair: complete(), islandTime: 50, skiff: { ...pad } }
  const news = []
  const bells = createBayBells(state, (notice) => news.push(notice.text))
  bells.tick()
  Object.assign(players[0], sun)
  Object.assign(players[1], kite)
  bells.tick()
  for (const swimmer of players) Object.assign(swimmer, star)
  bells.tick()
  bells.tick()
  assert.equal(news.length, 3)
  assert.equal(state.ferryRepair.tune.first.length, 3)
  assert.deepEqual(state.ferryRepair.tune.notes, [])
  assert.match(news.at(-1), /Kestrel/)
})

test('the lamp clears the prow, beam and stern on either tack', () => {
  for (let heading = 0; heading < Math.PI * 2; heading += 0.35) {
    for (let length = -3; length <= 3; length += 0.08) {
      const skiff = { heading, x: kite.x + length * Math.sin(heading), z: kite.z + length * Math.cos(heading) }
      const p = settleBuoy(kite, { skiff, players: [] })
      assert.ok(Math.hypot(p.x - skiff.x, p.z - skiff.z) > 1.89)
    }
  }
})

test('a shore signal cannot interrupt distant listeners or play late as they arrive', () => {
  const calls = []
  const listen = baySounds({ now: () => 10, play: (voice) => calls.push(voice) }, (i) => i)
  const state = { ferryRepair: complete(), islandTime: 65 }
  const away = { x: -300, z: 230, y: 3 }
  listen(away, state)
  state.ferryRepair.tune = { notes: [], signal: { by: 1, bell: 0, at: 65 } }
  listen(away, state)
  assert.deepEqual(harbourMix(away, state, 0), { lee: 0, birds: 1 })
  assert.equal(harbourMix(pad, state, 0).birds, sound.chorus)
  listen({ ...pad, y: 2 }, state)
  assert.deepEqual(calls, [])
})

test('straight-on approaches carry a shared lamp continuously past the hull and release it', () => {
  for (const heading of [0, 0.25, 1.4, -2.17, Math.PI]) {
    const state = { players: [], islandTime: 50, ferryRepair: complete(), skiff: { heading } }
    const bells = createBayBells(state, () => undefined)
    let previous = kite
    let retained = 0
    for (let i = 0; i < 400; i++) {
      const along = (i - 160) * 0.07, across = Math.sin(i) * 0.01
      state.skiff.x = kite.x + along * Math.sin(heading) + across * Math.cos(heading)
      state.skiff.z = kite.z + along * Math.cos(heading) - across * Math.sin(heading)
      bells.tick()
      const current = buoyPosition(0, state)
      assert.ok(Math.hypot(current.x - previous.x, current.z - previous.z) < 0.32)
      if (Math.abs(along) < 2.5) {
        const lateral = (current.x - state.skiff.x) * Math.cos(heading) - (current.z - state.skiff.z) * Math.sin(heading)
        assert.ok(Math.abs(lateral) >= bay.clearance - 1e-6)
        retained ||= Math.sign(lateral)
        assert.equal(Math.sign(lateral), retained)
      }
      previous = current
    }
    assert.ok(Math.hypot(previous.x - kite.x, previous.z - kite.z) < 0.001)
  }
})

test('the shore plate stays put while the echo and strike follow the moving buoy', () => {
  const sources = []
  const listen = baySounds({ now: () => 1, play: (_, event) => sources.push(event.position) }, (i) => i)
  const float = { x: kite.x + 1.6, z: kite.z + 0.3 }
  const state = { ferryRepair: complete(), islandTime: 22, bellFloats: [float] }
  listen(pad, state)
  state.ferryRepair.tune = { notes: [], signal: { by: 1, bell: 0, at: 22 } }
  listen(pad, state)
  state.ferryRepair.tune = { notes: [{ by: 0, bell: 0, at: 22, paddle: true }] }
  listen(pad, state)
  assert.deepEqual(sources.map(({ x, z }) => ({ x, z })), [{ x: kite.boardX, z: bay.deckZ }, float, float])
})

test('both ears hear the last fitted block, the release and the same wet fender, once, without replay on join or sleep', () => {
  function from(offset, dayMinutes) {
    const output = []
    const make = () => baySounds({ now: () => 1, play: (voice, event) => output.push({ voice, ...event }) }, (i) => i)
    const listen = make()
    const listener = { x: -27 + offset, y: 1, z: -30 }
    const repair = complete()
    delete repair.restoredAt
    repair.stage--
    const last = repair.ledger.at(-1)
    last.crates[1]--
    last.fitted = [{ slot: 1, material: 'timber' }]
    const frame = (time) => ({ dayMinutes, islandTime: time * calendarRate(dayMinutes), ferryRepair: repair })
    listen(listener, frame(1))
    last.crates[1]++
    last.fitted.push({ slot: 1, material: 'stone' })
    repair.stage++
    repair.restoredAt = 1
    listen(listener, frame(1.05))
    listen(listener, frame(1.05))
    make()(listener, frame(1.1))
    assert.deepEqual(output.map((note) => note.voice), [16, 17, 9, 11, 10])
    for (let i = 12; i <= 201; i++) listen(listener, frame(i / 10))
    assert.equal(output.length, 6)
    assert.equal(output.at(-1).voice, 19)
    // The second wet fender measured from the bay, clear of the wheel line.
    const { x, y, z } = output.at(-1).position
    assert.ok(x > -27 && x < -26.65 && y > 0 && y < 0.3)
    assert.ok(Math.abs(z + 41.8) < 0.001)
    listen(listener, frame(800))
    assert.equal(output.length, 6)
    return output
  }
  assert.deepEqual(from(-1, 60), from(1, 12))
  const timbres = new Set()
  for (let i = 15; i < 22; i++) {
    const clip = harbourVoice(i)
    assert.ok(clip.every((v) => Number.isFinite(v) && Math.abs(v) <= 1))
    assert.ok(Math.abs(clip.at(-1)) < 0.001)
    timbres.add(clip.slice(410, 414).join(' '))
  }
  assert.equal(timbres.size, 7)
})
