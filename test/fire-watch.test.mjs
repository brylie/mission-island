import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createGame } from '../server/game.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { fireWatchGeometry } from '../src/assets/geometry/fire-watch.ts'
import { fireWatchPoint, fireWatches, onFireWatchDeck } from '../src/fire-watch.ts'
import { stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { fireWatchBaseHeight, groundHeight, walkingHeight } from '../src/terrain.ts'
import { crateSize, jumpSpeed } from '../src/world.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const tick = 1 / 30
const deckTop = fireWatchBaseHeight() + fireWatchGeometry.deck.top

function walker(x, z, tower) {
  const start = fireWatchPoint(x, z, tower)
  const player = { ...start, y: walkingHeight(start), heading: 0, grounded: true, onBed: false, swimming: false }
  return { player, verticalSpeed: 0, tower }
}

function walk(motion, to, { ticks = 120, jumping = false } = {}) {
  const goal = fireWatchPoint(...to, motion.tower)
  for (let step = 0; step < ticks; step++) {
    const { player } = motion
    const dx = goal.x - player.x, dz = goal.z - player.z, length = Math.hypot(dx, dz)
    if (length < 0.25) return true
    if (jumping && player.grounded) {
      motion.verticalSpeed = jumpSpeed
      player.grounded = false
    }
    stepPlayerOnTerrain(motion, [], { x: dx / length, z: dz / length }, false, tick, () => -Infinity)
  }
  return false
}

test('every lookout can be climbed from the trail and walked back down without jumping', () => {
  const { entrance, landings, deck } = fireWatchGeometry
  const middle = ({ area }) => (area[2] + area[3]) / 2
  const north = middle(landings[0]), south = middle(landings[1])
  const east = entrance.x
  const steps = [[east, entrance.z], [east, north], [0, north], [0, south], [-east, south], [-east, north], [-east, 0], [0, 0]]
  for (const tower of fireWatches) {
    const motion = walker(east, entrance.z, tower)
    const base = fireWatchBaseHeight(tower)
    for (const point of steps) assert.ok(walk(motion, point), tower.name + ' up to ' + point)
    assert.equal(motion.player.y, base + deck.top)
    assert.ok(onFireWatchDeck(motion.player, base))
    for (const point of steps.toReversed()) assert.ok(walk(motion, point), tower.name + ' down to ' + point)
    assert.ok(Math.abs(motion.player.y - base) < 0.2, tower.name + ' back on the ground')
  }
})

test('an earlier watch save makes room once and sets the crew and cargo down together', () => {
  const save = createGame().snapshotForSave()
  assert.equal(save.headwaters, true)
  delete save.headwaters
  const westEdge = { x: -120.7, z: 98 }
  const oldDeck = groundHeight(westEdge) + 9.6
  const westfell = fireWatches.at(-1)
  save.crew = [player(0, westEdge, { y: oldDeck }), player(1, westfell)].map((player, i) => ({ token: tokens[i], player }))
  save.world.events.fire = { id: 8, bearings: { west: 22 }, located: false }
  Object.assign(save.world.items[0], westEdge, { y: oldDeck + crateSize / 2 })
  const migrated = prepareJuniperSave(save)
  for (const { player: p } of migrated.crew) {
    assert.equal(p.y, walkingHeight(p))
    assert.ok(Math.abs(p.y - groundHeight(p)) < 0.3, 'on the hillside below the steps')
  }
  const cargo = migrated.world.items[0]
  assert.ok(Math.abs(cargo.y - groundHeight(cargo) - crateSize / 2) < 0.001)
  assert.equal(migrated.world.events.fire.id, 8)
  assert.equal(migrated.world.events.fire.bearings, undefined)
  assert.equal(save.world.events.fire.bearings.west, 22)
  assert.equal(prepareJuniperSave(migrated), migrated)
})

test('rails keep walkers and jumpers on the deck, and the tower base cannot be walked into', () => {
  for (const edge of [[3, 0], [0, 3], [-3, 0], [1.5, -1.5 - 1]]) {
    for (const jumping of [false, true]) {
      const motion = walker(0, 0)
      walk(motion, edge, { jumping })
      assert.ok(motion.player.y >= deckTop - 0.01, `stayed on the deck toward ${edge}${jumping ? ' jumping' : ''}`)
    }
  }
  const outside = walker(-5, 0)
  walk(outside, [0, 0])
  assert.equal(outside.player.y, walkingHeight(outside.player), 'still on the sloping ground outside the cab')
  assert.ok(fireWatchPoint(0, 0).x - outside.player.x > fireWatchGeometry.deck.area[1])
})

test('a crate set down on the deck rests on it and can be picked up again', (t) => {
  const deckPoint = fireWatchPoint(1.6, 1.5)
  const h = setup(t, {
    players: [player(0, deckPoint, { y: deckTop })],
    arrange: (save) => void (save.world.items[0].holder = 0),
  })
  const a = h.join(tokens[0])
  a.request('interact')
  h.advance(60)
  const crate = a.state.items[0]
  assert.equal(crate.holder, null)
  assert.ok(Math.abs(crate.y - (deckTop + crateSize / 2)) < 0.1, `crate rests at ${crate.y}`)
  a.request('interact')
  h.advance()
  assert.equal(a.state.items[0].holder, 0)
})
