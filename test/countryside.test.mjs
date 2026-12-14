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

test('crewmates hear each court contact once, with extra body only inside the yard', async () => {
  const { newPlayground } = await import('../src/recreation.ts')
  const { courtNoise } = await import('../src/simulation/playground.ts')
  const game = newPlayground()
  const ball = game.pieces[0]
  const seats = [2, 10, 17, 24].map((gap) => {
    const cues = []
    const { court } = countrysidePlayer({ play(cue, { position, bus, gain }) {
      cues.push([cue.key, position.x, position.z, bus, gain])
    } })
    const tick = () => court(game, { x: ball.x, z: ball.z - gap, y: 1.8 }, 0.02)
    return { tick, cues }
  })
  const frame = () => {
    for (const seat of seats) seat.tick()
  }
  courtNoise(ball, 'basket')
  frame() // no sound for a player arriving late
  for (const hit of ['rim', 'board', 'basket', 'court', 'court']) {
    courtNoise(ball, hit)
    frame()
    frame()
  }
  const [a, b, street, out] = seats
  assert.deepEqual(a.cues.map(([key]) => key.split(':')[1]), ['rim', 'backboard', 'hemp', 'leather', 'leather'])
  assert.deepEqual(a.cues.map((cue) => cue.slice(0, 4)), b.cues.map((cue) => cue.slice(0, 4)))
  assert.ok(a.cues.every(([, x, z, bus]) => x === ball.x && z === ball.z && bus === 'effects'))
  assert.ok(street.cues.every((cue) => cue[4] < 0.12))
  assert.equal(out.cues.length, 0)
  courtNoise(ball, 'court', 0.16)
  frame()
  assert.ok(a.cues.at(-1)[4] < a.cues.at(-2)[4] / 2)
  const roll = game.pieces[5]
  Object.assign(roll, { asleep: false, vx: 4, z: ball.z, x: ball.x })
  frame()
  assert.match(a.cues.at(-1)[0], /:grit:/)
  roll.asleep = true
  const hits = a.cues.length
  for (let i = 0; i < 50; i++) frame()
  assert.equal(a.cues.length, hits)
})

test('stopping an audition forgets contacts in the silent interval, even with a retained callback', async () => {
  const { newPlayground } = await import('../src/recreation.ts')
  const { courtNoise } = await import('../src/simulation/playground.ts')
  const game = newPlayground()
  const ball = game.pieces[0]
  const engine = record()
  const { court, reset } = countrysidePlayer(engine)
  court(game, ball, 0.02)
  reset()
  courtNoise(ball, 'rim')
  court(game, ball, 0.02)
  assert.deepEqual(engine.events, [])
  courtNoise(ball, 'rim')
  court(game, ball, 0.02)
  assert.equal(engine.events.length, 1)
})

test('Penny makes one local launch, dock tap and paper sound, with no replay on rejoin or at rest', () => {
  const recorder = record()
  const player = countrysidePlayer(recorder)
  const site = { x: -432, z: 276 }
  const boat = { ...site, elapsed: 0, moored: false }
  const story = { runs: 0 }
  player.letter(site, story)
  story.repair = { kind: 'sail' }
  player.letter(site, story, boat)
  boat.elapsed += 0.04
  player.letter(site, story, boat)
  player.letter(site, story, boat)
  player.reset()
  player.letter(site, story, boat)
  Object.assign(boat, { z: 254, elapsed: 16 })
  player.letter(listener, story, boat)
  boat.moored = true
  player.letter(listener, story, boat)
  player.letter(listener, story, boat)
  story.runs++
  player.letter(listener, story)
  player.letter(listener, story)
  player.letter(listener, story, { ...site, elapsed: 0.1 })
  assert.deepEqual(recorder.events.map(([key]) => key.split(':')[1]), ['canvas', 'launch', 'mallet', 'paper'])
  assert.ok(recorder.events.every(([, , , bus]) => bus === 'effects'))
})
