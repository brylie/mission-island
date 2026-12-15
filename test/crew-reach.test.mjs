import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { holdCrate, holdPoint, knobAt, steeringGrip } from '../src/assets/crew-reach.ts'
import { crateMount, crateGrip, crateSize } from '../src/assets/geometry/supply-props.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { crewArmClothing, patternHip, cut, rise } from '../src/assets/geometry/crew-clothing.ts'
import { crewToolGrip } from '../src/assets/geometry/crew-equipment.ts'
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
