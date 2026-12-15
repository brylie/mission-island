import test from 'node:test'
import assert from 'node:assert/strict'
import { downwindHotspot } from '../server/wildfire.ts'
import { windAt } from '../src/island-wind.ts'
import { isSavedEvents } from '../server/events-save.ts'
import { canGrow } from '../src/assets/floor-community.ts'
import { grounds } from '../src/assets/geometry/recreation.ts'
import { changedPatches, youngerEdges, scarsIn, underAsh, rememberFire, regrowth, scarCache } from '../src/fire-ground.ts'
import { daySeconds } from '../src/weather.ts'
import { starterFireSites } from '../src/worlds/starter/layout/fire-sites.ts'

const saved = () => ({ fire: null, nextFireAt: null, firesOut: 0, seed: 1 })
const all = [0, 1, 2, 3, 4]
function finish(events, id, index, burned) {
  events.firesOut = id
  rememberFire(events, { site: starterFireSites[index].id, id, endedAt: (id - 1) * daySeconds, size: 'blaze', burned, outcome: 'rained-out' })
}

test('revisiting the same site preserves unburnt neighbours through all three clocks and restart', () => {
  const events = saved()
  finish(events, 1, 0, all)
  finish(events, 2, 1)
  finish(events, 3, 2)
  finish(events, 4, 0, [0, 2])
  const now = 3 * daySeconds
  const loaded = JSON.parse(JSON.stringify(events))
  assert.ok(isSavedEvents(loaded, now))
  const samples = regrowth(loaded, now)
  assert.deepEqual(samples.map((s) => s.stage), ['ash', 'ash', 'shoots', 'shoots', 'established', 'established', 'established'])
  assert.deepEqual(samples.slice(-3).map((s) => s.index), [1, 3, 4])
  assert.equal(underAsh(samples[0], samples), 0)
  assert.ok(underAsh(samples[0], regrowth(loaded, now + daySeconds)) > 0)
  assert.equal(underAsh({ x: 0, z: 0 }, samples), 1)
  assert.equal(scarsIn(samples, -32, 24, 8).length, 5)
  const read = scarCache()
  const next = read(loaded, now)
  assert.equal(read(events, now + 1), next)
  assert.notEqual(read(events, now + daySeconds), next)
  assert.deepEqual(read(), [])
  const bad = (record) => ({ ...loaded, earlier: [record] })
  for (const change of [{ id: 4 }, { endedAt: now + 1 }, { burned: [0] }, { burned: [] }, { burned: undefined }]) {
    assert.equal(isSavedEvents(bad({ ...loaded.earlier.at(-1), ...change }), now), false)
  }
})

test('all sites age independently within a fixed footprint, away from play surfaces', () => {
  const events = saved()
  let id = 0
  for (let cycle = 0; cycle < 20; cycle++) {
    for (const [i] of starterFireSites.entries()) {
      finish(events, ++id, i, cycle % 2 ? [0] : all)
    }
  }
  const now = id * daySeconds
  assert.ok(isSavedEvents(events, now))
  const patches = regrowth(events, now)
  assert.equal(patches.length, all.length * starterFireSites.length)
  for (const p of patches) {
    assert.ok(canGrow(p), p.site + '/' + p.index)
    for (const b of Object.values(grounds)) assert.ok(Math.abs(p.x - b.x) > b.w / 2 + 2.1 || Math.abs(p.z - b.z) > b.d / 2 + 2.1)
  }
})

test('across many seeds, a hotspot downwind always catches before an equally close one upwind', () => {
  for (const islandTime of [0, daySeconds * 1.8]) {
    const wind = windAt(islandTime)
    const unit = { x: wind.x / wind.strength, z: wind.z / wind.strength }
    const spot = (along, heat, caught) => ({ x: unit.x * along, z: unit.z * along, heat, peak: 1, caught })
    for (let seed = 1; seed <= 40; seed++) {
      const fire = { id: 1, site: 'meadow-slope', size: 'patch', startedAt: 0, located: false, hotspots: [spot(0, 1, true), spot(-2, 0, false), spot(2, 0, false)] }
      const events = { seed, nextFireAt: null, fire, firesOut: 0 }
      assert.equal(downwindHotspot(events, fire, islandTime), fire.hotspots[2], `seed ${seed} at ${islandTime} s`)
    }
  }
})

test('overlapping ash clears established clumps without retiring a faraway tile', () => {
  const history = saved()
  finish(history, 1, 0, all)
  finish(history, 2, 1, [0])
  const now = daySeconds * 3
  const before = regrowth(history, now)
  finish(history, 3, 0, [0])
  history.lastFire.endedAt = now
  const after = regrowth(history, now)
  const changed = changedPatches(before, after)
  assert.equal(changed.length, 2)
  assert.deepEqual(changed.map((p) => p.index), [0, 0])
  const overlap = youngerEdges(after, 'established')
  assert.equal(overlap.length, 1)
  assert.equal(underAsh({ x: -29.8, z: 27 }, overlap), 0)
  assert.equal(underAsh(starterFireSites[1], overlap), 1)
  assert.deepEqual(youngerEdges(after, 'ash'), [])
})
