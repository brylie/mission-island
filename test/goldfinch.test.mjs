import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { islandSaveFile } from '../server/save.ts'
import assert from 'node:assert/strict'
import { player, setup, tokens } from './support/game-harness.mjs'
import { goldfinch as g, organKit } from '../src/assets/geometry/goldfinch.ts'
import { windingPart, songFrame, musicCaption, cartPose, emptyCart, emptySong, inMarket, nellAt, rollCart } from '../src/goldfinch.ts'
import { concertPaid, validSong } from '../server/road-song.ts'
import { marketExchange, followMusic, songGuide } from '../src/road-music.ts'
import { interactions } from '../src/interaction-options.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { distance, itemStarts, offset } from '../src/world.ts'
import { walkingHeight } from '../src/terrain.ts'
import { canWalkAt } from '../src/simulation/movement.ts'
import { tickSeconds } from '../src/simulation/host-clock.ts'
import { nextDawn } from '../src/weather.ts'
import scene from '../src/worlds/starter/storylines/goldfinch.json' with { type: 'json' }
import { ines } from '../src/worlds/starter/residents/ines.ts'
import { practiceStopXp } from '../src/learner-vehicles.ts'

const person = { id: 0, name: 'Lou' }
const forward = { x: Math.sin(g.hollow.heading), z: Math.cos(g.hollow.heading) }
const handles = g.handles.map((side) => offset(g.hollow, g.offset + side, 1.4))
const market = ines.schedule.work
function pair(t, spots = handles, saved, arrange) {
  const h = setup(t, {
    saved,
    players: spots.map((p, id) => player(id, p, { name: id ? 'Fern' : 'Lou' })),
    arrange(save) {
      if (!saved) save.islandTime = 80
      for (const { player: p } of save.crew) {
        const to = spots[p.id]
        Object.assign(p, { x: to.x, z: to.z, y: walkingHeight(to) })
      }
      arrange?.(save)
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  return { ...h, a, b, song: () => a.state.greenLife.song, save: () => h.game.snapshotForSave() }
}
function use(c, action, subject) {
  const list = interactions(c.state, c.player)
  const option = list.find((v) => v.action === action && (subject === undefined || v.subject === subject))
  assert.ok(option, JSON.stringify([action, c.player.x, c.player.z, c.state.greenLife.song, list.map((v) => v.label)]))
  const request = { choice: interactionChoice(option) }
  c.request('interact', request)
  return request
}
function gear(kind) {
  return (save) => Object.assign(save.world.items[itemStarts.findIndex((start) => start.kind === kind && 'slot' in start)], { holder: 0, stowed: undefined })
}

test('the axle is on walkable ground and a straight pull clears the rut solo, faster in concert', () => {
  for (let d = 0; d <= g.stage + g.tether + g.pad; d += 0.1) {
    for (const side of [...g.handles, 0]) assert.ok(canWalkAt(offset(g.hollow, g.offset + side, d), 0.35, 0), [d, side].join('/'))
  }
  function time(both, pulley = false, side = 0) {
    const song = emptySong(), cart = emptyCart()
    if (pulley) song.line = person
    let ticks = 0
    while (song.along < g.stage && ticks++ < 1200) {
      const walkers = g.handles.map((x, i) => i && !both ? undefined : offset(cartPose(song), x + (song.along < g.stage / 2 ? side : -side), g.tether))
      rollCart(song, cart, walkers, tickSeconds)
    }
    assert.ok(ticks < 1200)
    return ticks
  }
  assert.ok(time(false, false, -1) > time(false, false, 1))
  assert.ok(time(false) > time(false, false, 1))
  assert.ok(time(false) > time(false, true))
  assert.ok(time(true) < time(false, true))
})

test('coincident attempts, a shared pull, a lost connection, restart without loose ropes, a remembered duet', (t) => {
  const row = pair(t, [market, market])
  assert.equal(songGuide(row.a.state), undefined)
  use(row.a, 'talk')
  row.advance()
  assert.match(followMusic(row.b.state, 1).instruction, /Highwood/)
  assert.match(marketExchange(row.a.state)[0].line, /sister/)
  const run = pair(t, handles, row.save())
  const first = use(run.a, 'take-trace', 0)
  run.b.request('interact', first)
  run.advance()
  assert.deepEqual(run.b.state.handcart.grips, [0, null])
  use(run.b, 'take-trace', 1)
  for (let i = 0; i < 29; i++) {
    run.input(run.a, forward)
    run.input(run.b, forward)
    run.advance()
  }
  assert.ok(run.song().duet)
  assert.ok(run.song().along > 0 && run.song().along < g.stage)
  run.b.close()
  run.input(run.a)
  run.advance(6)
  assert.deepEqual(run.a.state.handcart.grips, [0, null])
  const saved = run.save()
  const at = cartPose(run.song())
  const again = pair(t, [offset(at, 0, 1.4), offset(at, 1.1, 1.4)], saved)
  assert.equal(again.song().along, run.song().along)
  assert.deepEqual(again.song().trail, run.song().trail)
  assert.deepEqual(again.a.state.handcart.grips, [null, null])
  use(again.b, 'take-trace', 1)
  again.hold(again.b, 900, forward)
  assert.equal(again.song().along, g.stage)
  assert.ok(validSong(again.song(), again.a.state.islandTime))
  assert.ok(again.song().trail.length > 20)
  assert.equal(again.a.state.handcart.speed, 0)
  const after = pair(t, [market, market], again.save())
  const before = after.a.state.crewCoins
  use(after.b, 'talk')
  use(after.a, 'talk')
  after.advance()
  assert.equal(after.b.state.crewCoins, before + 7)
  assert.equal(after.a.state.residents.ines.trust, 1)
  assert.match(marketExchange(after.b.state)[0].line, /Lou and Fern pulled together/)
  assert.match(songGuide(after.b.state).next, scene.concert === 'on-report' ? /Play together/ : /dawn/)
  const path = mkdtempSync(join(tmpdir(), 'juniper-music-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  const file = islandSaveFile(path, 5173)
  file.write(after.save())
  const disk = file.load()
  assert.deepEqual(disk.world.greenLife.song, JSON.parse(JSON.stringify(after.song())))
  assert.ok(concertPaid(disk.world.residents, disk.world.greenLife.song))
  assert.ok(!concertPaid(disk.world.residents))
  const encore = pair(t, [-1, 1].map((x) => offset(g.market, x, 1.1)), disk, (s) => {
    s.islandTime = nextDawn(s.islandTime) + 60
    Object.assign(s.crew[0].player, { inventory: ['fishing-rod'], equipped: 'fishing-rod' })
  })
  assert.equal(encore.a.player.equipped, 'fishing-rod')
  assert.ok(inMarket(encore.song(), encore.a.state.islandTime))
  use(encore.a, 'turn-handle', 0)
  use(encore.b, 'turn-handle', 1)
  encore.advance()
  assert.equal(encore.a.player.equipped, null)
  assert.equal(encore.a.state.handcart.chorus, encore.a.state.handcart.reply)
  assert.ok(!!encore.a.state.handcart.chorus)
  const active = { ...encore.a.state, players: encore.a.state.players.map((actor) => ({ ...actor })) }
  for (const actor of active.players) actor.heading = Math.PI
  assert.deepEqual(songFrame(active).pulls, [0, 1])
  assert.equal(songFrame(active).watching.x, g.market.x)
  active.players[1].heading = 0
  assert.equal(songFrame(active).watching.x, active.players[0].x)
  assert.deepEqual(songFrame(active).pulls, [0, undefined])
  active.players[0].connected = false
  assert.equal(windingPart(active, active.players[0]), undefined)
  for (const seat of [encore.a, encore.b]) assert.match(musicCaption(seat.state, seat.player), /together/)
  encore.advance(170)
  assert.equal(musicCaption(encore.a.state, encore.a.player), undefined)
  assert.deepEqual(songFrame(encore.a.state).pulls, [undefined, undefined])
  assert.equal(again.a.state.crewCoins, before)
  assert.equal(again.song().home, undefined)
  assert.equal(encore.b.state.crewCoins, before + 7)
  const c = organKit.keysAtMarket
  const audience = pair(t, [-1, 1].map((x) => offset(g.market, x * c.reachX, 2.8)), encore.save())
  for (const seat of [audience.a, audience.b]) audience.input(seat, { x: 0, z: -1 })
  audience.advance(14)
  for (const seat of [audience.a, audience.b]) {
    assert.ok(Math.abs(seat.player.z - (g.market.z + c.threshold)) < 1e-5)
    audience.input(seat)
    use(seat, 'turn-handle', seat.player.id)
  }
  audience.advance()
  for (const actor of audience.a.state.players) {
    const next = windingPart(audience.a.state, actor)
    assert.equal(next.hand, actor.id)
    assert.ok(next.direct)
  }
  audience.input(audience.b, { x: 0, z: 1 })
  audience.advance(3)
  assert.equal(windingPart(audience.a.state, audience.b.player), undefined)
  assert.equal(windingPart(audience.b.state, audience.a.player).direct, true)
  assert.equal(audience.a.state.crewCoins, before + 7)
})

test('a late whistle reply is shared and the red pickup earns the driver a single field credit', (t) => {
  const row = pair(t, [market, market])
  use(row.a, 'talk')
  row.advance()
  const a = pair(t, [g.verge, g.verge], row.save(), (s) => {
    Object.assign(s.crew[1].player, { seat: 'driver', vehicle: 'pickup' })
    s.world.vehicles = { ...s.world.vehicles, pickup: { ...g.verge, heading: 0 } }
    gear('whistle')(s)
  })
  a.click(a.a)
  assert.equal(a.b.state.greenLife.song.answered?.id, 0)
  assert.ok(a.a.state.handcart.reply > 0)
  assert.equal(a.song().driver?.name, 'Fern')
  assert.equal(a.b.player.drivingXp.rescue, practiceStopXp)
  a.advance(4)
  assert.equal(a.b.player.drivingXp.rescue, practiceStopXp)
  const later = pair(t, [market, market], a.save())
  assert.equal(later.song().answered.name, 'Lou')
  assert.equal(later.b.player.drivingXp.rescue, practiceStopXp)
  later.click(later.a)
  assert.equal(later.b.state.handcart.reply, undefined)
})

function heardInes(t) {
  const row = pair(t, [market, market])
  use(row.a, 'talk')
  row.advance()
  assert.equal(row.song().told, 0)
  assert.ok(row.a.messages.some((message) => message.type === 'resident-chat' && message.resident === 'ines'))
  assert.equal(marketExchange(row.a.state)[0].line, '“' + scene.lines.lead + '”')
  return row.save()
}

test('discovery on foot, a thrown line and the chocks after hearing Ines', (t) => {
  const at = offset(cartPose(emptySong()), 0, 3.2)
  const run = pair(t, [at, nellAt], heardInes(t), gear('throw-bag'))
  use(run.b, 'meet-nell')
  run.click(run.a, Math.PI + g.hollow.heading)
  assert.equal(run.song().found.name, 'Fern')
  assert.equal(run.song().line?.name, 'Lou')
  assert.ok(run.a.state.items.some((i) => i.kind === 'throw-bag' && distance(i, cartPose(run.song())) < g.touch && i.holder === null))
  assert.match(marketExchange(run.a.state)[0].line, /found/)
  const next = pair(t, handles, run.save())
  use(next.a, 'take-trace', 0)
  next.hold(next.a, 30, forward)
  use(next.a, 'drop-trace')
  next.advance(45)
  const parked = next.song().along
  assert.ok(parked > 0)
  next.advance(9)
  assert.equal(next.song().along, parked)
  assert.deepEqual(next.song().hands, [person])
})

test('old saves and malformed road stories', () => {
  assert.ok(validSong(undefined, 0))
  assert.ok(validSong(emptySong(), 0))
  const done = { ...emptySong(), found: person, told: 0, hands: [person], along: g.stage, free: 8, home: 9 }
  assert.ok(validSong(done, 10))
  for (const change of [{ trail: [90] }, { trail: Array(50).fill(0) }, { along: Infinity }, { home: 7 }, { home: 13 }, { along: g.stage - 1 }, { free: undefined }, { hands: [person, person] }, { duet: true }, { driver: { ...person, name: '' } }, { line: {} }, { found: undefined }, { told: 64 }, { across: Infinity }]) assert.ok(!validSong({ ...done, ...change }, 10))
})

test('under tension a second walker can steer around one root and reverse at the next', (t) => {
  const run = pair(t, handles, heardInes(t))
  use(run.a, 'take-trace', 0)
  use(run.b, 'take-trace', 1)
  const { x, z } = forward
  let first = false, second = false
  for (let i = 0; i < 700 && run.song().free === undefined; i++) {
    const { along, across } = run.song()
    const right = along < 3.65
    const steer = right ? across < 0.34 : across > -0.34
    const side = right ? 1 : -1
    run.input(run.a, forward)
    run.input(run.b, steer ? { x: z * side, z: -x * side } : forward)
    run.advance()
    const prompt = followMusic(run.b.state, run.b.player.id)
    if (run.song().free === undefined) assert.match(prompt.instruction, /planks/)
    if (Math.abs(along - g.ruts[0].at) < 0.05 && across > 0.25) first = true
    if (Math.abs(along - g.ruts[1].at) < 0.05 && across < -0.25) second = true
  }
  assert.ok(first && second, JSON.stringify(run.song()))
  assert.ok(run.song().free && run.song().duet)
})

test('the walker steering across the first root is remembered, and a late joiner gets directions', (t) => {
  const starts = [handles[0], offset(g.hollow, g.offset + g.handles[1], 0.3)]
  const run = pair(t, starts, heardInes(t))
  use(run.a, 'take-trace', 0)
  use(run.b, 'take-trace', 1)
  for (let tick = 0; tick < 205; tick++) {
    run.input(run.a, forward)
    run.input(run.b, { x: forward.z, z: -forward.x })
    run.advance()
  }
  assert.equal(run.song().across, g.spread)
  assert.ok(run.song().duet)
  assert.deepEqual(run.song().hands.map((p) => p.name).sort(), ['Fern', 'Lou'])
  const late = pair(t, [handles[0], market], run.save())
  for (const text of [marketExchange(late.b.state)[0].line, songGuide(late.b.state).next, followMusic(late.b.state, 1).instruction]) {
    assert.match(text, /first stream/i)
    assert.match(text, /Fire Road/)
    assert.match(text, /yellow scarf/)
  }
})

test('taking a rope leaves it slack, and the case never rolls through a waiting partner', (t) => {
  const starts = g.handles.map((x) => offset(g.hollow, g.offset + x, 2.45))
  const run = pair(t, starts, heardInes(t))
  use(run.a, 'take-trace', 0)
  use(run.b, 'take-trace', 1)
  run.advance(52)
  assert.deepEqual(run.song().hands, [])
  assert.equal(run.song().along, 0)
  for (let n = 0; n < 220; n++) {
    run.input(run.a, forward)
    run.advance()
    const gap = distance(run.b.player, cartPose(run.song()))
    assert.ok(gap > g.space - 0.001, String(gap))
  }
  assert.equal(run.song().duet, undefined)
  assert.deepEqual(run.song().hands, [person])
  assert.ok(run.song().along > 2.5)
})

test('two light pulls can clear one shared threshold and both count', () => {
  const song = emptySong(), cart = emptyCart()
  const walkers = g.handles.map((x) => offset(cartPose(song), x, g.pad + g.slack + 0.049 / g.spring))
  assert.deepEqual(rollCart(song, cart, [walkers[0], undefined], tickSeconds), [false, false])
  assert.equal(song.along, 0)
  assert.deepEqual(rollCart(song, cart, walkers, tickSeconds), [true, true])
  assert.ok(song.along > 0)
})

function requestsForHelp(client) {
  return client.messages.filter((message) => message.type === 'green-news' && message.text === 'Nell · ' + scene.lines.request)
}

test('meeting Nell, lifting a rope or landing the throw bag first explains the rescue after Ines’s lead', (t) => {
  for (const discovery of ['meet-nell', 'take-trace', 'throw-bag']) {
    const bag = discovery === 'throw-bag'
    const at = bag ? offset(cartPose(emptySong()), 0, 3.2) : discovery === 'meet-nell' ? nellAt : handles[0]
    const run = pair(t, [at, handles[1]], heardInes(t), bag ? gear('throw-bag') : undefined)
    if (bag) run.click(run.a, Math.PI + g.hollow.heading)
    else use(run.a, discovery)
    run.advance()
    assert.equal(run.song().told, 0)
    assert.equal(run.song().found.name, 'Lou')
    assert.equal(Boolean(run.song().line), bag)
    for (const client of [run.a, run.b]) assert.equal(requestsForHelp(client).length, 1, discovery)
    assert.match(songGuide(run.a.state).detail, /Nell.*Goldfinch.*mud.*market/)
    use(run.b, 'take-trace', 1)
    run.advance()
    assert.equal(requestsForHelp(run.b).length, 1)
    assert.match(followMusic(run.b.state, 1).instruction, /firm planks.*steer/)
  }
})

test('the hollow stays quiet until Ines speaks, including whistles and throws by the hidden wheel', { skip: scene.encounter === 'explore' }, (t) => {
  const at = offset(cartPose(emptySong()), 0, 3.2)
  for (const kind of ['whistle', 'throw-bag']) {
    const run = pair(t, [at, nellAt], undefined, gear(kind))
    run.click(run.a, Math.PI + g.hollow.heading)
    run.advance()
    assert.equal(songFrame(run.a.state), undefined)
    assert.equal(songGuide(run.a.state), undefined)
    assert.equal(run.a.state.handcart.reply, undefined)
    assert.deepEqual(run.song(), emptySong())
    const actions = interactions(run.b.state, run.b.player).map((option) => option.action)
    assert.ok(!actions.includes('meet-nell') && !actions.includes('take-trace'))
  }
})

test('crews who already heard or found Nell before the lead was required can resume at the ropes', (t) => {
  for (const key of ['found', 'answered']) {
    const saved = heardInes(t)
    saved.world.greenLife.song = { ...emptySong(), [key]: person }
    const run = pair(t, handles, saved)
    assert.equal(run.song().told, undefined)
    assert.ok(songFrame(run.a.state))
    use(run.a, 'take-trace', 0)
    run.advance()
    assert.equal(run.a.state.handcart.grips[0], 0)
  }
})
