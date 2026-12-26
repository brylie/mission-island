import assert from 'node:assert/strict'
import test from 'node:test'
import { oddJob, oddLoadOf, oddSite, oddWhere, searchArea } from '../src/odd-jobs.ts'
import { createGame } from '../server/game.ts'
import { daySeconds } from '../src/weather.ts'
import { distance } from '../src/world.ts'
import { oddCrew } from './support/odd-jobs.mjs'

const second = 30
const blank = { answered: false, waited: 0 }
const calm = (callout) => (save) => {
  Object.assign(save.world.oddJobs, { since: 0, posted: 0, called: 0, offers: [], runs: 1, callout: { ...blank, run: 1, ...callout } })
}
const fire = calm({ id: 'bin-fire', site: 0, spots: [{ at: 0, by: null }], heat: 0.55, buckets: [] })
const search = calm({ id: 'lost-walker', site: 0, spots: [{ at: 0, by: null }, { at: 1, by: null }], figure: { ...oddJob('lost-walker').sites[0].at, heading: 0, lead: null, met: false } })
const stray = calm({ id: 'stray-ewe', site: 0, spots: [{ at: 0, by: null }], figure: { ...oddJob('stray-ewe').sites[0].at, heading: 0, lead: null, met: false } })

// Walks a crewmate at a steady pace towards a place, as if along a clear path.
function lead(host, id, target, mps = 4) {
  const { state } = host
  for (let i = 0; i < 90 * second && state.oddJobs.callout; i++) {
    const player = state.players[id]
    const gap = distance(player, target)
    if (gap > 0.3) {
      const step = Math.min(gap, mps / second) / gap
      player.x += (target.x - player.x) * step
      player.z += (target.z - player.z) * step
    }
    host.advance()
  }
}

test('one crewmate can put a yard fire out with sand, one bucket at a time', (t) => {
  const host = oddCrew(t, { arrange: fire })
  const { state } = host
  const bank = state.crewCoins
  const task = state.oddJobs.callout
  const { at, spots } = oddSite(task)
  let throws = 0
  while (state.oddJobs.callout && throws < 10) {
    host.stand(0, spots[0])
    host.act(0, 'odd-spot', task)
    host.act(0, 'odd-spot', task)
    assert.deepEqual(task.buckets, [0])
    host.stand(0, { x: at.x + 2.5, z: at.z })
    host.act(0, 'odd-throw', task)
    throws++
  }
  assert.ok(throws >= 2 && throws <= 4, `${throws} throws`)
  assert.equal(state.crewCoins, bank + oddJob('bin-fire').coins)
})

test('every screen can tell who carries a bucket, and what kind', (t) => {
  for (const [arrange, load] of [[fire, 'bucket'], [stray, 'feed']]) {
    const host = oddCrew(t, { size: 2, arrange })
    const { state } = host
    const task = state.oddJobs.callout
    assert.equal(oddLoadOf(state, 0), undefined)
    host.stand(0, oddSite(task).spots[0])
    host.act(0, 'odd-spot', task)
    assert.equal(oddLoadOf(state, 0), load)
    assert.equal(oddLoadOf(state, 1), undefined, 'the partner’s hands are free')
  }
})

test('a burning bin keeps the crew at arm’s length', (t) => {
  const host = oddCrew(t, { arrange: fire })
  const { at } = oddSite(host.state.oddJobs.callout)
  host.stand(0, { x: at.x + 0.3, z: at.z })
  host.advance()
  assert.ok(distance(host.state.players[0], at) > 1.2)
})

test('an extinguisher works on the yard fire too', (t) => {
  const host = oddCrew(t, { arrange: fire })
  const { state } = host
  const tool = state.items.find(({ kind }) => kind === 'extinguisher')
  tool.holder = 0
  const { at } = oddSite(state.oddJobs.callout)
  host.stand(0, { x: at.x + 3, z: at.z })
  host.hold(host.crew[0], 5 * second, { spray: true })
  assert.equal(state.oddJobs.callout, null)
  assert.ok(tool.charge < 1)
})

test('signs point the way, a call comes back, and the walker follows the crew home', (t) => {
  const host = oddCrew(t, { arrange: search })
  const { state } = host
  const task = state.oddJobs.callout
  const { at, home, spots } = oddSite(task)
  host.stand(0, spots[0])
  host.act(0, 'odd-spot', task, 0)
  assert.equal(host.notices().at(-1).direction, 'north-east')
  host.stand(0, { x: at.x + 12, z: at.z })
  assert.equal(host.notices().at(-1).event, 'heard')
  assert.equal(host.notices().at(-1).direction, 'west')
  host.stand(0, { x: at.x + 1.5, z: at.z })
  host.act(0, 'odd-lead', task)
  assert.equal(task.figure.lead, 0)
  lead(host, 0, home)
  assert.equal(state.oddJobs.callout, null)
  assert.equal(host.notices().at(-1).event, 'done')
})

