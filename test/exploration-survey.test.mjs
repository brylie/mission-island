import assert from 'node:assert/strict'
import test from 'node:test'
import { URL } from 'node:url'
import { waterAt } from '../src/lantern-water.ts'
import { readLandscapeView } from '../src/playtest-link.ts'
import { overlapsProp } from '../src/scenery.ts'
import { groundHeight, waterLevel, withinSkiffBoundary } from '../src/terrain.ts'
import { distance } from '../src/world.ts'
import { bearing, canDive, closestToPin, compass, direction, fieldPins, nearestPlace, pinLink, surveyRoutes } from '../src/workbench/exploration-survey.ts'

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
