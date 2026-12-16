import { browsePatches } from '../src/simulation/nibbles.ts'
import { daySeconds, hoursPerDay } from '../src/weather.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { browseRuns, besideRun } from '../src/simulation/browse-runs.ts'
import { juniperViews } from '../src/assets/recipes/juniper-views.ts'
import { runVisitor } from '../src/simulation/run-visitor.ts'
import { createForestLife } from '../src/simulation/forest-life.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { offset, distance } from '../src/world.ts'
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

test('the two quiet walks still look down real tracks after a road change', () => {
  for (const id of ['alder-verge', 'westfell-slot']) {
    const { eye, look } = juniperViews[id]
    assert.ok(runs.some((site) => !site.species && besideRun(eye, site, 3) && besideRun(look, site, 2)), id)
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
  for (const deer of runs.filter((r) => r.deer)) for (const side of [-1, 1]) {
    // At 4.9 m/s the original 20 seconds cannot span a 138 m link.
    const extra = Math.max(0, deer.run.length - 1 - b.legs) * b.steps * b.sample
    const next = runVisitor(deer)
    let { animal } = next(step, [], day)
    const endpoint = side < 0 ? deer.run[0] : deer.run.at(-1)
    const refuge = side < 0 ? deer.before.at(-1) : deer.after[0]
    let passed = false
    for (let i = 0; i < 200 + Math.ceil(extra / (woodland.roe.bound * step)); i++) {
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
    assert.ok(passed, deer.id + String(side))
    let state
    for (let i = 0; i < 1600 + Math.ceil(extra / (b.pace[deer.species] * step)); i++) state = next(step, [], { ...day, rain: 1 })
    assert.ok(distance(state.animal, deer.run[0]) < 0.1)
    assert.equal(state.animal.activity, 'resting')
    assert.deepEqual(state.tracks, [])
  }
})

test('long links keep a single resident awake even past view distance from the shelter', () => {
  const links = runs.filter((r) => r.run.length > b.legs + 1)
  assert.ok(links.length < runs.length / 2 && links.some((r) => !r.species))
  const site = links.find((r) => r.deer && distance(r, r.run.at(-1)) > b.view)
  const end = site.run.at(-1)
  const life = createForestLife()
  const walker = { id: 0, ...end, connected: true }
  const both = [walker, { ...walker, id: 1, x: site.x, z: site.z }]
  for (const players of [[walker], both, both.slice(1)]) {
    const frame = life({ weather: day, islandTime: 0, players }, step)
    assert.equal(frame.animals.filter((a) => a.id === site.id + '/roe-deer').length, 1)
  }
  const [a, z] = site.run
  const centre = { x: (a.x + z.x) / 2, z: (a.z + z.z) / 2 }
  assert.ok(besideRun(centre, site, 0.01))
  assert.ok(!besideRun({ x: centre.x + 300, z: centre.z }, site, b.view))
})

test('fresh slots point along actual travel and feeding only shortens the grass by the mouth', () => {
  const next = runVisitor(deer)
  let prev, bites = 0, prints = 0
  for (let i = 0; i < 1800; i++) {
    const frame = next(step, [], day)
    const { animal, tracks } = frame
    const print = tracks.at(-1)
    if (prev && print?.time === 0) {
      assert.equal(distance(animal, print), 0)
      assert.equal(print.heading, Math.atan2(animal.x - prev.x, animal.z - prev.z))
      prints++
    }
    if (frame.bites.length && !bites) {
      assert.equal(animal.activity, 'grazing')
      assert.equal(animal.speed, 0)
      assert.ok(distance(offset(animal, 0, b.foraging.mouth), frame.bites[0]) < 0.001)
      bites++
    }
    assert.ok(frame.bites.length <= b.foraging.limit)
    prev = animal
  }
  assert.ok(prints > 20 && bites)
  const wet = { ...day, rain: 1 }
  assert.deepEqual(next(step, [], wet, daySeconds).bites, [])
  assert.equal(runVisitor(runs.find((r) => r.species === 'red-fox'))(step, [], day).bites, undefined)
})

test('a shared bite changes the next choice and recovers by the island clock while away', () => {
  const grass = browsePatches()
  const mouth = offset({ ...deer, heading: 0 }, 0, b.foraging.mouth)
  grass.grow(0)
  assert.ok(!grass.spent(mouth))
  assert.ok(grass.bite({ ...deer, heading: 0 }, b.foraging.biteSeconds))
  const full = grass.frame()[0].cut
  assert.ok(grass.spent(mouth))
  assert.ok(!grass.spent(deer.run.at(-1)))
  const elapsed = daySeconds / hoursPerDay * b.foraging.regrowHours
  grass.grow(elapsed / 2)
  assert.equal(grass.frame()[0].cut, full / 2)
  grass.grow(elapsed)
  assert.ok(!grass.spent(mouth))
  assert.deepEqual(grass.frame(), [])
})

test('feeding turns aside to a safe verge and both cameras receive one crop', () => {
  const life = createForestLife()
  const site = runs.find((r) => r.deer && r.run.length <= b.legs)
  const players = [0, 1].map((id) => ({ id, ...site.run[id], connected: true }))
  const world = { weather: day, islandTime: 0, players }
  let patch
  for (let i = 0; i < 1200 && !patch; i++) {
    world.islandTime += step
    const frame = life(world, step, true)
    const a = frame.animals.find((a) => a.id === site.id + '/roe-deer')
    if (a.activity !== 'grazing') continue
    const mouth = offset(a, 0, b.foraging.mouth)
    assert.ok(canOccupyGround(mouth, woodland.roe.radius, woodland.roe.shore))
    const local = frame.bites.filter((p) => distance(p, mouth) < b.foraging.radius)
    assert.equal(local.length, 1)
    patch = local[0]
    assert.ok(!besideRun(patch, site, b.throat))
  }
  assert.ok(patch)
  assert.equal(life({ ...world, players: [] }, step), undefined)
  const dawn = life({ ...world, islandTime: world.islandTime + daySeconds, weather: { ...day, rain: 1 } }, step)
  assert.ok(!dawn.bites?.length)
})
