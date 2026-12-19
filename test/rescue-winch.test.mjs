import assert from 'node:assert/strict'
import test from 'node:test'
import { actionHint, interactRequest } from '../src/actions.ts'
import { headwaters as bend } from '../src/assets/geometry/headwaters.ts'
import { winchReady } from '../src/rescue-winch.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

function roadside(t, pose = bend.pickup) {
  const h = setup(t, {
    players: [player(0, pose, { seat: 'driver', vehicle: 'pickup' }), player(1, bend.partner), player(2, pose, { seat: 'passenger', vehicle: 'pickup' })],
    arrange(save) { Object.assign(save.world.vehicles.pickup, pose) },
  })
  const [driver, helper, passenger] = tokens.map(h.join)
  return { ...h, driver, helper, passenger }
}

function pull(client, subject = 0) {
  client.request('interact', { choice: { action: 'winch-branch', subject } })
}

test('the staged pickup can pull the alder while a walker clears the grate', (t) => {
  const { driver, helper, passenger, advance, hold, game } = roadside(t)
  assert.equal(actionHint(driver.state, driver.player)[0], 'Shift+E')
  assert.deepEqual(interactRequest(driver.state, driver.player), { type: 'seat' })
  const command = interactRequest(driver.state, driver.player, undefined, false, true)
  assert.equal(command.choice.action, 'winch-branch')
  pull(passenger)
  pull(helper)
  pull(driver, 1)
  advance()
  assert.equal(driver.state.winch, undefined)
  driver.request(command.type, command)
  hold(driver, 40)
  const progress = helper.state.winch.progress
  assert.ok(progress > 0 && progress < 1)
  assert.equal(helper.state.greenLife.verge, undefined)
  const fresh = setup(t, { saved: game.snapshotForSave() }).join(tokens[0])
  assert.equal(fresh.state.winch, undefined)
  assert.equal(fresh.state.greenLife.verge, undefined)
  pull(driver)
  helper.request('interact')
  advance()
  assert.ok(driver.state.winch.progress > progress)
  assert.deepEqual(driver.state.greenLife.verge, { grate: 0 })
  hold(driver, 55)
  assert.equal(passenger.state.winch, undefined)
  assert.deepEqual(passenger.state.greenLife.verge, { grate: 0, branch: 0 })
  assert.ok(game.snapshotForSave().world.greenLife.west)
  assert.equal(winchReady(driver.state, driver.player), false)
})

test('the host rejects a wrong-way truck, an out-of-range truck and a moving truck', (t) => {
  for (const pose of [{ ...bend.pickup, heading: -1 }, { ...bend.pickup, x: -530 }]) {
    const { driver, advance } = roadside(t, pose)
    pull(driver)
    advance()
    assert.equal(driver.state.winch, undefined)
  }
  const { driver, hold, advance } = roadside(t)
  hold(driver, 10, { z: 1 })
  assert.ok(Math.abs(driver.state.vehicles.pickup.speed) > 0.1)
  pull(driver)
  advance()
  assert.equal(driver.state.winch, undefined)
})

test('a driver leaving, disconnecting or pulling away releases the line before clearance', (t) => {
  for (const stop of ['exit', 'disconnect', 'move']) {
    const { driver, helper, advance, hold } = roadside(t)
    pull(driver)
    advance(10)
    assert.ok(helper.state.winch)
    if (stop === 'exit') driver.request('seat')
    if (stop === 'disconnect') driver.close()
    if (stop === 'move') hold(driver, 6, { z: 1 })
    advance()
    assert.equal(helper.state.winch, undefined)
    assert.equal(helper.state.greenLife.verge, undefined)
    assert.ok(helper.messages.some((m) => m.type === 'green-news' && m.text.includes('Winch stopped')))
  }
})

test('stepping out and reboarding or reconnecting before the next tick cancels the pull once', (t) => {
  for (const stop of ['exit', 'disconnect']) {
    const { driver, helper, advance, join, game } = roadside(t)
    pull(driver)
    advance(70)
    assert.ok(helper.state.winch.progress > 0)
    if (stop === 'exit') {
      driver.request('seat')
      assert.equal(game.snapshotForSave().crew[0].player.seat, null)
      driver.request('seat')
    }
    else {
      driver.close()
      join(tokens[0])
    }
    advance(30)
    assert.equal(helper.state.players.find((p) => p.id === 0).seat, 'driver')
    assert.equal(helper.state.winch, undefined)
    assert.equal(helper.state.greenLife.verge, undefined)
    assert.equal(helper.messages.filter((m) => m.type === 'green-news' && m.text.includes('Winch stopped')).length, 1)
  }
})

test('a passenger exit, another disconnect and a refused driver exit keep the line attached', (t) => {
  const { driver, passenger, helper, game, advance } = roadside(t)
  pull(driver)
  advance(15)
  passenger.request('seat')
  helper.close()
  const state = game.tick()
  const pickup = state.vehicles.pickup
  const speed = pickup.speed
  pickup.speed = 3
  driver.request('seat')
  pickup.speed = speed
  advance()
  assert.equal(passenger.player.seat, null)
  assert.equal(driver.player.seat, 'driver')
  assert.ok(driver.state.winch.progress > 0)
  advance(90)
  assert.equal(driver.state.greenLife.verge.branch, 0)
})
