import assert from 'node:assert/strict'
import test from 'node:test'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { islandSaveFile } from '../server/save.ts'
import { nextRound, validPost } from '../src/island-post.ts'
import { brassPockets } from '../src/assets/geometry/seabrook-post.ts'
import { letterExchange } from '../src/letter-exchange.ts'
import { sharingRide } from '../src/actions.ts'
import { previewLetter } from '../src/workbench/penny-preview.ts'
import { forks, fingerpost } from '../src/assets/geometry/wayfinding.ts'
import { roadFormation } from '../src/roads.ts'
import { tickSeconds } from '../src/simulation/host-clock.ts'
import { highwoodPlanting } from '../src/worlds/starter/highwood-planting.ts'
import { coastalCanopy } from '../src/green-planting.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { followLetter, homeLetter } from '../src/home-letter.ts'
import { crewHomes, distance } from '../src/world.ts'
import { clinker } from '../src/assets/clinker.ts'
import { loftLook } from '../src/assets/geometry/boat-loft.ts'
import { postagePaid, validPenny } from '../server/penny-post.ts'
import { interactions } from '../src/interaction-options.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { driftLetter, postLaunch } from '../src/penny-post.ts'
import { dockLetter, pennyGuide, yardLetter } from '../src/penny-story.ts'
import { penny, printShop } from '../src/assets/geometry/penny-post.ts'
import { gathering } from '../src/assets/geometry/green-life.ts'
import { player, setup, tokens } from './support/game-harness.mjs'
import { walkingHeight, waterDepth } from '../src/terrain.ts'
import { onLanding } from '../src/lantern-water.ts'
import { nextDawn } from '../src/weather.ts'
import { mara } from '../src/worlds/starter/residents/mara.ts'
import { kit } from '../src/worlds/starter/residents/kit.ts'

