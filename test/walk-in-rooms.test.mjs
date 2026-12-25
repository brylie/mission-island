import test from 'node:test'
import assert from 'node:assert/strict'
import { player, setup, tokens } from './support/game-harness.mjs'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { brassPockets } from '../src/assets/geometry/seabrook-post.ts'
import { teaRoomPlan, teaService } from '../src/assets/geometry/tea-room.ts'
import { cupHeldUp, readyToSip, teaHint, teaInteractions } from '../src/interactions/tea.ts'
import { distanceToRoads, footpaths, walkways } from '../src/routes.ts'
import { islandRocks, islandTrees } from '../src/scenery.ts'
import { canOccupyGround, canWalkAt } from '../src/simulation/movement.ts'
import { cushionFor, withinReach } from '../src/sitting.ts'
import { visibleArm } from '../src/camera-clearance.ts'
import { besideSubject } from '../src/interaction-options.ts'
import { groundSurface, footGround } from '../src/audio/surface.ts'
import { motionTime } from '../src/weather.ts'
import { doorDistance, roomAt, roomCeiling, roomSeats, roomWalls, walkInRooms } from '../src/walk-in-rooms.ts'
import { buildings } from '../src/world.ts'
import { greenHomes, publicBuildings } from '../src/worlds/starter/layout/places.ts'
import { oddJobCatalog } from '../src/worlds/starter/layout/odd-jobs.ts'
import { starterResidents } from '../src/worlds/starter/residents.ts'

const body = 0.34
const room = walkInRooms.find(({ building }) => building.frontage === 'tea')
const local = (x, z) => room.place({ x, z })
const act = (client, action, subject) => client.request('interact', { choice: { action, subject } })
const village = [...publicBuildings, ...greenHomes].filter(({ x }) => x > 0)

function door({ x, z, w, d, heading = 0 }, out) {
  const reach = d / 2 + out
  assert.ok(w > 0)
  return { x: x - Math.sin(heading) * reach, z: z - Math.cos(heading) * reach }
}

test('Seabrook gives each destination floor to walk in and air around it', () => {
  // The floors these buildings had before anyone could go inside.
  const before = { hall: 30, ines: 30, tea: 16, clinic: 25, school: 16, gardener: 30, weaver: 30, boatwright: 30, baker: 25, keeper: 25 }
  for (const { frontage, w, d } of village) {
    if (frontage === 'market') continue
    assert.ok(w * d >= 2 * before[frontage], `${frontage} has ${w * d} m²`)
  }
  for (const a of village) {
    for (const b of village) {
      if (a === b) continue
      const gap = Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.z - b.z) - (a.d + b.d) / 2)
      assert.ok(gap > 3.8, `${a.frontage} and ${b.frontage} stand ${gap.toFixed(2)} m apart`)
    }
  }
})

test('every village door has a clear landing, and no rock, tree, road or path runs into a wall', () => {
  for (const home of village) {
    const inside = ({ x, z }, room = 0) => Math.abs(x - home.x) < home.w / 2 + room && Math.abs(z - home.z) < home.d / 2 + room
    // The hall and clinic counters fill part of their own fronts.
    if (!['hall', 'clinic', 'market'].includes(home.frontage)) {
      for (const side of [-0.45, 0.45]) {
        const at = door(home, 0.9)
        const heading = home.heading ?? 0
        const spot = { x: at.x + Math.cos(heading) * side, z: at.z - Math.sin(heading) * side }
        assert.ok(canWalkAt(spot, body, 0), `${home.frontage} landing ${JSON.stringify(spot)}`)
      }
    }
    assert.ok(!islandRocks().some((rock) => inside(rock, rock.size / 2)), home.frontage)
    assert.ok(!islandTrees().some((tree) => inside(tree, 1)), home.frontage)
    assert.ok(distanceToRoads(home) > Math.min(home.w, home.d) / 2 + 3)
    for (const path of [...footpaths, ...walkways]) {
      for (let i = 1; i < path.points.length; i++) {
        const [a, b] = [path.points[i - 1], path.points[i]]
        for (let t = 0; t <= 20; t++) assert.ok(!inside({ x: a.x + (b.x - a.x) * t / 20, z: a.z + (b.z - a.z) * t / 20 }, 0.05), `${path.name} enters ${home.frontage}`)
      }
    }
  }
})

