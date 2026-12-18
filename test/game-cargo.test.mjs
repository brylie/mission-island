import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGame } from '../server/game.ts'
import { createSocketSessions } from '../server/socket-sessions.ts'
import { actionHint } from '../src/actions.ts'
import { groundHeight, grove } from '../src/terrain.ts'
import { crateHalfSize } from '../src/simulation/cargo.ts'
import { offset, truckBed, truckStart } from '../src/world.ts'
import { cornerDepth, stackedOn } from '../server/crate-seat.ts'
import { tokens, GameClient, player, setup } from './support/game-harness.mjs'

test('short throws use physical cargo and the truck keeps it when the crew boards', (t) => {
  const h = setup(t, {
    players: [player(0, offset(truckStart, 0, -4.8)), player(1, offset(truckStart, -2.1, 0.9))],
    arrange: (save) => { save.world.items[0].holder = 0 },
  })
  const a = h.join(tokens[0])
  const b = h.join(tokens[1])
  a.request('seat')
  h.advance()
  assert.equal(a.player.seat, null)
  a.request('primary', { phase: 'start' })
  h.advance()
  assert.ok(a.player.charge.power < 0.1)
  a.request('primary', { phase: 'cancel' })
  h.advance()
  assert.equal(b.state.items[0].holder, 0)
  h.click(a, truckStart.heading)
  h.advance(90)
  assert.equal(b.state.items[0].onBed, true)
  b.request('seat')
  h.advance()
  assert.equal(b.player.seat, 'driver')
  h.hold(b, 45, { z: 1, careful: true })
  assert.ok(b.state.truck.x > truckStart.x)
  assert.equal(a.state.items[0].onBed, true)
  assert.deepEqual(actionHint(b.state, b.player), ['Space', 'Brake'])
  h.hold(b, 30, { brake: true })
  assert.equal(a.state.truck.braking, true)
  assert.equal(b.state.truck.speed, 0)
  b.request('seat')
  h.advance()
  assert.equal(b.player.seat, null)
})

test('the driver and passenger share hilly suspension and only the driver operates the brake', (t) => {
  const start = { x: -19, z: 11, heading: 0 }
  const h = setup(t, {
    players: [player(0, offset(start, -2.1, 0)), player(1, offset(start, 2.1, 0))],
    arrange: (save) => { save.world.truck = start },
  })
  const driver = h.join(tokens[0])
  const passenger = h.join(tokens[1])
  driver.request('seat')
  passenger.request('seat')
  h.advance()
  assert.equal(driver.player.seat, 'driver')
  assert.equal(passenger.player.seat, 'passenger')
  h.input(passenger, { brake: true, raiseRightHand: true })
  h.advance()
  const wave = () => driver.state.players.find((p) => p.id === passenger.player.id).rightHandRaised
  assert.equal(wave(), true)
  assert.equal(h.game.snapshotForSave().crew.find((c) => c.player.id === passenger.player.id).player.rightHandRaised, false)
  h.hold(driver, 45, { z: 1, careful: true })
  assert.equal(wave(), false, 'a brief gesture expires even while seated')
  const climbing = driver.state.truck
  assert.ok(climbing.z > start.z + 2.5 && climbing.y > 0.5 && climbing.speed > 3)
  assert.ok(climbing.pitch < -0.12 && Math.abs(climbing.roll) > 0.05)
  assert.ok(Math.max(...climbing.suspension) - Math.min(...climbing.suspension) > 0.02)
  assert.equal(climbing.braking, false)
  assert.deepEqual(passenger.state.truck, climbing)
  assert.deepEqual(actionHint(passenger.state, passenger.player), ['C', 'Scout the road · island view'])
  h.hold(driver, 30, { z: 1, brake: true })
  const stopped = passenger.state.truck
  assert.equal(stopped.braking, true)
  assert.equal(stopped.speed, 0)
  assert.deepEqual(actionHint(driver.state, driver.player), ['E', 'Exit truck'])
  assert.ok(stopped.z - climbing.z < 1.8)
  h.hold(driver, 60)
  assert.equal(passenger.state.truck.z, stopped.z)
  assert.equal(passenger.state.truck.braking, false)
  h.hold(driver, 26, { z: -1, x: 1 })
  const reversing = passenger.state.truck
  assert.ok(reversing.speed < -1 && reversing.z < stopped.z - 0.6)
  assert.ok(reversing.steering > 0.2 && reversing.heading < stopped.heading - 0.05)
  h.hold(driver, 1, { z: 1 })
  assert.equal(passenger.state.truck.braking, true)
})

test('a crate loaded on a sloping deck stays aboard after the host reloads the save', (t) => {
  const start = { x: -19, z: 14.75, heading: 0 }
  const h = setup(t, {
    players: [player(0, offset(start, 2.2, -1.5))],
    arrange(save) {
      save.world.truck = start
      save.world.items[0].holder = 0
    },
  })
  const client = h.join(tokens[0])
  client.request('interact')
  h.advance(45)
  assert.equal(client.state.items[0].onBed, true)
  assert.equal(client.state.items[0].holder, null)
  const saved = h.game.snapshotForSave()
  const game = createGame({ save: saved })
  const reconnected = new GameClient()
  t.after(() => reconnected.close())
  const sessions = createSocketSessions(game)
  sessions.connect(reconnected)
  reconnected.request('join', { token: tokens[0] })
  for (let i = 0; i < 30; i++) sessions.tick()
  assert.equal(reconnected.state.items[0].onBed, true)
  assert.ok(Math.abs(reconnected.state.truck.z - saved.world.truck.z) < 0.15)
})

