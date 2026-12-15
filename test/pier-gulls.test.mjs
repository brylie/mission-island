import assert from 'node:assert/strict'
import { test } from 'node:test'
import { starterGullPerches as posts } from '../src/gull-sites.ts'
import { createPierGulls, pierGull, quietPier } from '../src/simulation/pier-gulls.ts'
import { sightingEntries } from '../src/journal/sightings.ts'
import { motionTime, calendarRate } from '../src/weather.ts'
import { groundHeight } from '../src/terrain.ts'
import { skiffStart, harborDock } from '../src/world.ts'

const clock = (dayMinutes = 60) => ({
  islandTime: 0,
  dayMinutes,
  players: [],
  skiff: { ...skiffStart, speed: 0 },
  weather: { hour: 10, rain: 0 },
  journal: { entries: {} },
})
const sample = (s, i, t = motionTime(s)) => pierGull(t, i, posts[i], s.weather, undefined, s.pier[i])
const person = (id, x = -44.28, z = -34) => ({ id, x, z, connected: true })
const step = (s, run, t, jump) => {
  s.islandTime = t * calendarRate(s.dayMinutes)
  s.pier = run(s, 0.1, jump)
}

test('either crewmate can turn a head, startle a neighbor and share a moving note', () => {
  for (const id of [0, 1]) {
    const s = clock(id ? 60 : 8), run = createPierGulls()
    step(s, run, 0)
    assert.deepEqual(posts.map((_, i) => sample(s, i).grounded), [true, false, true, false, true])
    const quiet = JSON.parse(JSON.stringify(s))
    s.players = [person(1 - id, -45.6, -26), person(id)]
    step(s, run, 1)
    const { depart, alert } = s.pier[0]
    assert.equal(alert, 'visitor')
    assert.ok(depart < quiet.pier[0].depart)
    assert.equal(sample(s, 0, depart - 1.5).attentive > 0, true)
    assert.equal(sample(s, 0, depart - 0.04).grounded, true)
    s.players[1].connected = false
    step(s, run, depart + 0.08)
    assert.equal(sample(s, 0).phase, 'Push-off')
    assert.deepEqual(sample(JSON.parse(JSON.stringify(s)), 0), sample(s, 0))
    assert.equal(s.pier[4].alert, undefined)
    step(s, run, depart + 0.84)
    const bird = sample(s, 0)
    const note = sightingEntries(s, person(id), 48)
    assert.deepEqual(note.ids, ['sight:gull'])
    assert.deepEqual([note.at.x, note.at.z], [bird.x, bird.z])
    const noVisitor = createPierGulls()
    quiet.players = [person(id)]
    quiet.players[0].sleeping = true
    step(quiet, noVisitor, 1)
    assert.equal(quiet.pier[0].alert, undefined)
  }
})

test('stride, throwing and moving oars matter. The alarm travels only to the adjoining post', () => {
  const close = (skiff, p) => {
    const s = clock(), run = createPierGulls()
    s.pier = posts.map(() => ({ depart: 22, wet: false }))
    s.players = [person(1, -44, -33.2)]
    step(s, run, 0)
    assert.equal(s.pier[0].alert, undefined)
    Object.assign(s.skiff, skiff)
    Object.assign(s.players[0], p)
    step(s, run, 0.1)
    return { s, run }
  }
  assert.equal(close({}, { throwing: true }).s.pier[0].alert, 'visitor')
  assert.equal(close({}, { x: -44.41 }).s.pier[0].alert, 'visitor')
  const { s, run } = close({ x: -49.3, z: -34, speed: -1 }, {})
  assert.equal(s.pier[0].alert, 'oar')
  const takeoff = s.pier[0].depart
  s.skiff.speed = 0
  step(s, run, takeoff + 0.06)
  assert.equal(s.pier[1].alert, 'flock')
  step(s, run, s.pier[1].depart + 0.06)
  assert.deepEqual(s.pier.slice(2).map((v) => v.alert), [undefined, undefined, undefined])
})

test('weather locks before unfolding. Dusk waits for landing and a long rest reseeds at dawn', () => {
  const s = clock(), run = createPierGulls()
  step(s, run, 0)
  const { depart } = s.pier[0]
  step(s, run, depart - 0.5)
  const before = JSON.parse(JSON.stringify(s))
  s.weather = { hour: 21, rain: 1 }
  step(s, run, depart + 6)
  assert.deepEqual(sample(s, 0), sample(before, 0, motionTime(s)))
  step(s, run, depart + 36)
  assert.ok(s.pier.every((p) => p.depart === undefined))
  assert.ok(posts.every((_, i) => sample(s, i).fold === 1))
  s.weather.hour = 6
  step(s, run, 850)
  assert.ok(s.pier.every((p) => p.depart > 850))
  step(s, run, 990, true)
  assert.ok(s.pier.every((p) => p.depart > 950 && p.wet))
})

test('both circuits stay seaward and clear the moored skiff, through folded and extended poses', () => {
  for (const wet of [true, false]) for (const [i, p] of posts.entries()) {
    const s = clock()
    s.pier = posts.map(() => ({ depart: 1.5, wet }))
    const phases = new Set()
    let last = sample(s, i)
    for (let frame = 0; frame < 60 * 26; frame++) {
      const bird = sample(s, i, frame / 60)
      const dx = bird.x - last.x, dz = bird.z - last.z
      assert.ok(Math.hypot(dx, dz, bird.y - last.y) < 0.13)
      const turn = bird.heading - last.heading
      assert.ok(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) < 0.13)
      assert.ok(bird.y >= groundHeight(bird))
      assert.ok(Math.abs(bird.x - harborDock.x) >= Math.abs(p.x - harborDock.x) - 1e-6)
      if (Math.hypot(bird.x - skiffStart.x, bird.z - skiffStart.z) < 1.76) assert.ok(bird.y > 1.3)
      if (bird.grounded) assert.deepEqual([bird.x, bird.y, bird.z], [p.x, p.y, p.z])
      else if (!last.grounded) assert.ok((Math.sin(bird.heading) * dx + Math.cos(bird.heading) * dz) / Math.hypot(dx, dz) > 0.98)
      phases.add(bird.phase)
      last = bird
    }
    assert.equal(phases.size, 7)
  }
})

test('one-sky previews can jump backwards from a landing to the outdoor flock', () => {
  const s = clock()
  step(s, createPierGulls(), 0)
  assert.deepEqual(quietPier(0, s.weather), s.pier)
  const arrivals = quietPier(88, s.weather)
  for (const [i, p] of posts.entries()) {
    const bird = (time) => pierGull(time, i, p, s.weather, undefined, quietPier(time, s.weather)[i])
    const a = bird(3599.99), b = bird(3600)
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.1)
  }
  assert.notDeepEqual(quietPier(17, s.weather), arrivals)
  assert.deepEqual(quietPier(88, s.weather), arrivals)
  assert.ok(quietPier(88, { hour: 22, rain: 0 }).every((p) => p.depart === undefined))
})

test('a three-tick sprint can flush a gull but teleporting to the same point does not', () => {
  for (const speed of [0, 8, 12.4, 490]) {
    const s = clock(), run = createPierGulls()
    const player = person(0, -44.6, -31.4 + speed / 10)
    s.players = [player]
    step(s, run, 0)
    for (let tick = 0; tick < 3; tick++) player.z -= speed / 30
    step(s, run, 0.1)
    assert.equal(s.pier[0].alert, speed === 0 || speed === 490 ? undefined : 'visitor')
  }
})
