import { playArm, cradle } from '../src/assets/crew-play.ts'
import { playPieces } from '../src/assets/geometry/recreation.ts'
import { surface } from '../src/assets/geometry/crew-surface.ts'
import { breaststroke, flutterKick } from '../src/assets/crew-surface.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { holdCrate, holdExtinguisher, holdPoint, knobAt, steeringGrip } from '../src/assets/crew-reach.ts'
import { crateMount, crateGrip, crateSize, extinguisherModel, extinguisherMount } from '../src/assets/geometry/supply-props.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { crewArmClothing, patternHip, cut, rise } from '../src/assets/geometry/crew-clothing.ts'
import { pickupExtinguisherScale } from '../src/assets/geometry/response-pickup.ts'
import { crewToolGrip, triggerGrip } from '../src/assets/geometry/crew-equipment.ts'
import { balance } from '../src/assets/geometry/crew-balance.ts'
import { cabTrim } from '../src/assets/geometry/road-cab.ts'
import { goldfinch as g, organKit } from '../src/assets/geometry/goldfinch.ts'

test('both hands follow the market knobs over the entire winding arc', (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Player', scene)
  const chest = new TransformNode('Body', scene)
  chest.parent = root
  chest.setPivotPoint(new Vector3(0, patternHip, 0))
  chest.position.y = rise
  chest.scaling.set(cut.width, salon.stature.medium, cut.depth)
  chest.rotation.x = balance.crank.lean
  const arm = new TransformNode('Arm', scene)
  arm.parent = chest
  const wrist = new TransformNode('Hand', scene)
  wrist.parent = arm
  const c = organKit.keysAtMarket
  const { pivot, elbow } = crewArmClothing
  const { offsetX, y, z } = crewToolGrip
  let worst = 0
  for (const sign of [-1, 1]) {
    arm.position.set(pivot.x * sign, pivot.y, pivot.z)
    wrist.setPivotPoint(new Vector3(elbow.x * sign, elbow.y, elbow.z))
    for (const x of [c.reachX - c.width, c.reachX, c.reachX + c.width]) {
      for (const approach of [c.threshold, c.reachZ + c.depth]) {
        for (const yaw of [-c.yaw, 0, c.yaw]) {
          root.position.set(g.market.x + x * sign, 0.065 - balance.dip - 0.007, g.market.z + approach)
          root.rotation.y = Math.PI + yaw
          for (let frame = 0; frame < 60; frame++) {
            const knob = knobAt(sign, frame * g.call / (60 * c.turns))
            const pose = holdPoint(arm, knob, sign)
            arm.rotation.set(pose.arm, 0, sign * pose.side)
            wrist.rotation.x = -pose.elbow
            const hand = Vector3.TransformCoordinates(new Vector3(sign * offsetX, y, z), wrist.computeWorldMatrix(true))
            worst = Math.max(worst, Vector3.Distance(hand, knob))
          }
        }
      }
    }
  }
  assert.ok(worst < 0.001, 'farthest error in metres ' + worst)
})

test('drivers hold the steering rim through banking, leaning and turning', (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Driver', scene)
  root.rotation.set(0.23, -1.6, -0.07)
  root.position.set(13, 4, -27)
  const chest = new TransformNode('Body', scene)
  chest.parent = root
  chest.setPivotPoint(new Vector3(0, patternHip, 0))
  chest.position.y = rise
  chest.scaling.set(cut.width, salon.stature.medium, cut.depth)
  const arm = new TransformNode('Arm', scene)
  arm.parent = chest
  const wrist = new TransformNode('Hand', scene)
  wrist.parent = arm
  const { pivot, elbow } = crewArmClothing
  const { offsetX, y, z } = crewToolGrip
  for (const model of ['flatbed', 'pickup', 'tractor']) {
    let worst = 0
    for (const sign of [-1, 1]) {
      arm.position.set(pivot.x * sign, pivot.y, pivot.z)
      wrist.setPivotPoint(new Vector3(elbow.x * sign, elbow.y, elbow.z))
      for (const lean of [-1, 0, 1]) {
        chest.rotation.x = balance.bench.lean + lean * balance.bench.soft
        for (const steering of [-1, -0.5, 0, 0.5, 1]) {
          chest.rotation.z = cabTrim.wheelGesture.sway * steering
          const at = steeringGrip(model, sign, steering)
          const target = Vector3.TransformCoordinates(at, root.computeWorldMatrix(true))
          const pose = holdPoint(arm, target, sign)
          arm.rotation.set(pose.arm, 0, sign * pose.side)
          wrist.rotation.x = -pose.elbow
          const palm = Vector3.TransformCoordinates(new Vector3(sign * offsetX, y, z), wrist.computeWorldMatrix(true))
          worst = Math.max(worst, Vector3.Distance(palm, target))
        }
      }
    }
    assert.ok(worst < 0.001, model + ' farthest error in metres ' + worst)
  }
})

