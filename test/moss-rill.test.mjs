import test from 'node:test'
import assert from 'node:assert/strict'
import { mossBank } from '../src/assets/geometry/moss-bank.ts'
import { bareRill, bedAge, mossGrowth, turnRill } from '../src/moss-rill.ts'
import { validGreenLife } from '../server/green-life.ts'
import { firstGreen } from '../src/green-life.ts'
import { daySeconds, calendarRate } from '../src/weather.ts'
import { groundHeight, walkingHeight } from '../src/terrain.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'

test('both runs fall continuously from the spring and neither bed blocks an approach', () => {
  const { head, crank, runs } = mossBank
  for (const { foot, joint } of runs) {
    for (const point of [head, crank, joint, foot]) assert.ok(canOccupyGround(point, 0.4, 0))
    for (const [a, b, top, bottom] of [[head, joint, 0.52, 0.48], [joint, foot, 0.36, 0.25]]) {
      const start = groundHeight(a) + top, end = groundHeight(b) + bottom
      assert.ok(start > end)
      for (let i = 0; i <= 100; i++) {
        const t = i / 100
        const at = { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }
        assert.ok(start + t * (end - start) > groundHeight(at) + 0.19)
      }
    }
  }
})

test('the last drop in the old bed counts when another player turns the water', () => {
  const state = bareRill()
  assert.equal(bedAge(state, 1, 100), 0)
  assert.equal(turnRill(state, 0, 0, 100), mossBank.runs[1])
  assert.equal(turnRill(state, 1, 1, 110), undefined)
  assert.equal(bedAge(state, 1, 130), 10)
  assert.equal(bedAge(state, 0, 130), 0)
  assert.equal(turnRill(state, 0, 0, 130), mossBank.runs[0])
  assert.equal(mossGrowth(bedAge(state, 0, 136)).ready, false)
  const life = { ...firstGreen(), rill: state }
  assert.ok(validGreenLife(life, 130))
  assert.ok(validGreenLife(firstGreen(), 0))
  const copy = JSON.parse(JSON.stringify(life))
  assert.ok(mossGrowth(bedAge(copy.rill, 0, daySeconds)).ready)
  assert.equal(bedAge(copy.rill, 1, daySeconds), 10)
  for (const change of [{ crew: [7, 0] }, { crew: [] }, { source: -1 }, { moved: daySeconds }, { wet: [74, 88] }, { wet: [1, -3] }])
    assert.equal(validGreenLife({ ...life, rill: { ...state, ...change } }, 130), false)
})

import { setup, player, tokens } from './support/game-harness.mjs'
import { defaultInteraction } from '../src/interaction-options.ts'
import { millNook } from '../src/mill-nook.ts'
import { millFlight } from '../src/simulation/mill-flight.ts'
import { previewMill } from '../src/workbench/mill-preview.ts'
import { stepS } from '../src/habitat/habitat-state.ts'

