import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { holdPoint, knobAt } from '../src/assets/crew-reach.ts'
import { crewArmClothing, crewHipHeight } from '../src/assets/geometry/crew-clothing.ts'
import { crewToolGrip } from '../src/assets/geometry/crew-equipment.ts'
import { balance } from '../src/assets/geometry/crew-balance.ts'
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
  chest.setPivotPoint(new Vector3(0, crewHipHeight, 0))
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
