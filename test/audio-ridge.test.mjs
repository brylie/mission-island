import assert from 'node:assert/strict'
import test from 'node:test'
import { ridgeSong as r } from '../src/assets/audio/ridge-song.ts'
import { platforms, walks } from '../src/assets/geometry/curiosity.ts'
import { windBirds } from '../src/assets/geometry/wind-birds.ts'
import { recipeRate } from '../src/audio/dsp.ts'
import { renderJob } from '../src/audio/recipes.ts'
import { hearRidge } from '../src/audio/ridge-song.ts'
import { calendarRate, motionTime, summerDay } from '../src/weather.ts'
import { stoneSong } from '../src/walks.ts'

test('wind holes sing from their real openings and use the same timed breath as the silks', () => {
  const calls = []
  const hear = hearRidge({ state: () => 'running', play: (cue, options) => calls.push({ cue, options }) })
  const frame = { islandTime: 0, weather: { rain: 0 }, journal: {}, dayMinutes: summerDay }
  const voices = new Set()
  for (let tick = 0; tick < 600; tick++) {
    frame.islandTime = tick / 30
    const prev = calls.length
    hear(walks.stones, frame)
    const n = calls.length
    hear(walks.stones, frame)
    assert.equal(calls.length, n)
    for (const { cue, options } of calls.slice(prev)) {
      const i = cue.job.traits.index
      const slot = Math.floor(motionTime(frame) / r.beat)
      const [x, z] = platforms.pipes[i]
      assert.equal(options.gain, r.gain * stoneSong(slot * r.beat + r.duration / 2, 0, i))
      assert.equal(options.position.x, walks.stones.x + x)
      assert.equal(options.position.z, walks.stones.z + z)
      assert.equal(options.bus, 'ambience')
      voices.add(i)
    }
  }
  assert.equal(voices.size, platforms.pipes.length)
  assert.ok(calls.length < 60)
  const n = calls.length
  frame.islandTime += 480
  hear(walks.garden, frame)
  assert.equal(calls.length, n)
})

test('the strongest silk at the peak of a voice belongs to a sounding stone', () => {
  const tones = []
  const hear = hearRidge({ state: () => 'running', play: (cue) => tones.push(cue.job.traits.index) })
  for (const rain of [0, 0.6]) {
    for (let slot = 0; slot < 500; slot++) {
      const t = slot * r.beat
      tones.length = 0
      hear(walks.stones, { islandTime: t + 0.001, weather: { rain } })
      const lifts = platforms.pipes.map((_, i) => stoneSong(t + r.duration / 2, rain, i))
      if (Math.max(...lifts) < r.threshold) assert.deepEqual(tones, [])
      else assert.ok(tones.includes(lifts.indexOf(Math.max(...lifts))), t)
    }
  }
})

test('only fresh spins sound, with one wooden knock per peg, at each real axle', () => {
  for (const dayMinutes of [8, summerDay]) {
    const rate = calendarRate(dayMinutes)
    const calls = []
    let running = true
    const engine = { state: () => running ? 'running' : 'locked', play: (cue, options) => calls.push({ cue, options }) }
    const hear = hearRidge(engine)
    const wheels = [null, null]
    const frame = (t, at = walks.birds) => hear(at, { islandTime: t * rate, dayMinutes, journal: { walks: { wheels } } })
    frame(0)
    wheels[0] = { freeAt: rate / 10, spinAt: rate / 10 }
    frame(0.1)
    frame(0.1)
    assert.equal(calls.length, 1)
    wheels[1] = { freeAt: rate / 5, spinAt: rate / 5 }
    frame(0.2)
    assert.equal(calls.length, 2)
    for (const [i, { cue, options }] of calls.entries()) {
      assert.equal(options.position.x, walks.birds.x + windBirds.hands[i].x)
      assert.equal(options.position.z, walks.birds.z)
      const pcm = renderJob(cue.job)
      assert.equal(pcm.length, Math.round(recipeRate * r.axle.decay))
      assert.ok(pcm.every((v) => Number.isFinite(v) && Math.abs(v) < 1))
      assert.ok(pcm.some((v) => Math.abs(v) > 0.5))
      assert.equal(Math.abs(pcm[0]), 0)
      assert.ok(Math.abs(pcm.at(-1)) < 0.0001)
    }
    assert.notEqual(calls[0].cue.key, calls[1].cue.key)
    for (let i = 7; i <= 120; i++) frame(i / 30)
    assert.ok(calls.length >= 5 && calls.length <= 8)
    const n = calls.length
    for (let i = 121; i <= 300; i++) frame(i / 30)
    assert.equal(calls.length, n)
    wheels[0].spinAt = 10 * rate
    frame(10)
    assert.equal(calls.length, n + 1)
    frame(10.03, walks.tree)
    frame(10.8)
    running = false
    wheels[1].spinAt = 11 * rate
    frame(11)
    running = true
    frame(11)
    frame(14)
    hearRidge(engine)(walks.birds, { islandTime: 11 * rate, dayMinutes }, wheels)
    assert.equal(calls.length, n + 1)
  }
})

test('the rope sounds once per new push, never on a rejoin or unmute', () => {
  const calls = []
  const notes = { swingAt: 0 }
  let running = true
  const hear = hearRidge({ state: () => running ? 'running' : 'locked', play: (cue) => calls.push(cue) })
  const listen = () => hear(walks.house, { islandTime: notes.swingAt, journal: { walks: notes } })
  listen()
  running = false
  notes.swingAt++
  listen()
  running = true
  listen()
  assert.equal(calls.length, 0)
  notes.swingAt++
  listen()
  listen()
  assert.equal(calls.length, 1)
  for (const dayMinutes of [8, summerDay]) {
    notes.swingAt++
    hear(walks.house, { islandTime: notes.swingAt + 36, dayMinutes, weather: { rain: 0 }, journal: { walks: notes } })
  }
  assert.equal(calls.length, 1)
  assert.ok(renderJob(calls[0].job).some((v) => Math.abs(v) > 0.1))
})

test('each wind tone fades at both ends and the tallest stone has the lowest pitch', () => {
  const heights = platforms.pipes.map((p) => p[3])
  assert.equal(heights.indexOf(Math.max(...heights)), r.pitches.indexOf(Math.min(...r.pitches)))
  for (const [index, hz] of r.pitches.entries()) {
    const sound = renderJob({ family: 'ridge', traits: { index }, seed: 0 })
    assert.ok(sound.every((v) => Number.isFinite(v) && Math.abs(v) < 1))
    assert.ok(Math.abs(sound[0]) + Math.abs(sound.at(-1)) < 0.0001)
    const projection = (f) => {
      let x = 0, y = 0
      for (let i = recipeRate; i < recipeRate * 1.33; i++) {
        const phase = i * Math.PI * 2 * f / recipeRate
        x += sound[i] * Math.sin(phase)
        y += sound[i] * Math.cos(phase)
      }
      return Math.hypot(x, y)
    }
    assert.ok(projection(hz) > 8 * projection(hz * 1.2))
  }
})
