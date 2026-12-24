import test from 'node:test'
import assert from 'node:assert/strict'
import { player, setup, tokens } from './support/game-harness.mjs'
import { gathering, houseStock } from '../src/assets/geometry/green-life.ts'
import { patioStock, yard } from '../src/assets/geometry/yard.ts'
import { firstGreen } from '../src/green-life.ts'
import { validGreenLife } from '../server/green-life.ts'
import { patios, plotCentre, rooms } from '../src/garden-sites.ts'
import { arrangements, catalogue, layout, readDecision, storage } from '../src/yard.ts'
import { layoutProblem, yardSolids } from '../src/yard-space.ts'
import { solidTop } from '../src/gate-repair.ts'
import { cushionFor, cushionTop } from '../src/sitting.ts'
import { defaultInteraction, interactions } from '../src/interaction-options.ts'
import { daySeconds } from '../src/weather.ts'
import { listing, workshopOffers } from '../src/workshop.ts'
import { walkingHeight } from '../src/terrain.ts'

const counter = { x: gathering.stall.x, z: gathering.stall.z - 1.48 }
const at = (col, row, turn = 0, colour = 0) => ({ col, row, turn, colour })
const seat = at(0, 0)
const seatPosition = layout(catalogue('blue'), seat, patios[0])
const visiting = { x: seatPosition.x, z: seatPosition.z + 0.96 }
const act = (who, action, subject) => who.request('interact', { choice: { action, subject } })
const buy = (who, key, time = who.state.islandTime) => act(who, 'buy-patio', listing(patioStock.findIndex((p) => p.id === key), time))
const fit = (who, key, time = who.state.islandTime) => act(who, 'choose-finish', listing(houseStock.findIndex((p) => p.id === key), time))
const put = (who, home, id, version, position) => who.request('arrange', { home, decision: { id, version, at: position } })
const patio = (who, id = who.player.id) => storage(who.state.greenLife, id)
const receipts = (who) => who.messages.filter((m) => m.receipt)
const shops = [{ ...counter, x: counter.x - 0.5 }, { ...counter, x: counter.x + 0.5 }]
const homes = patios.map((p) => p.front)

