import assert from 'node:assert/strict'
import test from 'node:test'
import { browseRuns } from '../src/simulation/browse-runs.ts'
import { runVisitor } from '../src/simulation/run-visitor.ts'
import { createForestLife } from '../src/simulation/forest-life.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { distance } from '../src/world.ts'
import { groundHeight } from '../src/terrain.ts'
import { browseRun as b, woodland } from '../src/worlds/starter/layout/wildlife.ts'

const runs = browseRuns()
const day = { hour: 10, rain: 0, wind: 0 }
const step = 0.1
const deer = runs.find((r) => r.deer)

test('seeded browse runs include quiet beds and walkable, grade-limited escape routes', () => {
  assert.equal(browseRuns(), runs)
  assert.ok(runs.length > 10)
  assert.deepEqual(new Set(runs.map((r) => r.species)), new Set(['roe-deer', 'red-fox', 'mountain-hare', undefined]))
  for (const site of runs) {
    assert.ok(site.before.length && site.after.length)
    assert.ok(site.run.length > b.minimum)
    const points = [...site.before, ...site.run, ...site.after]
    for (const [i, a] of points.slice(0, -1).entries()) {
      const z = points[i + 1]
      let y = groundHeight(a)
      for (let j = 1; j <= b.steps; j++) {
        const p = { x: a.x + (z.x - a.x) * j / b.steps, z: a.z + (z.z - a.z) * j / b.steps }
        assert.ok(canOccupyGround(p, b.reach, woodland.roe.shore))
        assert.ok(Math.abs(groundHeight(p) - y) <= b.grade * b.sample)
        y = groundHeight(p)
      }
    }
  }
})

test('both walkers share one animal, sleep freezes progress, day visits return to browse', () => {
  const life = createForestLife(), solo = createForestLife()
  const id = deer.id + '/roe-deer'
  const walker = { id: 0, x: deer.x, z: deer.z, connected: true }
  const world = { weather: day, islandTime: 0, players: [walker] }
  const get = (next, players) => next({ ...world, players }, step, true)?.animals.find((a) => a.id === id)
  const activities = new Set()
  for (let i = 0; i < 1400; i++) {
    if (i === 50) assert.equal(get(life, []), undefined)
    const a = get(life, [walker, { ...walker, id: 1 }])
    assert.deepEqual(a, get(solo, [walker]))
    activities.add(a.activity)
  }
  assert.ok(activities.has('grazing') && activities.has('walking'))
})

test('pursuit past either end leaves actual prints off the worn strip, then a quiet return', () => {
  for (const side of [-1, 1]) {
    const next = runVisitor(deer)
    let { animal } = next(step, [], day)
    const endpoint = side < 0 ? deer.run[0] : deer.run.at(-1)
    const refuge = side < 0 ? deer.before.at(-1) : deer.after[0]
    let passed = false
    for (let i = 0; i < 200; i++) {
      const nearest = deer.run.reduce((a, p) => distance(p, animal) < distance(a, animal) ? p : a)
      const j = deer.run.indexOf(nearest)
      const a = deer.run[Math.max(0, j - 1)], z = deer.run[Math.min(deer.run.length - 1, j + 1)]
      const visitor = { x: animal.x - side * (z.x - a.x) / 2, z: animal.z - side * (z.z - a.z) / 2, noise: 0 }
      const state = next(step, [visitor], day)
      assert.ok(distance(animal, state.animal) <= woodland.roe.bound * step + 1e-8)
      assert.ok(Math.abs(state.animal.heading - animal.heading) <= b.turn * step + 1e-8)
      animal = state.animal
      if (distance(animal, refuge) < 1 && distance(animal, endpoint) > 2) {
        passed = true
        assert.ok(state.tracks.some((t) => distance(t, animal) < 1))
        break
      }
    }
    assert.ok(passed, String(side))
    let state
    for (let i = 0; i < 1600; i++) state = next(step, [], { ...day, rain: 1 })
    assert.ok(distance(state.animal, deer.run[0]) < 0.1)
    assert.equal(state.animal.activity, 'resting')
    assert.deepEqual(state.tracks, [])
  }
})
