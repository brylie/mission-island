import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../server/game.ts'
import { advanceIsland, hostPace, setPace } from '../server/island-clock.ts'
import { setup, player, tokens } from './support/game-harness.mjs'
import { berths } from '../src/boat-loft.ts'
import { calendarRate, daySeconds, eveningHour, motionTime, motionWeather, quickDay, summerDay, weatherAt } from '../src/weather.ts'
import { residentAt, secondsAtIslandHour } from '../src/residents/schedule.ts'
import { kit } from '../src/worlds/starter/residents/kit.ts'
import { defaultInteraction } from '../src/interaction-options.ts'

const fall = secondsAtIslandHour(eveningHour)
const round = (x) => Math.round(x * 1000)
const beds = () => berths.map(({ x, z }, id) => player(id, { x: x + (id ? -1.15 : 1.15), z }))

test('fresh normal hosts use long days, legacy worlds and test runs retain the quick pace', () => {
  assert.equal(hostPace(undefined, false), summerDay)
  assert.equal(hostPace(undefined, true), undefined)
  assert.equal(hostPace('15', true), 15)
  for (const bad of ['0', '14.5', 'Infinity', '70', 'one']) assert.throws(() => hostPace(bad, false))
  const game = createGame({ dayMinutes: hostPace(undefined, false) })
  const before = motionTime(game.tick())
  for (let i = 0; i < 29; i++) game.tick()
  const state = game.tick()
  assert.equal(round(motionTime(state) - before), 1000)
  assert.equal(round(state.islandTime), round(31 / 30 * calendarRate(summerDay)))
  const save = game.snapshotForSave()
  assert.equal(save.dayMinutes, summerDay)
  const fresh = createGame({ save }).tick()
  assert.equal(round(fresh.islandTime - save.islandTime), round(calendarRate(summerDay) / 30))
  delete save.dayMinutes
  assert.equal(createGame({ save }).tick().dayMinutes, quickDay)
})

test('both footboards can be used from the front path without threading the side gap', (t) => {
  const ends = berths.map(({ x, z }, id) => player(id, { x, z: z - 1.67 }))
  const h = setup(t, { players: ends, arrange(save) {
    save.islandTime = secondsAtIslandHour(19)
  } })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  for (const c of [a, b]) {
    assert.equal(defaultInteraction(c.state, c.player)?.action, 'sleep')
    c.request('interact')
  }
  h.advance()
  assert.equal(a.state.islandTime, daySeconds)
  assert.equal(b.state.islandTime, daySeconds)
})

test('in a summer day both players agree to rest, can cancel, or can wait out the evening on their own', (t) => {
  const h = setup(t, { players: beds(), arrange(save) {
    save.islandTime = daySeconds / 4
    save.dayMinutes = summerDay
  } })
  const a = h.join(tokens[0])
  const b = h.join(tokens[1])
  for (const c of [a, b]) assert.equal(defaultInteraction(c.state, c.player).action, 'wait-for-dusk')
  a.request('interact')
  h.advance()
  assert.equal(b.state.players[0].sleeping, true)
  assert.ok(b.state.weather.hour < 13)
  h.input(a, { z: 1 })
  h.advance()
  assert.equal(a.player.sleeping, false)
  h.input(a)
  b.request('interact')
  h.advance()
  a.request('interact')
  h.advance()
  assert.equal(round(a.state.islandTime), round(fall))
  assert.equal(a.state.islandTime, b.state.islandTime)
  assert.ok(b.state.players.every((p) => !p.sleeping))
  assert.notEqual(defaultInteraction(b.state, b.player)?.action, 'wait-for-dusk')
  const later = h.game.snapshotForSave()
  later.islandTime = secondsAtIslandHour(19)
  const solo = setup(t, { saved: later })
  const soloB = solo.join(tokens[1])
  soloB.request('interact')
  solo.advance()
  assert.equal(soloB.state.islandTime, daySeconds)
  assert.equal(soloB.player.sleeping, false)
  soloB.request('interact')
  solo.advance()
  assert.equal(round(soloB.state.islandTime), round(daySeconds + fall))
})

test('farm growth, walking pace, short timers and water motion do not slow with the sun', () => {
  const world = (dayMinutes, islandTime) => ({ dayMinutes, islandTime, players: [], farm: ['watered'], items: [], weather: weatherAt(islandTime) })
  const noon = secondsAtIslandHour(12)
  for (const minutes of [quickDay, 15, summerDay]) {
    const state = world(minutes, noon)
    const growth = [0]
    advanceIsland(state, growth, 1)
    assert.equal(round(growth[0]), 1000)
    assert.equal(round(motionTime(state) - noon / calendarRate(minutes)), 1000)
    assert.equal(round(motionWeather(minutes)(motionTime(state)).hour), round(state.weather.hour))
    const start = secondsAtIslandHour(kit.schedule.departs)
    const now = residentAt(kit.schedule, world(minutes, start + calendarRate(minutes)))
    const quick = residentAt(kit.schedule, world(quickDay, start + 1))
    assert.deepEqual([round(now.x), round(now.z)], [round(quick.x), round(quick.z)])
  }
  const state = { islandTime: 50, materialsWork: { readyAt: { timber: 53, stone: 23 } } }
  setPace(state, quickDay, summerDay)
  assert.equal(state.materialsWork.readyAt.stone, 23)
  assert.equal(round(state.materialsWork.readyAt.timber), 50400)
  setPace(state, summerDay, quickDay)
  assert.equal(round(state.materialsWork.readyAt.timber), 53000)
})

test('night votes expire at dawn even if the other player leaves on the last tick', () => {
  const state = { islandTime: daySeconds - 0.001, players: [{ connected: true, sleeping: true }], farm: [], items: [], weather: weatherAt(daySeconds - 0.001) }
  assert.equal(advanceIsland(state, [], 1 / 30), undefined)
  assert.ok(state.weather.hour < 7)
  assert.equal(state.players[0].sleeping, false)
})
