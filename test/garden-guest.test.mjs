import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenTalk } from '../src/garden-talk.ts'
import { gardenSounds } from '../src/audio/garden.ts'
import { teaTime } from '../server/garden-guest.ts'
import { teaRoute } from '../src/garden-guest.ts'
import { wrenSchedule, teaDrive } from '../src/worlds/starter/residents/wren-route.ts'
import { residentAt, residentVisitingHours } from '../src/residents/schedule.ts'
import { newBook } from '../src/sailbloom.ts'
import { weatherAt, calendarRate } from '../src/weather.ts'
import { validGarden } from '../src/yard.ts'
import { changeProblem } from '../src/yard-space.ts'
import { withinReach } from '../src/sitting.ts'
import { player, setup, tokens } from './support/game-harness.mjs'
import { yard } from '../src/assets/geometry/yard.ts'
import { firstGreen } from '../src/green-life.ts'

test('the guide allows for a dry evening visit behind Blue', () => {
  assert.match(residentVisitingHours(wrenSchedule), /behind Blue on a dry evening/)
  assert.doesNotMatch(residentVisitingHours({ ...wrenSchedule, gardenPath: undefined }), /behind Blue/)
})

function teaGarden() {
  const pieces = [['rail', 4, 10, 2], ['glow', 8, 10, 0], ['cup', 5, 6, 0], ['petals', 2, 9, 0]]
  return { flowers: newBook(), pieces: pieces.map(([id, col, row, turn]) => ({ id, at: { col, row, turn, colour: 0 }, version: 1, by: 0 })) }
}

test('with no room, no invitation. The two cushions can be used independently before and after tea', () => {
  const garden = teaGarden()
  const state = { greenLife: { garden }, dayMinutes: 60, players: [], islandTime: 229, gateRepair: {}, weather: weatherAt(229) }
  state.players = [{ sitting: 2 }, { sitting: 3 }]
  assert.equal(teaTime(state), false)
  state.players = [{ sitting: 3 }]
  state.weather.rain = 1
  assert.equal(teaTime(state), false)
  state.weather.rain = 0
  garden.flowers.bud = { id: 4, start: 229, end: 233 }
  assert.equal(teaTime(state), false)
  delete garden.flowers.bud
  assert.ok(teaTime(state))
  assert.equal(garden.visit.seat, 2)
  assert.ok(!garden.patch)
  const { place } = teaRoute(state, teaDrive)
  assert.equal(withinReach(state, { x: place.x, z: place.z - 0.6 }).length, 0)
  assert.match(changeProblem(state, { id: 'rail', version: 1, at: null }), /Wren/)
  state.islandTime = 480
  teaTime(state)
  assert.ok(!garden.visit && !garden.patch)
})

test('both clocks bring the same visitor by the back door and leave the right embroidery behind', () => {
  for (const dayMinutes of [8, 60]) {
    const garden = teaGarden()
    const state = { greenLife: { garden }, dayMinutes, players: [], gateRepair: { stage: 'sagging', pinHolder: null } }
    let previous, heard = 0
    for (let i = 0; i < 1550; i++) {
      state.islandTime = 229 + i * 0.1 * calendarRate(dayMinutes)
      state.weather = weatherAt(state.islandTime)
      teaTime(state)
      const now = residentAt(wrenSchedule, state)
      if (previous) assert.ok(Math.hypot(previous.x - now.x, previous.z - now.z) < 0.54)
      previous = now
      if (now.seat) {
        assert.equal(garden.patch.bloom, garden.flowers.show)
        assert.equal(garden.patch.seat, now.seat.id)
        heard++
      }
    }
    assert.ok(heard >= 359 && heard <= 361)
    assert.equal(garden.visit, undefined)
    assert.equal(garden.patch.seat, 3)
    assert.equal(validGarden(garden, state.islandTime), true)
    assert.equal(validGarden({ ...garden, patch: { ...garden.patch, bloom: 125 } }, state.islandTime), false)
  }
})

