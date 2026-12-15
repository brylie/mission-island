import test from 'node:test'
import assert from 'node:assert/strict'
import { seaTile } from '../src/sea-garden.ts'
import { coastPoint, waterLevel, groundHeight, waterDepth } from '../src/terrain.ts'
import { createDriftwoodSchool } from '../src/simulation/driftwood-school.ts'
import { seaGarden } from '../src/worlds/starter/layout/wildlife.ts'

test('the coast grows from terrain and stable world coordinates in any visiting order', () => {
  const cells = Array.from({ length: 48 }, (_, i) => {
    const p = coastPoint(i * Math.PI / 24, 1.08)
    return [Math.floor(p.x / seaGarden.span), Math.floor(p.z / seaGarden.span)]
  })
  const sample = (pair) => seaTile(...pair)
  const beds = cells.map(sample)
  assert.deepEqual(beds, cells.reverse().map(sample).reverse())
  assert.ok(beds.filter((p) => p.length).length >= 40)
  assert.notDeepEqual(beds[0], seaTile(...cells.at(-1), 441))
  assert.ok(beds.flat().every((p) => p.depth === waterLevel - groundHeight(p)))
})

test('crewmates share a wild shoal and either can scatter it, with a bounded remote view', () => {
  const eye = { ...coastPoint(0, 1.08), connected: true, y: 1 }
  const sea = createDriftwoodSchool(21)
  const frame = sea.step([eye, eye]).wild
  assert.ok(frame.length && frame.length <= seaGarden.perGuest)
  assert.deepEqual(frame, createDriftwoodSchool(99).step([eye]).wild)
  const p = frame[0].fish[0]
  let moved = false
  for (let i = 0; i < 40; i++) {
    const group = sea.step([eye, { ...p, swimming: true, connected: true }]).wild.find((g) => g.key === frame[0].key)
    assert.ok(group.fish.every((f) => waterDepth(f) > 0.47))
    if (group.fish.some((f) => f.startled)) moved = true
  }
  assert.ok(moved)
  const other = { ...eye, ...coastPoint(Math.PI, 1.08) }
  const both = sea.step([eye, other]).wild
  assert.ok(both.length > frame.length && both.length <= seaGarden.slots)
  assert.equal(sea.step([]).wild, undefined)
})
