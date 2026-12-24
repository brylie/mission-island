import assert from 'node:assert/strict'
import test from 'node:test'
import { schoolBellSound } from '../src/assets/audio/school-bell.ts'
import { civic } from '../src/assets/geometry/civic.ts'
import { schoolBellRope as rope, schoolLessons, schoolRoomPlan } from '../src/assets/geometry/school-room.ts'
import { shopfront } from '../src/assets/geometry/walk-in-shell.ts'
import { groundSurface } from '../src/audio/surface.ts'
import { bellArrival, hearSchoolBell, renderSchoolBell } from '../src/audio/school-bell.ts'
import { recipeRate } from '../src/audio/dsp.ts'
import { interactions } from '../src/interaction-options.ts'
import { readyToRing, schoolInteractions } from '../src/interactions/school.ts'
import { routeContactHeight } from '../src/route-contact.ts'
import { bellCaption, bellRungFor, bellSwing, strikeAt } from '../src/school-bell.ts'
import { belfry } from '../src/school-paving.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { roomFor } from '../src/walk-in-rooms.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const school = roomFor('school')
const local = (x, z) => school.place({ x, z })
const body = 0.4

// Every place a player can walk to from the flags outside, on a 10 cm grid.
function walkable() {
  const step = 0.1
  const key = (i, j) => `${i},${j}`
  const queue = [[0, Math.round(-5 / step)]]
  const seen = new Set([key(...queue[0])])
  for (const [i, j] of queue) {
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (seen.has(key(a, b)) || Math.abs(a * step) > 5 || Math.abs(b * step) > 5.2) continue
      if (!canOccupyGround(local(a * step, b * step), body, 0)) continue
      seen.add(key(a, b))
      queue.push([a, b])
    }
  }
  return queue.map(([i, j]) => ({ x: i * step, z: j * step }))
}

test('every chair, the rope, the board and each find can be reached on foot from the court', () => {
  const places = walkable()
  const near = ({ x, z }, reach) => places.some((at) => Math.hypot(at.x - x, at.z - z) <= reach && Math.abs(at.z) < 4)
  for (const [i, seat] of schoolRoomPlan.seats.entries()) assert.ok(near(seat, 1.1), `chair ${i}`)
  assert.ok(near(rope, rope.reach - 0.1))
  assert.ok(near(schoolLessons.board, schoolLessons.board.reach - 0.5))
  for (const { z } of schoolLessons.finds.things) assert.ok(near({ x: schoolLessons.finds.x, z }, schoolLessons.reach - 0.1))
})

test('the door stands clear of the porch posts, the slate and the windows', () => {
  const door = schoolRoomPlan.openings.find(({ sill }) => !sill)
  const { gable, slate, name } = civic.school
  const casing = door.w / 2 + shopfront.casing.w
  const post = gable.half - gable.stripe
  assert.ok(casing <= post - gable.stripe / 2 + 1e-9)
  const right = Math.min(...schoolRoomPlan.openings.filter(({ face, x }) => !face && x > 0).map(({ x, w }) => x - w / 2)) - shopfront.casing.w
  assert.ok(slate.x - (slate.width + slate.lip) / 2 > post + gable.stripe / 2)
  assert.ok(slate.x + (slate.width + slate.lip) / 2 < right)
  assert.ok(door.head + shopfront.casing.w < name.y - (name.height + name.rim) / 2)
})

test('the floor meets the flags and sounds like boards', () => {
  assert.equal(routeContactHeight(local(0, 0)), civic.school.forecourt.y)
  assert.equal(groundSurface(local(0, 0)), 'boards')
})

