import { createPrimaryInput } from '../src/primary-input.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { actionHint, interactRequest } from '../src/actions.ts'
import { pickupOptions } from '../src/interactions/cargo.ts'
import { learnerVehicles, roadSeat } from '../src/learner-vehicles.ts'
import { pitches } from '../src/playgrounds.ts'
import { carriedPiece } from '../src/recreation.ts'
import { offset, truckStart } from '../src/world.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const { pickup, tractor } = learnerVehicles

for (const [noun, pose, side, front] of [['pickup', pickup.park, 1.75, 0.3], ['truck', truckStart, 2.1, 0.9]]) {
  test(`E takes the right seat of an empty ${noun}, then offers the wheel to a second right-side approach`, (t) => {
    const door = offset(pose, side, front)
    const h = setup(t, { players: [player(0, door), player(1, offset(pose, side, front + 0.7))] })
    const a = h.join(tokens[0]), b = h.join(tokens[1])
    h.advance()
    const toggle = (client) => {
      const request = interactRequest(client.state, client.player)
      assert.deepEqual(request, { type: 'seat' })
      client.request(request.type)
      h.advance()
    }
    assert.deepEqual(actionHint(a.state, a.player), ['E', `Ride in ${noun} · passenger seat`])
    if (noun === 'pickup') {
      const gear = pickupOptions(a.state, a.player)[0]
      assert.equal(interactRequest(a.state, a.player, gear).choice.action, 'pick-up')
      assert.match(actionHint(a.state, a.player, gear)[1], /F Ride in pickup/)
    }
    toggle(a)
    assert.equal(a.player.seat, 'passenger')
    assert.deepEqual(actionHint(b.state, b.player), ['E', `Drive ${noun}`])
    toggle(b)
    assert.equal(b.player.seat, 'driver')
    assert.equal(actionHint(a.state, a.player)[0], 'E')
    toggle(a)
    assert.equal(a.player.seat, null)
    assert.equal(roadSeat(a.state, a.player).seat, 'passenger')
  })
}

test('centre approaches and the tractor favour the wheel, and the bed still offers tools', (t) => {
  const bed = offset(pickup.park, 0, pickup.exits[2].z)
  const h = setup(t, { players: [player(0, bed)] })
  const a = h.join(tokens[0])
  h.advance()
  assert.equal(roadSeat(a.state, bed).seat, 'driver')
  assert.equal(roadSeat(a.state, offset(truckStart, 0, 3)).seat, 'driver')
  assert.deepEqual(roadSeat(a.state, offset(tractor.park, 2, 0)), { seat: 'driver', vehicle: 'tractor' })
  assert.equal(interactRequest(a.state, a.player).choice.action, 'pick-up')
})

for (const [yard, point] of Object.entries(pitches)) {
  test(`${yard} uses E for pickup and throw, Shift+E for set-down`, (t) => {
    const h = setup(t, { players: [player(0, point)] })
    const a = h.join(tokens[0])
    h.advance(5)
    const take = interactRequest(a.state, a.player)
    assert.equal(take.choice.action, 'take-piece')
    a.request(take.type, take)
    h.advance()
    const [key, label] = actionHint(a.state, a.player)
    assert.equal(key, 'E')
    assert.ok(label.includes('Shift+E'))
    assert.equal(interactRequest(a.state, a.player), 'throw-piece')
    a.request('primary', { phase: 'start' })
    h.hold(a, 4)
    assert.ok(a.player.charge)
    a.request('primary', { phase: 'cancel' })
    h.advance()
    assert.ok(carriedPiece(a.state, a.player))
    const drop = interactRequest(a.state, a.player, undefined, false, true)
    assert.equal(drop.choice.action, 'drop-piece')
    a.request(drop.type, drop)
    h.advance()
    assert.equal(carriedPiece(a.state, a.player), undefined)
  })
}

test('only the initiating input releases a throw and cancellation clears it', () => {
  const commands = []
  const primary = createPrimaryInput(() => true, () => {}, (command) => commands.push(command), () => 1)
  for (const [source, label] of [['KeyE', 'E'], ['KeyG', 'G'], ['mouse', 'left click']]) {
    primary.start(source)
    for (const other of ['KeyE', 'KeyG', 'mouse']) {
      if (other === source) continue
      primary.start(other)
      primary.release(other)
    }
    assert.equal(primary.releaseHint(), 'Release ' + label)
    primary.release(source)
    primary.start(source)
    primary.cancel()
    primary.release(source)
    assert.deepEqual(commands.splice(0).map((command) => command.phase), ['start', 'release', 'start', 'cancel'])
  }
})
