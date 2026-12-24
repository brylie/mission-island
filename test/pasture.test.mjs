import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { islandSaveFile } from '../server/save.ts'
import { firstGreen } from '../src/green-life.ts'
import { validGreenLife } from '../server/green-life.ts'
import { player, setup, tokens } from './support/game-harness.mjs'
import { defaultInteraction } from '../src/interaction-options.ts'
import { interactionChoice } from '../src/interactions/definition.ts'
import { meadow as m, paddock } from '../src/assets/geometry/pasture.ts'
import { firstPasture, callSide, stepPasture, grazingStep, validPasture } from '../src/simulation/pasture.ts'
import { bladeHeight, firstTurf, graze, grazingPoint, growTurf, pastureCell } from '../src/simulation/turf.ts'
import { pastureSolids } from '../src/pasture-solids.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { canOccupyGround, canWalkAt } from '../src/simulation/movement.ts'
import { daySeconds, calendarRate } from '../src/weather.ts'
import { crateSize, distance } from '../src/world.ts'
import { previewPasture } from '../src/workbench/pasture-preview.ts'
import { canGrow } from '../src/assets/floor-community.ts'
import { waterAt } from '../src/lantern-water.ts'
import { groundHeight, waterDepth, maxWadeDepth } from '../src/terrain.ts'
import { muzzle, roeStance } from '../src/animals/roe-stance.ts'
import { clipPose } from '../src/animals/animal-pose.ts'