test('a walker waits when their guide leaves, and a partner can take over', (t) => {
  const host = oddCrew(t, { size: 2, arrange: search })
  const { state } = host
  const task = state.oddJobs.callout
  const { at, home } = oddSite(task)
  host.stand(0, { x: at.x + 1.5, z: at.z })
  host.act(0, 'odd-lead', task)
  host.crew[0].close()
  host.advance()
  assert.equal(task.figure.lead, null)
  const { x, z } = task.figure
  host.advance(second * 5)
  assert.deepEqual([task.figure.x, task.figure.z], [x, z], 'someone lost stays put')
  host.stand(1, { x: x + 1.5, z })
  host.act(1, 'odd-lead', task)
  lead(host, 1, home)
  assert.equal(state.oddJobs.callout, null)
})

test('the ewe needs a feed bucket and a calm walk', (t) => {
  const host = oddCrew(t, { arrange: stray })
  const { state } = host
  const task = state.oddJobs.callout
  const { spots, home } = oddSite(task)
  host.stand(0, { x: task.figure.x + 1.5, z: task.figure.z })
  host.act(0, 'odd-lead', task)
  assert.equal(task.figure.lead, null, 'no feed, no interest')
  host.stand(0, spots[0])
  host.act(0, 'odd-spot', task)
  host.stand(0, { x: task.figure.x + 1.5, z: task.figure.z })
  host.act(0, 'odd-lead', task)
  assert.equal(task.figure.lead, 0)
  for (let i = 0; i < second; i++) {
    state.players[0].x += 12 / second
    host.advance()
  }
  assert.equal(task.figure.lead, null)
  assert.ok(host.notices().some(({ event }) => event === 'bolted'))
  host.stand(0, { x: task.figure.x + 1.5, z: task.figure.z })
  host.act(0, 'odd-lead', task)
  lead(host, 0, home)
  assert.equal(state.oddJobs.callout, null)
})

test('residents settle an unanswered callout, and an answered one waits', (t) => {
  const left = oddCrew(t, { arrange: fire })
  left.state.oddJobs.callout.waited = 419.5
  const { trust } = left.state.residents.bram
  const bank = left.state.crewCoins
  left.advance(second)
  assert.equal(left.state.oddJobs.callout, null)
  assert.equal(left.notices().at(-1).event, 'settled')
  assert.equal(left.state.residents.bram.trust, trust)
  assert.equal(left.state.crewCoins, bank)
  const met = oddCrew(t, { arrange: fire })
  met.state.oddJobs.callout.answered = true
  met.state.oddJobs.callout.waited = 500
  met.advance(second * 5)
  assert.ok(met.state.oddJobs.callout)
  met.state.oddJobs.callout.waited = 599.5
  met.advance(second)
  assert.equal(met.state.oddJobs.callout, null, 'work the crew walked away from is settled too')
})

test('walking past the walker does not take the search on', (t) => {
  const host = oddCrew(t, { arrange: search })
  const task = host.state.oddJobs.callout
  host.stand(0, { x: task.figure.x + 12, z: task.figure.z })
  assert.equal(host.notices().at(-1).event, 'heard')
  assert.equal(task.answered, false)
})

test('the ewe runs from any runner, stays where she is left and drifts towards her flock', (t) => {
  const host = oddCrew(t, { size: 2, arrange: stray })
  const { state } = host
  const task = state.oddJobs.callout
  const { spots, home } = oddSite(task)
  host.stand(0, spots[0])
  host.act(0, 'odd-spot', task)
  host.stand(0, { x: task.figure.x + 1.5, z: task.figure.z })
  host.stand(1, { x: task.figure.x + 3, z: task.figure.z - 8 })
  host.act(0, 'odd-lead', task)
  const before = { ...task.figure }
  for (let i = 0; i < second / 2; i++) {
    state.players[1].z += 12 / second
    host.advance()
  }
  assert.equal(task.figure.lead, null)
  assert.ok([0, 1].every((id) => host.notices(id).some(({ event }) => event === 'bolted')))
  host.advance(second * 2)
  assert.ok(distance(before, task.figure) > 4, 'she runs')
  host.stand(0, { x: task.figure.x + 1.5, z: task.figure.z })
  host.act(0, 'odd-lead', task)
  lead(host, 0, { x: task.figure.x, z: task.figure.z - 12 })
  state.oddJobs.callout.waited = 0
  const left = { ...task.figure }
  host.crew[0].close()
  host.advance(second * 60)
  assert.ok(distance(left, task.figure) < 14, 'she does not walk back to where she was found')
  const gap = distance(task.figure, home)
  host.advance(second * 180)
  assert.ok(distance(task.figure, home) < gap)
})

