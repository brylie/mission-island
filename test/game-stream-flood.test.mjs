import assert from 'node:assert/strict'
import test from 'node:test'
import { fordFlowAt, inFloodedChannel, stormOn } from '../src/stream-flow.ts'
import { gradedRoads } from '../src/roads.ts'
import { streamBed, streamLines } from '../src/stream-lines.ts'
import { groundHeight } from '../src/terrain.ts'
import { daySeconds } from '../src/weather.ts'
import { starterFords } from '../src/worlds/starter/layout/fords.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

// A crew on foot meets Alder Creek at the ford on the west track: on a dry day they wade across;
// in the cloudburst the water runs too deep and fast, and the host turns them back with a notice.

const [ford] = starterFords
const eastBank = { x: ford.at.x + 14, z: ford.at.z + 3 }
const westBank = { x: ford.at.x - 14, z: ford.at.z - 1 }
const searchStepS = 2

// The island time of the worst flood at the ford on the nth storm-pattern day.
function worstOn(day) {
  let worst = { rating: -Infinity, at: 0 }
  for (let at = day * daySeconds; at < (day + 1) * daySeconds; at += searchStepS) {
    const { rating } = fordFlowAt(ford.id, at)
    if (rating > worst.rating) worst = { rating, at }
  }
  return worst
}

function crossing(t, islandTime) {
  const h = setup(t, {
    players: [player(0, eastBank)],
    arrange(save) {
      save.islandTime = islandTime
    },
  })
  const a = h.join(tokens[0])
  for (let tick = 0; tick < 240 && a.player.x > westBank.x; tick++) {
    const dx = westBank.x - a.player.x, dz = westBank.z - a.player.z, length = Math.hypot(dx, dz)
    h.input(a, { x: dx / length, z: dz / length })
    h.advance()
  }
  return a
}

test('a storm pattern brings one cloudburst that floods the ford, and other days leave it wadeable', () => {
  const cloudburst = [...Array(9).keys()].filter((day) => stormOn(day * daySeconds + daySeconds / 2)?.name === 'cloudburst')
  assert.deepEqual(cloudburst, [7])
  assert.ok(fordFlowAt(ford.id, worstOn(7).at).closed, 'the cloudburst closes the ford')
  for (const day of [0, 1, 2, 4]) assert.ok(!fordFlowAt(ford.id, worstOn(day).at).closed, `day ${day} leaves the ford open`)
})

test('the high road crosses above its streams when Alder Ford floods', () => {
  const { at } = worstOn(7)
  const road = gradedRoads().find(({ id }) => id === 'headwaters')
  assert.ok(inFloodedChannel(ford.at, at))
  assert.ok(road.profile.every((p) => !inFloodedChannel(p, at)))
  const crossings = streamLines.flat().filter((p) => road.profile.some((r) => Math.abs(r.x - p.x) < 1 && Math.abs(r.z - p.z) < 1))
  assert.ok(crossings.some((p) => groundHeight(p) > 24), 'includes the upper pair in the compressed hills')
  for (const p of crossings) assert.ok(groundHeight(p) - streamBed(p) >= 0.39)
  assert.equal(streamBed(ford.at), groundHeight(ford.at))
})

test('the crew wades the ford on a dry day', (t) => {
  const dry = 2 * daySeconds + daySeconds / 2
  const a = crossing(t, dry)
  assert.ok(a.player.x <= westBank.x + 0.5, `reached the west bank, at ${a.player.x.toFixed(1)}`)
  assert.ok(!a.messages.some(({ type }) => type === 'stream-flood'))
})

test('in the cloudburst the host turns the crew back at the flooded ford and says why', (t) => {
  const { at } = worstOn(7)
  const a = crossing(t, at)
  assert.ok(a.player.x > ford.at.x, `stopped on the east bank, at ${a.player.x.toFixed(1)}`)
  assert.ok(!inFloodedChannel(a.player, a.state.islandTime), 'never stepped into the flood')
  // Told why, but not on every step: at most once every few seconds of pushing against it.
  const notices = a.messages.filter(({ type }) => type === 'stream-flood').length
  assert.ok(notices >= 1 && notices <= 2, `${notices} flood notices`)
})

// The ford's closure: every island second the cloudburst keeps it shut, from a little before.
function closureOn(day) {
  let from, to
  for (let at = day * daySeconds; at < (day + 1) * daySeconds; at++) {
    if (!fordFlowAt(ford.id, at).closed) continue
    from ??= at
    to = at
  }
  return { from, to }
}

test('nobody who starts on the east bank crosses the flood, down to the sea, or as it rises', (t) => {
  const { from, to } = closureOn(7)
  // From the ford down to the mouth, walking straight west; the water's edge is at about z 220.
  for (const z of [234, 228, 225, 222]) {
    for (const x of [-416, -423]) {
      const h = setup(t, {
        players: [player(0, { x, z })],
        arrange(save) {
          save.islandTime = from - 4
        },
      })
      const a = h.join(tokens[0])
      let crossedInFlood = false
      // Waits for the water to close, then pushes west until it opens.
      while (a.state.islandTime < to) {
        const closed = a.state.islandTime > from + 1
        h.input(a, { x: closed ? -1 : 0, z: 0 })
        h.advance()
        crossedInFlood ||= closed && a.player.x < westBank.x + 2
      }
      assert.ok(!crossedInFlood, `from (${x}, ${z}) the crew crossed the flood`)
    }
  }
})

test('anyone caught in mid-stream can wade out to a bank', (t) => {
  const { at } = worstOn(7)
  for (let x = ford.at.x - 6; x <= ford.at.x + 8; x += 1) {
    const start = { x, z: ford.at.z }
    if (!inFloodedChannel(start, at)) continue
    const escapes = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7]].some(([dx, dz]) => {
      const h = setup(t, {
        players: [player(0, start)],
        arrange(save) {
          save.islandTime = at
        },
      })
      const a = h.join(tokens[0])
      for (let tick = 0; tick < 120; tick++) {
        h.input(a, { x: dx, z: dz })
        h.advance()
        if (!inFloodedChannel(a.player, a.state.islandTime)) return true
      }
      return false
    })
    assert.ok(escapes, `stuck at x ${x}`)
  }
})

test('a flood elsewhere leaves anyone free to turn where they stand', (t) => {
  const h = setup(t, {
    players: [player(0, { x: 25.88, z: -8.86, heading: 0 })],
    arrange(save) {
      save.islandTime = worstOn(7).at
    },
  })
  const a = h.join(tokens[0])
  h.input(a, { x: 1, z: 0 })
  h.advance()
  assert.ok(Math.abs(a.player.heading - Math.PI / 2) < 0.01, `heading ${a.player.heading}`)
})
