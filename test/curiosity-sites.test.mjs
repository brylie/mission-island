import assert from 'node:assert/strict'
import test from 'node:test'
import { platforms, walks } from '../src/assets/geometry/curiosity.ts'
import { groundSurface } from '../src/audio/surface.ts'
import { visibleArm } from '../src/camera-clearance.ts'
import { atWalk, besideCamp, houseStart, inCamp, walkCeiling, walkClearing, walkIds, walkViews } from '../src/curiosity-sites.ts'
import { overlapsProp, propTop } from '../src/scenery.ts'
import { shellglassCycle } from '../src/shellglass-tide.ts'
import { stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { groundHeight, walkingHeight } from '../src/terrain.ts'
import { bloomAt, stoneSong, swingAngle, tideWindow } from '../src/walks.ts'
import { distance } from '../src/world.ts'
import { player } from './support/game-harness.mjs'

const trails = {
  tree: [[0, -1.47]],
  house: [[-4, 0], [0, 0], [0.65, -0.25], [-3, 0]],
  landing: [[0, 0], [0, -1]],
  stones: [[0, 0]],
  garden: [[0, -0.8]],
  survey: [[0, 0]],
  arch: [[0, 0], [0, -2]],
  camp: [[1.6, 0], [0, 0], [1.6, 0]],
  birds: [[0, -1.21], [-1.04, -1.05], [1.01, -1.15], [0, -1.21]],
}

function walk(motor, goal, label) {
  const p = motor.player
  for (let i = 0; i < 240 && distance(goal, p) >= 0.1; i++) {
    const d = distance(goal, p)
    stepPlayerOnTerrain(motor, [], { x: (goal.x - p.x) / d, z: (goal.z - p.z) / d }, false, 1 / 60, () => -Infinity)
  }
  assert.ok(distance(goal, p) < 0.1, label + ' at ' + [p.x, p.z])
}

test('each approach leads to the curiosity and back without teleporting past an obstacle', () => {
  assert.deepEqual(new Set(walkIds), new Set(Object.keys(trails)))
  for (const [i, id] of walkIds.entries()) {
    const a = walkViews[i].point
    assert.ok(!overlapsProp(a, 0.18), id)
    const p = player(0, a, { y: walkingHeight(a) })
    const motor = { player: p, verticalSpeed: 0 }
    let withinReach = false
    for (const offset of trails[id]) {
      walk(motor, atWalk(id, offset), id)
      if (distance(p, atWalk(id)) < walks[id].reach && p.grounded) withinReach = true
    }
    assert.ok(withinReach, id)
    walk(motor, a, id + ' return')
  }
})

test('shoes, sightlines and solids match the raised structures', () => {
  const { house, camp, landing } = platforms
  assert.ok(walkClearing(atWalk('landing', [landing.half, landing.north])))
  assert.ok(!walkClearing(atWalk('landing', [landing.half + 4, landing.north])))
  assert.ok(Math.abs(groundHeight(houseStart) - walkingHeight(houseStart)) < 0.001)
  for (const id of ['landing', 'camp', 'house']) {
    assert.equal(walkingHeight(walks[id]), platforms[id].level)
    assert.equal(groundSurface(walks[id]), 'boards')
  }
  assert.ok(walkingHeight(atWalk('landing', [0, landing.south - 0.1])) < landing.level)
  assert.ok(propTop(atWalk('house', [0, house.side]), 0) >= house.level + house.rail)
  const [x, z] = house.fork
  assert.ok(propTop(atWalk('house', [x, z]), 0) > house.level + house.rail)
  const fern = Object.freeze({ ...atWalk('camp', [-2.3, 2.2]), scale: 1.1 })
  assert.ok(besideCamp(fern).scale < 0.3)
  assert.equal(fern.scale, 1.1)
  const far = { ...fern, x: fern.x - 3 }
  assert.equal(besideCamp(far), far)
  assert.ok(inCamp(walks.camp))
  assert.ok(!inCamp(atWalk('camp', [camp.porch, 0])))
  assert.ok(Number.isFinite(walkCeiling(walks.camp)))
  assert.equal(walkCeiling(walks.stones), Infinity)
  const eye = { ...walks.camp, y: camp.level + 1.53 }
  assert.equal(visibleArm(eye, { ...eye, x: eye.x + 5 }), 1)
  assert.ok(visibleArm(eye, { ...eye, x: eye.x - 5 }) < 0.5)
  assert.ok(visibleArm(eye, { ...eye, y: eye.y + 3 }) < 0.5)
})

test('the moon bed opens at dusk, the window follows Shellglass, and the ropes settle', () => {
  assert.deepEqual([12, 19, 0, 6, 7].map(bloomAt), [0, 1, 1, 0.5, 0])
  assert.ok(Math.abs(bloomAt(18) - 0.5) < 0.001)
  assert.ok(tideWindow(0).revealed && tideWindow(shellglassCycle).revealed)
  assert.ok(!tideWindow(shellglassCycle / 2).revealed)
  for (const t of [250, shellglassCycle - 250]) assert.ok(tideWindow(t).revealed)
  for (const t of [350, shellglassCycle - 350]) assert.ok(!tideWindow(t).revealed)
  assert.equal(swingAngle(Infinity), 0)
  assert.ok(swingAngle(0.5) > 0.2 && Math.abs(swingAngle(40)) < 0.001)
  const voices = new Set()
  for (let t = 0; t < 120; t++) {
    const levels = platforms.pipes.map((_, i) => stoneSong(t, 0, i))
    assert.ok(levels.every((v) => v >= 0 && v <= 1))
    voices.add(levels.indexOf(Math.max(...levels)))
  }
  assert.equal(voices.size, platforms.pipes.length)
})
