import test from 'node:test'
import assert from 'node:assert/strict'
import { tokens, player, setup } from './support/game-harness.mjs'
import { loft } from '../src/assets/geometry/boat-loft.ts'
import { patioPreview } from '../src/assets/recipes/yard-preview.ts'
import { berths, cleats } from '../src/boat-loft.ts'
import { patios, rooms } from '../src/garden-sites.ts'
import { firstGreen } from '../src/green-life.ts'
import { defaultInteraction } from '../src/interaction-options.ts'
import { daySeconds } from '../src/weather.ts'
import { validLantern } from '../server/boat-loft.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'

const near = (i) => ({ x: cleats[i].x, z: cleats[i].z - 1 })
const home = (t) => setup(t, { players: [player(0, near(0)), player(1, near(1))] })
function act(client, action) {
  const interaction = defaultInteraction(client.state, client.player)
  assert.equal(interaction?.action, action, JSON.stringify(interaction) + ' at ' + client.player.x + ' ' + client.player.z)
  const { subject } = interaction
  client.request('interact', { choice: { action, subject } })
}
const height = (rung, side) => cleats[side].z - loft.davit.minReach - (loft.marks[rung][side] - loft.davit.base) / loft.davit.travel

function walk(h, client, target, key = 'z') {
  for (let i = 0; i < 80; i++) {
    const gap = target - client.player[key]
    if (Math.abs(gap) <= 0.145) break
    h.input(client, { [key]: Math.sign(gap) })
    h.advance()
  }
  h.input(client)
  h.advance()
  assert.ok(Math.abs(target - client.player[key]) <= 0.16, [key, client.player[key], target].join(' '))
}

test('two lines rock one hull, swap ends and complete one durable launch', (t) => {
  const h = home(t)
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  act(a, 'take-line')
  act(b, 'take-line')
  h.advance()
  assert.deepEqual(a.state.rig.lines.map((l) => l.owner), [0, 1])
  walk(h, a, height(0, 0))
  walk(h, b, height(0, 1))
  h.advance(66)
  assert.deepEqual(a.state.greenLife.lantern.hands, [[0, 1]])
  act(a, 'tie-line')
  act(b, 'tie-line')
  h.advance()
  for (const [client, i] of [[a, 1], [b, 0]]) {
    walk(h, client, near(i).z)
    walk(h, client, cleats[i].x, 'x')
    act(client, 'take-line')
    h.advance()
  }
  for (const rung of [1, 2]) {
    walk(h, b, height(rung, 0))
    walk(h, a, height(rung, 1))
    h.advance(70)
    assert.equal(a.state.greenLife.lantern.rung, rung + 1)
  }
  assert.deepEqual(b.state.greenLife.lantern.hands, [[0, 1], [1, 0], [1, 0]])
  assert.equal(b.state.greenLife.lantern.voyages, 1)
  walk(h, a, near(1).z)
  act(a, 'choose-flag')
  h.advance()
  const save = h.game.snapshotForSave()
  assert.equal(save.world.rig, undefined)
  const guest = setup(t, { saved: save }).join(tokens[1])
  assert.deepEqual(guest.state.greenLife.lantern.flags, [0, 2])
  assert.equal(guest.state.greenLife.lantern.rung, 3)
  assert.ok(guest.state.rig.lines.every((end) => end.owner === undefined))
  assert.equal(validLantern({ ...guest.state.greenLife.lantern, rung: 1 }), false)
  assert.equal(validLantern({ ...guest.state.greenLife.lantern, flags: [-1, 1] }), false)
})

test('walking away, crossed inputs and a dropped connection all leave usable cleats', (t) => {
  const h = home(t)
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  act(a, 'take-line')
  b.request('interact', { choice: { action: 'take-line', subject: 0 } })
  h.advance()
  assert.deepEqual(b.state.rig.lines.map((end) => end.owner), [0, undefined])
  a.close()
  h.advance()
  assert.equal(b.state.rig.lines[0].owner, undefined)
  const returned = h.join(tokens[0])
  act(returned, 'take-line')
  h.advance()
  walk(h, returned, loft.z - 6.06)
  assert.equal(b.state.rig.lines[0].owner, undefined)
  assert.equal(b.state.greenLife.lantern.rung, 0)
})

test('one player can cleat, change sides and resume at the next catch after a save', (t) => {
  const h = home(t)
  const a = h.join(tokens[0])
  act(a, 'take-line')
  h.advance()
  walk(h, a, height(0, 0))
  h.advance(50)
  act(a, 'tie-line')
  h.advance()
  walk(h, a, near(1).x, 'x')
  walk(h, a, near(1).z)
  act(a, 'take-line')
  h.advance()
  walk(h, a, height(0, 1))
  h.advance(70)
  const save = h.game.snapshotForSave()
  assert.deepEqual(save.world.greenLife.lantern.hands, [[0, 0]])
  const next = setup(t, { saved: save }).join(tokens[0])
  assert.deepEqual(next.state.rig.lines.map((end) => end.height), loft.marks[0])
  assert.equal(next.state.greenLife.lantern.rung, 1)
})

