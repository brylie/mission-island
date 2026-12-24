import assert from 'node:assert/strict'
import test from 'node:test'
import { farm, farmPlots, market } from '../src/farm.ts'
import { deliveryLights, deliveryWaypoints } from '../src/delivery-wayfinding.ts'
import { produceCounter } from '../src/worlds/starter/farm-order-sites.ts'
import { farmTrail, farmVia, firstFarmLight, toFarm } from '../src/farm-route.ts'
import { penFronts } from '../src/farm-solids.ts'
import { samplePolyline } from '../src/road-shape.ts'
import { routeUntil } from '../src/wayfinding.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { crewHomes, distance, spawns, town } from '../src/world.ts'
import { farmyard as yard, farmSigns } from '../src/worlds/starter/layout/sites.ts'

const shift = (p, x = 0, z = 0) => ({ x: p.x + x, z: p.z + z })
const stall = shift(yard.stall, 0, -1.34)
const table = shift(yard.table, 0, 1.26)
const kitchen = shift(yard.kitchen, 0, -1.38)
const bench = shift(yard.bench, 0, 1.33)
const rail = shift(penFronts[0], -0.84)
const front = shift(market, 0, 1.35)

// Follow the moving compass without sidestepping walls. The last few
// metres are within sight of the station where the action prompt takes over.
function follow(start, destination, stand = destination, reach = 0.4, parked = false) {
  const p = { ...start }
  const route = new Set()
  const trip = JSON.stringify([start, destination])
  for (let i = 0; i < 1600 && distance(p, stand) > reach; i++) {
    const next = farmVia(p, destination, parked)
    if (next) route.add(next.line)
    const target = next?.target ?? stand
    const scale = 0.22 / distance(p, target)
    p.x += scale * (target.x - p.x)
    p.z += scale * (target.z - p.z)
    assert.ok(canOccupyGround(p, 0.37, -0.1), trip + ' hit an obstacle at ' + JSON.stringify(p))
  }
  assert.ok(distance(p, stand) <= reach, trip + ' stopped at ' + JSON.stringify(p))
  if (reach > 1) assert.equal(farmVia(p, destination, parked), undefined, 'show the action on arrival')
  return [...route].join(' ')
}

test('the farm is beyond town down the forest road with marked turns and a clear strip', () => {
  assert.ok(distance(farm, town) > 120)
  assert.ok(samplePolyline(toFarm).at(-1).along > 200)
  assert.ok(farmSigns.every((sign) => toFarm.some((p) => distance(p, sign) < 6)))
  const out = follow(table, yard.compost, shift(yard.compost, 1.31))
  assert.match(out, /Highwood fire road.*Island Farm lane/)
  for (const { chest } of crewHomes) {
    const porch = shift(chest, 0, -1)
    assert.match(follow(porch, farm), /Juniper trail.*Highwood fire road.*Island Farm lane/)
    follow(bench, chest, porch)
  }
})

test('a late joiner can go between either cottage porch and every market stop without a detour through the farm', () => {
  for (const [id, { chest }] of crewHomes.entries()) {
    const home = spawns[id]
    for (const destination of [market, yard.stall, yard.kitchen, yard.table]) {
      for (const start of [home, shift(chest, 0, -1)]) {
        const path = follow(start, destination, destination, 1.94)
        assert.match(path, /Harbor Depot road/)
        assert.doesNotMatch(path, /Island Farm lane/)
      }
    }
    for (const start of [stall, kitchen, table, front, bench, ...farmPlots]) follow(start, home)
  }
})

test('a partner can find a parked basket on either road from both stalls, both cottages or behind the bench', () => {
  const fireRoad = { x: -18.2, z: 28.04 }
  const lane = { x: -85.8, z: 81.7 }
  const freightTurn = { x: -37.24, z: 108.78 }
  for (const basket of [fireRoad, lane, freightTurn]) {
    for (const start of [stall, kitchen, bench, ...spawns]) {
      const path = follow(start, basket, basket, 1.43, true)
      assert.match(path, /To the basket/)
      assert.doesNotMatch(path, /To the farm|To Seabrook/)
    }
  }
})

test('farm freight turns early enough for a loaded flatbed to clear the High Street sign', () => {
  const lights = deliveryWaypoints['farm-supplies']
  const post = farmSigns.find((sign) => sign.x > 0)
  assert.ok(lights.every((p) => distance(p, post) > 8))
  for (let i = 1; i < lights.length - 1; i++) {
    const a = lights[i - 1], b = lights[i], c = lights[i + 1]
    const dot = (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z)
    assert.ok(dot > 0, 'a light should not ask for a turn over 90 degrees at ' + JSON.stringify(b))
  }
})