test('the two palms follow the back edge of the shared crate across personal fittings', (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Carrier', scene)
  root.rotation.y = -0.57
  const body = new TransformNode('Back', scene)
  body.parent = root
  body.setPivotPoint(new Vector3(0, patternHip, 0))
  const arm = new TransformNode('Sleeve', scene)
  arm.parent = body
  const hand = new TransformNode('Glove', scene)
  hand.parent = arm
  const { offsetX, y, z } = crewToolGrip
  const { elbow } = crewArmClothing
  for (const sign of [-1, 1]) {
    hand.setPivotPoint(new Vector3(sign * elbow.x, elbow.y, elbow.z))
    for (const build of ['lean', 'medium', 'broad']) {
      for (const stature of Object.values(salon.stature)) {
        body.scaling.set(cut.width * salon.build[build], stature, cut.depth * salon.chest[build])
        for (const wind of [0, 0.4, 1]) {
          body.position.y = rise - balance.box.crouch * (1 - wind)
          body.rotation.x = balance.box.settle - wind * balance.box.counter
          const pose = holdCrate(arm, root, sign, wind)
          arm.rotation.set(pose.arm, 0, pose.side * sign)
          hand.rotation.x = -pose.elbow
          const at = Vector3.TransformCoordinates(new Vector3(sign * offsetX, y, z), hand.computeWorldMatrix(true))
          const local = Vector3.TransformCoordinates(at, Matrix.Invert(root.computeWorldMatrix(true)))
          assert.ok(Math.abs(local.x - sign * crateGrip.x) < 0.001)
          assert.ok(Math.abs(local.z + crateGrip.pad - (crateMount.z - crateSize / 2)) < 0.001)
          assert.ok(Math.abs(local.y + crateGrip.down - (crateMount.y + wind * crateMount.windupLift)) < 0.001)
        }
      }
    }
  }
})

test('a flutter kick trails the hip with pointed toes or a nearly straight fin blade', () => {
  for (const speed of [0, 0.5, 1]) {
    const right = flutterKick(0, speed, 1, 'snorkel')
    const left = flutterKick(0, speed, -1, 'snorkel')
    assert.equal(right.hip, left.hip)
    assert.ok(right.ankle < left.ankle)
    for (let k = 0; k < 32; k++) {
      const phase = k * Math.PI / 16
      const toe = flutterKick(phase, speed, 1, 'snorkel')
      const fin = flutterKick(phase, speed, 1, 'fins')
      const other = flutterKick(phase + Math.PI, speed, -1, 'snorkel')
      assert.equal(toe.hip, fin.hip)
      assert.equal(toe.knee, fin.knee)
      assert.ok(Math.abs(other.ankle - toe.ankle) < 1e-8)
      assert.ok(toe.ankle > 0.74 && toe.ankle < 1.1)
      assert.ok(fin.ankle > 0.1 && fin.ankle < 0.22)
    }
  }
})

test('surface kick draws both heels up, opens late, closes together and holds a glide', () => {
  const wait = breaststroke(0)
  const pull = breaststroke(0.43 * surface.seconds)
  const gather = breaststroke(0.54 * surface.seconds)
  const drive = breaststroke(0.64 * surface.seconds)
  assert.ok(pull.elbow > 1 && pull.lean < wait.lean)
  assert.ok(gather.bend > 1.7 && gather.hip < 0.3)
  assert.ok(drive.spread > 0.5 && drive.turn < 0 && drive.bend < gather.bend)
  assert.ok(drive.arm < -2 && drive.elbow < 0.4)
  assert.deepEqual(breaststroke(0.95 * surface.seconds), wait)
  assert.deepEqual(breaststroke(surface.seconds), wait)
})

