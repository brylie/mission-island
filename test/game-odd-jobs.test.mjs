import assert from 'node:assert/strict'
import test from 'node:test'
import { oddJob, oddSite, oddSubject } from '../src/odd-jobs.ts'
import { createGame } from '../server/game.ts'
import { daySeconds } from '../src/weather.ts'
import { boardSpot, oddCrew } from './support/odd-jobs.mjs'
import { tokens } from './support/game-harness.mjs'

const offered = (...ids) => (save) => {
  Object.assign(save.world.oddJobs, { since: 0, posted: 0, called: 0, offers: ids.map((id) => ({ id, site: 0 })) })
}

test('the board posts once per dawn and never again after a restart', (t) => {
  const host = oddCrew(t)
  assert.equal(host.state.oddJobs.offers.length, 3)
  const { offers } = globalThis.structuredClone(host.state.oddJobs)
  host.advance(60)
  const restarted = createGame({ save: host.game.snapshotForSave() }).tick()
  assert.deepEqual(restarted.oddJobs.offers, offers)
  // A new crewmate is not told about this morning again.
  host.state.islandTime = daySeconds + 1
  host.advance(3)
  assert.equal(host.state.oddJobs.posted, 1)
  assert.equal(host.notices().filter(({ event }) => event === 'posted').length, 2)
})

test('the starter shift comes first', (t) => {
  const host = oddCrew(t, { arrange: (save) => Object.assign(save.world, { mission: 'fire' }) })
  assert.equal(host.state.oddJobs.posted, null)
  assert.deepEqual(host.state.oddJobs.offers, [])
})

test('a gathering job is shared, handed in and paid once', (t) => {
  const host = oddCrew(t, { size: 2, arrange: offered('shore-tidy') })
  const { state, crew } = host
  const bank = state.crewCoins
  crew[0].request('take-odd-job', { id: 'shore-tidy' })
  crew[1].request('take-odd-job', { id: 'shore-tidy' })
  host.advance()
  assert.equal(state.oddJobs.runs, 1, 'both pressing take it once')
  const task = state.oddJobs.active
  const site = oddSite(task)
  host.stand(1, site.spots[task.spots[0].at])
  host.act(1, 'odd-spot', task, 0)
  assert.equal(task.spots[0].by, 1)
  host.workAll(0, task)
  host.stand(0, site.home)
  host.act(0, 'odd-hand-in', task)
  assert.ok(state.oddJobs.active, 'one piece is still in the other bag')
  host.stand(1, site.home)
  host.act(1, 'odd-hand-in', task)
  host.act(1, 'odd-hand-in', task)
  assert.equal(state.oddJobs.active, null)
  assert.equal(state.crewCoins, bank + oddJob('shore-tidy').coins)
  assert.equal(state.oddJobs.done['shore-tidy'], 1)
  assert.deepEqual(state.oddJobs.offers, [])
  for (const id of [0, 1]) assert.equal(host.notices(id).filter(({ event }) => event === 'done').length, 1)
})

test('a round finishes at its last spot, and an old prompt does nothing to the next job', (t) => {
  const host = oddCrew(t, { arrange: offered('lamp-round', 'fire-points') })
  const { state, crew } = host
  crew[0].request('take-odd-job', { id: 'lamp-round' })
  host.advance()
  const lamps = state.oddJobs.active
  host.workAll(0, lamps)
  assert.equal(state.oddJobs.done['lamp-round'], 1)
  host.stand(0, boardSpot)
  crew[0].request('take-odd-job', { id: 'fire-points' })
  host.advance()
  crew[0].request('interact', { choice: { action: 'odd-spot', subject: oddSubject(lamps, 0) } })
  host.advance()
  assert.ok(state.oddJobs.active.spots.every(({ by }) => by === null))
})

test('one slot on the board: a harbor order and an odd job wait for each other', (t) => {
  const host = oddCrew(t, { arrange: offered('shore-tidy') })
  const { state, crew } = host
  crew[0].request('take-odd-job', { id: 'shore-tidy' })
  crew[0].request('take-job', { id: 'market-fish' })
  host.advance()
  assert.equal(state.jobs.active, null)
  crew[0].request('set-aside')
  crew[0].request('take-job', { id: 'market-fish' })
  crew[0].request('take-odd-job', { id: 'shore-tidy' })
  host.advance()
  assert.equal(state.jobs.active.id, 'market-fish')
  assert.equal(state.oddJobs.active, null)
  assert.deepEqual(state.oddJobs.offers.map(({ id }) => id), ['shore-tidy'], 'set aside work goes back on the board')
})

