import { test } from 'node:test'
import assert from 'node:assert/strict'
import { afterDark } from '../src/audio/night-voices.ts'
import { countrysidePlayer, runningWater, roofShare } from '../src/audio/countryside-player.ts'
import { frogBanks } from '../src/simulation/alder-marsh.ts'
import { lanternWater as pond } from '../src/assets/geometry/lantern-site.ts'
import { calendarRate, summerDay } from '../src/weather.ts'
import { groundSurface } from '../src/audio/surface.ts'

const listener = { ...pond.deck, z: 256 }
const clear = { hour: 20, rain: 0 }
const home = { species: 'tawny-owl', activity: 'watching', speed: 0, x: -447, z: 265, y: 9 }
const residents = {
  weather: clear,
  forest: { animals: [home] },
  frogs: frogBanks.map((at) => ({ ...at, state: 'sitting' })),
}
function record() {
  const events = []
  return {
    events,
    play(cue, { position, bus }) {
      events.push([cue.key, position.x, position.z, bus])
    },
    state: () => 'running',
    lane: () => null,
  }
}

function listen(seat, step, world = residents, dayMinutes = summerDay) {
  const engine = record()
  const voices = afterDark(engine)
  for (let i = 0; i <= 90 * step; i++) voices(seat, { ...world, dayMinutes, islandTime: i / step * calendarRate(dayMinutes) })
  return engine.events
}

test('the two camera mixes hear the same answers across the pond from the actual animals on both banks', () => {
  const calls = listen(listener, 20)
  assert.ok(calls.every(([key]) => !key.includes('NaN')))
  assert.deepEqual(calls, listen({ ...listener, x: listener.x + 1 }, 11))
  assert.deepEqual(calls, listen(listener, 15, residents, 8))
  assert.ok(calls.filter(([key]) => key.startsWith('bird:owl:')).length >= 4)
  for (const bank of frogBanks.slice(-2)) assert.ok(calls.some(([key, x, z, bus]) => key.startsWith('bird:croak:') && x === bank.x && z === bank.z && bus === 'ambience'))
  assert.deepEqual(listen(pond.hall, 10, { ...residents, forest: undefined }), [])
})

test('no scheduled voices at noon or when the animals hide, and no night calls replayed across a rest', () => {
  assert.deepEqual(listen(listener, 20, { ...residents, weather: { hour: 12, rain: 0 } }), [])
  assert.deepEqual(listen(listener, 20, { ...residents, forest: { animals: [{ ...home, speed: 1 }] }, frogs: residents.frogs.map((frog) => ({ ...frog, state: 'alert' })) }), [])
  const engine = record()
  const voices = afterDark(engine)
  for (const islandTime of [0, 280, 280, 760, 0]) voices(listener, { ...residents, islandTime })
  assert.deepEqual(engine.events, [])
})

test('the moving water is audible off the dock and the mill sounds different on either side of the door', () => {
  assert.ok(runningWater(listener, 0).gain > 0)
  assert.equal(groundSurface(listener), 'boards')
  assert.equal(groundSurface(pond.crossing), 'boards')
  assert.equal(roofShare(listener), 0)
  assert.equal(roofShare(pond.hall), 1)
  assert.ok(Math.abs(roofShare({ ...pond.hall, z: pond.hall.z - pond.hall.d / 2 }) - 0.5) < 1e-10)
})

test('separate swimming strokes follow distance, with no splash for reconnects, teleports or camera jumps', () => {
  const engine = record()
  const sounds = countrysidePlayer(engine)
  const players = [0, 1].map((id) => ({ id, connected: true, x: -435 + id, z: 260, swimming: id === 1 }))
  let time = 0
  const tick = () => sounds.frame(listener, time += 0.05, 0.05, clear, { players, islandTime: time, weather: clear })
  tick()
  players[0].swimming = true
  tick()
  players[1].z += 1.9
  tick()
  players[0].x += 1.9
  tick()
  players[1].connected = false
  tick()
  players[1].connected = true
  players[0].x += 10
  tick()
  sounds.reset()
  tick()
  assert.deepEqual(engine.events.filter(([key]) => /plunge|stroke/.test(key)).map(([key, x, z]) => [key, x, z]), [['country:plunge:0', -435, 260], ['country:stroke:1', -434, 261.9], ['country:stroke:1', -433.1, 260]])
})

test('arriving at a new hour never triggers a simultaneous flock of scheduled calls', async () => {
  const { createBirdCalls } = await import('../src/audio/bird-calls.ts')
  const engine = record()
  const birds = createBirdCalls(engine)
  for (const clock of [80, 721, 45, 80, 4096]) birds.frame({ x: 35, y: 1.8, z: 16.8 }, clock, { hour: 10, rain: 0 })
  assert.deepEqual(engine.events, [])
})

test('the pier leaves wildlife notes to binoculars without taking away fishing or other actions', async () => {
  const { onFootOption } = await import('../src/journal/sightings.ts')
  assert.equal(onFootOption(listener, { action: 'record' }), false)
  assert.equal(onFootOption(listener, { action: 'talk' }), true)
  assert.equal(onFootOption(pond.crossing, { action: 'record' }), true)
})
