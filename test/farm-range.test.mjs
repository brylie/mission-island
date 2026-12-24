import assert from 'node:assert/strict'
import test from 'node:test'
import { followStockStride } from '../src/animals/farm-stance.ts'
import { stableMotion } from '../src/assets/recipes/farm-motion.ts'
import { firstFarmstead } from '../src/farmstead.ts'
import { atRail, feedingPlaces, stepRange, stockStep, validRange } from '../src/simulation/farm-range.ts'
import { groundHeight, waterDepth } from '../src/terrain.ts'
import { farmyard, stockField, stockPaths } from '../src/worlds/starter/layout/sites.ts'
import { grazingFence } from '../src/assets/geometry/farmstead.ts'
import { distance } from '../src/world.ts'

const dry = { hour: 12, rain: 0 }
const wet = { ...dry, rain: 0.9 }
const night = { ...dry, hour: 21 }
const guest = [farmyard.pump]

function run(farm, seconds, weather, players = guest) {
  for (let tick = 0; tick < seconds / stockStep; tick++) stepRange(farm, weather, players)
}

test('the free-range group grazes outside, can be called separately and always has a dry way back to shelter', () => {
  const farm = firstFarmstead()
  const seen = farm.range.map(() => new Set())
  for (let tick = 0; tick < 1800; tick++) {
    stepRange(farm, dry, [])
    for (const [i, body] of farm.range.entries()) {
      assert.ok(body.x > stockField.west && body.x < stockField.east)
      assert.ok(body.z > stockField.south && body.z < stockField.north)
      if (body.pause) seen[i].add(body.goal)
      assert.equal(groundHeight(body), 0)
      assert.equal(waterDepth(body), 0)
    }
  }
  for (const [i, places] of seen.entries()) assert.equal(places.size, stockPaths.routes[i].spots.length)
  farm.herd[0].called = true
  farm.herd[0].watered = true
  run(farm, 25, dry)
  assert.ok(atRail(farm, 0))
  assert.ok(!atRail(farm, 1) && !atRail(farm, 2))
  run(farm, 25, dry, [])
  assert.ok(!atRail(farm, 0))
  assert.deepEqual(farm.herd[0], { step: 'prepare', watered: true })
  for (const weather of [wet, night]) {
    run(farm, 25, weather, [])
    assert.ok(farm.herd.every((_, i) => atRail(farm, i)))
    for (const [i, body] of farm.range.entries()) assert.ok(distance(body, feedingPlaces[i]) < 0.03)
    run(farm, 14, dry)
    assert.ok(farm.range.every(({ x }) => x > stockField.west))
  }
})

test('interrupted walks stay separated and saveable, including the two hens approaching one bay', () => {
  const farm = firstFarmstead()
  for (let tick = 0; tick < 12000; tick++) {
    const weather = tick % 2201 > 1800 ? night : tick % 1800 > 1500 ? wet : dry
    if (tick % 673 === 389) for (const pen of farm.herd) pen.called = true
    if (tick % 673 === 626) for (const pen of farm.herd) delete pen.called
    const before = farm.range.map((a) => ({ ...a }))
    stepRange(farm, weather, guest)
    assert.ok(validRange(farm.range), 'disk migration can restore every tick')
    if (tick % 673 === 625) assert.ok(farm.herd.every((_, i) => atRail(farm, i)))
    for (const [i, body] of farm.range.entries()) {
      assert.ok(distance(body, before[i]) <= stockPaths.routes[i].call * stockStep + 0.001)
      assert.ok(grazingFence.shade.every((tree) => distance(body, tree) > 1.15))
      for (let j = 0; j < i; j++) {
        const clearance = j === 2 ? 0.61 : 1.3
        assert.ok(distance(body, farm.range[j]) > clearance, 'overlap at step ' + tick + ' between ' + i + ' and ' + j)
      }
    }
  }
})

test('a visitor interrupts grazing without forcing an instant move, and a call follows the same steps after a save', () => {
  const a = firstFarmstead(), b = firstFarmstead()
  stepRange(a, dry, [a.range[1]])
  stepRange(b, dry, guest)
  assert.ok(a.range[1].pause < b.range[1].pause)
  a.herd[1].called = true
  run(a, 2, dry)
  const c = JSON.parse(JSON.stringify(a))
  run(a, 5, dry)
  run(c, 5, dry)
  assert.deepEqual(a, c)
  for (const corrupt of [{ x: stockField.east + 1 }, { pause: -1 }, { goal: 0.1 }, { stride: Infinity }, { speed: 9 }, { heading: 16 }]) {
    assert.equal(validRange([{ ...a.range[0], ...corrupt }, ...a.range.slice(1)]), false)
  }
  assert.equal(validRange([]), false)
})

test('livestock choose a different patch when a visitor stands on a stop or on its approach', () => {
  for (const [i, route] of stockPaths.routes.entries()) {
    const [[x, z], [nextX, nextZ]] = route.spots
    for (const part of [0.5, 1]) {
      const guest = { x: x + part * (nextX - x), z: z + part * (nextZ - z) }
      const farm = firstFarmstead()
      let grazed = false
      for (let tick = 0; tick < 590; tick++) {
        stepRange(farm, dry, [guest])
        const a = farm.range[i]
        assert.ok(distance(a, guest) >= route.space - 0.01, 'intrusion in the field at ' + tick + ' by ' + i)
        if (a.pause && a.goal !== 0) grazed = true
      }
      assert.ok(grazed, 'another stop is still reachable')
      run(farm, 40, wet, [guest])
      assert.ok(atRail(farm, route.pen))
    }
  }
})

test('a visitor beside the approach cannot trap a goat in a turn or a hen at a stop she already reached', () => {
  const cases = [
    { ticks: 74, visitors: [{ x: -27.1, z: 124.13 }] },
    { ticks: 556, visitors: [{ x: -26.2624, z: 117.6466 }, { x: -24.7944, z: 118.3225 }] },
  ]
  for (const { ticks, visitors } of cases) {
    const farm = firstFarmstead()
    for (let i = 0; i < ticks; i++) stepRange(farm, dry, [])
    run(farm, 30, { hour: 12, rain: 0.78 }, visitors)
    assert.ok(farm.herd.every((_, i) => atRail(farm, i)), 'all four animals made it back to shelter')
    assert.ok(validRange(farm.range))
  }
})

test('each stride follows signed travel even when a hen crosses a phase boundary between two host samples', () => {
  for (const fps of [20, 30, 60, 120]) {
    const farm = firstFarmstead()
    for (const pen of farm.herd) pen.called = true
    const tracks = stockPaths.routes.map(({ pace }, i) => {
      const read = followStockStride(pace)
      return { read, expected: 0, actual: 0, phase: read(farm.range[i], 1) }
    })
    const mix = 1 - Math.exp(-stableMotion.walk.ease / fps)
    for (let frame = 0; frame < 14 * fps; frame++) {
      if (frame % (fps * stockStep) === 0) {
        stepRange(farm, dry, guest)
        farm.range.forEach((a, i) => {
          tracks[i].expected += stockStep * a.speed / stockPaths.routes[i].pace
        })
      }
      farm.range.forEach((a, i) => {
        const track = tracks[i]
        const phase = track.read(a, mix)
        const wrapped = phase - track.phase
        const delta = wrapped - Math.round(wrapped)
        assert.ok(delta >= -0.000001, 'backwards on the approach at ' + fps + ' fps for ' + i)
        track.actual += delta
        track.phase = phase
      })
    }
    for (const { expected, actual } of tracks) assert.ok(Math.abs(expected - actual) < 0.05, JSON.stringify({ expected, actual }))
  }
})
