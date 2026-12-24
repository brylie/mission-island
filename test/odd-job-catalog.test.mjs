import assert from 'node:assert/strict'
import test from 'node:test'
import { oddJobs, oddReachM, fireReachM } from '../src/odd-jobs.ts'
import { canWalkAt } from '../src/simulation/movement.ts'
import { roadCarriageways } from '../src/roads.ts'
import { crateStarts, distance, extinguisherStations } from '../src/world.ts'
import { waterDepth } from '../src/terrain.ts'
import { starterResident } from '../src/worlds/starter/residents.ts'

const standable = (point) => canWalkAt(point, 0.45, -0.1) && waterDepth(point) <= 0.05

function reachable(point, reach) {
  if (standable(point)) return true
  for (let turn = 0; turn < 16; turn++) {
    const angle = turn * Math.PI / 8
    const radius = reach * 0.8
    if (standable({ x: point.x + Math.sin(angle) * radius, z: point.z + Math.cos(angle) * radius })) return true
  }
  return false
}

test('every odd job names a resident, a real place to stand and enough spots', () => {
  assert.equal(new Set(oddJobs.map(({ id }) => id)).size, oddJobs.length)
  for (const job of oddJobs) {
    assert.ok(starterResident(job.resident), job.id)
    assert.ok(job.lesson && job.ask && job.coins > 0 && job.weight > 0, job.id)
    for (const site of job.sites) {
      const where = `${job.id} at ${site.name}`
      assert.ok(site.spots.length >= job.count && site.spots.length <= 16, where)
      for (const spot of site.spots) assert.ok(reachable(spot, oddReachM), `${where} ${JSON.stringify(spot)}`)
      // Loose things lie on open dry ground. Lamps, stands and drains are fixtures beside it.
      if (job.thing && job.id !== 'net-floats') for (const spot of site.spots) assert.ok(standable(spot), `${where} buried ${JSON.stringify(spot)}`)
      if (site.home) assert.ok(standable(site.home), `${where} home`)
      if (site.at) assert.ok(job.kind === 'fire' ? reachable(site.at, fireReachM) : standable(site.at), `${where} figure`)
    }
    if (job.kind === 'gather') assert.ok(job.handIn && job.sites.every(({ home }) => home), job.id)
    if (job.kind === 'search') assert.ok(job.sites.every(({ walker, story, home, at, spots }) => walker && story && home && at && spots.length === job.count), job.id)
    if (job.posted === 'callout') assert.ok(job.settled && job.cooldownDays >= 1, job.id)
  }
})

test('nothing is set down in traffic, except leaves over a street drain', () => {
  for (const job of oddJobs.filter(({ id }) => id !== 'clear-drains')) {
    for (const { name, at, home, spots } of job.sites) {
      for (const point of [at, home, ...spots]) if (point) {
        const { distance, paved } = roadCarriageways(point)
        assert.ok(Math.min(distance, paved) > 0, `${job.id} at ${name} ${JSON.stringify(point)}`)
      }
    }
  }
})

test('loose things keep clear of the depot crates and fire stations', () => {
  for (const job of oddJobs.filter(({ id }) => id !== 'fire-points')) {
    for (const { name, at, home, spots } of job.sites) for (const point of [at, home, ...spots]) if (point) {
      for (const fixture of [...crateStarts, ...extinguisherStations]) {
        assert.ok(distance(point, fixture) > 1.5, `${job.id} at ${name} ${JSON.stringify(point)}`)
      }
    }
  }
})

test('three familiar jobs need no skill, weather or story, so the board is never empty', () => {
  const familiar = oddJobs.filter(({ posted }) => posted === 'familiar')
  assert.ok(familiar.length >= 3)
  for (const job of familiar) assert.ok(!job.needs && !job.when, job.id)
})

test('every gated craft can be learned from ungated work', () => {
  for (const { needs, id } of oddJobs) if (needs) assert.ok(oddJobs.some((job) => job.craft === needs.craft && !job.needs), id)
})
