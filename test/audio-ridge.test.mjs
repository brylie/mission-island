import assert from 'node:assert/strict'
import test from 'node:test'
import { ridgeSong as r } from '../src/assets/audio/ridge-song.ts'
import { platforms, walks } from '../src/assets/geometry/curiosity.ts'
import { recipeRate } from '../src/audio/dsp.ts'
import { renderJob } from '../src/audio/recipes.ts'
import { hearRidge } from '../src/audio/ridge-song.ts'
import { motionTime, summerDay } from '../src/weather.ts'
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
      assert.equal(options.gain, r.gain * stoneSong(slot * r.beat, 0, i))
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