test('the palm reaches the same moving ball as the visible socket across heights and builds', (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Carrier', scene)
  root.rotation.y = -0.57
  const body = new TransformNode('Back', scene)
  body.parent = root
  body.setPivotPoint(new Vector3(0, patternHip, 0))
  const arm = new TransformNode('Sleeve', scene)
  arm.parent = body
  const hand = new TransformNode('Glove', scene)
  hand.parent = arm
  const socket = new TransformNode('Play', scene)
  socket.parent = root
  const { offsetX, y, z } = crewToolGrip
  const { elbow } = crewArmClothing
  body.position.y = rise
  for (const build of ['lean', 'medium', 'broad']) {
    for (const stature of Object.values(salon.stature)) {
      body.scaling.set(cut.width * salon.build[build], stature, cut.depth * salon.chest[build])
      for (const id of [0, 1, 4, 5]) {
        for (const power of [0, 0.25, 0.45, 0.6, 1]) {
          const grip = { id, power }
          cradle(socket, stature, grip)
          for (const sign of power >= 0.45 && id < 2 ? [-1, 1] : [1]) {
            hand.setPivotPoint(new Vector3(sign * elbow.x, elbow.y, elbow.z))
            const pose = playArm(arm, socket, sign, grip)
            arm.rotation.set(pose.arm, 0, pose.side * sign)
            hand.rotation.x = -pose.elbow
            const palm = Vector3.TransformCoordinates(new Vector3(sign * offsetX, y, z), hand.computeWorldMatrix(true))
            const gap = Vector3.Distance(palm, socket.getAbsolutePosition()) - playPieces[id].r
            assert.ok(Math.abs(gap) < 0.003, JSON.stringify({ build, stature, id, power, gap }))
          }
        }
      }
    }
  }
})

test('the left fist stays on the station and pickup extinguishers through changes of build and stride', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Crew', scene)
  root.rotation.y = 0.63
  root.position.set(1, 0.43, -3)
  const spine = new TransformNode('Spine', scene)
  spine.parent = root
  spine.setPivotPoint(new Vector3(0, patternHip, 0))
  const arm = new TransformNode('Shoulder', scene)
  arm.parent = spine
  const hand = new TransformNode('Hand', scene)
  hand.parent = arm
  const e = crewArmClothing.elbow
  hand.setPivotPoint(new Vector3(-e.x, e.y, e.z))
  const grip = new Vector3(-triggerGrip.offsetX, triggerGrip.y, triggerGrip.z)
  const { handle } = extinguisherModel
  const { x, y, z } = extinguisherMount
  for (const scale of [1, pickupExtinguisherScale]) {
    const target = new Vector3(x + scale * handle.x, y + scale * handle.y, z + scale * handle.z)
    const handleCenter = Vector3.TransformCoordinates(target, root.computeWorldMatrix(true))
    for (const build of Object.keys(salon.build)) {
      for (const height of Object.values(salon.stature)) {
        spine.scaling.set(cut.width * salon.build[build], height, cut.depth * salon.chest[build])
        for (const stride of [-1, 0, 1]) {
          spine.rotation.set(0.1 * Math.abs(stride), 0.08 * stride, 0.04 * stride)
          spine.position.set(0.016 * stride, rise - 0.01 * Math.abs(stride), 0)
          const pose = holdExtinguisher(arm, root, scale)
          arm.rotation.set(pose.arm, 0, -pose.side)
          hand.rotation.x = -pose.elbow
          const fist = Vector3.TransformCoordinates(grip, hand.computeWorldMatrix(true))
          assert.ok(Vector3.Distance(fist, handleCenter) < 1e-5, [build, height, stride, scale, Vector3.Distance(fist, handleCenter)])
        }
      }
    }
  }
})
