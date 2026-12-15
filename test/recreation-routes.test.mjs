import test from 'node:test'
import assert from 'node:assert/strict'
import { roadFormation } from '../src/roads.ts'
import { greenRoad, distanceToRoads, distanceToRoute, walkways, footpaths } from '../src/routes.ts'
import { bench, backstops, pitches } from '../src/playgrounds.ts'
import { grounds } from '../src/assets/geometry/recreation.ts'
import { roadSurface } from '../src/assets/geometry/route-profiles.ts'
import { groundHeight, waterDepth } from '../src/terrain.ts'
import { player, setup, tokens } from './support/game-harness.mjs'
import { greenTrees } from '../src/assets/geometry/seabrook-gardens.ts'
import { coastalCanopy } from '../src/green-planting.ts'
import { distance } from '../src/world.ts'
import { beachUmbrellas } from '../src/worlds/starter/sites.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'

test('both whole courts, backstops, seating and run-ups clear the loop and the walks', () => {
  const trees = coastalCanopy()
  for (const [x, z] of greenTrees) assert.ok(roadFormation({ x, z }) > 0.3)
  for (const b of [grounds.hoops, grounds.bowls, bench, ...backstops, grounds.shoes, grounds.beach]) {
    const halfW = b.w / 2 + 0.1, halfD = b.d / 2 + 0.1
    let formation = Infinity, clearance = Infinity, path = Infinity, slope = 0
    for (let i = 0; i <= 80; i++) {
      for (let j = 0; j <= 80; j++) {
        const p = { x: b.x + halfW * (i / 40 - 1), z: b.z + halfD * (j / 40 - 1) }
        formation = Math.min(formation, roadFormation(p))
        clearance = Math.min(clearance, distanceToRoads(p) - (roadSurface.width + roadSurface.shoulderWidth) / 2)
        const paths = [...walkways, ...footpaths]
        // The school shortcut is intended to touch the south baseline.
        for (const q of paths) {
          const radius = b === grounds.hoops && q.name === 'Schoolyard short cut' ? 0 : q.width / 2
          path = Math.min(path, distanceToRoute(p, q.points) - radius)
        }
        slope = Math.max(slope, Math.abs(groundHeight(p) - groundHeight(b)))
        assert.equal(waterDepth(p), 0)
      }
    }
    const distanceToEdge = (p) => Math.hypot(Math.max(0, Math.abs(b.x - p.x) - halfW), Math.max(0, Math.abs(b.z - p.z) - halfD))
    assert.ok(trees.every((p) => distanceToEdge(p) > 0.65))
    assert.ok(beachUmbrellas.every((p) => distanceToEdge(p) > p.geometry.canopy.baseDiameter / 2))
    assert.ok(clearance > (b === grounds.bowls ? 0.25 : 3.6))
    assert.ok(formation > 0.1, JSON.stringify({ b, formation }))
    assert.ok(path > 0)
    if (b !== grounds.beach && b !== grounds.shoes) assert.equal(slope, 0)
  }
  for (const name of ['Schoolyard short cut', 'Crossing to the court']) {
    const route = footpaths.find((q) => q.name === name)
    for (let i = 1; i < route.points.length; i++) {
      const first = route.points[i - 1], last = route.points[i]
      for (let step = 0; step <= 20; step++) {
        const p = { x: first.x + (last.x - first.x) * step / 20, z: first.z + (last.z - first.z) * step / 20 }
        assert.ok(canOccupyGround(p, 0.38, groundHeight(p)), name)
      }
    }
  }
  for (const place of Object.values(pitches)) assert.ok(canOccupyGround(place, 0.38, groundHeight(place)))
  // The poles stand at the edge, with space to run underneath the net.
  const b = grounds.beach
  for (let x = b.x - b.w / 2; x < b.x + b.w / 2; x += 0.23) {
    for (let z = b.z - b.d / 2 + 0.5; z < b.z + b.d / 2 - 0.5; z += 0.21) {
      assert.ok(canOccupyGround({ x, z }, 0.34, groundHeight({ x, z })))
    }
  }
})

for (const vehicle of [undefined, 'pickup', 'tractor']) {
  test('drive ' + (vehicle ?? 'flatbed') + ' past the courts around both curves', (t) => {
    const start = { x: 54, z: 34, heading: -Math.PI / 2 }
    const h = setup(t, {
      players: [player(0, start, { seat: 'driver', vehicle })],
      arrange(save) {
        if (vehicle) save.world.vehicles = { ...save.world.vehicles, [vehicle]: start }
        else save.world.truck = start
      },
    })
    const driver = h.join(tokens[0])
    const pose = () => vehicle ? driver.state.vehicles[vehicle] : driver.state.truck
    let i = 1, ticks = 0
    while (ticks < 1200) {
      const p = pose()
      if (p.z > 55 && p.x >= 60) break
      while (i < greenRoad.length - 1 && distance(p, greenRoad[i]) < 3.6) i++
      const next = greenRoad[i]
      const angle = Math.atan2(next.x - p.x, next.z - p.z) - p.heading
      const steer = Math.max(-1, Math.min(1, Math.atan2(Math.sin(angle), Math.cos(angle)) * 2.2))
      h.hold(driver, 3, { x: steer, z: p.speed > 4 ? 0 : 1 })
      ticks += 3
      assert.ok(distanceToRoads(pose()) < 1.4)
    }
    assert.ok(ticks < 1200)
  })
}

test('the playing surface and the footsteps agree, including both halves of the volleyball sand', async () => {
  const { coastalSurface } = await import('../src/terrain.ts')
  const { groundSurface } = await import('../src/audio/surface.ts')
  for (const [site, expected] of [['hoops', 'pavement'], ['bowls', 'gravel'], ['shoes', 'fallback'], ['beach', 'sand']]) {
    const b = grounds[site]
    for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) {
      const at = { x: b.x + b.w * (i / 16 - 0.5) * 0.99, z: b.z + b.d * (j / 16 - 0.5) * 0.99 }
      assert.equal(groundSurface(at), expected)
      if (site === 'beach') assert.equal(coastalSurface(at).sand, 1)
    }
  }
})