test('an extinguisher left by an expired crew member stays reachable on a hill', (t) => {
  const h = setup(t, {
    players: [player(0, grove)],
    arrange(save) {
      save.world.mission = 'fire'
      save.world.items[3].holder = 0
    },
  })
  const disconnected = h.join(tokens[0])
  disconnected.close()
  h.elapse(12_100)
  const returning = h.join(tokens[0])
  const tool = returning.state.items[3]
  assert.equal(tool.holder, null)
  assert.ok(tool.y > 2.1)
  assert.equal(tool.y, groundHeight(tool) + 0.04)
  returning.request('interact')
  h.advance()
  assert.equal(returning.state.items[3].holder, 0)
})

test('a crate saved below ground that has since risen restarts on top of it', (t) => {
  const at = { x: -250, z: 300 }
  // Wholly under, and with only its lower half under.
  for (const height of [-8, crateHalfSize / 2]) {
    const arrange = (save) => Object.assign(save.world.items.find(({ kind }) => kind === 'crate'), { ...at, y: groundHeight(at) + height, holder: null, rotation: null })
    // Before any physics step.
    const save = createGame().snapshotForSave()
    arrange(save)
    const restored = createGame({ save }).snapshotForSave().world.items.find(({ kind }) => kind === 'crate')
    assert.ok(restored.y - crateHalfSize >= groundHeight(at) - 0.001, `${height} m: starts clear of the ground`)
    const h = setup(t, { players: [player(0)], arrange })
    const a = h.join(tokens[0])
    h.advance(30)
    const crate = a.state.items.find(({ kind }) => kind === 'crate')
    assert.ok(Math.hypot(crate.x - at.x, crate.z - at.z) < 3, `slid to ${crate.x.toFixed(1)}, ${crate.z.toFixed(1)}`)
    assert.ok(crate.y > groundHeight(crate), 'stands on the ground')
  }
})

test('crates saved on the truck ride up with it when its ground has risen', (t) => {
  for (const rise of [0, 0.4, 0.7, 1, 1.4, 3]) {
    const h = setup(t, { players: [player(0)], arrange: (save) => {
      const { truck } = save.world
      const crates = save.world.items.filter(({ kind }) => kind === 'crate').slice(0, 2)
      crates.forEach((crate, i) => {
        const { x, z } = offset(truck, 0, truckBed.center)
        const at = { x, z }
        Object.assign(crate, { ...at, y: groundHeight(truck) + truckBed.top + crateHalfSize * (1 + 2 * i) - rise, holder: null, onBed: i === 0, rotation: null })
      })
    } })
    const a = h.join(tokens[0])
    h.advance(30)
    const [lower, upper] = a.state.items.filter(({ kind }) => kind === 'crate')
    assert.ok(lower.onBed, `${rise} m: still on the bed`)
    assert.ok(upper.y - lower.y > crateHalfSize && Math.hypot(upper.x - lower.x, upper.z - lower.z) < crateHalfSize, `${rise} m: still stacked`)
  }
})

test('a tilted crate whose corner is underground restarts clear of it, and one lying on a slope stays put', (t) => {
  const restore = (pose) => {
    const save = createGame().snapshotForSave()
    const crate = save.world.items.find(({ kind }) => kind === 'crate')
    Object.assign(crate, { holder: null, onBed: false, ...pose })
    return createGame({ save }).snapshotForSave().world.items.find(({ kind }) => kind === 'crate')
  }
  const at = { x: -250, z: 300 }
  const eighth = Math.PI / 8
  const tilted = restore({ ...at, y: groundHeight(at) + crateHalfSize * 1.2, rotation: { x: Math.sin(eighth), y: 0, z: 0, w: Math.cos(eighth) } })
  assert.ok(cornerDepth(tilted) <= 0.06, `${cornerDepth(tilted).toFixed(2)} m under`)
  // One the physics has settled on a slope.
  const slope = { x: -280, z: 200 }
  const h = setup(t, { players: [player(0)], arrange: (save) => Object.assign(save.world.items.find(({ kind }) => kind === 'crate'), { ...slope, y: groundHeight(slope) + crateHalfSize + 0.2, holder: null, onBed: false, rotation: null }) })
  const a = h.join(tokens[0])
  h.advance(300)
  const { x, y, z, rotation } = a.state.items.find(({ kind }) => kind === 'crate')
  assert.ok(Math.abs(rotation.w) < 0.995, 'it lies tilted')
  assert.equal(restore({ x, y, z, rotation: { ...rotation } }).y, y)
})

test('a load carries every crate stacked on it, but not a stack beside it', () => {
  const width = crateHalfSize * 2
  const crate = (x, layer, z = 0) => ({ x: x * width, y: layer * width, z: z * width, rotation: null })
  const load = crate(0, 0), corner = crate(0.8, 1, 0.8), top = crate(1.5, 2, 1.5), beside = crate(1.05, 1), high = crate(0, 2.5)
  assert.deepEqual([...stackedOn([load], [load, corner, top, beside, high])], [load, corner, top])
})

test('a buried stack of loose crates restarts above ground and still stacked', () => {
  const at = { x: -250, z: 300 }
  for (const base of [-8, -0.3]) {
    const save = createGame().snapshotForSave()
    for (const [layer, crate] of save.world.items.filter(({ kind }) => kind === 'crate').slice(0, 2).entries()) {
      Object.assign(crate, { ...at, y: groundHeight(at) + base + crateHalfSize * 2 * layer, holder: null, onBed: false, rotation: null })
    }
    const [lower, upper] = createGame({ save }).snapshotForSave().world.items.filter(({ kind }) => kind === 'crate')
    assert.ok(lower.y - crateHalfSize >= groundHeight(at) - 0.001, `${base} m: clear of the ground`)
    assert.ok(Math.abs(upper.y - lower.y - crateHalfSize * 2) < 0.001, `${base} m: still one crate apart`)
  }
})
