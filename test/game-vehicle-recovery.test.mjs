import assert from 'node:assert/strict'
import { test } from 'node:test'
import { learnerVehicles, practiceStopRadiusM } from '../src/learner-vehicles.ts'
import { waterDepth } from '../src/terrain.ts'
import { distance, offset, truckStart } from '../src/world.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const recover = (client, vehicle) => client.request('recover-vehicle', { vehicle, x: 900, z: 900 })
const feedback = (client) => client.messages.filter(({ type }) => type === 'recover-vehicle').at(-1)?.text
const rider = (slot, vehicle) => player(slot, learnerVehicles[vehicle]?.park ?? truckStart, { seat: slot ? 'passenger' : 'driver', vehicle })

test('pickup recovery brings both seats, held and stowed gear to a nearby dry road without paying a stop', (t) => {
  const h = setup(t, {
    players: [rider(0, 'pickup'), rider(1, 'pickup')],
    arrange(save) {
      const item = save.world.items.find((item) => item.stowed)
      item.stowed = false
      item.holder = 1
    },
  })
  const driver = h.join(tokens[0]), passenger = h.join(tokens[1])
  h.advance(30)
  const { vehicles: { pickup: start }, practice, practiceTours, mission, items } = driver.state
  const held = items.find((item) => item.holder === 1)
  assert.ok(held)
  recover(passenger, 'pickup')
  recover(driver, 'tractor')
  recover(driver, '__proto__')
  h.advance()
  assert.equal(feedback(driver), undefined)
  assert.ok(distance(driver.state.vehicles.pickup, start) < 0.1)
  recover(driver, 'pickup')
  h.advance()
  const parked = driver.state.vehicles.pickup
  assert.ok(distance(start, parked) > 1 && distance(start, parked) <= 14)
  h.advance(60)
  const { vehicles: { pickup }, players } = driver.state
  assert.ok(distance(parked, pickup) < 0.2)
  assert.equal(waterDepth(pickup), 0)
  assert.deepEqual(players.map((p) => p.seat), ['driver', 'passenger'])
  assert.ok(players.every((p) => p.vehicle === 'pickup' && distance(p, pickup) < 2))
  for (const item of driver.state.items.filter((item) => item.stowed || item.id === held.id)) {
    assert.equal(item.holder, items[item.id].holder)
    assert.ok(distance(item, pickup) < 3)
  }
  assert.deepEqual(driver.state.practice, practice)
  assert.deepEqual(driver.state.practiceTours, practiceTours)
  assert.equal(driver.state.mission, mission)
  assert.equal(driver.player.drivingXp?.rescue ?? 0, 0)
})

test('flatbed recovery reloads physical cargo and keeps it through settling and save restoration', (t) => {
  const start = { x: -19, z: 14.75, heading: 0 }
  const h = setup(t, {
    players: [player(0, offset(start, -2.2, -1.5))],
    arrange(save) {
      save.world.truck = start
      save.world.items[0].holder = 0
    },
  })
  const driver = h.join(tokens[0])
  recover(driver, 'flatbed')
  assert.equal(feedback(driver), undefined)
  driver.request('interact')
  h.advance(45)
  assert.equal(driver.state.items[0].onBed, true)
  driver.request('seat')
  h.advance()
  assert.equal(driver.player.seat, 'driver')
  recover(driver, 'flatbed')
  h.advance(60)
  const parked = driver.state.truck
  assert.equal(feedback(driver), 'Back on firm ground')
  assert.ok(distance(parked, start) > 1 && distance(parked, start) <= 14)
  assert.equal(driver.state.items[0].onBed, true)
  const restored = setup(t, { saved: h.game.snapshotForSave() })
  const again = restored.join(tokens[0])
  restored.advance(45)
  assert.ok(distance(again.state.truck, parked) < 0.2)
  assert.equal(again.state.items[0].onBed, true)
})

test('tractor recovery requires a stop and rejects an immediate repeat', (t) => {
  const h = setup(t, { players: [rider(0, 'tractor')] })
  const driver = h.join(tokens[0])
  h.hold(driver, 30, { z: 1 })
  recover(driver, 'tractor')
  assert.match(feedback(driver), /Brake/)
  h.hold(driver, 50, { brake: true })
  recover(driver, 'tractor')
  assert.equal(feedback(driver), 'Back on firm ground')
  recover(driver, 'tractor')
  assert.match(feedback(driver), /settle/)
  h.advance(30)
  assert.equal(driver.player.vehicle, 'tractor')
  assert.equal(driver.state.vehicles.tractor.speed, 0)
})

test('recovery cannot land inside the next practice ring even when the nearest road runs through it', (t) => {
  const stop = learnerVehicles.pickup.stops[0]
  const start = { x: stop.x, z: stop.z + practiceStopRadiusM + 1, heading: 0 }
  const h = setup(t, {
    players: [player(0, start, { seat: 'driver', vehicle: 'pickup' })],
    arrange(save) { save.world.vehicles.pickup = start },
  })
  const driver = h.join(tokens[0])
  h.hold(driver, 30, { brake: true })
  recover(driver, 'pickup')
  h.advance(45)
  assert.equal(feedback(driver), 'Back on firm ground')
  assert.ok(distance(driver.state.vehicles.pickup, stop) > practiceStopRadiusM)
  assert.equal(driver.state.practice.pickup, 0)
  assert.equal(driver.player.drivingXp?.rescue ?? 0, 0)
})

test('a pickup high-centred on a west shore rock can drive off after recovery', (t) => {
  const start = { x: -66.60343530174465, z: 7.514236448463598, heading: 0 }
  const h = setup(t, {
    players: [player(0, start, { seat: 'driver', vehicle: 'pickup' })],
    arrange(save) { save.world.vehicles.pickup = start },
  })
  const driver = h.join(tokens[0])
  h.hold(driver, 80, { brake: true })
  const stuck = driver.state.vehicles.pickup
  assert.ok(Math.abs(stuck.roll) > 0.25)
  recover(driver, 'pickup')
  h.advance(35)
  const parked = driver.state.vehicles.pickup
  assert.ok(distance(parked, stuck) > 2 && distance(parked, stuck) <= 14)
  assert.ok(Math.abs(parked.roll) < 0.22)
  assert.equal(parked.speed, 0)
  h.hold(driver, 30, { z: 1 })
  assert.ok(distance(driver.state.vehicles.pickup, parked) > 0.5)
})

test('a stale seat far from the vehicle and an invalid pose cannot authorise recovery', (t) => {
  const h = setup(t, { players: [rider(0, 'pickup')] })
  const driver = h.join(tokens[0])
  const state = h.game.tick()
  const ride = state.vehicles.pickup
  state.players[0].x += 40
  recover(driver, 'pickup')
  assert.equal(state.vehicles.pickup, ride)
  state.players[0].x = ride.x
  ride.heading = NaN
  recover(driver, 'pickup')
  assert.equal(state.vehicles.pickup, ride)
  assert.equal(feedback(driver), undefined)
})
