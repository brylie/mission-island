import assert from 'node:assert/strict'
import test from 'node:test'
import { meadowCups } from '../src/assets/meadow-cups.ts'
import { blades } from '../src/assets/understory.ts'
import { fieldStands, windSeeds } from '../src/assets/field-stands.ts'
import { canGrow } from '../src/assets/floor-community.ts'
import { fringe } from '../src/assets/geometry/old-fields.ts'
import { currentRoadLayouts, previewRoadLayouts } from '../src/roads.ts'
import { highwoodGroundCover } from '../src/worlds/starter/highwood-planting.ts'
import { starterFireSites } from '../src/worlds/starter/layout/fire-sites.ts'
import { islandTrees, overlapsProp } from '../src/scenery.ts'
import { distance } from '../src/world.ts'
import { groundHeight } from '../src/terrain.ts'
import { vergeCover } from '../src/verge-cover.ts'
import { treeArm } from '../src/tree-arm.ts'
import { rockBlockFacets } from '../src/granite-blocks.ts'

test('verge cover feathers into the baked forest and reacts to a standing crown', () => {
  const away = { x: -124, z: 188 }
  assert.deepEqual(vergeCover(away), { ...highwoodGroundCover(away), field: 0, under: 0 })
  const at = islandTrees().find((t) => Math.abs(t.x) < 52 && Math.abs(t.z) < 30)
  assert.ok(at)
  const cover = vergeCover(at)
  assert.ok(cover.litter > 0 && cover.moss > 0 && cover.under === 1)
  for (let x = -88; x < 82; x += 2.8) {
    for (let z = -62; z < 94; z += 3.2) {
      for (const layer of Object.values(vergeCover({ x, z }))) assert.ok(layer >= 0 && layer <= 1)
    }
  }
})

test('old field plants leave all routes, fire sites and the activity grounds open after a road reset', () => {
  const list = fieldStands()
  const { rooted } = fringe
  assert.ok(list.length >= 100 && list.length <= rooted.clusters * rooted.surround)
  for (const p of list) {
    assert.ok(canGrow(p))
    assert.ok(!overlapsProp(p, 0.6), JSON.stringify(p))
    assert.ok(starterFireSites.every((site) => distance(p, site) >= rooted.site))
    assert.ok(['pine-sapling', 'birch-sapling', 'juniper', 'heather', 'bilberry', 'bracken'].includes(p.species))
  }
  assert.equal(fieldStands(), list)
  previewRoadLayouts(currentRoadLayouts())
  assert.notEqual(fieldStands(), list)
  assert.deepEqual(fieldStands(), list)
})

test('the camera arm stops in front of a trunk without blocking a retreat', () => {
  const tree = islandTrees().find((t) => Math.hypot(t.x + 34, t.z - 20.45) < 0.1)
  assert.ok(tree)
  const { x, z } = tree
  const y = groundHeight(tree) + 1.3
  const near = { x, y, z: z + 1.1 }
  const far = { x, y, z: z + 2.2 }
  assert.ok(treeArm(near, { x, y, z: z - 1 }, 1) < 0.5)
  assert.equal(treeArm(near, far, 1), 1)
  assert.equal(treeArm(near, far, 0.2), 0.2)
  const pivot = { x, y: groundHeight(tree) + 2.05, z: z + 0.27 }
  assert.equal(treeArm(pivot, { ...pivot, z: z - 1 }, 1), 0)
  assert.equal(treeArm(pivot, { ...pivot, z: z + 1 }, 1), 1)
  assert.ok(treeArm({ ...pivot, x: x - 0.38 }, pivot, 1, true) < 1)
})

test('worn stones keep a closed cap, a buried foot and a shoulder within the old width', () => {
  for (const form of ['block', 'boulder']) for (let i = 1; i <= 80; i++) {
    const height = 1.56, width = 2.2, length = 2
    const slab = { dx: 0, dz: 0, base: -0.54, width, length, height, heading: 0, form }
    const rock = { x: 0, z: 0, ground: 0, slabs: [slab], kind: 'clitter', tone: i / 80 }
    const surfaces = rockBlockFacets(rock, 0, true, true)
    const points = surfaces.flatMap((f) => f.corners)
    assert.ok(points.some((p) => p[1] < slab.base))
    const summit = Math.max(...points.map((p) => p[1]))
    assert.ok(Math.abs(summit - (height + slab.base)) < 0.13)
    for (const p of points) {
      assert.ok(Math.abs(p[0]) <= length * 0.56 && Math.abs(p[2]) <= width * 0.56)
    }
    const cap = surfaces.filter((f) => f.corners.every((c) => c[1] > summit - height * 0.12))
    assert.ok(cap.length)
    assert.ok(cap.every((f) => f.normal[1] > 0))
  }
})

test('meadow seed heads and field cups keep a rooted strip through the wind and stay off paving', () => {
  for (const draw of [windSeeds, meadowCups]) {
    const out = blades()
    draw(out)
    assert.equal(out.positions.length, out.roots.length)
    assert.equal(out.colors.length / 4, out.roots.length / 3)
    const points = new Set()
    for (let i = 0; i < out.roots.length; i += 3) {
      const [x, y, z] = out.roots.slice(i, i + 3)
      if (points.has(x)) continue
      points.add(x)
      const p = { x, z }
      assert.ok(canGrow(p))
      assert.ok(y < groundHeight(p) && y > groundHeight(p) - 0.05)
      assert.ok(starterFireSites.every((site) => distance(p, site) >= 4.7))
    }
    assert.ok(points.size > 18)
    for (let i = 0; i < out.indices.length; i += 3) {
      const a = out.indices[i] * 3
      for (let j = 1; j <= 2; j++) {
        const b = out.indices[i + j] * 3
        assert.equal(out.roots[a], out.roots[b])
        assert.equal(out.roots[a + 2], out.roots[b + 2])
      }
    }
  }
})