const weather = { hour: 10, rain: 0 }
const join = (t, saved, visit = false) => {
  const { head, crank, watch } = mossBank
  const points = visit
    ? [watch, { ...watch, x: watch.x + 0.8 }]
    : [
        { x: head.x - 0.25, z: head.z - 1.01, heading: 0 },
        { x: crank.x + 0.26, z: crank.z + 0.92, heading: Math.PI },
      ]
  const h = setup(t, {
    saved,
    players: points.map((at, i) => player(i, at)),
    arrange(save) {
      for (const { player: p } of save.crew) Object.assign(p, points[p.id], { y: walkingHeight(points[p.id]) })
    },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  h.advance()
  return { h, a, b }
}

test('two hatches admit either helper, reject stale turns and remember the wet bank after a new visit', (t) => {
  const { h, a, b } = join(t)
  const act = (who, subject) => who.request('interact', { choice: { action: 'turn-rill', subject } })
  const read = (who) => defaultInteraction(who.state, who.player)
  assert.equal(read(a)?.action, 'turn-rill')
  assert.equal(read(b)?.action, 'turn-rill')
  const bank = a.state.crewCoins
  act(a, 3)
  h.advance()
  assert.equal(a.state.greenLife.rill, undefined)
  act(b, 3)
  act(b, 3)
  h.advance()
  assert.equal(a.state.greenLife.rill.cradle, 0)
  assert.deepEqual(b.state.greenLife.rill.crew, [null, 1])
  h.advance(36)
  const before = b.state.islandTime
  act(a, 0)
  act(b, 2)
  h.advance()
  const run = a.state.greenLife.rill
  assert.deepEqual(run.crew, [0, 1])
  assert.equal(run.source, 1)
  assert.equal(run.cradle, 1)
  assert.ok(run.wet[0] > 0 && run.wet[1] === 0)
  assert.ok(run.moved >= before)
  assert.equal(a.state.crewCoins, bank)
  assert.deepEqual(run, b.state.greenLife.rill)
  const saved = h.game.snapshotForSave()
  const next = join(t, saved, true)
  assert.deepEqual(next.a.state.greenLife.rill, run)
  assert.equal(next.a.state.forest?.animals.some((a) => a.tuft), false)
})

test('the spring visitor crosses both banks and leaves the lining at a real trunk after the first delivery', () => {
  const nook = millNook()
  assert.ok(nook)
  for (const side of [0, 1]) {
    const run = bareRill()
    turnRill(run, 1 - side, 1, 0)
    const fly = millFlight()
    const seen = new Set()
    let last, material = false
    for (let i = 0; i < 68 / stepS; i++) {
      const now = i * stepS
      const a = fly(stepS, now, weather, [], run)
      assert.ok(a && a.species === 'crested-tit')
      if (last) assert.ok(Math.hypot(last.x - a.x, last.z - a.z, last.y - a.y) < 1.25)
      if (a.activity === 'gathering') {
        assert.ok(mossGrowth(bedAge(run, side, now)).ready)
        assert.equal(a.x, nook.lots[side].x)
      }
      if (a.activity === 'carrying') material = a.tuft
      if (a.activity === 'nested') {
        assert.ok(material && !a.tuft)
        assert.equal(a.z, nook.seat.z)
      }
      last = a
      seen.add(a.activity)
    }
    for (const kind of ['flying', 'gathering', 'carrying', 'lining', 'nested']) assert.ok(seen.has(kind), kind)
  }
})

test('Workbench spring reaches the same old hollow after a seek, with a quiet alternative in rain', () => {
  const preview = previewMill()
  const choice = { rillPath: 'Pine', switchBank: true }
  const done = globalThis.structuredClone(preview(89, choice, weather))
  assert.ok(done.rill.lined)
  assert.equal(done.rill.source, 1)
  assert.ok(done.rill.wet[0] > 0)
  assert.equal(preview(0, choice, weather).rill.lined, undefined)
  assert.deepEqual(preview(89, choice, weather), done)
  assert.equal(preview(89, choice, { ...weather, rain: 1 }).rill.lined, undefined)
  assert.equal(preview(89, { rillPath: 'spill' }, weather).rill.lined, undefined)
})

import { canGrow } from '../src/assets/floor-community.ts'
import { hearSpring, renderSpring } from '../src/audio/spring.ts'

test('both observers can step clear, join again and recognise the same material in the hollow', (t) => {
  const { h, a, b } = join(t)
  b.request('interact', { choice: { action: 'turn-rill', subject: 3 } })
  h.advance()
  assert.ok(a.state.greenLife.rill)
  const snapshot = h.game.snapshotForSave()
  snapshot.islandTime += daySeconds * 2
  snapshot.dayMinutes = 60
  const visit = join(t, snapshot, true)
  assert.equal(visit.a.state.greenLife.rill.lined, undefined)
  visit.h.advanceUntil(() => visit.b.state.greenLife.rill.lined !== undefined, 960)
  const lined = visit.b.state.greenLife.rill.lined
  assert.ok(lined >= snapshot.islandTime)
  assert.equal(lined, visit.a.state.greenLife.rill.lined)
  const world = visit.h.game.snapshotForSave()
  assert.ok(validGreenLife(world.world.greenLife, world.islandTime))
  const next = join(t, world, true)
  assert.equal(next.a.state.greenLife.rill.lined, lined)
  assert.equal(next.b.state.greenLife.rill.lined, lined)
  assert.equal(next.a.state.journal.entries['sight:crest'], undefined)
})

test('old mill sightlines leave moss to grow under the stream, and a nearby observer can interrupt a visit', () => {
  const { lookout, lots, retreat } = millNook()
  assert.ok(retreat)
  const run = bareRill()
  turnRill(run, 1, 0, 0)
  const fly = millFlight()
  for (const point of [...lots, mossBank.head, mossBank.crank]) assert.equal(canGrow(point), false)
  const busy = [{ ...lots[0], noise: 0 }]
  for (let i = 0; i < 130; ++i) {
    const bird = fly(stepS, daySeconds + i * stepS, weather, busy, run)
    assert.equal(bird.x, lookout.x)
  }
  const visitors = [mossBank.hillside, mossBank.watch].map((p) => ({ ...p, noise: 0 }))
  let disturbed = false, fled = false, returned = false
  for (let i = 0; i < 455; ++i) {
    const bird = fly(stepS, daySeconds + (130 + i) * stepS, weather, disturbed && !fled ? busy : visitors, run)
    if (bird.activity === 'gathering') disturbed = true
    if (disturbed && bird.activity === 'flying' && !bird.tuft) fled = true
    if (fled && bird.activity === 'nested') returned = true
  }
  assert.ok(disturbed && fled && returned)
})

test('a shared turn sounds once on either clock and stays silent across a cold join or seek', () => {
  const voices = ['pivot', 'slide', 'twitter', 'trickle', 'spill']
  const waves = voices.map((v) => renderSpring(v, 2))
  for (const [i, data] of waves.entries()) {
    assert.ok(data.every((n) => Math.abs(n) <= 1))
    assert.ok(data.some((n) => Math.abs(n) > 0.1))
    assert.deepEqual(data, renderSpring(voices[i], 2))
  }
  for (const pace of [8, 60]) {
    const rate = calendarRate(pace)
    const calls = []
    const { head } = mossBank
    const engine = { play: ({ job }, { position, bus }) => calls.push([job.traits.kind, position.x, bus]) }
    const play = hearSpring(engine)
    const rill = bareRill()
    play(head, 100, rill, undefined, rate)
    turnRill(rill, 0, 0, 100 * rate)
    play(head, 100, rill, undefined, rate)
    play(head, 100.1, rill, undefined, rate)
    hearSpring(engine)(head, 100.1, rill, undefined, rate)
    play(head, 46, rill, undefined, rate)
    play(head, 110, rill, undefined, rate)
    assert.deepEqual(calls, [['pivot', head.x, 'effects']])
  }
})

test('the bird can change pines before the spring runs, to get away from visitors or visit the next bough', () => {
  const { lookout, retreat } = millNook()
  for (const watchers of [[], [{ ...lookout, noise: 0 }]]) {
    const fly = millFlight()
    let moved = 0
    for (let i = 0; i < 250; i++) {
      const bird = fly(stepS, i * stepS, weather, watchers)
      if (bird.x === retreat.x) {
        moved = i
        break
      }
    }
    assert.ok(moved && (watchers.length ? moved < 20 : moved > 120))
  }
})

import { standingPlants } from '../src/highwood-standing.ts'
import { treeSeat } from '../src/woodland-sites.ts'

test('the return from cover clears the next living trunk and only an empty bill sings', () => {
  const tree = standingPlants().find((p) => Math.hypot(p.x + 468.74, p.z - 279.26) < 0.02)
  const { stem } = treeSeat(tree, mossBank.head)
  const fly = millFlight()
  const run = bareRill()
  let sounded = false, carried = false
  let nearest = Infinity
  for (let i = 0; i <= 700; i++) {
    const now = i * stepS
    if (i === 290) {
      turnRill(run, 0, 0, now)
      run.wet = [50, 67]
    }
    const a = fly(stepS, now, weather, [], run)
    if (a.activity === 'trilling') {
      assert.equal(a.tuft, false)
      assert.ok(a.phrase >= 0)
      sounded = true
    }
    if (a.tuft) carried = true
    if (a.activity !== 'flying') continue
    const j = stem.findIndex((s) => s.y >= a.y)
    if (j < 1) continue
    const lo = stem[j - 1], hi = stem[j]
    const mix = (key) => lo[key] + (hi[key] - lo[key]) * (a.y - lo.y) / (hi.y - lo.y)
    nearest = Math.min(nearest, Math.hypot(a.x - mix('x'), a.z - mix('z')) - mix('radius'))
  }
  assert.ok(Number.isFinite(nearest) && nearest > 0.03, 'clearance ' + nearest)
  assert.ok(sounded && carried)
})

test('a watcher beside the pine bed leaves the mill bed available', () => {
  const run = bareRill()
  turnRill(run, 1, 1, 120)
  run.wet = [50, 67]
  const fly = millFlight()
  const visitors = [{ x: -472.96, z: 278.97, noise: 0 }]
  const { lots } = millNook()
  for (let i = 0; i < 120; i++) {
    const a = fly(stepS, 120 + i * stepS, weather, visitors, run)
    if (a.activity === 'gathering') {
      assert.equal(a.x, lots[1].x)
      return
    }
  }
  assert.fail('no visit to the quiet bed')
})

test('a change of light or a walker cannot split the trill between two branches', () => {
  const { lookout } = millNook()
  for (const alarm of ['rain', 'visitor']) {
    const fly = millFlight()
    let start
    for (let i = 0; i <= 295; i++) {
      const wet = start && alarm === 'rain'
      const crowd = start && alarm === 'visitor' ? [{ ...lookout, noise: 0 }] : []
      const bird = fly(stepS, i * stepS, wet ? { ...weather, rain: 1 } : weather, crowd)
      if (bird.activity === 'trilling') start ??= i
      if (start && i - start <= 7) {
        assert.equal(bird.activity, 'trilling')
        assert.equal(bird.x, lookout.x)
      }
      if (i - start === 8) assert.notEqual(bird.activity, 'trilling')
    }
    assert.ok(start)
  }
})
