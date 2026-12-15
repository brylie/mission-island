import test from 'node:test'
import assert from 'node:assert/strict'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { setup, player } from './support/game-harness.mjs'
import { nearestCanopies } from '../src/audio/wind-model.ts'
import { groundSurface } from '../src/audio/surface.ts'
import { sailmakersWalk as path } from '../src/assets/geometry/sailmakers-route.ts'
import { walkFootings } from '../src/assets/geometry/sailmakers-walk.ts'
import { goldfinch } from '../src/assets/geometry/goldfinch.ts'
import { blockedByOrgan, footboardStep } from '../src/goldfinch.ts'
import { canOccupyGround } from '../src/simulation/movement.ts'
import { groundHeight, waterDepth } from '../src/terrain.ts'
import { canGrow, groundCommunity } from '../src/assets/floor-community.ts'
import { greenTrees, shoreTrees } from '../src/assets/geometry/seabrook-gardens.ts'
import { distanceToRoute } from '../src/routes.ts'

test('both directions of the walk pass the footboard, skirt the dune and stay open under the trees', () => {
  for (const [x, z] of greenTrees) assert.ok(distanceToRoute({ x, z }, path.points) > path.width)
  for (const points of [path.points, path.points.toReversed()]) {
    let last = points[0]
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      for (let t = 0; t <= 1; t += 0.0625) {
        const p = { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }
        const label = JSON.stringify(p)
        const y = groundHeight(p)
        assert.ok(canOccupyGround(p, 0.38, y), label)
        assert.deepEqual(footboardStep(last, p), p, label)
        assert.ok(!blockedByOrgan(goldfinch.market, last, p), label)
        assert.ok(waterDepth(p) <= 0, label)
        assert.ok(!canGrow(p), label)
        assert.ok(Math.abs(y - groundHeight(last)) < 0.12, label)
        last = p
      }
    }
  }
})

test('each of the new shade trees claims an existing leafy wind voice near its trunk', () => {
  for (const [x, z, height] of shoreTrees) {
    assert.deepEqual(nearestCanopies({ x, z }, 1), [{ x, z, height, leafy: true }])
  }
})

test('windward grass gives way to short grass in town and stays outside the walk', () => {
  assert.equal(groundSurface({ x: 42.48, z: -7.43 }), 'fallback')
  assert.equal(groundSurface(path.points.at(-1)), 'fallback')
  assert.equal(groundSurface({ x: 44.6, z: -29 }), 'sand')
  assert.equal(groundSurface({ x: 44.6, z: -32 }), 'shallows')
  const wild = groundCommunity({ x: 40.2, z: -11.1 }, 0, 0, 1)
  const yard = groundCommunity({ x: 43.2, z: 2.5 }, 0, 0, 1)
  assert.ok(wild.growth > yard.growth * 2)
  assert.ok(canGrow({ x: 40.2, z: -11.1 }))
  assert.ok(!canGrow({ x: 42.55, z: 6.15 }))
})

test('a crew saved under the new trees or old masonry gets a clear spot once', (t) => {
  const saved = setup(t, { players: [player(0)] }).game.snapshotForSave()
  assert.equal(saved.shoreWalk, true)
  delete saved.shoreWalk
  const walker = saved.crew[0].player
  const sites = [...walkFootings, ...shoreTrees.map(([x, z]) => ({ x, z }))]
  for (const { x, z } of sites) {
    Object.assign(walker, { x, z, y: groundHeight({ x, z }) })
    assert.ok(!canOccupyGround(walker, 0.38, walker.y))
    const restored = prepareJuniperSave(saved)
    const p = restored.crew[0].player
    assert.ok(canOccupyGround(p, 0.38, 0))
    assert.ok(Math.hypot(p.x - x, p.z - z) <= 3)
    assert.equal(walker.x, x)
    assert.equal(prepareJuniperSave(restored), restored)
  }
  Object.assign(walker, { x: 43.21, z: -7.3, y: 0 })
  assert.deepEqual(prepareJuniperSave(saved).crew[0].player, walker)
})
