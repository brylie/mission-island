import assert from 'node:assert/strict'
import test from 'node:test'
import { learnerVehicles } from '../src/learner-vehicles.ts'
import { renderJob } from '../src/audio/recipes.ts'
import { signalPlayer } from '../src/audio/road-signals.ts'
import { signalFeedback, signalKey } from '../src/road-controls.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

test('the pickup driver shares signals with the passenger and clears them on exit or disconnect', (t) => {
  const seats = ['driver', 'passenger'].map((seat, id) => player(id, learnerVehicles.pickup.park, { seat, vehicle: 'pickup' }))
  const { join, advance, elapse, game } = setup(t, { players: seats })
  const driver = join(tokens[0]), passenger = join(tokens[1])
  const shared = () => passenger.state.players.find((p) => p.id === driver.player.id)
  passenger.request('road-signal', { signal: 'siren' })
  driver.request('road-signal', { signal: 'bad' })
  advance()
  assert.equal(passenger.player.beacon, undefined)
  assert.equal(shared().beacon, undefined)
  function tap(signal) {
    driver.request('road-signal', { signal })
    advance()
  }
  tap('lights')
  tap('lights')
  assert.equal(shared().beacon.siren, false)
  tap('horn')
  assert.equal(shared().horn.chirp, true)
  const first = shared().horn.at
  tap('horn')
  assert.equal(shared().horn.at, first)
  elapse(600)
  assert.equal(shared().horn, undefined)
  tap('siren')
  assert.equal(shared().beacon.siren, true)
  assert.equal(game.snapshotForSave().crew[0].player.beacon, undefined)
  tap('horn')
  driver.request('seat')
  advance()
  assert.equal(shared().beacon, undefined)
  assert.equal(shared().horn, undefined)
  driver.request('seat')
  elapse(600)
  tap('siren')
  assert.equal(shared().beacon.siren, true)
  driver.close()
  advance()
  assert.equal(shared().beacon, undefined)
})

test('tractor and lorry drivers have a horn only', (t) => {
  const { join, advance } = setup(t, { players: [player(0, learnerVehicles.tractor.park, { seat: 'driver', vehicle: 'tractor' }), player(1, undefined, { seat: 'driver' })] })
  for (const token of tokens.slice(0, 2)) {
    const driver = join(token)
    for (const signal of ['lights', 'siren', 'horn']) driver.request('road-signal', { signal })
    advance()
    assert.equal(driver.player.beacon, undefined)
    assert.equal(driver.player.horn.chirp, false)
  }
})

test('each horn tap and siren beat emits one bounded spatial effect even when snapshots stall', () => {
  const played = []
  const signal = signalPlayer({ play: (cue, options) => played.push({ cue, options }) })
  const position = { x: 1, y: 1, z: 2 }
  const driver = { horn: { at: 1, chirp: false } }
  signal(driver, position)
  signal(driver, position)
  driver.horn = { at: 2, chirp: true }
  driver.beacon = { siren: true, elapsed: 0 }
  signal(driver, position)
  signal(driver, position)
  driver.beacon.elapsed = 2
  signal(driver, position)
  signal(undefined, position)
  assert.deepEqual(played.map(({ cue }) => cue.key), ['road:horn', 'road:chirp', 'road:siren', 'road:siren'])
  for (const { cue, options } of played) {
    assert.equal(options.position, position)
    const data = renderJob(cue.job)
    assert.ok(data.length < cue.rate && data.some((value) => value > 0.1))
    assert.ok(data.every((value) => Math.abs(value) <= 1))
  }
})

test('signal keys work after Options restores focus but skip dialogs, editing, repeats and consumed events', () => {
  const body = {}, sent = []
  const canvas = { ownerDocument: { body } }
  const controls = { tagName: 'BUTTON', id: 'controls-toggle', closest: () => null }
  const options = { ...controls, id: 'options-button' }
  const state = { players: [{ id: 1, seat: 'driver', vehicle: 'pickup' }] }
  function tap(code, flags = {}) {
    signalKey({ code, target: canvas, preventDefault() {}, ...flags }, canvas, state, 1, (message) => sent.push(message.signal))
  }
  for (const target of [canvas, body, controls, options]) {
    for (const code of ['KeyQ', 'KeyZ', 'KeyX']) tap(code, { target })
  }
  tap('KeyQ', { target: { tagName: 'INPUT' } })
  tap('KeyZ', { target: { ...options, isContentEditable: true } })
  tap('KeyX', { target: { tagName: 'BUTTON', closest: () => ({ tagName: 'DIALOG' }) } })
  tap('KeyX', { defaultPrevented: true })
  tap('KeyX', { repeat: true })
  assert.deepEqual(sent, Array(4).fill(['horn', 'lights', 'siren']).flat())
})

test('both seats see confirmed signal changes once, independent of beacon time and horn expiry', () => {
  const snapshot = (siren, horn, elapsed = 0) => ({
    players: [
      { id: 1, connected: true, seat: 'driver', vehicle: 'pickup', beacon: siren === undefined ? undefined : { siren, elapsed }, horn },
      { id: 2, connected: true, seat: 'passenger', vehicle: 'pickup' },
      { id: 3, connected: true, seat: 'driver' },
      { id: 4, connected: true, seat: null },
    ],
  })
  let previous = snapshot()
  function check(next, expected) {
    for (const id of [1, 2]) assert.equal(signalFeedback(next, previous, id)?.label, expected)
    for (const id of [3, 4]) assert.equal(signalFeedback(next, previous, id), undefined)
    previous = next
  }
  check(snapshot(undefined, { at: 1, chirp: false }), 'Horn')
  check(snapshot())
  check(snapshot(false), 'Lights on · Siren off')
  check(snapshot(true), 'Lights on · Siren on')
  const chirp = { at: 2, chirp: true }
  check(snapshot(true, chirp), 'Chirp · Lights on · Siren on')
  check(snapshot(true, chirp, 0.1))
  check(snapshot(true, undefined, 2))
  check(snapshot(false), 'Lights on · Siren off')
  check(snapshot(), 'Lights off · Siren off')
})
