import assert from 'node:assert/strict'
import test from 'node:test'
import { URL } from 'node:url'
import { forestPreview } from '../src/assets/forest-preview.ts'
import { waterAt } from '../src/lantern-water.ts'
import { landscapeDuration, landscapeWindow, readLandscapeView } from '../src/playtest-link.ts'
import { overlapsProp } from '../src/scenery.ts'
import { groundHeight, waterLevel, withinSkiffBoundary } from '../src/terrain.ts'
import { distance } from '../src/world.ts'
import { census } from '../src/wildlife-frame.ts'
import { fieldSample, previewField } from '../src/workbench/wildlife-preview.ts'
import { bearing, canDive, closestToPin, compass, direction, fieldPins, nearestPlace, pinLink, surveyAge, surveyRoutes } from '../src/workbench/exploration-survey.ts'

test('survey ranks distant, separated samples without consuming random button rolls', () => {
  const ordinary = fieldPins(), expected = fieldPins()
  const a = surveyRoutes()
  assert.deepEqual(surveyRoutes(), a)
  for (const route of [a.land, a.sea]) {
    const sea = route === a.sea
    const sample = Array.from({ length: 48 }, () => expected(sea))
    assert.deepEqual(sample, Array.from({ length: 48 }, () => ordinary(sea)))
    assert.equal(route.length, 8)
    let last = Infinity
    for (const p of route) {
      assert.ok(sample.some((s) => distance(p, s) === 0))
      assert.ok(withinSkiffBoundary(p))
      assert.equal(groundHeight(p) < waterAt(p), sea)
      if (sea) assert.ok(canDive(p) && waterAt(p) === waterLevel)
      else assert.ok(!overlapsProp(p, 0.35))
      const { metres, place } = nearestPlace(p)
      assert.ok(metres <= last && place.name)
      last = metres
      for (const q of route) if (p !== q) assert.ok(distance(p, q) >= 150)
    }
  }
})

test('one shoal counts once using the nearest fish and its actual direction', () => {
  const pin = { x: 0, z: 0 }
  const west = { x: -24, z: 0 }
  const shoal = { x: 28, z: 0, fish: [west, { x: 80, z: 0 }] }
  assert.deepEqual(closestToPin(pin, shoal), { at: west, metres: 24 })
  assert.equal(closestToPin(pin, { ...shoal, fish: [] }).metres, Infinity)
  assert.equal(closestToPin(pin, west).metres, 24)
  assert.equal(bearing(pin, west).name, 'West')
})

test('land, surface and dive inspection start at the pin, with a compass heading and no game credentials', () => {
  const { land, sea } = surveyRoutes()
  for (const p of [...land, ...sea]) {
    for (const diving of [false, true]) {
      compass.forEach((name, i) => {
        const yaw = direction(i)
        const link = new URL(pinLink('https://crew:secret@example.com/workbench.html?token=mine', p, yaw, diving, 18.5, 0.9, 107))
        assert.ok(!link.href.includes('secret') && !link.searchParams.has('token'))
        assert.equal(link.hash, '#landscape')
        const view = readLandscapeView(link.searchParams)
        assert.deepEqual([view.hour, view.rain, view.time], [18.5, 0.9, 107])
        const { target: [x, y, z], radius, alpha, beta } = view.camera
        const reach = radius * Math.sin(beta)
        const eye = { x: x + reach * Math.cos(alpha), z: z + reach * Math.sin(alpha) }
        const height = y + radius * Math.cos(beta)
        assert.ok(distance(eye, p) < 0.00001)
        assert.equal(bearing(p, { x, z }).name, name)
        assert.ok(height > groundHeight(p))
        assert.equal(height < waterAt(p), diving && canDive(p))
      })
    }
  }
})

test('field links replay the walker’s time at each pin, including the same feeding fish and canopy perches', () => {
  const see = previewField()
  const { land, sea } = surveyRoutes()
  for (const pin of [...land, ...sea]) {
    const next = fieldSample(pin, 10, 0)
    const frames = Array.from({ length: 10 }, next)
    for (const sample of [frames[8], frames[9], frames[2]]) {
      const age = surveyAge(sample.time, 10)
      const link = new URL(pinLink('https://island.test/?session=secret', pin, 0, true, sample.hour, 0, sample.time, undefined, age))
      const view = readLandscapeView(link.searchParams)
      const timeline = landscapeWindow(view.time, view.surveyAge)
      assert.ok(Math.abs(timeline.time - age) < 1e-6)
      const [x, z] = view.focus
      const pose = see({ x, z }, timeline.start, 0, timeline.time)
      const here = census(pose, pose.players)
      assert.deepEqual(here.tracks.map((p) => p.id), sample.tracks.map((p) => p.id))
      for (const [i, track] of here.tracks.entries()) {
        const original = sample.tracks[i]
        assert.ok(distance(track, original) < 0.002, track.id)
        for (const [j, fish] of (track.fish ?? []).entries()) assert.ok(distance(fish, original.fish[j]) < 0.002, track.id)
      }
      for (const animal of pose.forest?.animals ?? []) {
        assert.ok(Math.abs(sample.heights.get(animal.id) - animal.y) < 0.002)
      }
    }
  }
})

test('orbiting towards land during an empty sea visit cannot wake a second woodland', () => {
  const { land, sea } = surveyRoutes()
  const see = previewField(), show = forestPreview()
  const visit = see(sea[0], 80, 0, 0.9)
  assert.equal(visit.forest, undefined)
  const survey = { walkers: visit.players, frogs: visit.frogs, shore: [] }
  const ordinary = { camera: land[4], time: visit.islandTime, weather: visit.weather }
  assert.ok(show(ordinary)?.animals.length)
  for (const camera of [sea[0], land[4], land[0]]) {
    assert.equal(show({ ...ordinary, camera, survey }, visit.forest), undefined)
  }
  const woods = see(land[4], 80, 0, 0.9)
  assert.ok(woods.forest?.animals.length)
  assert.equal(show({ ...ordinary, camera: sea[0], survey: { walkers: woods.players, shore: [] } }, woods.forest), woods.forest)
  assert.equal(show({ ...ordinary, survey }, visit.forest), undefined)
  assert.ok(show(ordinary)?.animals.length)
})

test('replay links bound the simulation work and ordinary camera links stay independent', () => {
  const p = surveyRoutes().land[0]
  const link = new URL(pinLink('https://island.test/?survey=9', p, 0, false, 6, 0.3, 5))
  assert.equal(link.searchParams.has('survey'), false)
  assert.deepEqual(landscapeWindow(153, 0.9), { start: 152.1, time: 0.9 })
  assert.equal(surveyAge(landscapeDuration + 1, 6), undefined)
  for (const s of ['', '-1', 'Infinity', '6', '1,2', String(landscapeDuration + 1)]) {
    link.searchParams.set('survey', s)
    assert.equal(readLandscapeView(link.searchParams), undefined)
  }
  for (const y of [-100, 100]) {
    const tilted = new URL(pinLink(link.href, p, 0, false, 10, 0, 153, { ...p, y }))
    const { camera } = readLandscapeView(tilted.searchParams)
    assert.equal(camera.beta > Math.PI / 2, y > 0)
  }
})
