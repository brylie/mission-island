import assert from 'node:assert/strict'
import test from 'node:test'
import { neighborhood } from '../server/neighborhood.ts'
import { plantRows } from '../src/assets/floor-community.ts'
import { groundLayer } from '../src/assets/geometry/ground-layer.ts'
import { waterAt } from '../src/lantern-water.ts'
import { seededRandom } from '../src/seeded-random.ts'
import { canopyFlight, canopyRuns } from '../src/simulation/canopy-flight.ts'
import { coastBounds, groundHeight } from '../src/terrain.ts'
import { crewWalkSpeed, distance } from '../src/world.ts'
import { listeningSites } from '../src/woodland-sites.ts'

test('daylight walkers between the cottages, pasture and Hollow disturb real tree birds even in rain', () => {
  for (const rain of [0, 0.9]) {
    const next = neighborhood()
    const p = { connected: true, id: 0, x: 35, z: 17 }
    const world = { players: [p, { ...p, id: 1 }], weather: { hour: 10, rain, wind: 0 }, islandTime: 200 }
    const activities = new Set(), near = new Set()
    const dt = 0.1
    for (const target of [{ x: 12, z: 5 }, { x: -27, z: 22 }, { x: -55, z: 81 }]) {
      const d = distance(p, target)
      const dx = (target.x - p.x) / d, dz = (target.z - p.z) / d
      for (let n = 0; n < d; n += crewWalkSpeed * dt) {
        p.x += dx * crewWalkSpeed * dt
        p.z += dz * crewWalkSpeed * dt
        world.islandTime += dt
        const frame = next(world, dt)?.animals ?? []
        assert.equal(new Set(frame.map((a) => a.id)).size, frame.length)
        for (const bird of frame) {
          if (!bird.id.startsWith('canopy-') || distance(p, bird) > 25) continue
          assert.ok(bird.y > groundHeight(bird))
          near.add(bird.id)
          activities.add(bird.activity)
        }
      }
    }
    assert.ok(near.size >= 2)
    assert.ok(activities.has('flying'))
    assert.equal(activities.has('sheltering'), rain > 0)
  }
})

test('ordinary dry land samples have varied floor cover and dispersed opportunities beyond the glades', () => {
  const rand = seededRandom(410), b = coastBounds(), sites = listeningSites()
  const flight = canopyFlight(sites)
  const runs = canopyRuns(sites)
  assert.ok(runs.length > 100 && runs.length < 300)
  let land = 0, floor = 0, within = 0, close = 0
  while (land < 96) {
    const p = { x: b.west + rand() * (b.east - b.west), z: b.south + rand() * (b.north - b.south), noise: 0 }
    if (groundHeight(p) <= waterAt(p)) continue
    land++
    let stems = 0, birds
    const tile = (a) => Math.floor(a / groundLayer.span)
    Array.from(plantRows(tile(p.x), tile(p.z), () => stems++))
    if (stems) floor++
    for (let t = 0; t < 70; t++) birds = flight(0.1, [p], { hour: 10, rain: 0.86 }, false)
    if (birds.some((a) => distance(a, p) < 46)) within++
    if (birds.some((a) => distance(a, p) < 25)) close++
  }
  assert.ok(floor > 70 && within > 50 && close > 20 && close < 85, JSON.stringify({ floor, within, close }))
})