function crew(t, positions = shops, saved, arrange) {
  const h = setup(t, {
    saved,
    players: positions.map((point, id) => player(id, point)),
    arrange(save) {
      for (const { player: p } of save.crew) {
        const { x, z } = positions[p.id]
        Object.assign(p, { x, z, y: walkingHeight({ x, z }) })
      }
      if (!saved) {
        save.islandTime = 0
        save.crewCoins = 6
        save.world.greenLife = firstGreen()
      }
      arrange?.(save)
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  return { ...h, a, b }
}

test('looking around is free. One confirmation has one durable payer, recipient and receipt for both', (t) => {
  const { a, b, advance, checkpoint } = crew(t)
  for (const visitor of [a, b]) visitor.request('interact')
  const offers = workshopOffers(a.state.greenLife, a.player.id, a.state.islandTime, a.state.crewCoins)
  const chair = offers.find((o) => o.action === 'buy-patio' && o.id === 'blue')
  assert.equal(chair.price, 2)
  assert.match(chair.destination, /Amber cottage.*Outdoor/)
  assert.match(chair.hint, /sunrise behind your cottage/)
  assert.match(offers.find((o) => o.action === 'buy-piece').hint, /paint box behind Blue/)
  const other = workshopOffers(b.state.greenLife, b.player.id, b.state.islandTime, b.state.crewCoins)
  assert.match(other.find((o) => o.id === 'blue').hint, /stars behind your cottage/)
  assert.equal(offers.find((o) => o.id === 'petals').owned, true)
  assert.equal(offers.find((o) => o.id === 'rose').stocked, false)
  assert.equal(offers.find((o) => o.id === 'spruce').stocked, true)
  assert.ok(a.messages.some((m) => m.type === 'green-shop'))
  assert.equal(patio(a), undefined)
  assert.equal(receipts(b).length, 0)
  const prior = checkpoint.mock.callCount()
  a.request('interact', { choice: { action: chair.action, subject: chair.subject, home: 1, cost: 0 } })
  assert.equal(checkpoint.mock.callCount(), prior + 1)
  const disk = checkpoint.mock.calls.at(-1).result
  assert.equal(disk.crewCoins, 4)
  assert.deepEqual(disk.world.greenLife.rooms[0].patio.pieces, [{ id: 'blue', by: 0, version: 1, at: null }])
  buy(a, 'blue')
  buy(b, 'blue')
  advance()
  assert.equal(a.state.crewCoins, 2)
  assert.deepEqual(patio(b, 0), patio(a))
  assert.equal(patio(b).pieces[0].by, 1)
  assert.deepEqual(receipts(a), receipts(b))
  assert.equal(receipts(a).length, 2)
  assert.match(receipts(b)[0].text, /Reading chair.*Amber cottage.*In storage by the sunrise.*2 coins.*Bank 4 coins/)
  assert.match(receipts(a)[1].text, /Blue cottage.*Bank 2 coins/)
})

test('the last porch light cannot sell twice even with ample funds. A later dawn supplies the other home', (t) => {
  const day = crew(t)
  buy(day.b, 'glow')
  buy(day.a, 'glow')
  buy(day.b, 'glow')
  day.advance()
  assert.equal(day.a.state.crewCoins, 5)
  assert.equal(patio(day.a), undefined)
  assert.equal(patio(day.b).lampDay, 0)
  const saved = day.game.snapshotForSave()
  const back = crew(t, shops, saved)
  buy(back.a, 'glow')
  back.advance()
  assert.equal(patio(back.a), undefined)
  const next = crew(t, shops, back.game.snapshotForSave(), (s) => {
    s.islandTime = daySeconds
  })
  buy(next.a, 'glow', 0)
  buy(next.b, 'glow')
  next.advance()
  assert.equal(next.a.state.crewCoins, 5)
  buy(next.a, 'glow')
  next.advance()
  assert.equal(next.b.state.crewCoins, 4)
  assert.deepEqual(next.a.state.greenLife.rooms.map((r) => r.patio.lampDay), [1, 0])
  assert.equal(validGreenLife(next.b.state.greenLife, next.b.state.islandTime), true)
})

test('repeating displays expire too. An unaffordable purchase, absent buyer or stale finish cannot spend', (t) => {
  const day = crew(t, [shops[0], homes[1]], undefined, (s) => {
    s.islandTime = daySeconds * 2
    s.crewCoins = 2
  })
  fit(day.a, 'spruce', 0)
  fit(day.a, 'rose')
  buy(day.a, 'blue', 0)
  buy(day.b, 'blue')
  day.advance()
  assert.equal(day.a.state.crewCoins, 2)
  assert.deepEqual(day.b.state.greenLife.rooms, firstGreen().rooms)
  fit(day.a, 'spruce')
  buy(day.a, 'glow')
  day.advance()
  assert.equal(day.a.state.crewCoins, 0)
  assert.equal(patio(day.a), undefined)
  const back = crew(t, shops, day.game.snapshotForSave(), (s) => {
    s.islandTime += daySeconds
  })
  fit(back.a, 'cream')
  back.advance()
  assert.equal(back.b.state.greenLife.rooms[0].wall, 'cream')
  fit(back.a, 'spruce')
  back.advance()
  assert.equal(back.b.state.greenLife.rooms[0].wall, 'spruce')
  assert.equal(back.a.state.crewCoins, 0)
})

test('first morning tub and optional paint are personal. Neither edits the other home nor the existing lawn', (t) => {
  const room = crew(t, homes, undefined, (s) => {
    s.crewCoins = 0
    const life = s.world.greenLife
    Object.assign(life.rooms[1], { owned: ['piano', 'rose'], wall: 'rose' })
    life.garden = { pieces: [{ id: 'blue', by: 1, at: at(4, 10), version: 1 }, { id: 'maps', by: 0, packed: at(0, 0), at: null, version: 2 }] }
    life.verse = 0
  })
  const { a, b, advance } = room
  for (const person of [a, b]) {
    const offer = defaultInteraction(person.state, person.player)
    assert.equal(offer.action, 'plan-yard')
    assert.equal(offer.subject, person.player.id)
  }
  const earlier = a.state.greenLife
  put(a, 1, 'petals', 0, at(0, 0))
  put(b, 0, 'petals', 0, at(0, 0))
  put(a, 0, 'blue', 0, seat)
  put(b, 1, 'petals', 0, at(3, 0))
  act(a, 'touch-up', 1)
  advance()
  assert.equal(patio(a), undefined)
  assert.equal(patio(b), undefined)
  assert.ok(a.messages.some((m) => /Only the owner/.test(m.text)))
  assert.ok(b.messages.some((m) => /middle path/.test(m.text)))
  for (const person of [a, b]) {
    const home = person.player.id
    put(person, home, 'petals', 0, at(6, 2, home, home))
    put(person, home, 'petals', 0, at(0, 0))
  }
  act(b, 'touch-up', 1)
  act(b, 'touch-up', 1)
  advance()
  assert.equal(patio(a, 1).painted, true)
  assert.equal(patio(b, 0).painted, undefined)
  assert.equal(a.state.crewCoins, 0)
  assert.equal(b.messages.filter((m) => /Fresh paint/.test(m.text)).length, 1)
  assert.deepEqual(patio(a).pieces[0].at, at(6, 2))
  const again = crew(t, [yard.invitation, homes[1]], room.game.snapshotForSave())
  const life = again.b.state.greenLife
  assert.deepEqual(life.rooms, a.state.greenLife.rooms)
  assert.deepEqual(life.garden, earlier.garden)
  assert.equal(life.verse, earlier.verse)
  assert.deepEqual(life.rooms[1].owned, ['piano', 'rose'])
  put(again.a, 0, 'petals', 1, null)
  put(again.a, undefined, 'maps', 2, at(0, 0))
  again.advance()
  assert.equal(patio(again.a).pieces[0].version, 1)
  assert.equal(again.b.state.greenLife.garden.pieces[1].version, 3)
})

test('a guest sits, without editing. Occupied and interrupted moves leave the last usable chair', (t) => {
  const shop = crew(t)
  buy(shop.a, 'blue')
  buy(shop.b, 'blue')
  shop.advance()
  const day = crew(t, [homes[0], visiting], shop.game.snapshotForSave())
  const { a, b, advance } = day
  put(a, 0, 'blue', 1, seat)
  put(a, 0, 'blue', 1, at(1, 2))
  advance()
  assert.equal(defaultInteraction(b.state, b.player)?.action, 'sit-down')
  assert.deepEqual(patio(b, 0).pieces[0].at, seat)
  assert.equal(solidTop(yardSolids(a.state), seatPosition, 0), cushionTop)
  b.request('interact')
  advance()
  const place = cushionFor(a.state, b.player.sitting)
  assert.equal(place.x, seatPosition.x)
  assert.equal(place.z, seatPosition.z)
  put(a, 0, 'blue', 2, null)
  put(b, 0, 'blue', 2, at(5, 0))
  act(b, 'touch-up', 0)
  advance()
  assert.ok(a.messages.some((m) => /sitting/.test(m.text)))
  assert.equal(patio(a).pieces[0].version, 2)
  assert.equal(patio(a).painted, undefined)
  b.close()
  advance()
  const back = crew(t, homes, day.game.snapshotForSave())
  put(back.b, 1, 'blue', 1, seat)
  put(back.a, 0, 'blue', 2, at(5, 1, 3, 2))
  put(back.a, 0, 'blue', 3, null)
  back.advance()
  assert.deepEqual(patio(back.a).pieces[0].packed, at(5, 1, 3, 2))
  assert.equal(patio(back.a).pieces[0].version, 4)
  assert.equal(patio(back.a).pieces[0].at, null)
  assert.equal(patio(back.b).pieces[0].version, 2)
  assert.equal(solidTop(yardSolids(back.a.state), seatPosition, 0), -Infinity)
  const again = crew(t, homes, back.game.snapshotForSave())
  put(again.a, 0, 'blue', 4, patio(again.a).pieces[0].packed)
  again.advance()
  assert.deepEqual(patio(again.b, 0).pieces[0].at, at(5, 1, 3, 2))
  assert.equal(again.b.state.crewCoins, 2)
})

test('each emblem still opens storage beside an inward-facing chair, with aiming and guest seating available', (t) => {
  const { a, b, advance } = crew(t, homes, undefined, (save) => {
    for (const { home } of patios) {
      const facingIn = home ? at(5, 0, 3) : at(1, 0, 1)
      save.world.greenLife.rooms[home].patio = { pieces: [{ id: 'blue', by: home, version: 2, at: facingIn }] }
    }
  })
  for (const owner of [a, b]) {
    const { state, player } = owner
    assert.equal(defaultInteraction(state, player)?.action, 'plan-yard')
    const seat = interactions(state, player).find((o) => o.action === 'sit-down')
    assert.ok(seat)
    const visitor = { ...player, id: 1 - player.id }
    assert.equal(defaultInteraction(state, visitor)?.action, 'sit-down')
    assert.equal(defaultInteraction(state, { ...player, x: player.x + (player.id ? 0.65 : -0.65) })?.action, 'sit-down')
    owner.request('interact')
    assert.ok(owner.messages.some((m) => m.type === 'plan-yard'))
    act(owner, 'sit-down', seat.subject)
  }
  advance()
  for (const owner of [a, b]) assert.notEqual(owner.player.sitting, undefined)
})

test('both places on the fixed settle are free to use before a purchase', (t) => {
  const { settle } = rooms[0]
  const points = [-1, 1].map((sign) => ({ x: settle.x + sign * 0.38, z: settle.z + 0.87 }))
  const { a, b, advance } = crew(t, points)
  a.request('interact')
  b.request('interact')
  advance()
  assert.notEqual(a.player.sitting, undefined)
  assert.notEqual(b.player.sitting, undefined)
  assert.notEqual(a.player.sitting, b.player.sitting)
  assert.equal(cushionFor(a.state, a.player.sitting).z, settle.z)
})

test('unknown plots and patterns, oversized, overlapping or unsafe layouts and false stock records are rejected', (t) => {
  const { a, advance } = crew(t, homes)
  for (const home of [null, 2, -1, 0.5, '0', {}]) put(a, home, 'petals', 0, seat)
  put(a, 0, 'rail', 0, seat)
  put(a, 0, 'petals', 0, at(7, 0))
  advance()
  assert.equal(patio(a), undefined)
  const plot = patios[0]
  const piece = { id: 'glow', at: at(0, 0), by: 0, version: 2 }
  assert.equal(readDecision({ ...piece, at: at(8, 3) }, plot), undefined)
  const valid = (store, other) => {
    const life = firstGreen()
    life.rooms[0].patio = store
    life.rooms[1].patio = other
    return validGreenLife(life, daySeconds)
  }
  const light = { lampDay: 1, pieces: [piece] }
  assert.ok(valid(light))
  const tub = { pieces: [{ ...piece, id: 'petals' }] }
  assert.ok(valid(tub))
  for (const store of [
    { ...tub, flowers: {} },
    { ...tub, visit: {} },
    { ...tub, patch: {} },
    { ...light, painted: false },
    { ...light, pieces: [piece, piece] },
    { ...light, lampDay: 2 },
    { pieces: [piece] },
    { ...light, pieces: [] },
    { ...light, pieces: [{ ...piece, by: 1 }] },
    { ...light, pieces: [{ ...piece, at: at(4, 1) }] },
    { ...light, pieces: [{ ...piece, at: null, packed: at(3, 2) }] },
    { ...light, pieces: [piece, { ...piece, id: 'blue' }] },
  ]) assert.equal(valid(store), false)
  assert.equal(valid(light, { lampDay: 1, pieces: [{ ...piece, by: 1 }] }), false)
  for (const area of patios) {
    const pieces = [{ ...piece, id: 'blue', at: seat }, { ...piece, id: 'petals', at: at(6, 0) }, { ...piece, at: at(2, 0) }]
    const designs = arrangements({ pieces }, area)
    assert.equal(layoutProblem(designs, area), undefined)
    const { x } = plotCentre(area)
    assert.ok(designs.every((d) => Math.abs(x - d.x) - d.w / 2 >= 0.6))
  }
})

test('a furnished cottage keeps an ordinary walking route to the street, chest, door and wardrobe', (t) => {
  const inside = { x: homes[0].x, z: -1 }
  const h = crew(t, [inside, homes[1]], undefined, (s) => {
    s.world.greenLife.rooms[0].patio = {
      lampDay: 0,
      pieces: [
        { id: 'blue', by: 0, version: 2, at: at(1, 0, 1) },
        { id: 'glow', by: 0, version: 2, at: at(5, 0) },
        { id: 'petals', by: 0, version: 1, at: at(5, 2) },
      ],
    }
  })
  const { a } = h
  assert.equal(patio(a).pieces.length, 3)
  h.hold(a, 16, { z: 1 })
  assert.ok(a.player.z > 3, 'walk out through the two clear columns')
  h.hold(a, 13, { x: 1 })
  h.hold(a, 44, { z: -1 })
  assert.ok(a.player.z < -8, 'use the stepping stones between the homes')
  for (const [ticks, prompt] of [[8, /tools/], [5, /welcome/], [5, /wardrobe/]]) {
    h.hold(a, ticks, { x: -1 })
    assert.match(defaultInteraction(a.state, a.player).label, prompt)
  }
})

test('one chair holds one guest. A second visitor is not offered an occupied seat', (t) => {
  const { a, b, advance } = crew(t, [visiting, { x: homes[0].x + 6, z: homes[0].z + 4 }], undefined, (save) => {
    save.world.greenLife.rooms[0].patio = { pieces: [{ id: 'blue', by: 0, version: 1, at: seat }] }
  })
  const chair = interactions(a.state, a.player).find((o) => o.action === 'sit-down')
  assert.ok(chair)
  act(a, 'sit-down', chair.subject)
  advance()
  assert.equal(a.player.sitting, chair.subject)
  const rival = { ...b.player, ...visiting, y: a.player.y }
  assert.equal(interactions(b.state, rival).some((o) => o.action === 'sit-down' && o.subject === chair.subject), false)
})
