import test from 'node:test'
import assert from 'node:assert/strict'
import { closeLoop, closeRoad, distanceToRoute, harborRoad, juniperTrail, roads } from '../src/routes.ts'
import { closeRoadLayout } from '../src/worlds/starter/layout/routes.ts'
import { roadKinds } from '../src/assets/geometry/road-kinds.ts'
import { fenceZ, gateway, wrenGarden } from '../src/gate-layout.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { distance, mendingBench, offset } from '../src/world.ts'
import { roadFormation } from '../src/roads.ts'
import { groundHeight, waterDepth } from '../src/terrain.ts'
import { wrenSchedule, teaDrive } from '../src/worlds/starter/residents/wren-route.ts'
import { contains, intersection, properties, survey } from '../src/workbench/property-survey.ts'
import { yard } from '../src/assets/geometry/yard.ts'
import { grounds } from '../src/assets/geometry/recreation.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const lots = properties.filter(({ site }) => site.id.startsWith('close-') || site.id === 'wren')
const homes = ['amber', 'blue'].map((id) => properties.find((p) => p.site.id === id))
const kerb = roadKinds.paved.width / 2 + roadKinds.paved.shoulderWidth
const walk = (legs) => legs.map(({ point }) => point)
const length = (points) => points.reduce((sum, p, i) => i ? sum + distance(points[i - 1], p) : 0, 0)

// Every half metre along a walk, except the stretch through the house.
function* outdoors(legs) {
  for (let i = 1; i < legs.length; i++) {
    if (legs[i].indoors) continue
    const [a, b] = [legs[i - 1].point, legs[i].point]
    const steps = Math.ceil(distance(a, b) * 2)
    for (let j = 0; j <= steps; j++) yield { x: a.x + (b.x - a.x) * j / steps, z: a.z + (b.z - a.z) * j / steps }
  }
}

test('the close joins Harbor Road and its loop, and the loop leaves the volleyball court alone', () => {
  assert.ok(roads.includes(closeRoad) && roads.includes(closeLoop))
  assert.ok(distanceToRoute(closeRoad[0], harborRoad) < 0.01)
  assert.ok(distanceToRoute(closeRoad.at(-1), closeLoop) < 0.05)
  assert.ok(distance(closeLoop[0], closeLoop.at(-1)) < 1e-9)
  const { x, z, w, d } = grounds.beach
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    assert.ok(distanceToRoute({ x: x + sx * w / 2, z: z + sz * d / 2 }, closeLoop) > kerb + 2)
  }
  for (const p of [...closeRoad, ...closeLoop]) assert.equal(waterDepth(p), 0)
})

test('five homes on the close have flat dry lots clear of each other, the road and other plans', () => {
  assert.equal(lots.length, 5)
  for (const lot of lots) {
    const result = survey(lot.site, lot)
    assert.deepEqual(result.neighbours, [], lot.site.name)
    assert.ok(Object.values(grounds).every((court) => !intersection(lot, court)), lot.site.name)
    assert.ok(result.usable > lot.w * lot.d * 0.65, `${lot.site.name}: ${result.usable} m² open`)
    for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) {
      const p = { x: lot.x + lot.w * (i / 10 - 0.5), z: lot.z + lot.d * (j / 10 - 0.5) }
      for (const road of roads) assert.ok(distanceToRoute(p, road) > kerb, `${lot.site.name} ${JSON.stringify(p)}`)
      assert.equal(waterDepth(p), 0)
    }
  }
})

test('Amber and Blue get equal lots with room to build, either side of the trail and off the shared lawn', () => {
  const [amber, blue] = homes
  assert.equal(amber.w * amber.d, blue.w * blue.d)
  assert.equal(intersection(amber, blue), 0)
  for (const lot of homes) {
    const { patch, usable } = survey(lot.site, lot)
    assert.ok(usable > 130, `${lot.site.name}: ${usable} m² open`)
    assert.ok(Math.min(patch.w, patch.d) > 8.4, `${lot.site.name}: a walk-in room fits beside the cottage`)
    assert.ok(lot.z + lot.d / 2 < yard.south)
    assert.ok(juniperTrail.points.every((p) => !contains(lot, p)))
  }
})