test('an evening caller resumes at the same place after a save, then remembers the flower she actually saw', (t) => {
  const h = setup(t, {
    players: [player(0, yard.invitation)],
    arrange(save) {
      // Wren has set out and is already across Harbor Road.
      const garden = teaGarden()
      assert.ok(teaTime({ greenLife: { garden }, dayMinutes: 60, players: [], islandTime: 229, gateRepair: {}, weather: weatherAt(229) }))
      save.dayMinutes = 60
      save.islandTime = 229 + 22 * calendarRate(60)
      save.world.greenLife = { ...firstGreen(), garden }
    },
  })
  const a = h.join(tokens[0])
  h.advance(570)
  assert.equal(a.state.greenLife.garden.patch.bloom, 0)
  const pose = residentAt(wrenSchedule, a.state)
  assert.ok(pose.seat)
  const saved = h.game.snapshotForSave()
  const second = setup(t, { saved })
  const b = second.join(tokens[0])
  assert.deepEqual(residentAt(wrenSchedule, b.state), pose)
  assert.deepEqual(b.state.greenLife.garden.patch, a.state.greenLife.garden.patch)
})

test('one soft seat sound at arrival and a memory of the original flower after the crew switch it', () => {
  const garden = teaGarden()
  garden.flowers.show = 10
  const state = { greenLife: { garden }, dayMinutes: 60, players: [], islandTime: 229, gateRepair: {}, weather: weatherAt(229) }
  const sounds = []
  const hear = gardenSounds({ play: (cue, { position }) => sounds.push({ cue, position }) })
  assert.deepEqual(gardenTalk(state), [])
  assert.ok(teaTime(state))
  const { place } = teaRoute(state, teaDrive)
  const start = state.islandTime
  for (let tick = 0; tick <= 520; tick++) {
    state.islandTime = start + tick / 10 * calendarRate(state.dayMinutes)
    teaTime(state)
    hear(place, globalThis.structuredClone(state))
    assert.equal(sounds.length, Number(teaRoute(state, teaDrive).pause))
  }
  assert.equal(sounds.length, 1)
  assert.equal(sounds[0].position.x, place.x)
  assert.equal(sounds[0].cue.job.traits.kind, 'settle')
  assert.match(gardenTalk(state)[0].line, /An indigo dusk star/)
  garden.flowers.show = 0
  state.islandTime = start + 82 * calendarRate(state.dayMinutes)
  assert.ok(teaRoute(state, teaDrive) && !teaRoute(state, teaDrive).pause)
  assert.match(gardenTalk(state)[1].line, /stitched an indigo dusk star/)
})

test('the approach checks people, cargo and wheels between turns before reserving a quiet way in', () => {
  const p = { x: -43.73, z: 9.40 }
  for (const obstacle of [
    { players: [{ ...p, connected: true }] },
    { items: [{ ...p, holder: null }] },
    { farmWork: { barrow: p } },
    { truck: { ...p, heading: 0 } },
  ]) {
    const garden = teaGarden()
    const state = { greenLife: { garden }, dayMinutes: 60, players: [], islandTime: 229, gateRepair: {}, weather: weatherAt(229), ...obstacle }
    teaTime(state)
    assert.notEqual(garden.visit?.way, 0)
  }
})

test('the bench still sighs if both players put away the barrel while Wren is walking', () => {
  const garden = teaGarden()
  const state = { greenLife: { garden }, dayMinutes: 60, players: [], islandTime: 229, gateRepair: {}, weather: weatherAt(229) }
  const sounds = []
  const hear = gardenSounds({ play: (cue) => sounds.push(cue.job.traits.kind) })
  assert.ok(teaTime(state))
  const { place } = teaRoute(state, teaDrive)
  garden.pieces = garden.pieces.filter((piece) => piece.id !== 'petals')
  for (let tick = 0; tick <= 600; tick++) {
    state.islandTime = 229 + tick / 10 * calendarRate(state.dayMinutes)
    teaTime(state)
    hear(place, globalThis.structuredClone(state))
  }
  assert.equal(garden.patch, undefined)
  assert.deepEqual(sounds, ['settle'])
})
