import test from 'node:test'
import assert from 'node:assert/strict'
import { bedNode, sounding } from '../src/soundings.ts'
import { buoyBoundaryPoint, coastPoint, groundHeight, islandHeight, waterDepth } from '../src/terrain.ts'
import { kelpCove, seaGarden } from '../src/worlds/starter/layout/wildlife.ts'
import { soundings } from '../src/worlds/starter/layout/soundings.ts'
import { seaTile } from '../src/sea-garden.ts'
import { createDriftwoodSchool } from '../src/simulation/driftwood-school.ts'

function nearBuoy(angle) {
  const a = coastPoint(angle), b = buoyBoundaryPoint(angle)
  return { x: a.x + (b.x - a.x) * 0.98, z: a.z + (b.z - a.z) * 0.98 }
}

test('both triangles of a negative-coordinate bank survive eviction by another visitor', () => {
  const x = -384, z = -432
  const a = bedNode(x, z), d = bedNode(x + 1, z + 1)
  for (const [i, j] of [[1, 0], [0, 1]]) {
    const m = bedNode(x + i, z + j)
    const p = { x: x + 0.25 + i / 2, z: z + 0.25 + j / 2 }
    const before = sounding(p)
    assert.ok(Math.abs(before.y - (a.y + d.y + 2 * m.y) / 4) < 1e-10)
    bedNode(x + soundings.cache, z)
    assert.deepEqual(sounding(p), before)
    assert.equal(groundHeight(p), Math.max(islandHeight(p), before.y))
  }
})

test('relief preserves paths, shoal water and the cove while separating channels and gardens', () => {
  const forms = new Set()
  const depths = []
  for (let i = 0; i < 160; i++) {
    const angle = i * Math.PI / 80
    for (const p of [kelpCove, coastPoint(angle, 0.7), coastPoint(angle), coastPoint(angle, 1.01)]) {
      if (p === kelpCove || islandHeight(p) >= soundings.ceiling)
        assert.ok(Math.abs(groundHeight(p) - islandHeight(p)) < 1e-10)
    }
    const p = nearBuoy(angle)
    if (islandHeight(p) < soundings.ceiling) depths.push(waterDepth(p))
    for (const bank of seaTile(Math.floor(p.x / seaGarden.span), Math.floor(p.z / seaGarden.span))) {
      if (bank.offshore) forms.add(bank.form)
    }
  }
  assert.ok(Math.min(...depths) > 2 && Math.min(...depths) < 3)
  assert.ok(Math.max(...depths) > 4)
  for (const form of ['grove', 'tuft', 'shale', 'shell']) assert.ok(forms.has(form), form)
})

test('travelling offshore fish clear rising banks in the shared simulation', () => {
  const sea = createDriftwoodSchool(21)
  let checks = 0
  for (let i = 0; i < 12; i++) {
    const guest = { ...nearBuoy(i * Math.PI / 6), connected: true }
    for (let tick = 0; tick < 60; tick++) {
      for (const g of sea.step([guest]).wild ?? []) for (const f of g.fish) {
        if (islandHeight(f) >= soundings.ceiling) continue
        assert.ok(waterDepth(f) - f.depth >= 0.319)
        checks++
      }
    }
  }
  assert.ok(checks > 1000)
})
