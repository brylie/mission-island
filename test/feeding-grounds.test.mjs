import test from 'node:test'
import assert from 'node:assert/strict'
import { feedingGrounds, weighShelf } from '../src/simulation/feeding-grounds.ts'
import { createDriftwoodSchool, offshoreSites, surveyedSchools } from '../src/simulation/driftwood-school.ts'
import { shoalSurvey } from '../src/worlds/starter/layout/wildlife.ts'
import { distance } from '../src/world.ts'
import { waterDepth } from '../src/terrain.ts'

test('survey ranks sheltered shelves deterministically, leaves bare rock empty and respects the budget', () => {
  assert.deepEqual(feedingGrounds(), surveyedSchools)
  assert.equal(surveyedSchools.length, shoalSurvey.capacity)
  assert.notDeepEqual(feedingGrounds(5), surveyedSchools)
  assert.equal(weighShelf({ x: 25, z: 18 }).score, 0)
  assert.deepEqual(feedingGrounds(7, 0), [])
  assert.ok(surveyedSchools.every((p) => p.score > 0 && p.shelf >= shoalSurvey.minimumClear))
  assert.ok(surveyedSchools.every((p) => surveyedSchools.every((q) => p === q || distance(p, q) >= shoalSurvey.spacing)))
})

test('the shoal leaves its original survey cell with no jumps, turns on the shelf and can still be scattered there', () => {
  const size = 8
  const tile = (point) => Math.floor(point.x / size) + '/' + Math.floor(point.z / size)
  const school = createDriftwoodSchool(914)
  const i = offshoreSites.findIndex((site) => surveyedSchools.includes(site))
  const origin = offshoreSites[i]
  const bank = { connected: true, x: origin.x, z: origin.z - 25, y: 1 }
  let previous, visitor, walked = false, fled = false, reunited = false, peak = 0
  for (let tick = 0; tick < 3600; tick++) {
    const far = previous?.fish.find((p) => distance(p, origin) > size && tile(p) !== tile(origin))
    const crew = [bank]
    if (far && !walked) {
      visitor = { ...far, swimming: true, connected: true, until: tick + 20 }
      walked = true
    }
    if (visitor && tick < visitor.until) crew.push(visitor)
    const group = school.step(crew).offshore[i]
    for (const [id, fish] of group.fish.entries()) {
      if (previous) assert.ok(distance(fish, previous.fish[id]) < 0.13)
      assert.ok(waterDepth(fish) >= 0.479)
      peak = Math.max(peak, distance(fish, origin))
      fled ||= fish.startled
    }
    reunited ||= group.regrouping
    previous = group
  }
  assert.ok(peak > size && walked && fled && reunited, JSON.stringify({ peak, walked, fled, reunited }))
  assert.equal(school.step([]).offshore, undefined)
})

test('Workbench uses the same shelves and fixed fish ticks after a seek, rejects dry and offshore anchors', async () => {
  const { nextShelf, previewShelf } = await import('../src/workbench/shelf-preview.ts')
  const { x, z } = surveyedSchools[0]
  const v = { x, z, shelf: 'survey', surveySeed: shoalSurvey.seed, abundance: shoalSurvey.density, motionSeed: 914, disturb: true, roam: true }
  const jump = previewShelf(), normal = previewShelf()
  for (const t of [4.6, 8, 2, 27, 21, 0]) {
    normal(0, v)
    for (let frame = 0; frame < 60 * t; frame++) normal(frame / 60, v)
    assert.deepEqual(normal(t, v), jump(t, v))
  }
  assert.match(jump(4.5, v).label, /Scattering/)
  nextShelf(v)
  assert.equal(v.x, surveyedSchools[1].x)
  v.abundance = 0
  nextShelf(v)
  assert.equal(jump(3, v).group, undefined)
  v.shelf = 'anchor'
  assert.equal(jump(3, v).group.fish.length, 6)
  assert.equal(jump(3, { ...v, x: 25, z: 18 }).group, undefined)
  assert.equal(jump(3, { ...v, x: 801, z: -901 }).group, undefined)
})