const dock = mara.schedule.work, workshop = kit.schedule.work
const slip = { x: -431, z: 277 }
const jetty = { x: -433.91, z: 253.8 }
function pair(t, left, right, saved, morning = false) {
  const h = setup(t, {
    saved,
    players: [player(0, left), player(1, right)],
    arrange(save) {
      if (!saved) save.islandTime = 80
      else if (morning) save.islandTime = nextDawn(save.islandTime) + 80
      for (const { player: p } of save.crew) {
        const to = p.id === 0 ? left : right
        Object.assign(p, { x: to.x, z: to.z, y: walkingHeight(to) })
      }
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  return { h, a, b, save: () => h.game.snapshotForSave() }
}
function use(c, action, match = /./) {
  const choices = interactions(c.state, c.player)
  const option = choices.find((v) => v.action === action && match.test(v.name))
  assert.ok(option, JSON.stringify([action, c.player.x, c.player.z, c.state.greenLife.penny, choices.map((v) => v.label)]))
  const request = { choice: interactionChoice(option) }
  c.request('interact', request)
  return request
}

test('two repairs follow different water, respond to a swimmer and always stop off the landing', () => {
  const middle = []
  for (const kind of ['sail', 'wood']) {
    for (const side of [-1, 1]) {
      for (const rain of [0, 1]) {
        const boat = postLaunch(0, penny.start.x + side)
        for (let i = 0; i < 1200 && !boat.moored; i++) {
          const swimmer = { id: 1, connected: true, swimming: true, x: boat.x - side, z: boat.z }
          driftLetter(boat, kind, 1 / 30, rain, i > 140 ? [swimmer] : [])
          if (i === 140) middle.push(boat.x)
          assert.ok(!onLanding(boat) && waterDepth(boat) > 0.1, JSON.stringify(boat))
        }
        assert.equal(boat.moored, true)
        assert.equal(boat.helper, 1)
      }
    }
  }
  assert.ok(Math.abs(middle[0] - middle[4]) > 0.25)
})

test('salvage before meeting anyone, repair with actual timber, launch, disconnect and complete solo', (t) => {
  const n = pair(t, gathering.blowdown, penny.broken)
  use(n.a, 'take-bough')
  use(n.b, 'lift-mailboat')
  n.h.advance()
  const b = pair(t, { ...penny.cradle, z: 276.55 }, jetty, n.save())
  const repair = use(b.a, 'carve-keel')
  b.a.request('interact', repair)
  b.h.advance()
  assert.equal(b.b.state.greenLife.penny.repair.kind, 'wood')
  assert.equal(b.a.player.materials.timber, 0)
  const run = pair(t, slip, jetty, b.save())
  use(run.a, 'send-mailboat')
  run.h.advance()
  run.a.close()
  run.h.advanceUntil(() => run.b.state.mailboat?.moored, 900)
  const request = use(run.b, 'catch-mailboat')
  run.b.request('interact', request)
  run.h.advance()
  const post = run.b.state.greenLife.penny
  assert.deepEqual([post.runs, post.first.launched, post.first.met, post.first.afloat], [1, 0, 1, false])
  assert.match(pennyGuide(run.b.state).detail, /fallen wood/)
  assert.equal(run.b.state.mailboat, undefined)
  assert.ok(validPenny(post, run.b.state.islandTime))
  assert.equal(validPenny({ ...post, first: { ...post.first, met: 8 } }, Infinity), false)
  assert.equal(validPenny({ ...post, repair: undefined }, Infinity), false)
})

test('a friendship survives competing conversations, a mid-sail restart, two dawns and late visits', (t) => {
  const n = pair(t, dock, workshop)
  const start = n.a.state.crewCoins
  use(n.a, 'talk', /Mara/)
  use(n.b, 'talk', /Kit/)
  n.h.advance()
  assert.ok(n.b.state.journal.heardMara)
  assert.match(dockLetter(n.a.state).join(' '), /Kit/)
  assert.match(yardLetter(n.b.state).join(' '), /sail/)
  const yard = pair(t, penny.slipView, penny.broken, n.save())
  use(yard.b, 'lift-mailboat')
  yard.h.advance()
  yard.a.request('crew-name', { name: 'Sandy' })
  use(yard.a, 'sew-sail')
  yard.h.advance()
  assert.equal(yard.b.state.greenLife.penny.repair.kind, 'sail')
  const test = pair(t, jetty, slip, yard.save())
  use(test.b, 'send-mailboat')
  test.h.advance(6)
  assert.ok(test.a.state.mailboat)
  const run = pair(t, jetty, slip, test.save())
  assert.equal(run.a.state.mailboat, undefined)
  run.b.request('crew-name', { name: 'Cedar' })
  use(run.b, 'send-mailboat')
  run.h.advance()
  run.b.request('crew-name', { name: 'Harbor' })
  run.a.request('crew-name', { name: 'Rain' })
  run.h.advanceUntil(() => run.a.state.mailboat?.moored, 900)
  use(run.a, 'catch-mailboat')
  run.h.advance()
  const post = pair(t, dock, { ...dock, z: dock.z + 1 }, run.save())
  use(post.a, 'talk', /Mara/)
  use(post.b, 'talk', /Mara/)
  post.h.advance()
  assert.equal(post.a.state.crewCoins, start + 5)
  assert.equal(post.b.state.residents.mara.trust, 1)
  assert.match(dockLetter(post.a.state).join(' '), /Sandy patched the torn sail. Cedar sent Penny off. Rain/)
  assert.match(followLetter(post.a.state, 0, 'MISSION 01 / 02').instruction, /after dawn.*Ferry Green/)
  const later = pair(t, dock, workshop, post.save())
  use(later.b, 'talk', /Kit/)
  later.h.advance()
  assert.equal(later.b.state.residents.kit.trust, 0)
  const next = pair(t, workshop, { ...workshop, z: workshop.z - 1 }, later.save(), true)
  use(next.a, 'talk', /Kit/)
  use(next.b, 'talk', /Kit/)
  next.h.advance()
  assert.equal(next.a.state.crewCoins, start + 9)
  assert.equal(next.b.state.residents.kit.trust, 1)
  const path = mkdtempSync(join(tmpdir(), 'juniper-post-'))
  t.after(() => rmSync(path, { recursive: true, force: true }))
  const file = islandSaveFile(path, 5173)
  file.write(next.save())
  const disk = file.load()
  assert.deepEqual(disk.world.greenLife.penny, JSON.parse(JSON.stringify(next.a.state.greenLife.penny)))
  const again = pair(t, dock, workshop, disk, true)
  use(again.a, 'talk', /Mara/)
  use(again.b, 'talk', /Kit/)
  again.h.advance()
  assert.equal(again.a.state.crewCoins, start + 9)
  assert.match(yardLetter(again.a.state).join(' '), /print/)
  assert.ok(postagePaid(disk.world.residents, disk.world.greenLife.penny))
  assert.ok(!postagePaid(disk.world.residents))
  assert.ok(!postagePaid({}, disk.world.greenLife.penny))
  assert.match(yardLetter(again.a.state)[0], /Sandy patched the torn sail. Cedar sent Penny off. Rain/)
  const unsigned = globalThis.structuredClone(again.a.state)
  delete unsigned.greenLife.penny.repair.maker
  assert.match(yardLetter(unsigned)[0], /^Crew 1 patched/)
  unsigned.greenLife.penny.first.launcher = '  Invalid   signature  '
  assert.ok(!validPenny(unsigned.greenLife.penny, unsigned.islandTime))
  assert.equal(nextRound(again.a.state), 'shipyard')
  const mail = pair(t, brassPockets.post, brassPockets.keeper, again.save())
  use(mail.a, 'start-round')
  mail.h.advance()
  use(mail.b, 'carry-letter')
  mail.h.advance()
  file.write(mail.save())
  const finish = pair(t, brassPockets.post, brassPockets.weaver, file.load())
  use(finish.b, 'carry-letter')
  finish.h.advance()
  const request = use(finish.a, 'carry-letter')
  finish.a.request('interact', request)
  finish.h.advance()
  assert.equal(finish.b.state.greenLife.post.stamped, true)
  assert.equal(finish.b.state.greenLife.post.count, 1)
  assert.match(letterExchange('kit', finish.a.state)[1].line, /deer meadow/)
  assert.equal(pennyGuide(finish.a.state), undefined)
  assert.equal(nextRound(finish.b.state), undefined)
  file.write(finish.save())
  const week = pair(t, dock, workshop, file.load(), true)
  assert.notEqual(nextRound(week.a.state), 'shipyard')
  assert.ok(validPenny(again.b.state.greenLife.penny, again.b.state.islandTime))
})

test('both cottages offer the letter and it gets out of the way on the road', (t) => {
  const h = setup(t)
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  for (const { state, player } of [a, b]) {
    const home = crewHomes[player.id]
    assert.ok(Math.abs(home.chest.x - player.x) < 2)
    assert.match(homeLetter(state, player.id)?.title ?? '', /light our boat/)
    const far = { ...player, z: player.z - 10 }
    assert.equal(homeLetter({ ...state, players: [far] }, player.id), undefined)
  }
})

test('both hulls close at the bow and stern and face outwards under left-handed culling', () => {
  for (const stations of [printShop.hull, loftLook.hull.stations]) {
    const { indices, positions } = clinker(stations)
    const edges = new Set()
    let volume = 0
    const vertex = (i) => positions.slice(i * 3, i * 3 + 3)
    for (let t = 0; t < indices.length; t += 3) {
      const corners = indices.slice(t, t + 3)
      const [a, b, c] = corners.map(vertex)
      for (let i = 0; i < 3; i++) {
        const p = corners[i], q = corners[(i + 1) % 3]
        if (!edges.delete(q + '/' + p)) edges.add(p + '/' + q)
        const j = (i + 1) % 3, k = (i + 2) % 3
        volume += a[i] * (c[j] * b[k] - c[k] * b[j])
      }
    }
    assert.equal(edges.size, 0)
    assert.ok(volume > 0)
  }
})

test('the upper bridge keeps a clear outward view even at the edge of camera padding', async () => {
  const { visibleArm } = await import('../src/camera-clearance.ts')
  for (const z of [285.05, 285]) {
    const eye = { x: -435, z, y: walkingHeight({ x: -435, z }) + 2.05 }
    assert.equal(visibleArm(eye, { ...eye, z: z + 4 }), 1)
    assert.ok(visibleArm(eye, { ...eye, z: z - 4, y: 7.9 }) < 0.3)
  }
})

test('the depot corner clips the shoulder offset before the camera sweeps out behind the wall', async () => {
  const { visibleArm } = await import('../src/camera-clearance.ts')
  const eye = { x: -46.09, z: -18.99, y: 2 }
  const theta = 2.13
  const shoulder = { ...eye, x: eye.x + 0.38 * Math.cos(theta), z: eye.z - 0.38 * Math.sin(theta) }
  const free = visibleArm(eye, shoulder)
  assert.ok(free > 0 && free < 1)
  const pivot = { ...eye, x: eye.x + free * (shoulder.x - eye.x), z: eye.z + free * (shoulder.z - eye.z) }
  assert.equal(visibleArm(pivot, { x: pivot.x - 4.8, z: pivot.z + 2.97, y: 3.8 }), 1)
})

test('the questions lead out of town one at a time, with an independent route for either seat', (t) => {
  const { h, a, b } = pair(t, dock, workshop)
  assert.deepEqual(letterExchange('mara', a.state), [])
  use(a, 'talk', /Mara/)
  h.advance()
  assert.deepEqual(letterExchange('kit', b.state), [])
  for (const { state, player } of [a, b]) {
    const lines = letterExchange('mara', state)
    assert.match(lines[0].line, /little blue Penny/)
    assert.match(lines[0].question, /Why/)
    assert.match(lines.at(-1).line, /West track/)
    assert.equal(lines.at(-1).question, undefined)
    assert.ok(lines.slice(0, -1).every((e) => e.question))
    for (const [x, z, direction] of [[-40, -11, /sharp left/], [-111, 95, /Watch for West/], [-268, 266, /Cairn/], [-354, 270, /Alder/], [-422, 235, /creek/]]) {
      const reading = { ...state, players: [{ ...player, x, z, seat: player.id ? 'driver' : 'passenger' }] }
      assert.match(followLetter(reading, player.id, 'MISSION 01 / 02').instruction, direction)
      assert.equal(followLetter({ ...reading, mission: 'fire' }, player.id, ''), undefined)
      assert.equal(followLetter({ ...reading, items: [{ onBed: true }] }, player.id, ''), undefined)
      assert.equal(followLetter(reading, player.id, 'LEARNER DRIVING'), undefined)
    }
  }
})

test('co-riders know who is with them without an apparent name floating down the road', () => {
  const driver = { seat: 'driver' }, friend = { seat: 'passenger' }
  assert.ok(sharingRide(driver, friend))
  assert.ok(sharingRide({ seat: 'port' }, { seat: 'starboard' }))
  assert.ok(!sharingRide(driver, { seat: 'port' }))
  assert.ok(!sharingRide(driver, { ...friend, vehicle: 'pickup' }))
  assert.ok(!sharingRide(driver, {}))
})

test('fingerposts remain entirely on the verge and clear of planted trunks', () => {
  const trees = [...coastalCanopy(), ...highwoodPlanting().filter((p) => p.layer === 'canopy')]
  for (const sign of forks) {
    for (let dx = -fingerpost.board[0] / 2; dx <= fingerpost.board[0] / 2; dx += 0.05) {
      const point = { x: sign.x + dx * Math.cos(sign.heading), z: sign.z - dx * Math.sin(sign.heading) }
      assert.ok(roadFormation(point) > 0.14, JSON.stringify([sign, point]))
    }
    assert.ok(trees.every((p) => distance(p, sign) > 2.8))
  }
})

test('Workbench follows the same current through rewinds, bank and windage changes', () => {
  const seek = previewLetter()
  for (const kind of ['wood', 'sail']) {
    for (const side of ['east', 'west']) {
      const settings = { penny: kind, bank: side, pennant: '1' }
      for (const time of [2, 14.5, 6, 32, 1]) {
        const boat = postLaunch(0, side === 'west' ? penny.cradle.x : penny.loom.x)
        for (let i = 0; i < Math.floor((time - 2) / tickSeconds); i++) driftLetter(boat, kind, tickSeconds, 0.3, [])
        assert.deepEqual(seek(time, settings, 0.3).boat, boat)
      }
    }
  }
})

test('a late shipyard round requires a print and can only be stamped once', () => {
  const active = { id: 'shipyard', collected: [] }
  const time = nextDawn(0)
  assert.ok(validPost({ count: 0, active: { ...active, id: 'weather' } }, time))
  assert.ok(!validPost({ count: 0, active }, time))
  assert.ok(validPost({ count: 0, active }, time, true))
  const complete = { count: 1, last: 'shipyard', completedDay: 1 }
  assert.ok(!validPost(complete, time, true))
  assert.ok(!validPost({ ...complete, stamped: true }, time))
  assert.ok(validPost({ ...complete, stamped: true }, time, true))
  assert.ok(!validPost({ ...complete, stamped: true, active }, time, true))
})

test('inlet work surfaces stop walkers while the shore and launch remain open', (t) => {
  const n = pair(t, penny.cradle, penny.loom)
  const legacy = n.save()
  delete legacy.passage
  for (const [i, point] of [penny.cradle, penny.loom].entries()) {
    assert.ok(!canOccupyGround(point, 0.4, 0))
    Object.assign(legacy.crew[i].player, point)
  }
  const safe = prepareJuniperSave(legacy)
  for (const { player } of safe.crew) assert.ok(canOccupyGround(player, 0.4, 0))
  assert.equal(prepareJuniperSave(safe), safe)
  assert.ok(canOccupyGround(slip, 0.4, 0))
  assert.ok(canOccupyGround(penny.slipView, 0.4, 0))
})