test('coincident survey points do not lose the projection at the road junction', () => {
  const start = { x: 0, z: 0 }, end = { x: 4, z: 0 }
  assert.deepEqual(routeUntil([start, end, end], { x: 2, z: 4 }), [start, { x: 2, z: 0 }])
})

test('following the pin itself enters the market aisle and hands off to the right counter', () => {
  assert.equal(farmVia({ x: 35.05, z: -2.41 }, yard.stall), undefined)
  for (const start of [front, { x: 33.45, z: -2.61 }, shift(yard.bench, 0.81, -1.12)]) {
    for (const destination of [yard.stall, yard.kitchen, yard.table]) follow(start, destination, destination, 1.9)
  }
  follow(stall, yard.kitchen, yard.kitchen, 1.9)
  follow(kitchen, yard.table, yard.table, 1.9)
  for (const x of [-1.17, 0, 1.17]) {
    const farSide = shift(yard.table, x, -1.32)
    for (const counter of [yard.stall, yard.kitchen]) follow(farSide, counter, counter, 1.9)
    follow(farSide, market, front)
    assert.match(follow(farSide, yard.compost, shift(yard.compost, 1.31)), /Round the long table/)
  }
})

test('the pin clears the pump for all six beds and uses the correct face of the market', () => {
  for (const start of [front, stall, table, kitchen]) {
    for (const place of penFronts) assert.match(follow(start, place, place, 1.5), /Highwood fire road.*Island Farm lane/)
  }
  for (const bed of farmPlots) {
    follow(stall, bed)
    follow(bed, yard.stall, stall)
    follow(bed, penFronts[0], rail)
    follow(rail, bed)
  }
  for (const side of [-1.23, 1.23]) follow(shift(yard.pump, side), yard.stall, stall)
  follow(bench, market, front)
  follow(bench, yard.table, table)
  follow(bench, yard.kitchen, kitchen)
  follow(bench, yard.stall, stall)
  follow(shift(yard.bench, 0, -1.34), yard.stall, stall)
  follow(front, yard.bench, shift(yard.bench, 0, -1.34))
  follow(front, yard.stall, stall)
  follow(kitchen, market, front)
  follow(stall, yard.kitchen, kitchen)
})

test('the pin reaches each bed, rail, pump, bin and bench from every other work area', () => {
  const way = (target, x, z, reach) => ({ target, start: shift(target, x, z), reach })
  const stops = [
    ...farmPlots.map((bed) => way(bed, 0, 0, 0.8)),
    ...penFronts.map((rail) => way(rail, -0.8, 0, 1.5)),
    ...[-1.25, 1.25].map((side) => way(yard.pump, side, 0, 1.58)),
    ...[-1.34, 1.34].map((side) => way(yard.compost, side, 0, 1.81)),
    way(yard.bench, 0, -1.18, 2),
    way(yard.bench, 0, 1.34, 2),
    way(yard.stand, -1.4, 0, 1.5),
  ]
  for (const from of stops) for (const { target, reach } of stops) {
    if (from.target !== target) follow(from.start, target, target, reach)
  }
})

test('only the carrier sees the next gold lights and the map turns at the right counter in both directions', () => {
  const state = { farmWork: { progress: { load: 0 } }, basket: { carrier: 0, goods: { peas: 1 } } }
  const route = farmTrail(state, 0)
  assert.equal(farmTrail(state, 1), undefined)
  assert.equal(farmTrail(state, 0), route, 'the view can reuse its points')
  const lights = deliveryLights(route)
  assert.ok(lights.length > 40)
  assert.ok(distance(lights.at(-1), stall) < 3)
  assert.ok(lights.some((p) => p.x < -80 && p.z > 65))
  assert.ok(lights.every((p) => Number.isFinite(p.y)))
  for (const [i, point] of lights.entries()) assert.equal(firstFarmLight(lights, point), i + 1)
  assert.equal(firstFarmLight(lights, bench), 0)
  state.basket = { parked: bench, goods: { peas: 1 } }
  assert.equal(farmTrail(state, 0), undefined)
  state.basket = { carrier: 1, peelings: 1 }
  const back = farmTrail(state, 1)
  assert.ok(distance(back[0], table) < 2)
  assert.ok(distance(back.at(-1), yard.compost) < 1.83)
  const returning = deliveryLights(back)
  assert.equal(firstFarmLight(returning, { x: -38.75, z: 115.42 }), returning.length)
  assert.equal(farmTrail(state, 0), undefined)
  state.farmWork.barrow = { handler: 0 }
  assert.equal(farmTrail(state, 0), undefined)
  state.farmWork.progress.load++
  assert.deepEqual(farmTrail(state, 0).at(-1), produceCounter)
  assert.equal(farmTrail(state, 1), back)
})