const dry = { hour: 10, rain: 0 }
const lane = m.calls.map(({ x, z }) => ({ x, z: z + 1.21 }))
function joinField(t, save) {
  const h = setup(t, {
    saved: save,
    players: lane.map((pos, i) => player(i, pos)),
    arrange(data) {
      if (!save) {
        data.islandTime = 80
        delete data.world.greenLife
      }
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance(6)
  return { ...h, a, b }
}

function call(c) {
  const option = defaultInteraction(c.state, c.player)
  assert.equal(option?.action, 'call-flock')
  return { choice: interactionChoice(option) }
}

test('either shepherd can move the group. Duplicate pulls cannot undo a call, and a real save keeps the flock, growth and call', (t) => {
  const h = joinField(t)
  const a = call(h.a), b = call(h.b)
  assert.equal(a.choice.subject, 0)
  assert.equal(b.choice.subject, 1)
  h.a.request('interact', a)
  h.a.request('interact', a)
  h.advance(10)
  assert.equal(h.b.state.greenLife.pasture.side, 0)
  for (const guest of [h.a, h.b]) {
    const news = guest.messages.filter((m) => m.type === 'green-news')
    assert.equal(news.length, 1)
    assert.equal(news[0].post, 0)
    assert.match(news[0].text, /rowan side/)
  }
  h.b.request('interact', b)
  h.advance(416)
  const field = h.a.state.greenLife.pasture
  assert.equal(field.side, 1)
  assert.ok(field.sheep.every((s) => s.x > m.x + 7))
  assert.notEqual(field.grass, firstTurf(0).grass)
  assert.deepEqual(field, h.b.state.greenLife.pasture)
  h.a.close()
  h.advance(8)
  const dir = mkdtempSync(join(tmpdir(), 'juniper-pasture-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = islandSaveFile(dir, 5173)
  const snapshot = h.game.snapshotForSave()
  file.write(snapshot)
  const fromDisk = file.load()
  assert.deepEqual(fromDisk.world.greenLife.pasture, JSON.parse(JSON.stringify(snapshot.world.greenLife.pasture)))
  const next = joinField(t, fromDisk)
  assert.equal(next.a.state.greenLife.pasture.side, 1)
  assert.equal(next.a.state.greenLife.pasture.rang, field.rang)
  next.b.request('interact', call(next.b))
  next.advance(8)
  assert.equal(next.a.state.greenLife.pasture.side, undefined)
  assert.equal(next.a.state.crewCoins, h.b.state.crewCoins)
})

test('the first cuts follow the moving mouths. A rest clears no extra turf. The same patches recover on both clocks', () => {
  for (const pace of [8, 60]) {
    const p = firstPasture(0)
    const start = p.grass
    const observed = p.sheep.map((s, i) => pastureCell(grazingPoint(s, i)))
    const rate = calendarRate(pace)
    for (let i = 1; i <= 21; i++) stepPasture(p, grazingStep * i * rate, dry, [])
    assert.notEqual(p.grass, start)
    assert.ok(observed.every((cell) => bladeHeight(p.grass, cell) < 0.3))
    assert.ok(bladeHeight(p.grass, 0) === 1)
    const cropped = p.grass
    stepPasture(p, 3, { hour: 22, rain: 0 }, [])
    assert.equal(p.grass, cropped)
    stepPasture(p, 18, { hour: 12, rain: 1 }, [])
    assert.ok(observed.every((cell) => bladeHeight(p.grass, cell) > 0.4 && bladeHeight(p.grass, cell) < 1))
    growTurf(p, 18)
    const rested = p.grass
    growTurf(p, 18)
    assert.equal(rested, p.grass)
    stepPasture(p, daySeconds, { hour: 1, rain: 0 }, [])
    assert.equal(p.grass, start)
  }
  const p = firstTurf(0)
  graze(p, { x: m.x, z: m.z })
  assert.ok(bladeHeight(p.grass, 0) < 1)
  assert.equal(bladeHeight(p.grass, 1), 1)
  assert.equal(bladeHeight(p.grass, m.columns - 1), 1)
})

test('neither a bell nor a crowd traps an animal in a corner. Workbench and host replay the same choices across a rewind', () => {
  const field = firstPasture(0)
  const settings = { pastureBell: 'farm' }
  const preview = previewPasture()
  let prior
  for (let n = 1; n <= 2000; n++) {
    const t = n * grazingStep
    if (n === 100) callSide(field, 1, t)
    stepPasture(field, t, dry, n > 600 ? lane : [])
    assert.ok(validPasture(field, t))
    if (n === 80) prior = globalThis.structuredClone(field)
    if (n === 600) {
      assert.deepEqual(preview(t, settings, dry), field)
      assert.deepEqual(preview(8, settings, dry), prior)
    }
    for (const animal of field.sheep) {
      assert.equal(groundHeight(animal), 0)
      for (const other of field.sheep) if (other !== animal) assert.ok(distance(animal, other) > 1)
    }
  }
  const disturbed = firstPasture(0)
  stepPasture(disturbed, 0, dry, [disturbed.sheep[0]])
  assert.equal(disturbed.sheep[0].chew, 0)
  assert.ok(disturbed.sheep[0].left > 0)
  assert.ok(disturbed.sheep[2].chew > 0)
})

test('the meadow is flat, soft and dry with real posts and trough, the track crossing and a clear gap between the bells', () => {
  for (let x = m.x + 0.5; x < m.x + m.width; x += 0.5) for (let z = m.z + 0.5; z < m.z + m.depth; z += 0.5) {
    const at = { x, z }
    assert.ok(canGrow(at))
    assert.equal(groundHeight(at), 0)
    assert.equal(waterDepth(at), 0)
    assert.ok(canWalkAt(at, 0.1, 0))
  }
  for (const at of [...m.calls, paddock.tree, paddock.trough]) assert.ok(!canWalkAt(at, 0.2, 0))
  const approach = (at) => canWalkAt(at, 0.4, waterAt(at) - maxWadeDepth)
  for (const at of lane) assert.ok(approach(at))
  for (let z = m.z + 1; z < m.z + m.depth + 3; z += 0.25) assert.ok(approach({ x: m.x + m.width / 2, z }))
  for (let k = 0; k < 150; k++) {
    const pose = roeStance(clipPose('roe-deer', 'graze', k / 60), m.flock[0], groundHeight)
    const mouth = muzzle(pose)
    for (const [i, a] of m.flock.entries()) {
      assert.ok(Math.abs(distance(grazingPoint(a, i), a) - mouth.z * a.scale) < 0.025)
      assert.ok(mouth.y * a.scale < 0.05)
    }
  }
})

test('reject corrupt age pairs, future stamps, missing sheep and unknown calls without making the meadow mandatory in old saves', () => {
  const p = firstPasture(80)
  assert.ok(validGreenLife(firstGreen(), 80))
  assert.ok(validGreenLife({ ...firstGreen(), pasture: p }, 80))
  for (const change of [{ grass: p.grass.slice(1) }, { grass: '!'.repeat(p.grass.length) }, { sheep: [] }, { sheep: [null, null, null] }, { dayStep: 180 }, { side: 5 }, { side: 1, lastBell: 0, rang: 0 }, { lastBell: 1, rang: 81 }]) {
    assert.ok(!validGreenLife({ ...firstGreen(), pasture: { ...p, ...change } }, 80))
  }
})

test('two listeners share distinct bell pitches and a mother and lamb reply. Pausing, reconnecting or sleeping never replays the old peal', async () => {
  const { hearPasture, pastureCue } = await import('../src/audio/pasture.ts')
  const { renderJob } = await import('../src/audio/recipes.ts')
  const p = firstPasture(0)
  const heard = []
  const listen = hearPasture({ play: (cue, at) => heard.push([cue, at]) })
  const at = { ...lane[0], y: 1.6 }
  const voice = (time) => listen(at, time, p, p.rang)
  voice(0)
  voice(0.1)
  callSide(p, 0, 0.1)
  // The host may stamp a pull with the last time the other screen saw.
  voice(0.2)
  for (let i = 2; i < 36; i++) {
    voice(i / 10)
    voice(i / 10)
  }
  assert.equal(heard.length, 3)
  assert.deepEqual(heard.map(([, { position }]) => position.x), [m.calls[0].x, p.sheep[0].x, p.sheep[2].x])
  callSide(p, 1, 3.6)
  voice(3.6)
  assert.equal(heard.length, 4)
  assert.notEqual(heard[0][0].key, heard[3][0].key)
  voice(7.5)
  voice(daySeconds)
  const reconnect = hearPasture({ play: () => assert.fail('an old bell rang on load') })
  reconnect(at, 3.61, p, p.rang)
  reconnect(at, 3.8, p, p.rang)
  reconnect(at, 4.12, p, p.rang)
  reconnect(at, 4.49, p, p.rang)
  assert.equal(heard.length, 4)
  for (let i = 0; i < 5; i++) {
    const cue = pastureCue(i, 0)
    const samples = renderJob(cue.job)
    assert.deepEqual(renderJob(cue.job), samples)
    assert.ok(samples.every((v) => Number.isFinite(v) && Math.abs(v) <= 0.91))
    assert.ok(samples.some((v) => Math.abs(v) > 0.1))
  }
})

test('old truck, passengers, cargo and walkers clear the new hurdles exactly once', (t) => {
  const snapshot = joinField(t).game.snapshotForSave()
  assert.equal(snapshot.croft, true)
  for (const { x, z } of pastureSolids) {
    const old = globalThis.structuredClone(snapshot)
    delete old.croft
    const { truck, items } = old.world
    Object.assign(truck, { x, z, heading: 0 })
    old.crew = [player(0, { x, z }, { seat: 'driver' }), player(1, { x, z })]
      .map((player) => ({ token: tokens[player.id], player, reserved: true }))
    Object.assign(items[0], { x, z, y: 1.6, onBed: true })
    Object.assign(items[1], { x, z, y: 1.6 + crateSize })
    const safe = prepareJuniperSave(old)
    assert.ok(safe.croft && canOccupyGround(safe.world.truck, 3.3, 0))
    assert.ok(distance(safe.world.truck, truck) > 3.3)
    const walker = safe.crew[1].player
    assert.ok(canOccupyGround(walker, 0.4, 0) && distance(walker, truck) > 0.65)
    for (const thing of [safe.crew[0].player, ...safe.world.items.slice(0, 2)]) {
      assert.equal(distance(thing, safe.world.truck), 0)
    }
    assert.equal(prepareJuniperSave(safe), safe)
    assert.equal(truck.x, x)
  }
})

test('a rest interrupts a half turn without marching on the spot', () => {
  for (const sky of [{ hour: 21, rain: 0 }, { hour: 10, rain: 0.8 }]) {
    const p = firstPasture(0)
    const ewe = p.sheep[0]
    Object.assign(ewe, { heading: 0.7727, target: 1.9989, left: 0.79 })
    stepPasture(p, 1, sky, [])
    assert.equal(ewe.left, 0)
    assert.equal(ewe.speed, 0)
    assert.equal(ewe.chew, 0)
  }
})
