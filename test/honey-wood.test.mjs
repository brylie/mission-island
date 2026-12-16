import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { barkSeat } from '../src/assets/bark-seat.ts'
import { honeyWood } from '../src/assets/geometry/honey-wood.ts'
import { shrubGrowth } from '../src/assets/geometry/shrub-species.ts'
import { generateTreeGeometry } from '../src/assets/trees/tree-geometry.ts'
import { standingPlants } from '../src/highwood-standing.ts'
import { plantMatrix } from '../src/plant-matrix.ts'
import { colonies, flush, woodVisits } from '../src/simulation/honey-wood.ts'
import { calendarRate, hoursFromShower, weatherAt } from '../src/weather.ts'
import { plantTemplateOptions } from '../src/worlds/starter/highwood-planting.ts'

const sites = [...colonies().values()]
const site = sites.find((s) => s.beetle)
const away = { x: site.x + 4, z: site.z }

test('a first dry morning, delayed flush and gradual loss even before consecutive showers', () => {
  assert.equal(hoursFromShower(60), Infinity)
  assert.ok(weatherAt(130).rain > 0)
  assert.equal(weatherAt(205).rain, 0)
  assert.ok(sites.length > 1 && sites.length < standingPlants().filter((p) => p.species === 'deadfall-log').length)
  for (const log of sites) {
    const growth = (time) => flush(log, hoursFromShower(time))
    assert.equal(growth(60), 0)
    assert.equal(growth(90), 0)
    assert.ok(growth(130) < growth(205))
    assert.ok(growth(205) > growth(565))
    assert.equal(growth(599.999), 0)
    assert.equal(growth(600.001), 0)
    assert.ok(growth(710) > 0)
    assert.equal(growth(1300), 0)
    assert.equal(growth(205), growth(205 / calendarRate(60) * calendarRate(60)))
  }
})

test('one shared beetle yields to either walker, resumes and unloads without losing growth', () => {
  const visit = woodVisits()
  function wait(players, observing = false) {
    let frame
    for (let i = 0; i < 60; i++) frame = visit(players, 205, weatherAt(205), 0.1, observing)
    assert.ok(frame.length <= honeyWood.perWalker * players.length)
    assert.equal(new Set(frame.map((s) => s.seed)).size, frame.length)
    return frame.find((s) => s.seed === site.seed)
  }
  const first = wait([away])
  assert.equal(first.out, 1)
  assert.ok(wait([away]).travel > first.travel)
  assert.equal(wait([away, site]).out, 0)
  assert.equal(wait([away]).out, 1)
  assert.equal(wait([site, away]).out, 0)
  assert.equal(wait([site], true).out, 1)
  assert.equal(wait([{ x: site.x + 100, z: site.z }]), undefined)
  assert.deepEqual(wait([away]), first)
  assert.deepEqual(visit([away], 60, weatherAt(60), 0.1, false), [])
})

test('top anchors coincide with the drawn bark on tilted and bowed wood', () => {
  const { logRings, logSides } = shrubGrowth
  for (const { plant } of sites.filter((_, i) => i % 12 === 0)) {
    const seat = barkSeat(plant)
    const { bark } = generateTreeGeometry(plantTemplateOptions(plant, 'near'))
    const corner = Vector3.FromArray(bark.positions, (3 * logSides + logSides / 4) * 18)
    const point = Vector3.TransformCoordinates(corner, plantMatrix(plant))
    assert.ok(Vector3.Distance(point, seat(3 / logRings, 0)) < 1e-5)
    assert.ok(Vector3.Distance(seat(3 / logRings - 1e-6, 0.5), seat(3 / logRings, 0.5)) < 0.001)
  }
})
