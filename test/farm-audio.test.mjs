import assert from 'node:assert/strict'
import { test } from 'node:test'
import { farmSounds } from '../src/assets/audio/farmyard.ts'
import { farmCue, hearFarm } from '../src/audio/farmyard.ts'
import { renderJob } from '../src/audio/recipes.ts'
import { groundSurface } from '../src/audio/surface.ts'
import { oddJobs } from '../src/farm-week.ts'
import { court } from '../src/assets/geometry/market-court.ts'
import { farmyard, marketPaving, oddJobSpots } from '../src/worlds/starter/layout/sites.ts'

test('each farm action renders repeatable bounded sound, with quiet edges and a different next take', () => {
  for (const event of Object.keys(farmSounds.causes)) {
    const cue = farmCue(event, 0, 0)
    const out = renderJob(cue.job)
    const next = farmCue(event, 1, 0)
    assert.ok(out.length > 0 && out.length < 2 * cue.rate, event)
    assert.equal(Math.abs(out[0]), 0, event)
    assert.equal(Math.abs(out.at(-1)), 0, event)
    const peak = out.reduce((high, sample) => Math.max(high, Math.abs(sample)), 0)
    assert.ok(peak >= 0.1 && peak < 0.901, event)
    assert.deepEqual(out, renderJob(cue.job))
    assert.notEqual(cue.key, next.key)
    assert.notDeepEqual(out, renderJob(next.job))
    const half = farmCue(event, 0, farmSounds.reach / 2)
    assert.equal(half.key, cue.key)
    assert.equal(farmCue(event, farmSounds.variants, 0).key, cue.key)
    assert.ok(half.gain > 0 && half.gain < cue.gain)
    assert.equal(farmCue(event, 0, farmSounds.reach).gain, 0)
  }
})

test('farm sounds use the work site and a bounded set of variants, with no voice across the island or before joining', () => {
  const calls = []
  const engine = { play: (cue, options) => calls.push({ cue, ...options }) }
  const cause = { event: 'hen', serial: 1 }
  const pen = farmyard.pens[2]
  hearFarm(engine, undefined, cause)
  hearFarm(engine, { x: 100, z: 100, y: 1 }, cause)
  assert.deepEqual(calls, [])
  for (let serial = 1; serial <= farmSounds.variants * 2; serial++)
    hearFarm(engine, { x: pen.x + 1, z: pen.z, y: 1 }, { ...cause, serial })
  assert.equal(new Set(calls.map(({ cue }) => cue.key)).size, farmSounds.variants)
  for (const { bus, position } of calls) {
    assert.equal(bus, 'effects')
    assert.ok(Number.isFinite(position.y))
    assert.equal(position.x, pen.x)
    assert.equal(position.z, pen.z)
  }
})

test('a job far from the bench sounds where the worker stands, and quiet work makes no cue', () => {
  const calls = []
  const engine = { play: (cue, options) => calls.push(options.position) }
  const spot = oddJobSpots.rail[0]
  hearFarm(engine, { ...spot, y: 1 }, { event: 'repair', serial: 1, at: spot })
  hearFarm(engine, { ...farmyard.bench, y: 1 }, { event: 'repair', serial: 2, at: oddJobSpots.court[0] })
  assert.deepEqual(calls.map(({ x, z }) => ({ x, z })), [spot])
  assert.deepEqual(oddJobs.filter(({ sound }) => !sound).map(({ id }) => id), ['ruts', 'slab', 'gate', 'posts', 'boards'])
})

test('boots reach stone at the actual market slab and gravel up the lane', () => {
  for (const counter of [farmyard.kitchen, farmyard.stall, farmyard.table]) {
    const z = counter.z + (counter === farmyard.table ? 1.4 : -1.3)
    assert.equal(groundSurface({ x: counter.x, z }), 'pavement')
  }
  const { x, z } = marketPaving
  const edge = z - court.court.size[2] / 2
  assert.equal(groundSurface({ x, z: edge + 0.02 }), 'pavement')
  assert.equal(groundSurface({ x, z: edge - 0.02 }), 'grass')
  assert.equal(groundSurface({ x: -36, z: 120 }), 'gravel')
})
