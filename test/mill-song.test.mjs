import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { crewArmClothing, crewHipHeight } from '../src/assets/geometry/crew-clothing.ts'
import { crewToolGrip } from '../src/assets/geometry/crew-equipment.ts'
import { pick } from '../src/assets/mill-reach.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { countryside } from '../src/assets/audio/countryside.ts'
import { millStrings } from '../src/assets/geometry/mill-strings.ts'
import { mill } from '../src/assets/geometry/old-mill.ts'
import { lanternWater } from '../src/assets/geometry/lantern-site.ts'
import { atTheTable, pickingHand, supperScore } from '../src/mill-song.ts'
import { millDoor } from '../src/mill-hall.ts'
import { routeContactHeight } from '../src/route-contact.ts'
import { jumpSpeed } from '../src/world.ts'
import { hanging } from '../src/assets/geometry/mill-hanging.ts'
import { canOccupyGround, stepPlayerOnTerrain } from '../src/simulation/movement.ts'
import { prepareJuniperSave } from '../server/juniper-save.ts'
import { setup, player, tokens } from './support/game-harness.mjs'

const music = countryside.string
const { hall } = lanternWater

test('either hand can sound the same string for both listeners and lift between notes', () => {
  for (const [verse, notes] of music.melodies.entries()) {
    for (const [beat, key] of notes) {
      const t = verse * music.gap + beat * music.tempo + 0.00001
      const part = supperScore(t, 19.42)
      const second = supperScore(t + 0.04, 19.42)
      assert.equal(part.note, key)
      assert.equal(part.tick, second.tick)
      const right = key >= Math.floor(music.hz.length / 2)
      const hand = pickingHand(part, right)
      assert.ok(Math.abs(hand.position - key) < 0.001)
      assert.ok(hand.press > 0.99)
      const lifting = pickingHand(supperScore(t + music.tempo * 0.27, 19.42), right)
      assert.ok(lifting.press < 0.01 && lifting.pull > 0.85)
    }
    const quiet = supperScore((verse + 1) * music.gap - 3, 19)
    assert.equal(quiet.note, undefined)
    for (const side of [true, false]) assert.equal(pickingHand(quiet, side).motion, 0)
  }
  for (const hour of [6, 12, 17, 22]) {
    assert.equal(atTheTable(hour), undefined)
    assert.equal(supperScore(0, hour), undefined)
  }
})

test('there is room behind the screen and two people can listen at the front', () => {
  const { table, play } = millStrings
  assert.ok(Math.abs(table.y - mill.fixtures.rise - mill.fixtures.table[1] / 2) < 1e-6)
  assert.ok(play.stand > mill.fixtures.z + mill.fixtures.table[2] / 2)
  assert.ok(play.stand < hall.d / 2 - 0.4)
  for (let d = 0; d < play.arrival; d += 0.001) {
    const coming = atTheTable(music.start - d)
    const going = atTheTable(music.end + d)
    assert.ok(Math.abs(coming.x - going.x) < 1e-6)
    assert.ok(!canOccupyGround({ x: hall.x + coming.x, z: hall.z + play.stand }, 0.4, 0))
  }
  for (const side of [-1, 1]) {
    for (let d = -1; d < hall.d / 2 + 1.16; d += 0.1) {
      assert.ok(canOccupyGround({ x: millDoor.x + side * 0.78, z: millDoor.z + d }, 0.4, 0))
    }
  }
})

test('a guest formerly behind the table can still walk home after loading', (t) => {
  const before = setup(t, { players: [player(0)] }).game.snapshotForSave()
  const at = { x: hall.x + millStrings.table.x, z: hall.z + 3.91 }
  Object.assign(before.crew[0].player, { ...at, y: hall.y, grounded: true })
  delete before.countingDesk
  const run = setup(t, { saved: before })
  const guest = run.join(tokens[0]).player
  assert.ok(canOccupyGround(guest, 0.4, 0))
  assert.ok(Math.hypot(guest.x - at.x, guest.z - at.z) < 5)
  assert.equal(before.crew[0].player.z, at.z)
  const saved = run.game.snapshotForSave()
  assert.equal(prepareJuniperSave(saved), saved)
})