test('work set aside keeps its progress, and both players hear about it', (t) => {
  const host = oddCrew(t, { size: 2, arrange: offered('shore-tidy') })
  const { state, crew } = host
  crew[0].request('take-odd-job', { id: 'shore-tidy' })
  host.advance()
  const task = state.oddJobs.active
  host.workAll(1, task)
  task.spots[0].by = 'done'
  host.stand(0, boardSpot)
  crew[0].request('set-aside')
  host.advance()
  assert.equal(state.oddJobs.active, null)
  const saved = createGame({ save: host.game.snapshotForSave() }).tick().oddJobs.offers[0]
  assert.equal(saved.task.spots[0].by, 'done')
  crew[0].request('take-odd-job', { id: 'shore-tidy' })
  host.advance()
  assert.deepEqual(state.oddJobs.active.spots.map(({ by }) => by), ['done', 1, 1, 1, 1], 'the partner still has the rest')
  for (const id of [0, 1]) assert.deepEqual(host.notices(id).map(({ event }) => event).filter((event) => event !== 'posted'), ['taken', 'aside', 'taken'])
})

test('an offer has to be on the board, and the crew has to be at it', (t) => {
  const host = oddCrew(t, { arrange: offered('shore-tidy') })
  host.crew[0].request('take-odd-job', { id: 'tower-kit' })
  host.crew[0].request('take-odd-job', { id: 'nonsense' })
  host.stand(0, { x: 0, z: -14 })
  host.crew[0].request('take-odd-job', { id: 'shore-tidy' })
  host.advance()
  assert.equal(host.state.oddJobs.active, null)
})

test('work in progress survives sleep and restart, and carried things are put back', (t) => {
  const host = oddCrew(t, { arrange: offered('shore-tidy') })
  host.crew[0].request('take-odd-job', { id: 'shore-tidy' })
  host.advance()
  const task = host.state.oddJobs.active
  host.stand(0, oddSite(task).spots[task.spots[1].at])
  host.act(0, 'odd-spot', task, 1)
  host.state.islandTime += daySeconds * 2
  host.advance(2)
  assert.equal(host.state.oddJobs.active.run, task.run)
  const restored = createGame({ save: host.game.snapshotForSave() }).tick().oddJobs.active
  assert.equal(restored.id, 'shore-tidy')
  assert.ok(restored.spots.every(({ by }) => by === null))
  host.crew[0].close()
  host.advance()
  assert.equal(host.state.oddJobs.active.spots[1].by, null)
})

test('goodwill grows twice per resident, never past familiar, and waits out a broken promise', (t) => {
  const host = oddCrew(t, { arrange: offered('shore-tidy') })
  const { state } = host
  const finish = () => {
    state.oddJobs.active = null
    state.oddJobs.offers = [{ id: 'shore-tidy', site: 0 }]
    host.stand(0, boardSpot)
    host.crew[0].request('take-odd-job', { id: 'shore-tidy' })
    host.advance()
    const task = state.oddJobs.active
    host.workAll(0, task)
    host.stand(0, oddSite(task).home)
    host.act(0, 'odd-hand-in', task)
  }
  state.residents.mara.breach = { favor: 'x', at: 0, amended: false, rebuilt: 0 }
  finish()
  assert.equal(state.residents.mara.trust, 0)
  state.residents.mara.breach = null
  finish()
  assert.equal(state.residents.mara.trust, 1)
  for (let job = 0; job < 9; job++) finish()
  assert.equal(state.residents.mara.trust, 2)
  assert.ok(host.notices().some(({ level }) => level === 'Old hand'))
  // The skilled bonus is one coin.
  assert.equal(host.notices().findLast(({ event }) => event === 'done').coins, oddJob('shore-tidy').coins + 1)
})

test('two hosts with the same save see the same week', (t) => {
  const { game } = oddCrew(t)
  const save = game.snapshotForSave()
  const week = () => {
    const other = createGame({ save: globalThis.structuredClone(save) })
    const notes = []
    const session = other.join(tokens[0], () => {})
    assert.equal(session.type, 'joined')
    const state = other.tick()
    for (let hour = 0; hour < 24 * 7; hour++) {
      state.islandTime += daySeconds / 24
      other.tick()
      notes.push(JSON.stringify([state.oddJobs.offers, state.oddJobs.callout?.id, state.oddJobs.callout?.site]))
    }
    return notes
  }
  assert.deepEqual(week(), week())
})