test('one pull rings the same bell for both players, and either can ring it again', (t) => {
  const at = local(rope.x - 0.6, rope.z - 0.4)
  const h = setup(t, { players: [player(0, at), player(1, local(0, -9))] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  const ring = (client) => client.request('interact', { choice: { action: 'ring-school' } })
  h.advance()
  assert.ok(interactions(a.state, a.player).some(({ action }) => action === 'ring-school'))
  ring(b)
  h.advance()
  assert.equal(a.state.schoolBell, undefined, 'the rope is out of reach from the court')
  ring(a)
  h.advance()
  const first = a.state.schoolBell
  assert.equal(typeof first, 'number')
  assert.equal(b.state.schoolBell, first)
  ring(a)
  h.advance()
  assert.equal(a.state.schoolBell, first, 'the bell has to slow down first')
  const [waiting] = schoolInteractions(a.state, a.player)
  assert.deepEqual([waiting.action, waiting.label], ['ring-school', rope.waiting], 'a second press stays on the rope')
  h.advanceUntil(() => readyToRing(a.state))
  Object.assign(h.game.tick().players[1], local(rope.x - 0.5, rope.z - 0.7))
  h.advance()
  ring(b)
  h.advance()
  assert.ok(a.state.schoolBell > first)
  assert.equal(a.state.schoolBell, b.state.schoolBell)
  h.advanceUntil(() => bellRungFor(a.state) === undefined)
  assert.equal(bellSwing(bellRungFor(a.state)), 0)
})

test('a find and the lesson tell only the player who looks', (t) => {
  const h = setup(t, { players: [player(0, local(3.6, -1.9)), player(1, local(-1.4, 2))] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  a.request('interact', { choice: { action: 'look-find', subject: 1 } })
  b.request('interact', { choice: { action: 'read-lesson' } })
  h.advance()
  const said = (client, text) => client.messages.some((message) => message.text === text)
  assert.ok(said(a, schoolLessons.finds.things[1].note))
  assert.ok(!said(b, schoolLessons.finds.things[1].note))
  assert.ok(said(b, schoolLessons.board.note))
})

test('the clapper strikes as the bell turns back', () => {
  for (const count of [0, 1, 2]) {
    const at = strikeAt(count)
    const lean = Math.abs(bellSwing(at))
    assert.ok(lean > Math.abs(bellSwing(at - 0.25)) && lean > Math.abs(bellSwing(at + 0.25)))
  }
  const out = renderSchoolBell()
  const loudness = (from, to) => Math.hypot(...out.slice(Math.round(from * recipeRate), Math.round(to * recipeRate)))
  assert.ok(out.every(Number.isFinite))
  assert.equal(loudness(0, strikeAt(0) - 0.02), 0)
  assert.ok(loudness(strikeAt(0), strikeAt(0) + 0.05) > 0)
})

test('further away the bell is later and fainter, from the same direction', () => {
  const ear = (metres) => ({ x: belfry.x, y: belfry.y, z: belfry.z - metres })
  const near = bellArrival(ear(34.3)), far = bellArrival(ear(343))
  assert.ok(Math.abs(near.delay - 0.1) < 1e-9)
  assert.ok(Math.abs(far.delay - 1) < 1e-9)
  assert.ok(far.gain < near.gain && far.gain > 0)
  assert.ok(far.position.z > ear(343).z)
  assert.equal(bellArrival(ear(schoolBellSound.reach + 1)), undefined)
  const { x, z } = local(0, 0)
  assert.ok(bellArrival({ x, y: 1.6, z }).gain < bellArrival({ x, y: 1.6, z: z - 5 }).gain)
})

test('the bell stays above the wind until the edge of its reach', () => {
  const gain = (metres) => bellArrival({ x: belfry.x, y: belfry.y, z: belfry.z - metres }).gain
  for (const metres of [200, 300, 375]) assert.ok(gain(metres) >= schoolBellSound.carry - 1e-9, `${metres} m`)
  assert.ok(gain(schoolBellSound.reach - 1) < 0.01)
})

test('a far player reads when the first stroke arrives, once, with or without sound', () => {
  const metres = 300
  const at = (age, z = belfry.z - metres) => ({ islandTime: 100 + age, schoolBell: 100, players: [{ id: 0, x: belfry.x, y: belfry.y, z }] })
  const due = strikeAt(0) + metres / schoolBellSound.speed
  assert.equal(bellCaption(at(due - 0.05), at(due - 0.1), 0), undefined)
  assert.equal(bellCaption(at(due + 0.02), at(due - 0.03), 0).label, rope.arrival)
  assert.equal(bellCaption(at(due + 0.07), at(due + 0.02), 0), undefined)
  assert.equal(bellCaption(at(strikeAt(0) + 0.05, belfry.z - 10), at(0.4, belfry.z - 10), 0), undefined)
})

test('beside a desk a plain E sits down, and the lesson is still there to aim at', (t) => {
  const h = setup(t, { players: [player(0, local(-0.4, 1.2)), player(1, local(0, -9))] })
  const a = h.join(tokens[0])
  h.advance()
  const actions = interactions(a.state, a.player).map(({ action }) => action)
  const lesson = actions.indexOf('read-lesson'), chair = actions.findIndex((action) => /sit/.test(action))
  assert.ok(chair >= 0 && (lesson < 0 || chair < lesson), actions.join())
})

test('the rope waits for the last stroke, so an old stroke never lands in a new swing', () => {
  assert.ok(rope.again > strikeAt(schoolBellSound.strikes.length - 1))
})

test('a late update still tells a far player that the bell has arrived', () => {
  const at = (age) => ({ islandTime: 100 + age, schoolBell: 100, players: [{ id: 0, x: belfry.x, y: belfry.y, z: belfry.z - 300 }] })
  const due = strikeAt(0) + 300 / schoolBellSound.speed
  // `at` fills in a pull, so take it out by hand for the snapshot from before it.
  const unrung = { ...at(-0.1), schoolBell: undefined }
  assert.equal(bellCaption(at(due + 0.2), unrung, 0)?.label, rope.arrival)
  assert.equal(bellCaption(at(due + 0.2), undefined, 0), undefined, 'a new visitor is not told of an old ring')
  assert.equal(bellCaption(at(due + 0.4), at(due + 0.2), 0), undefined)
})

test('a late pull joins the ring part way, and the sound follows a walking listener', () => {
  const played = [], places = [], gains = []
  let gone = 0
  const lane = { setPosition: (at) => places.push(at), setGain: (gain) => gains.push(gain), dispose: () => gone++ }
  const hear = hearSchoolBell({ now: () => 50, lane: () => lane, play: (_cue, options) => played.push(options) > 0 })
  const ear = (metres) => ({ x: belfry.x, y: belfry.y, z: belfry.z - metres })
  const at = (age) => ({ islandTime: 100 + age, schoolBell: 100 })
  hear(ear(100), { ...at(-1), schoolBell: undefined })
  assert.equal(played.length, 0)
  hear(ear(100), at(1.5))
  assert.equal(played.length, 1)
  assert.ok(played[0].join && Math.abs(played[0].at - (50 + 100 / schoolBellSound.speed - 1.5)) < 1e-9)
  hear(ear(85), at(3))
  assert.equal(played.length, 1, 'one ring for one pull')
  assert.ok(places.at(-1).z > ear(85).z, 'still ahead after a walk towards it')
  assert.ok(gains.at(-1) > gains[0])
  hear(ear(schoolBellSound.reach + 1), at(3.1))
  assert.equal(gains.at(-1), 0)
  hear(ear(85), at(20))
  assert.equal(gone, 1)
})

test('from the chair by the board you can read the lesson, and a plain E still stands up', (t) => {
  const board = roomFor('school').place(schoolLessons.board)
  const gap = (seat) => Math.hypot(seat.x - board.x, seat.z - board.z)
  const chair = roomFor('school').seats.toSorted((a, b) => gap(a) - gap(b))[0]
  const h = setup(t, { players: [player(0, local(-1.2, 3.42))] })
  const a = h.join(tokens[0])
  h.advance()
  a.request('interact', { choice: { action: 'sit-down', subject: chair.id } })
  h.advance()
  assert.equal(a.player.sitting, chair.id)
  const offered = interactions(a.state, a.player).map(({ action }) => action)
  assert.equal(offered[0], 'stand-up')
  assert.ok(offered.includes('read-lesson'), offered.join())
})