test('every odd job stop stays outside the buildings, and each delivery waits by its own door', () => {
  const beside = ({ x, z }, home, room) => Math.abs(x - home.x) < home.w / 2 + room && Math.abs(z - home.z) < home.d / 2 + room
  for (const { sites } of oddJobCatalog) {
    for (const { name, at, home, spots } of sites) {
      for (const stop of [at, home, ...spots].filter(Boolean)) {
        assert.ok(!village.some((house) => beside(stop, house, body)), `${name} ${stop.x}, ${stop.z}`)
      }
      const door = village.find(({ frontage }) => home?.name === (frontage === 'tea' ? 'tea room step' : `${frontage} step`))
      if (door) assert.ok(beside(home, door, 2) && canWalkAt(home, body, 0), home.name)
    }
  }
})

test('brass pockets hang on their buildings and residents can walk their routes', () => {
  for (const [name, pocket] of Object.entries(brassPockets)) {
    const home = buildings.find(({ frontage }) => frontage === (name === 'post' ? 'hall' : name))
    const gap = Math.max(Math.abs(pocket.x - home.x) - home.w / 2, Math.abs(pocket.z - home.z) - home.d / 2)
    assert.ok(gap > 0 && gap < 0.4, `${name} pocket stands ${gap.toFixed(2)} m from its wall`)
  }
  for (const { id, schedule } of starterResidents) {
    if (id === 'wren') continue
    const stops = schedule.route({}).map(({ point }) => point)
    for (let i = 1; i < stops.length; i++) {
      for (let t = 0; t <= 24; t++) {
        const at = { x: stops[i - 1].x + (stops[i].x - stops[i - 1].x) * t / 24, z: stops[i - 1].z + (stops[i].z - stops[i - 1].z) * t / 24 }
        for (const home of village) {
          assert.ok(Math.abs(at.x - home.x) > home.w / 2 || Math.abs(at.z - home.z) > home.d / 2, `${id} walks through ${home.frontage}`)
        }
      }
    }
  }
})

test('the tea room opens at its door and is solid everywhere else', () => {
  const front = -room.building.d / 2
  for (let z = front - 1; z < 1.2; z += 0.1) assert.ok(canOccupyGround(local(0, z), body, 0), `aisle ${z}`)
  for (const x of [-2.75, -1.4, 1.4, 2.75]) assert.ok(!canOccupyGround(local(x, front + 0.08), body, 0), `front wall ${x}`)
  assert.ok(!canOccupyGround(local(0, -front - 0.08), body, 0))
  assert.ok(!canOccupyGround(local(-room.building.w / 2 + 0.08, 0), body, 0))
  for (const fitting of room.fittings) assert.ok(!canOccupyGround(fitting, body, 0), fitting.id)
  // The staff side, both window tables and the quiet corner.
  for (const [x, z] of [[-2, 3.1], [0.4, 3.1], [-2.5, -1.75], [2.5, -1.75], [2, 1.7]]) assert.ok(canOccupyGround(local(x, z), body, 0), `${x}, ${z}`)
  assert.ok(Number.isFinite(roomCeiling(local(0, 0))) && roomCeiling(local(0, front - 1)) === Infinity)
  const spans = roomWalls(room.building, teaRoomPlan).filter(({ from }) => !from)
  assert.ok(spans.every(({ w, d }) => w > 0 && d > 0))
})

test('a crew member walks in from the pavement and stops at the counter', (t) => {
  const h = setup(t, { players: [player(0, local(0, -5.6))] })
  const a = h.join(tokens[0])
  h.hold(a, 90, { z: 1, heading: 0 })
  assert.equal(roomAt(a.player), room)
})