test('mending the gate opens a shorter way to the bench, and neither way crosses a road', () => {
  const state = (stage) => ({ gateRepair: { stage, mendedAt: 0 }, islandTime: 5000, dayMinutes: 60 })
  const long = wrenSchedule.route(state('sagging')), short = wrenSchedule.route(state('mended'))
  assert.ok(length(walk(short)) < length(walk(long)) - 6)
  assert.ok(short.some(({ point }) => point === gateway) && !long.some(({ point }) => point === gateway))
  assert.ok(long.at(-1).point.z === mendingBench.z)
  for (const legs of [long, short]) for (const p of outdoors(legs)) {
    assert.ok(roads.every((road) => distanceToRoute(p, road) > roadKinds.paved.width / 2), JSON.stringify(p))
  }
  for (const p of outdoors(long)) assert.ok(canOccupyGround(p, 0.3, groundHeight(p)), JSON.stringify(p))
})

test('the evening walk to the shared lawn crosses Harbor Road once and stays off both players’ lots', () => {
  let crossings = 0, onRoad = false
  for (const p of outdoors(teaDrive)) {
    assert.ok(canOccupyGround(p, 0.3, groundHeight(p)), JSON.stringify(p))
    assert.ok(homes.every((lot) => !contains(lot, p)))
    const now = distanceToRoute(p, harborRoad) < roadKinds.paved.width / 2
    if (now && !onRoad) crossings++
    onRoad = now
  }
  assert.equal(crossings, 1)
})

test('an older save moves the crew and their things out of the new fenced garden, once', (t) => {
  const h = setup(t, { players: [player(0)] })
  h.advance()
  const old = h.game.snapshotForSave()
  delete old.sandpiperClose
  Object.assign(old.world.truck, { x: wrenGarden.x, z: fenceZ + 1 })
  Object.assign(old.crew[0].player, { x: wrenGarden.x + 1, z: fenceZ + 1.5 })
  Object.assign(old.world.vehicles.pickup, { x: wrenGarden.x - 1, z: wrenGarden.z })
  const loose = old.world.items.filter((item) => item.holder === null && !item.delivered && !item.stowed && !item.onBed).slice(0, 3)
  for (const [i, item] of loose.entries()) Object.assign(item, { x: wrenGarden.x + i - 1, z: wrenGarden.z + 1 })
  old.world.greenLife.garden = { ...old.world.greenLife.garden, visit: { start: old.world.islandTime, seat: 3, way: 0, colour: 0 } }
  const moved = prepareJuniperSave(old)
  const ids = loose.map((item) => old.world.items.indexOf(item))
  assert.equal(ids.length, 3)
  for (const p of [moved.world.truck, moved.world.vehicles.pickup, moved.crew[0].player, ...ids.map((id) => moved.world.items[id])]) {
    assert.ok(!contains(wrenGarden, p), JSON.stringify(p))
  }
  assert.equal(moved.world.greenLife.garden.visit, undefined)
  assert.equal(moved.sandpiperClose, true)
  assert.equal(prepareJuniperSave(moved), moved)
})

test('the loop is paved right round, with no gap where its last point meets its first', () => {
  const seam = closeLoop[0]
  const centre = { x: seam.x, z: seam.z + closeRoadLayout.loop.radius }
  for (const radius of [0, 1, 2, 4, 5, 6, 7.3]) {
    for (const angle of [-0.1, -0.02, 0, 0.02, 0.1]) {
      const p = { x: centre.x + Math.sin(angle) * radius, z: centre.z - Math.cos(angle) * radius }
      assert.ok(roadFormation(p) < 0, `${radius} m out at ${angle}`)
    }
  }
})

test('a flatbed stuck on an open lot is put back on the close', (t) => {
  const { x, z } = lots.find((p) => p.site.id === 'close-circle')
  const h = setup(t, {
    players: [player(0, offset({ x, z, heading: 0 }, -2.2, -1.5))],
    arrange(save) {
      save.world.truck = { x, z, heading: 0 }
    },
  })
  const driver = h.join(tokens[0])
  driver.request('seat')
  h.advance()
  assert.equal(driver.player.seat, 'driver')
  driver.request('recover-vehicle', { vehicle: 'flatbed' })
  h.advance(60)
  const { truck } = driver.state
  assert.ok(Math.min(distanceToRoute(truck, closeLoop), distanceToRoute(truck, closeRoad)) < 1, JSON.stringify(truck))
})