test('a partner can fetch the feed when its carrier falls asleep, drives off or idles', (t) => {
  const host = oddCrew(t, { size: 2, arrange: stray })
  const { state } = host
  const task = state.oddJobs.callout
  const { spots } = oddSite(task)
  host.stand(0, spots[0])
  host.act(0, 'odd-spot', task)
  host.stand(1, spots[0])
  host.act(1, 'odd-spot', task)
  assert.equal(task.spots[0].by, 0, 'nobody snatches it')
  task.waited = 61
  host.act(1, 'odd-spot', task)
  assert.equal(task.spots[0].by, 1)
  state.players[1].sleeping = true
  host.advance()
  assert.equal(task.spots[0].by, null)
})

test('a guide who stands still for a minute frees the walker for a partner', (t) => {
  const host = oddCrew(t, { size: 2, arrange: search })
  const task = host.state.oddJobs.callout
  host.stand(0, { x: task.figure.x + 1.5, z: task.figure.z })
  host.act(0, 'odd-lead', task)
  host.stand(1, { x: task.figure.x - 1.5, z: task.figure.z })
  host.act(1, 'odd-lead', task)
  assert.equal(task.figure.lead, 0)
  host.advance(second * 62)
  assert.equal(task.figure.lead, null)
  host.act(1, 'odd-lead', task)
  assert.equal(task.figure.lead, 1)
})

test('directions to a search lead to its ring, never to the walker', () => {
  const task = { ...blank, id: 'lost-walker', run: 1, site: 0, spots: [{ at: 0, by: null }, { at: 1, by: null }], figure: { ...oddJob('lost-walker').sites[0].at, heading: 0, lead: null, met: false } }
  const { radius, ...centre } = searchArea(task)
  assert.deepEqual({ x: oddWhere(task).x, z: oddWhere(task).z }, centre)
  assert.ok(distance(oddWhere(task), task.figure) > radius / 3)
  task.figure.met = true
  assert.equal(oddWhere(task), task.figure)
})

test('rain puts the yard fire down', (t) => {
  const host = oddCrew(t, { arrange: fire, islandTime: 480 * 0.24 + 3 })
  assert.ok(host.state.weather.rain > 0.9)
  const { heat } = host.state.oddJobs.callout
  host.advance(second * 5)
  assert.ok(host.state.oddJobs.callout.heat < heat)
})

test('callouts skip the first day, come at most once a day and hold the next wildfire', (t) => {
  const host = oddCrew(t)
  const { state } = host
  const perDay = {}
  for (let step = 0; step < 24 * 20; step++) {
    state.islandTime += daySeconds / 24
    host.advance()
    const { callout } = state.oddJobs
    if (!callout) continue
    const day = Math.floor(state.islandTime / daySeconds)
    perDay[day] = (perDay[day] ?? 0) + 1
    state.oddJobs.callout = null
  }
  assert.ok(!perDay[0])
  assert.ok(Object.keys(perDay).length > 4)
  assert.ok(Object.values(perDay).every((count) => count === 1))
  const burning = oddCrew(t, { islandTime: 2 * daySeconds + 100, arrange: fire })
  burning.state.events.nextFireAt = 0
  burning.advance(3)
  assert.equal(burning.state.events.fire, null)
  burning.state.oddJobs.callout = null
  burning.state.oddJobs.called = 2
  burning.advance(3)
  assert.ok(burning.state.events.fire)
})

test('a callout and its walker come back after a restart', (t) => {
  const host = oddCrew(t, { arrange: search })
  Object.assign(host.state.oddJobs.callout.figure, { x: -30, z: 30, lead: 0, met: true })
  host.state.oddJobs.callout.answered = true
  const restored = createGame({ save: host.game.snapshotForSave() }).tick().oddJobs.callout
  assert.equal(restored.figure.lead, null)
  assert.deepEqual([restored.figure.x, restored.figure.z], [-30, 30])
})
