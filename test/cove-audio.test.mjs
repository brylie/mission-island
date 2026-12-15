import test from 'node:test'
import assert from 'node:assert/strict'
import { hearCove, renderCove } from '../src/audio/cove.ts'
import { coveVoice } from '../src/assets/audio/cove.ts'
import { waterLevel } from '../src/terrain.ts'

test('the first stroke after a join is quiet and a swim through a partner’s view sounds from its real depth', () => {
  const calls = []
  let time = 0
  const play = hearCove({ muffle() {}, state: () => 'running', now: () => time, play: (cue, options) => calls.push({ cue, ...options }) })
  const p = { id: 1, connected: true, swimming: true, x: 38, z: -49 }
  const ear = { x: 41, z: -49, y: waterLevel - 2 }
  const update = () => play(ear, { players: [p] })
  update()
  assert.equal(calls.length, 0)
  p.under = 0
  update()
  for (let i = 0; i < 24; i++) {
    p.under += 0.1
    time += 0.1
    update()
  }
  for (let i = 0; i < 16; i++) {
    p.x += 0.1
    time += 0.1
    update()
  }
  assert.deepEqual(calls.map((c) => c.cue.job.traits.kind), ['sink', 'pocket', 'kick'])
  assert.ok(calls[2].position.y < waterLevel - 1)
  time += 8
  update()
  delete p.under
  update()
  assert.deepEqual(calls.slice(-2).map((c) => c.cue.job.traits.kind), ['pocket', 'lift'])
  p.connected = false
  update()
  p.connected = true
  p.under = 1
  update()
  assert.equal(calls.length, 5)
})

test('bubbles taper to silence with bounded, reproducible variation', () => {
  for (const kind of ['sink', 'kick', 'pocket', 'lift']) {
    const samples = renderCove(kind, 0)
    assert.equal(samples[0], 0)
    assert.ok(Math.abs(samples.at(-1)) < 0.0001)
    assert.ok(samples.every((value) => Number.isFinite(value) && Math.abs(value) <= 1))
    assert.deepEqual(samples, renderCove(kind, 0))
    assert.equal(coveVoice.seeds, coveVoice.shades.length)
    assert.notDeepEqual(samples, renderCove(kind, 1))
  }
})