test('Sol keeps both hands over the board, including after sustained wrist turns', (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const { table, play: p } = millStrings
  const root = new TransformNode('Player', scene)
  root.position.set(hall.x + table.x, hall.y + mill.heights.threshold, hall.z + p.stand)
  root.rotation.y = Math.PI
  const chest = new TransformNode('Spine', scene)
  chest.parent = root
  chest.setPivotPoint(new Vector3(0, crewHipHeight, 0))
  const { pivot, elbow } = crewArmClothing
  const { offsetX, y, z } = crewToolGrip
  const target = new Vector3()
  let worst = 0, jump = 0
  for (const index of [0, 1]) {
    const sign = index ? 1 : -1
    const arm = new TransformNode('Arm', scene)
    arm.parent = chest
    arm.position.set(pivot.x * sign, pivot.y, pivot.z)
    const wrist = new TransformNode('Hand', scene)
    wrist.parent = arm
    wrist.setPivotPoint(new Vector3(elbow.x * sign, elbow.y, elbow.z))
    const artist = { arms: [arm, arm], hands: [wrist, wrist], fingers: [{ curl() {} }, { curl() {} }] }
    let prior
    for (let time = 0; time < music.gap * music.melodies.length + 1; time += 1 / 60) {
      const sway = p.sway * Math.sin(time * p.phase)
      chest.rotation.set(p.lean + sway, 0, sway)
      pick(artist, supperScore(time, 19.42), index, target, 1)
      const hand = Vector3.TransformCoordinates(new Vector3(sign * offsetX, y, z), wrist.computeWorldMatrix(true))
      worst = Math.max(worst, Vector3.Distance(hand, target))
      if (prior) jump = Math.max(jump, Vector3.Distance(hand, prior))
      prior = hand
    }
  }
  assert.ok(worst < 0.001 && jump < 0.03, 'farthest error ' + worst + ' step ' + jump)
})

test('seek to the first wire on the exact boundary of a later phrase', () => {
  for (const [time, wire] of [[149, 1], [298, 0]]) {
    const score = supperScore(time, 19.42)
    assert.equal(score.note, wire)
    assert.equal(pickingHand(score, false).press, 1)
  }
})

test('the raised boards meet feet and the two independent bench pads', () => {
  const { pad } = hanging
  const { seat, bench, apron } = mill.fixtures
  const floor = hall.y + mill.heights.threshold
  for (const p of [hall, { x: hall.x, z: millDoor.z - 1 }]) assert.equal(routeContactHeight(p), floor)
  for (const p of [lanternWater.deck, lanternWater.crossing]) assert.equal(routeContactHeight(p), p.y)
  for (const x of [...pad.places.map(([x]) => x), 1.24]) {
    const actor = { player: player(0, { x: hall.x + x, z: hall.z - 1.42 }, { y: floor }), verticalSpeed: 0 }
    const p = actor.player
    for (const direction of [1, -1]) {
      for (let frame = 0; frame < 60; frame++) {
        if (frame === (direction === 1 ? 9 : 0)) {
          p.grounded = false
          actor.verticalSpeed = jumpSpeed
        }
        const move = direction === 1 ? p.z < hall.z + apron - 0.13 : p.z > hall.z - 1
        stepPlayerOnTerrain(actor, [], { x: 0, z: move ? direction : 0 }, false, 1 / 30, () => -Infinity)
      }
      assert.ok(p.grounded)
      const top = hall.y + seat + bench[1] / 2 + (x < 1 ? pad.foam : 0)
      assert.ok(Math.abs((direction === 1 ? top : floor) - p.y) < 0.001, [x, p.y, p.z, direction])
    }
  }
})

test('loose crates settle at the same height as the two listeners', async () => {
  const { createCargoPhysics, crateHalfSize } = await import('../src/simulation/cargo.ts')
  const physics = createCargoPhysics()
  const planks = [hall, { x: hall.x, z: millDoor.z - 1 }]
  const crates = planks.map((point, id) => {
    const item = { id, kind: 'crate', holder: null, heading: 0, delivered: false }
    physics.release(item, point, hall.y + 1)
    return item
  })
  let truck = physics.parkTruck({ x: -422, z: 264, heading: 0 })
  for (let frame = 0; frame < 100; frame++) truck = physics.step(crates, truck, { x: 0, z: 0 }, 1 / 30)
  for (const item of crates) assert.ok(Math.abs(item.y - routeContactHeight(item) - crateHalfSize) < 0.01)
})
