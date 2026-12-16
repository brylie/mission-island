import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { islandSaveFile } from '../server/save.ts'
import { birdTraces, owlWatch } from '../src/simulation/bird-traces.ts'
import { canopyFlight, canopySurvey } from '../src/simulation/canopy-flight.ts'
import { woodlandPatch } from '../src/simulation/forest-life.ts'
import { groundHeight } from '../src/terrain.ts'
import { daySeconds } from '../src/weather.ts'
import { listeningSites } from '../src/woodland-sites.ts'
import { distance } from '../src/world.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const sites = listeningSites()
const day = { hour: 9, rain: 0 }

test('two distant canopy jays really land, one recovers its seed, one leaves a pine', () => {
  // Start at the jay end of the species draw. Check actual remote visits
  // even when a new road or planting changes the available trees.
  const patches = canopySurvey(sites)
    .filter(({ centre }) => sites.every((s) => distance(centre, s) > 170))
    .sort((a, b) => b.roll - a.roll)
  const outcomes = new Set()
  for (const { key, centre } of patches) {
    const memory = birdTraces()
    const fly = canopyFlight(sites, memory)
    const id = 'canopy-' + key
    let seed, last, trips = 0
    const people = [{ ...centre, noise: 0 }]
    for (let i = 0; i < 2000; i++) {
      memory.tick(i / 10)
      const jay = fly(0.1, people, day, false).find((b) => b.id === id)
      const current = memory.signs.get(id)
      if (current !== last) {
        assert.equal(jay.species, 'jay')
        assert.equal(jay.activity, 'gathering')
        assert.ok(distance(jay, (current ?? last).at) < 0.2)
        assert.ok(Math.abs(jay.y - groundHeight(jay)) < 0.03)
        trips++
        last = current
        seed ??= current
      }
    }
    if (!seed) continue
    const retrieved = !memory.signs.has(id)
    if (!retrieved) {
      const row = { ...seed.at, id, since: seed.since }
      const old = { ...row, id: 'canopy-19' }
      for (const item of [row, old]) {
        const restored = birdTraces([item], memory.now())
        assert.deepEqual(restored.save().seedCaches, [item])
      }
    }
    assert.equal(trips, retrieved ? 2 : 1)
    memory.tick(daySeconds * 3)
    assert.deepEqual(memory.nearby([]), [])
    const sign = memory.nearby([seed.at]).find((a) => a.id === id)
    if (retrieved) assert.equal(sign, undefined)
    else assert.equal(sign.growth, 1)
    outcomes.add(retrieved ? 'retrieved' : 'sprouted')
    if (outcomes.size === 2) break
  }
  assert.deepEqual(outcomes, new Set(['retrieved', 'sprouted']))
})

test('only an occupied owl branch leaves pellets, feeding shortens the wait, a quiet day keeps them', () => {
  const memory = birdTraces()
  const patch = woodlandPatch(sites[0], 0, memory)
  for (let i = 0; i < 400; i++) {
    memory.tick(60 + i / 10)
    const frame = patch.step(0.1, [], day, false)
    const pellets = memory.nearby(patch.trees.map((tree) => tree.perch)).find((p) => p.kind === 'pellets')
    if (!pellets) continue
    assert.ok(frame.animals.some((b) => b.species === 'tawny-owl' && distance(b, pellets) < 0.001 && b.activity !== 'gliding'))
    break
  }
  const found = [...memory.signs.values()].find((p) => p.kind === 'pellets')
  assert.ok(found)
  const tree = patch.trees.find((s) => distance(s.perch, found.at) < 0.001)
  memory.tick(600)
  assert.ok(memory.nearby([found.at]).some((p) => p.kind === 'pellets'))
  memory.tick(1700)
  assert.ok(memory.nearby([found.at]).every((p) => p.kind !== 'pellets'))
  const other = birdTraces()
  const watch = owlWatch(other, 'test')
  watch(0, tree, true, false, 60)
  assert.equal(other.signs.size, 0)
  watch(0, tree, false, true, 6)
  assert.equal(other.signs.size, 1)
  assert.deepEqual(other.save(), {})
})

test('a shared Westfell cache survives rejoin, sleep and a file round trip without a second seed', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'juniper-seeds-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const file = islandSaveFile(root, 5173)
  const h = setup(t, {
    players: [player(0, { x: -778.91, z: 423.18 }), player(1, sites[0])],
    arrange(save) {
      assert.equal(save.seedCaches, undefined)
      save.islandTime = 60
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  const scuff = (client) => client.state.forest?.signs?.find((p) => p.id === 'westfell/jay')
  h.advance(630)
  assert.equal(scuff(a)?.growth, 0)
  assert.deepEqual(scuff(a), scuff(b))
  b.close()
  h.advance(5)
  const again = h.join(tokens[1])
  h.advance(8)
  assert.deepEqual(scuff(a), scuff(again))
  file.write(h.game.snapshotForSave())
  const saved = file.load()
  const seed = saved.seedCaches.find((row) => row.id === 'westfell/jay')
  assert.ok(seed)
  saved.islandTime += daySeconds
  const restored = setup(t, { saved })
  const c = restored.join(tokens[0])
  restored.advance(650)
  assert.ok(scuff(c).growth > 0 && scuff(c).growth < 1)
  assert.deepEqual(restored.game.snapshotForSave().seedCaches.filter((row) => row.id === seed.id), [seed])
  const older = restored.game.snapshotForSave()
  older.islandTime += 2 * daySeconds
  const final = setup(t, { saved: older })
  const d = final.join(tokens[0])
  final.advance(8)
  assert.equal(scuff(d).growth, 1)
  assert.equal(distance(scuff(d), seed), 0)
  assert.deepEqual(birdTraces([null, { ...seed, since: Infinity }, { ...seed, x: NaN }, { ...seed, since: 5000 }], 1000).save(), {})
})
