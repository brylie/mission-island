import assert from 'node:assert/strict'
import test from 'node:test'
import { animalSides, clipPose, footPosition } from '../src/animals/animal-pose.ts'
import { foxStance, muzzle } from '../src/animals/roe-stance.ts'
import { redFoxModel } from '../src/assets/geometry/red-fox.ts'
import { windfallHeading } from '../src/simulation/windfall.ts'
import { generateTreeGeometry } from '../src/assets/trees/tree-geometry.ts'
import { shingle, stoneCover } from '../src/old-shore.ts'
import { roadClearance } from '../src/roads.ts'
import { overlapsProp, propTop } from '../src/scenery.ts'
import { browseRuns } from '../src/simulation/browse-runs.ts'
import { runVisitor } from '../src/simulation/run-visitor.ts'
import { groundHeight } from '../src/terrain.ts'
import { distance, offset } from '../src/world.ts'
import { pearClose, shoreEcho } from '../src/worlds/starter/layout/wildlife.ts'
import { player, setup, tokens } from './support/game-harness.mjs'

const pear = pearClose.pears[0]
const route = browseRuns().find((r) => r.species === 'red-fox' && r.run.some((p) => distance(p, pear) < 1))
const evening = { hour: 17, rain: 0 }

test('old rows admit a vehicle between them and leave the fox corridor open', () => {
  for (const p of [...pearClose.trees, pearClose.gate]) {
    assert.ok(overlapsProp(p, 0))
    assert.ok(propTop(p, 0) > groundHeight(p) + 1)
    assert.ok(roadClearance(p) > 4)
    if (!p.seed) continue
    const tree = generateTreeGeometry({ species: 'rowan', pruned: true, seed: p.seed, tier: 'near', age: 'mature', exposure: 'sheltered' })
    assert.ok(tree.anchors.limbs.length >= 5)
  }
  for (let x = -529; x <= -512; x++) assert.ok(!overlapsProp({ x, z: 193.8 }, 1.4))
  for (const p of route.run) assert.ok(!overlapsProp(p, 0.4))
})

test('the resident noses the fruit only when quiet at dusk and either walker can disturb it', () => {
  for (const weather of [evening, { hour: 10, rain: 0 }, { hour: 17, rain: 1 }]) {
    const next = runVisitor(route)
    let sniffed = false
    for (let i = 0; i < 500; i++) {
      const { animal } = next(0.1, [], weather)
      if (animal.activity !== 'foraging') continue
      sniffed = true
      assert.ok(distance(animal, pear) < 0.8)
      assert.equal(animal.speed, 0)
      const nearby = [{ ...pearClose.gate, noise: 0 }, { ...pear, noise: 0 }]
      assert.equal(next(0.1, nearby, weather).animal.activity, 'fleeing')
      break
    }
    assert.equal(sniffed, weather === evening)
  }
})

test('two observers see the same approaching fox and its pause', (t) => {
  const h = setup(t, {
    players: [player(0, { x: -528, z: 193.5 }), player(1, { x: -526, z: 194 })],
    arrange(save) { save.islandTime = 214 },
  })
  const a = h.join(tokens[0]), b = h.join(tokens[1])
  const fox = (s) => s.state.forest?.animals.find((p) => p.id === route.id + '/red-fox')
  h.advance(350)
  assert.equal(fox(a)?.activity, 'foraging')
  assert.deepEqual(fox(a), fox(b))
  h.advance(180)
  assert.notEqual(fox(a).activity, 'foraging')
})

test('two distinct buried strandlines follow their own elevations and leave gaps', () => {
  for (const beach of [true, false]) {
    const rocks = shingle(beach)
    assert.deepEqual(rocks, shingle(beach))
    assert.ok(rocks.some((r) => r.shell))
    assert.ok(rocks.some((r, i) => i && r.x - rocks[i - 1].x > 0.9))
    const cover = stoneCover(rocks[0], 50)
    for (const r of rocks) {
      assert.equal(cover(r), 0)
      assert.equal(r.y, groundHeight(r))
      assert.ok(Math.abs(r.y - (beach ? shoreEcho.modern : shoreEcho.level)) < 0.53)
      assert.ok(!overlapsProp(r, r.radius))
    }
  }
})

test('on both passes the nose clears the uphill fruit and the four paws settle on the bank', () => {
  const next = runVisitor(route)
  let visits = 0, sniffing = false
  for (let i = 0; i < 1600; i++) {
    const { animal } = next(0.1, [], evening)
    const begin = !sniffing && animal.activity === 'foraging'
    sniffing = animal.activity === 'foraging'
    if (!begin) continue
    visits++
    const at = { ...animal, heading: windfallHeading(animal) }
    const floor = (x, z) => groundHeight(offset(at, x, z)) - animal.y
    for (let j = 0; j < 60; j++) {
      const pose = foxStance(clipPose('red-fox', 'sniff', j / 30), at, groundHeight, 1)
      const nose = muzzle(pose, redFoxModel)
      const gap = nose.y - floor(nose.x, nose.z)
      assert.ok(gap > 0.075 && gap < 0.16, String(gap))
      for (const name of ['fore', 'hind']) for (const [side, sign] of animalSides) {
        const foot = footPosition('red-fox', name, side, pose)
        const leg = redFoxModel.legs[name]
        const x = redFoxModel.joints[leg.upper].pivot[0] * sign
        assert.ok(Math.abs(foot.y - floor(x, foot.z)) < 0.01)
      }
    }
  }
  assert.ok(visits >= 2)
})