test('both crew can walk from furnished cottage rooms through their patios to their own beds and wake with the same belongings', (t) => {
  const players = rooms.map(({ floor }, id) => player(id, { x: floor.x, z: floor.z }))
  const h = setup(t, { players, arrange(save) {
    save.islandTime = daySeconds * 1.7
    const life = firstGreen()
    life.rooms.forEach((room, home) => {
      const pieces = patioPreview.pieces.map((piece) => ({ ...piece, by: home }))
      room.patio = { pieces, lampDay: home }
    })
    save.world.greenLife = life
  } })
  const clients = players.map(({ id }) => h.join(tokens[id]))
  const before = clients[0].state.greenLife.rooms
  for (const [home, client] of clients.entries()) {
    const { south, rows, unit } = patios[home]
    const berth = berths[home]
    assert.equal(before[home].patio.pieces.length, patioPreview.pieces.length)
    walk(h, client, south + (rows + 1) * unit)
    walk(h, client, berth.x, 'x')
    walk(h, client, berth.z - (berth.d + unit) / 2)
    assert.match(defaultInteraction(client.state, client.player)?.label, /loft/)
    act(client, 'sleep')
    h.advance()
  }
  h.advance()
  for (const client of clients) {
    assert.ok(client.state.weather.hour >= 6 && client.state.weather.hour < 7)
    assert.deepEqual(client.state.greenLife.rooms, before)
  }
})

test('a pre-loft save on a new berth moves once and both crew can turn in together', (t) => {
  const positions = berths.map(({ x, z }, i) => player(i, { x: x + (i ? -1.19 : 1.19), z }))
  const h = setup(t, { players: positions, arrange(save) {
    save.islandTime = daySeconds * 0.7
  } })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  act(a, 'sleep')
  h.advance()
  assert.ok(b.state.players[0].sleeping)
  act(b, 'sleep')
  h.advance(2)
  assert.ok(a.state.weather.hour >= 6 && a.state.weather.hour < 7)
  const save = h.game.snapshotForSave()
  delete save.loft
  Object.assign(save.world.truck, { x: loft.x, z: loft.z })
  const moved = prepareJuniperSave(save)
  assert.ok(moved.loft)
  assert.notEqual(moved.world.truck.z, loft.z)
  assert.equal(prepareJuniperSave(moved), moved)
})

test('a later visitor can come down with the crew, stays after reload and lets the boat sail again', (t) => {
  const h = home(t)
  const save = h.game.snapshotForSave()
  const lantern = { hands: [[1, 0], [1, 0], [0, 1]], voyages: 1, first: 12, rung: 3, flags: [1, 2] }
  save.world.greenLife.lantern = lantern
  Object.assign(save.crew[0].player, { ...near(0), x: loft.x })
  save.islandTime = daySeconds - 5
  const before = setup(t, { saved: save }).join(tokens[0])
  assert.equal(defaultInteraction(before.state, before.player).action, 'launch-again')
  save.islandTime = daySeconds + 1
  const morning = setup(t, { saved: save })
  const a = morning.join(tokens[0]), b = morning.join(tokens[1])
  act(a, 'lower-boat')
  morning.advance()
  assert.equal(b.state.greenLife.lantern.passenger, 'aboard')
  walk(morning, a, cleats[0].x, 'x')
  for (const c of [a, b]) act(c, 'take-line')
  morning.advance()
  for (const [j, targets] of loft.lower.entries()) {
    for (const [i, client] of [a, b].entries()) walk(morning, client, cleats[i].z - loft.davit.minReach - (targets[i] - loft.davit.base) / loft.davit.travel)
    morning.advance(55)
    assert.equal(a.state.greenLife.lantern.rung, j + 1)
    const reload = setup(t, { saved: morning.game.snapshotForSave() }).join(tokens[0])
    assert.deepEqual(reload.state.rig.lines.map((l) => l.height), targets)
  }
  assert.equal(a.state.greenLife.lantern.passenger, 'landed')
  assert.equal(b.state.greenLife.lantern.voyages, 1)
  walk(morning, a, loft.x, 'x')
  act(a, 'launch-again')
  morning.advance()
  const later = morning.game.snapshotForSave()
  assert.equal(later.world.greenLife.lantern.passenger, 'home')
  Object.assign(later.world.greenLife.lantern, { voyages: 2, hands: lantern.hands, rung: 3 })
  const replay = setup(t, { saved: later }).join(tokens[0])
  assert.deepEqual(replay.state.rig.lines.map((l) => l.height), loft.marks[2])
  assert.equal(validLantern({ ...lantern, first: daySeconds + 2 }, daySeconds), false)
  assert.equal(validLantern({ ...lantern, passenger: 'aboard' }), false)
})

test('Blue can pull after Amber expires and keeps the right line when Amber rejoins last', (t) => {
  const h = home(t)
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  act(a, 'take-line')
  a.close()
  h.elapse(13_000)
  h.advance()
  assert.deepEqual(b.state.players.map((member) => member.id), [1])
  assert.equal(b.state.rig.lines[0].owner, undefined)
  act(b, 'take-line')
  walk(h, b, height(1, 1))
  h.advance(36)
  assert.ok(b.state.rig.lines[1].height > 1.8)
  const again = h.join(tokens[0])
  assert.deepEqual(again.state.players.map((member) => member.id), [1, 0])
  walk(h, b, height(0, 1))
  h.advance(36)
  assert.ok(b.state.rig.lines[1].height < 1.3)
  assert.equal(b.state.rig.lines[1].owner, 1)
  b.close()
  h.advance()
  assert.equal(again.state.rig.lines[1].owner, undefined)
})

test('one pace from the mattress, bare E joins the waiting crewmate at either rope', (t) => {
  for (const id of [0, 1]) {
    const next = 1 - id
    const positions = cleats.map((c, i) => player(i, { x: c.x + (id === i ? 0 : i ? 0.19 : -0.19), z: c.z - 1.23 }))
    const h = setup(t, { players: positions })
    const a = h.join(tokens[id]), b = h.join(tokens[next])
    act(a, 'take-line')
    h.advance()
    assert.equal(defaultInteraction(b.state, b.player)?.action, 'take-line')
    b.request('interact')
    h.advance()
    assert.deepEqual(b.state.rig.lines.map((l) => l.owner), [0, 1])
    assert.equal(b.player.sleeping, false)
  }
})
