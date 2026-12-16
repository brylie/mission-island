import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createWildfire, initialEvents } from '../server/wildfire.ts'
import { createGame } from '../server/game.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { actionHint } from '../src/actions.ts'
import { fallingStar, nextPair } from '../src/night-watch.ts'
import { nightWatch } from '../src/assets/recipes/night-watch.ts'
import { calendarRate, daySeconds, motionTime, weatherAt } from '../src/weather.ts'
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

test('only Cairn keeps its bearing when the other finders move', () => {
  const save = createGame().snapshotForSave()
  delete save.headwaters
  const bearings = { cairn: 0, west: 22, windstone: 84, westfell: 130 }
  save.world.events.fire = { id: 8, bearings, located: false }
  assert.deepEqual(prepareJuniperSave(save).world.events.fire.bearings, { cairn: 0 })
  for (const invalid of [-1, 0.5, 360, '0']) {
    bearings.cairn = invalid
    assert.equal(prepareJuniperSave(save).world.events.fire.bearings, undefined)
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

test('a lookout calls the same night window to a partner across the island', (t) => {
  const hour = daySeconds * 2 + 320
  const watcher = player(0, fireWatchPoint(0.9, 0), { y: deckTop })
  const h = setup(t, { players: [watcher, player(1)], arrange: (save) => void (save.islandTime = hour) })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  assert.deepEqual(actionHint(a.state, a.player), ['E', 'Call out the next shooting stars'])
  const sky = nextPair(a.state)
  a.request('interact')
  h.advance()
  for (const client of [a, b]) {
    const call = client.messages.find((m) => m.type === 'green-news' && m.text.includes('shooting stars'))
    assert.ok(call?.text.includes(sky.name + ' (' + sky.letter + ')'))
    assert.equal(client.state.events.fire, null)
  }
  assert.equal(nextPair({ ...a.state, weather: { hour: 22, rain: 1 } }), undefined)
  assert.equal(nextPair({ ...a.state, events: { fire: {} } }), undefined)
  const dawn = daySeconds - 21
  assert.equal(nextPair({ ...a.state, islandTime: dawn, weather: weatherAt(dawn), dayMinutes: 8 }), undefined)
})

test('a repeated night call by either watcher holds the window through the second streak', () => {
  for (const dayMinutes of [8, 60]) {
    const state = { dayMinutes, events: initialEvents(() => 0), mission: 'complete', players: [] }
    const notices = []
    const host = createWildfire(state, (notice) => notices.push(notice))
    const rate = calendarRate(dayMinutes)
    const index = Math.floor((1300 / rate - nightWatch.first) / nightWatch.interval)
    const first = nightWatch.first + index * nightWatch.interval
    function at(offset) {
      state.islandTime = (first + offset) * rate
      state.weather = weatherAt(state.islandTime)
    }
    function call(id) {
      host.sightFireFinder(player(id, fireWatchPoint(id ? -0.9 : 0.9, 0), { y: deckTop }))
      return notices.at(-1).text
    }
    at(-5)
    const window = nextPair(state).name
    assert.ok(call(0).includes(window))
    at(-2)
    const following = nextPair(state).name
    assert.notEqual(following, window)
    assert.ok(call(1).includes(window))
    at(2)
    const echo = call(0)
    assert.ok(echo.includes(window))
    assert.match(echo, /second star/)
    at(nightWatch.echo + nightWatch.flight + 0.1)
    assert.ok(call(1).includes(following))

    for (const interruption of ['rain', 'fire', 'morning']) {
      at(-5)
      assert.ok(call(1).includes(window))
      if (interruption === 'fire') {
        assert.ok(host.start({ site: 'meadow-slope', size: 'patch' }).ok)
        host.end()
      }
      else {
        if (interruption === 'morning') at(120 / rate)
        else state.weather.rain = 1
        host.tick(tick)
      }
      at(-2)
      assert.ok(call(0).includes(following))
    }
  }
})

test('the brass dial and both streaks agree in real seconds at either day length', () => {
  const windows = new Set()
  for (const dayMinutes of [8, 60]) {
    for (let islandTime = 1200; islandTime < 1450; islandTime += 3) {
      const state = { islandTime, dayMinutes, events: {}, weather: weatherAt(islandTime) }
      const sky = nextPair(state)
      if (!sky) continue
      windows.add(sky.letter)
      assert.ok(sky.seconds >= nightWatch.lead && sky.seconds <= nightWatch.interval + nightWatch.lead)
      const now = motionTime(state)
      const first = nightWatch.first + Math.round((now + sky.seconds - nightWatch.first) / nightWatch.interval) * nightWatch.interval
      const peak = first + nightWatch.flight / 2
      assert.equal(fallingStar(first - 0.1), undefined)
      const a = fallingStar(peak), b = fallingStar(peak + nightWatch.echo)
      assert.ok(Math.abs(a.x - sky.azimuth) < 0.001 && Math.abs(b.x - sky.azimuth) < 0.001)
      assert.ok(a.drift * b.drift < 0)
      assert.equal(fallingStar(first + nightWatch.echo + nightWatch.flight + 0.1), undefined)
    }
  }
  assert.deepEqual(windows, new Set(['E', 'W', 'N']))
  assert.equal(fallingStar(0), undefined)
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
