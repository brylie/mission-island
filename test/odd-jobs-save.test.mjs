import assert from 'node:assert/strict'
import test from 'node:test'
import { validOddJobs, restoreOddJobs } from '../server/odd-jobs-save.ts'
import { initialOddJobs } from '../src/odd-jobs.ts'

const now = 5000
const round = { id: 'lamp-round', run: 1, site: 0, answered: false, waited: 0, spots: [0, 1, 2, 3].map((at) => ({ at, by: null })) }
const state = (changes) => ({ ...initialOddJobs(9), runs: 2, ...changes })

test('older saves without odd jobs still load and get a seed', () => {
  assert.ok(validOddJobs(undefined, now))
  assert.equal(restoreOddJobs(undefined, () => 0.5).seed, 1073741824)
})

test('sound records pass and damaged ones are refused', () => {
  assert.ok(validOddJobs(state({ active: round, done: { kindling: 2 }, recent: { kindling: { site: 1, day: 3 } }, offers: [{ id: 'kindling', site: 1 }] }), now))
  const damaged = [
    null,
    [],
    { seed: 'x' },
    state({ posted: 99 }),
    state({ done: { kindling: -1 } }),
    state({ active: { ...round, run: 3 } }),
    state({ callout: { ...round, id: 'bin-fire', spots: [{ at: 0, by: null }], heat: 2, buckets: [] } }),
  ]
  for (const [index, value] of damaged.entries()) assert.ok(!validOddJobs(value, now), `case ${index}`)
})

test('a later catalogue never locks a crew out of their island', () => {
  const restore = (changes) => {
    const saved = state(changes)
    assert.ok(validOddJobs(saved, now))
    return restoreOddJobs({ world: { oddJobs: saved } })
  }
  const odd = restore({
    done: { retired: 4, kindling: 2 },
    recent: { retired: { site: 0, day: 1 } },
    offers: [{ id: 'kindling', site: 9 }, { id: 'retired', site: 0 }, { id: 'lamp-round', site: 0, task: { ...round, spots: round.spots.slice(1) } }],
    active: { ...round, id: 'retired' },
    callout: round,
  })
  assert.deepEqual([odd.done, odd.recent, odd.active, odd.callout], [{ kindling: 2 }, {}, null, null])
  assert.deepEqual(odd.offers, [{ id: 'lamp-round', site: 0 }])
  const unfit = [{ spots: round.spots.slice(1) }, { heat: 0.5 }, { spots: round.spots.map((spot) => ({ ...spot, by: 'done' })) }, { site: 7 }]
  for (const change of unfit) assert.equal(restore({ active: { ...round, ...change } }).active, null)
  assert.ok(restore({ active: round }).active)
})
