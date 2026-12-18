import assert from 'node:assert/strict'
import { test } from 'node:test'
import { guidedWalk } from '../src/guided-walk.ts'
import { validWest } from '../server/west-walk.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { walkingHeight } from '../src/terrain.ts'
import { westBends, westPine, westVisitor, westLength, westReachM, westTarget } from '../src/west-walk.ts'
import { tickSeconds } from '../src/simulation/host-clock.ts'
import { crewWalkSpeed, distance } from '../src/world.ts'

test('a different path passes the pin ahead of the turn but keeps the walker on the path', () => {
  const corner = { x: 20, z: 0 }, end = { x: 20, z: -16 }
  const route = guidedWalk([{ x: 0, z: 0 }, corner, corner, end])
  assert.equal(route.length, 36)
  assert.equal(route.at(3).next, corner)
  assert.equal(route.at(18).next, end)
  assert.equal(route.at(18).z, 0)
  assert.ok(route.at(19).ahead({ x: 20, z: -3 }))
  assert.equal(route.at(19).ahead({ x: 20, z: -12 }), false)
  assert.equal(route.at(19).ahead({ x: 13, z: -3 }), false)
  assert.equal(route.at(19).ahead({ x: 20, z: 3 }), false)
  assert.equal(route.at(16).ahead(route.at(29)), false, 'too far along the trail despite being in earshot')
  assert.equal(route.at(19).ahead({ x: 27, z: -7 }), false, 'outside both corridors')
  assert.equal(route.at(19).ahead(route.at(19)), false)
  assert.equal(route.at(19).ahead(route.at(18)), false)
  for (const lead of [4, 8, 10, 11.9]) {
    for (let along = 0; along < route.length; along += 0.25) {
      const leader = route.at(along + lead) ?? end
      assert.ok(route.at(along).ahead(leader), 'stalled at ' + along + ' with lead ' + lead)
    }
  }
  assert.equal(route.at(20).ahead({ x: 20, z: -5 }), true)
  assert.equal(route.at(20).ahead({ x: 20, z: 5 }), false)
  assert.equal(route.at(20).ahead({ x: 28, z: -5 }), false)
  assert.equal(route.at(20).ahead(end), false)
  assert.equal(route.at(35).ahead(end), true)
  assert.equal(route.at(36), undefined)
})

test('a player behind the walker cannot start a switchback', () => {
  const route = guidedWalk([{ x: 0, z: 0 }, { x: 20, z: 0 }, { x: 10, z: 2 }])
  assert.equal(route.at(18).ahead(route.at(24)), false)
  assert.equal(route.at(18).ahead(route.at(18)), false)
})

test('both strips vary the walk, and every approach stays clear at walking height', () => {
  for (const first of [0, 1]) for (const second of [0, 1]) {
    const strips = [first, second]
    const outing = { along: 0, guiding: true, practice: false }
    const west = { strips, clearedAt: 0, markedAt: 0, kit: true, outing, revision: 1 }
    const state = { greenLife: { west }, players: [] }
    let previous = westPine
    const closest = [Infinity, Infinity]
    for (; outing.along < westLength(strips); outing.along += 0.16) {
      const current = westVisitor(state)
      assert.ok(canOccupyGround(current, 0.4, 0))
      assert.ok(Math.abs(walkingHeight(current) - walkingHeight(previous)) < 0.27)
      westBends.forEach(({ spots }, index) => {
        closest[index] = Math.min(closest[index], distance(current, spots[strips[index]]))
      })
      previous = current
    }
    assert.ok(closest.every((gap) => gap > 0.35 && gap <= 1.1))
    assert.equal(validWest(west, 0), false, 'impossible route distance')
    assert.equal(validWest({ ...west, strips: [1, 2], outing: undefined }, 0), false)
  }
})

test('only walkers can advance Jo or point the pin ahead', () => {
  const west = { kit: true, strips: [1, 0], outing: { guiding: true, along: 0 } }
  for (const override of [{ sitting: 0 }, { seat: 'driver' }, { grounded: false }, { swimming: true }, { truckSurface: 'bed' }, { sleeping: true }, { connected: false }]) {
    const player = { connected: true, grounded: true, x: westPine.x - 3, z: westPine.z + 3, ...override }
    const state = { greenLife: { west }, players: [player] }
    assert.equal(westVisitor(state).moving, false)
    assert.equal(distance(westTarget(state), westPine), 0)
  }
})

test('Jo leaves walking room, closes a longer gap and settles within reach on a pause', () => {
  const outing = { along: 0, guiding: true }
  const west = { strips: [1, 0], outing }
  const guide = { ...westPine, connected: true, grounded: true }
  const state = { greenLife: { west }, players: [guide] }
  const start = westVisitor(state)
  const place = (m) => Object.assign(guide, {
    x: start.x + Math.sin(start.heading) * m,
    z: start.z + Math.cos(start.heading) * m,
  })
  place(13)
  assert.equal(westVisitor(state).moving, false)
  place(10)
  assert.ok(westVisitor(state).pace > crewWalkSpeed)
  let steps = 0
  for (let tick = 1; tick <= 60; tick++) {
    place(tick * crewWalkSpeed * tickSeconds)
    const jo = westVisitor(state)
    if (!jo.moving) assert.equal(steps, 0, 'no stop-start while the guide walks')
    else {
      steps++
      outing.along += jo.pace * tickSeconds
    }
  }
  assert.ok(steps > 45)
  assert.ok(distance(guide, westVisitor(state)) > 3)
  for (let tick = 0; tick < 30; tick++) outing.along += westVisitor(state).pace * tickSeconds
  const rest = westVisitor(state)
  assert.equal(rest.moving, false)
  assert.ok(distance(guide, rest) <= westReachM)
  assert.ok(distance(guide, rest) > 1.7)
})