test('two crewmates pour at once, share a table and raise the same cups on both screens', (t) => {
  const pour = local(-2, 1.35)
  const h = setup(t, { players: [player(0, { ...pour, x: pour.x - 0.5 }), player(1, { ...pour, x: pour.x + 0.5 })] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  act(a, 'pour-tea', 0)
  act(b, 'pour-tea', 2)
  h.advance()
  assert.deepEqual(a.state.players.map(({ tea }) => tea), [{ blend: 0, sips: teaService.sips }, { blend: 2, sips: teaService.sips }])
  assert.deepEqual(a.state.players.map(({ tea }) => tea), b.state.players.map(({ tea }) => tea))
  const [west, east] = room.seats
  const saved = h.game.snapshotForSave()
  assert.ok(saved.crew.every(({ player: p }) => !p.tea), 'a cup is not saved')
  assert.equal(west.table, east.table)
  const table = { ...a.state, players: a.state.players.map((p, i) => ({ ...p, sitting: [west, east][i].id })) }
  assert.equal(teaInteractions(table, table.players[0])[0].label, 'Raise a cup together')
})

test('sitting with a cup allows one sip at a time, and standing with an empty cup returns it', (t) => {
  const seat = room.seats[7]
  const h = setup(t, { players: [player(0, local(-1.4, 1.35))] })
  const a = h.join(tokens[0])
  h.advance()
  act(a, 'pour-tea', 2)
  h.advance()
  h.hold(a, 9, { z: -1, heading: Math.PI })
  h.input(a)
  h.advance()
  act(a, 'sit-down', seat.id)
  h.advance()
  assert.equal(a.player.sitting, seat.id)
  act(a, 'sip-tea')
  act(a, 'sip-tea')
  h.advance()
  assert.equal(a.player.tea.sips, teaService.sips - 1)
  for (let i = 1; i < teaService.sips; i++) {
    h.advanceUntil(() => readyToSip(a.state, a.player.tea))
    act(a, 'sip-tea')
    h.advance()
  }
  assert.equal(a.player.tea.sips, 0)
  act(a, 'stand-up')
  h.advance(2)
  assert.equal(a.player.tea, undefined)
})

test('every drink has its own target at the counter, and both lattes reach both screens', (t) => {
  const { blends, aim, reach } = teaService
  const along = blends.map(({ x }) => x).sort((a, b) => a - b)
  assert.ok(along.every((x, i) => !i || x - along[i - 1] > aim * 2), 'two tins never share a target')
  const h = setup(t, { players: [player(0, local(-2, 1.35)), player(1, local(-1.1, 1.35))] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  const middle = teaInteractions(a.state, a.player).filter(({ action }) => action === 'pour-tea')
  assert.equal(middle.length, blends.length, `all drinks are within ${reach} m from the middle of the counter`)
  const [matcha, chai] = ['matcha', 'chai'].map((id) => blends.findIndex((blend) => blend.id === id))
  act(a, 'pour-tea', matcha)
  act(b, 'pour-tea', chai)
  h.advance()
  for (const { state } of [a, b]) assert.deepEqual(state.players.map(({ tea }) => tea.blend), [matcha, chai])
})

test('a cup stays in the room, and a chair holds one person', (t) => {
  const h = setup(t, { players: [player(0, local(0, 1.35)), player(1, local(-2, 1.35))] })
  const a = h.join(tokens[0])
  h.join(tokens[1])
  h.advance()
  const nearest = teaService.blends.length - 1
  act(a, 'pour-tea', nearest)
  h.advance()
  assert.ok(!a.player.tea, 'the tins are out of reach from the aisle')
  h.hold(a, 8, { x: -1, heading: -Math.PI / 2 })
  act(a, 'pour-tea', nearest)
  h.advance()
  assert.ok(a.player.tea)
  h.hold(a, 8, { x: 1, heading: Math.PI / 2 })
  h.hold(a, 90, { z: -1, heading: Math.PI })
  assert.equal(roomAt(a.player), undefined)
  assert.equal(a.player.tea, undefined)
  const seat = room.seats[0]
  const nearby = { ...a.player, x: seat.x, z: seat.z + 0.7 }
  assert.ok(withinReach(a.state, nearby).some(({ id }) => id === seat.id))
  const filled = { ...a.state, players: a.state.players.map((p, i) => i ? { ...p, sitting: seat.id } : p) }
  assert.ok(!withinReach(filled, nearby).some(({ id }) => id === seat.id))
  assert.equal(cushionFor(a.state, seat.id).x, seat.x)
  assert.equal(new Set(roomSeats.map(({ id }) => id)).size, roomSeats.length)
})

test('an older save wakes up outside the larger buildings, once', (t) => {
  const h = setup(t, { players: [player(0)] })
  h.advance()
  const old = h.game.snapshotForSave()
  delete old.broadStreet
  // A truck left on the grass where the schoolhouse now stands, and a sleeper in Ines's new kitchen.
  Object.assign(old.world.truck, { x: 21.5, z: 51 })
  Object.assign(old.crew[0].player, { x: 26, z: 1 })
  const moved = prepareJuniperSave(old)
  const outside = (point, radius) => village.every(({ x, z, w, d }) => Math.abs(point.x - x) > w / 2 + radius || Math.abs(point.z - z) > d / 2 + radius)
  assert.ok(outside(moved.world.truck, 2) && outside(moved.crew[0].player, 0.3))
  assert.equal(moved.broadStreet, true)
  assert.equal(prepareJuniperSave(moved), moved)
  assert.equal(old.world.truck.x, 21.5, 'the file on disk is left alone')
})

test('the camera closes in at the door and leaves a walk past the wall alone', () => {
  const { w, d } = room.building
  const from = (x, z) => doorDistance(room, room.place({ x, z }))
  assert.ok(from(0, 0) < 0)
  assert.ok(Math.abs(from(0, -d / 2 - 0.5) - 0.5) < 1e-9)
  assert.ok(from(w / 2 + 1, 0) > 4 && from(0, d / 2 + 1) > 8)
  // The same room across the street, with its door to the north.
  const mirrored = { ...room, facing: -1 }
  const { x, z } = room.building
  assert.ok(Math.abs(doorDistance(mirrored, { x, z: z + d / 2 + 0.5 }) - 0.5) < 1e-9)
  assert.ok(doorDistance(mirrored, { x, z: z - d / 2 - 0.5 }) > 8)
})

test('the second press of a toast lifts both cups on one tick, and a lone cup comes down as a sip', (t) => {
  const pour = local(-2, 1.35)
  const h = setup(t, { players: [player(0, { ...pour, x: pour.x - 0.5 }), player(1, { ...pour, x: pour.x + 0.5 })] })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  act(a, 'pour-tea', 0)
  act(b, 'pour-tea', 2)
  h.advance()
  assert.equal(teaHint(a.player), 'Carry your tea to a chair')
  const state = h.game.tick()
  for (const [i, { x, z, id }] of room.seats.slice(6).entries()) Object.assign(state.players[i], { x, z, sitting: id })
  h.advance()
  assert.equal(teaInteractions(state, state.players[0])[0].label, 'Raise a cup together')
  act(a, 'sip-tea')
  h.advance()
  assert.ok(cupHeldUp(a.player.tea) && a.player.tea.sips === teaService.sips, 'the first cup waits')
  assert.equal(teaInteractions(state, state.players[1])[0].label, 'Join the toast')
  act(b, 'sip-tea')
  h.advance()
  const [first, second] = b.state.players.map(({ tea }) => tea)
  assert.deepEqual([first.sips, second.sips], [teaService.sips - 1, teaService.sips - 1])
  assert.equal(first.sippedAt, second.sippedAt)
  h.advanceUntil(() => readyToSip(a.state, a.player.tea))
  act(a, 'sip-tea')
  h.advance()
  h.advanceUntil(() => !cupHeldUp(a.player.tea), 60 * 12)
  assert.deepEqual(a.state.players.map(({ tea }) => tea.sips), [teaService.sips - 2, teaService.sips - 1])
  h.advanceUntil(() => readyToSip(a.state, a.player.tea))
  act(a, 'sip-tea')
  h.advance()
  assert.equal(teaInteractions(state, state.players[0])[0].label, 'Drink without waiting')
  act(a, 'sip-tea')
  h.advance()
  assert.ok(cupHeldUp(a.player.tea), 'a double press keeps the cup up')
  h.advanceUntil(() => motionTime(a.state) - a.player.tea.raisedAt > teaService.toast.rise)
  act(a, 'sip-tea')
  h.advance()
  assert.equal(a.player.tea.sips, teaService.sips - 3)
  state.players[0].tea.sips = 1
  state.players[1].tea.sips = 0
  assert.equal(teaInteractions(state, state.players[0])[0].label, 'Take a sip', 'an empty cup cannot be raised')
})

test('indoors a player hears tiles, cannot note a bird on the roof and is told when the cup goes back', (t) => {
  const h = setup(t, { players: [player(0, local(-2, 1.35))] })
  const a = h.join(tokens[0])
  h.advance()
  assert.equal(groundSurface(local(0, 0)), 'pavement')
  assert.equal(footGround(local(0, 0), { y: 0, grounded: true, seat: null }, 1).damp, false)
  assert.equal(besideSubject(a.state, a.player), undefined)
  act(a, 'pour-tea', 1)
  h.advance()
  Object.assign(h.game.tick().players[0], local(0, -7))
  h.advance()
  assert.equal(a.player.tea, undefined)
  assert.ok(a.messages.some(({ text }) => text === teaService.returned))
})

test('window glass stops the lens from every chair and lets the reticle through', () => {
  for (const seat of room.seats) {
    const eye = { x: seat.x, y: 1.3, z: seat.z }
    const street = { x: seat.x, y: 1.6, z: room.building.z - room.building.d / 2 - 2 }
    const at = eye.z + (street.z - eye.z) * visibleArm(eye, street)
    assert.ok(at > room.building.z - room.building.d / 2, `chair ${seat.id}`)
  }
  const eye = { x: local(-2.75, 0).x, y: 1.5, z: local(0, -1).z }
  assert.equal(visibleArm(eye, { ...eye, z: eye.z - 6 }, 'aim'), 1)
})

test('chairs keep their numbers when another room opens', () => {
  assert.deepEqual(room.seats.map(({ id }) => id), [100, 101, 102, 103, 104, 105, 106, 107])
  assert.ok(walkInRooms.every(({ seats }) => seats.length <= 20))
})
