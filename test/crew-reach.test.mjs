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
import { crewGroundClearance } from '../src/island-render-settings.ts'
import { holdBarrow, holdCrate, holdExtinguisher, holdPoint, knobAt, sipPoint, steeringGrip, swivelElbow } from '../src/assets/crew-reach.ts'
import { crateMount, crateGrip, crateSize, extinguisherModel, extinguisherMount } from '../src/assets/geometry/supply-props.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { rise } from '../src/assets/geometry/crew-clothing.ts'
import { pickupExtinguisherScale } from '../src/assets/geometry/response-pickup.ts'
import { crewPaddle, triggerGrip } from '../src/assets/geometry/crew-equipment.ts'
import { balance } from '../src/assets/geometry/crew-balance.ts'
import { cabTrim } from '../src/assets/geometry/road-cab.ts'
import { goldfinch as g, organKit } from '../src/assets/geometry/goldfinch.ts'
import { poseSkiffCrew } from '../src/assets/crew-poses.ts'
import { barrowRig } from '../src/barrow.ts'
import { ridgeGliderTrim } from '../src/assets/geometry/ridge-course.ts'
import { applyHold, crewTorso, palmOf, worldOf } from './support/crew-arm.mjs'

test('both hands follow the market knobs over the entire winding arc', (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Player', scene)
  const crew = crewTorso(scene, root)
  crew.body.rotation.x = balance.crank.lean
  const c = organKit.keysAtMarket
  let worst = 0
  for (const sign of [-1, 1]) {
    const arm = crew.arms[sign > 0 ? 1 : 0]
    for (const x of [c.reachX - c.width, c.reachX, c.reachX + c.width]) {
      for (const approach of [c.threshold, c.reachZ + c.depth]) {
        for (const yaw of [-c.yaw, 0, c.yaw]) {
          root.position.set(g.market.x + x * sign, 0.065 - balance.dip - 0.007, g.market.z + approach)
          root.rotation.y = Math.PI + yaw
          for (let frame = 0; frame < 60; frame++) {
            const knob = knobAt(sign, frame * g.call / (60 * c.turns))
            const pose = holdPoint(arm, knob, sign)
            applyHold(crew, sign, pose)
            worst = Math.max(worst, Vector3.Distance(palmOf(crew, sign), knob))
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
  const crew = crewTorso(scene, root)
  for (const model of ['flatbed', 'pickup', 'tractor']) {
    let worst = 0
    for (const sign of [-1, 1]) {
      const arm = crew.arms[sign > 0 ? 1 : 0]
      for (const lean of [-1, 0, 1]) {
        crew.body.rotation.x = balance.bench.lean + lean * balance.bench.soft
        for (const steering of [-1, -0.5, 0, 0.5, 1]) {
          crew.body.rotation.z = cabTrim.wheelGesture.sway * steering
          const at = steeringGrip(model, sign, steering)
          const target = Vector3.TransformCoordinates(at, root.computeWorldMatrix(true))
          const pose = holdPoint(arm, target, sign)
          applyHold(crew, sign, pose)
          worst = Math.max(worst, Vector3.Distance(palmOf(crew, sign), target))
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
  const crew = crewTorso(scene, root)
  const { body } = crew
  for (const sign of [-1, 1]) {
    const arm = crew.arms[sign > 0 ? 1 : 0]
    for (const build of ['lean', 'medium', 'broad']) {
      for (const stature of Object.values(salon.stature)) {
        crew.fit(build, stature)
        for (const wind of [0, 0.4, 1]) {
          body.position.y = rise - balance.box.crouch * (1 - wind)
          body.rotation.x = balance.box.settle - wind * balance.box.counter
          const pose = holdCrate(arm, root, sign, wind)
          applyHold(crew, sign, pose)
          const at = palmOf(crew, sign)
          const local = Vector3.TransformCoordinates(at, Matrix.Invert(root.computeWorldMatrix(true)))
          assert.ok(Math.abs(local.x - sign * crateGrip.x) < 0.001)
          assert.ok(Math.abs(local.z + crateGrip.pad - (crateMount.z - crateSize / 2)) < 0.001)
          assert.ok(Math.abs(local.y + crewGroundClearance + crateGrip.down - (crateMount.y + wind * crateMount.windupLift)) < 0.001)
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
  const crew = crewTorso(scene, root)
  const socket = new TransformNode('Play', scene)
  socket.parent = root
  for (const build of ['lean', 'medium', 'broad']) {
    for (const stature of Object.values(salon.stature)) {
      crew.fit(build, stature)
      for (const id of [0, 1, 4, 5]) {
        for (const power of [0, 0.25, 0.45, 0.6, 1]) {
          const grip = { id, power }
          cradle(socket, stature, grip)
          for (const sign of power >= 0.45 && id < 2 ? [-1, 1] : [1]) {
            applyHold(crew, sign, playArm(crew.arms[sign > 0 ? 1 : 0], socket, sign, grip))
            const gap = Vector3.Distance(palmOf(crew, sign), socket.getAbsolutePosition()) - playPieces[id].r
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
  const crew = crewTorso(scene, root)
  const { body: spine, arms: [arm] } = crew
  const { handle } = extinguisherModel
  const { x, y, z } = extinguisherMount
  for (const scale of [1, pickupExtinguisherScale]) {
    const target = new Vector3(x + scale * handle.x, y - crewGroundClearance + scale * handle.y, z + scale * handle.z)
    const handleCenter = Vector3.TransformCoordinates(target, root.computeWorldMatrix(true))
    for (const build of Object.keys(salon.build)) {
      for (const height of Object.values(salon.stature)) {
        crew.fit(build, height)
        for (const stride of [-1, 0, 1]) {
          spine.rotation.set(0.1 * Math.abs(stride), 0.08 * stride, 0.04 * stride)
          spine.position.set(0.016 * stride, rise - 0.01 * Math.abs(stride), 0)
          const pose = holdExtinguisher(arm, root, scale)
          applyHold(crew, -1, pose)
          const fist = palmOf(crew, -1, triggerGrip)
          assert.ok(Vector3.Distance(fist, handleCenter) < 1e-5, [build, height, stride, scale, Vector3.Distance(fist, handleCenter)])
        }
      }
    }
  }
})

test('the farmer closes both hands on the lifted barrow and the pilot on the control bar', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Crew', scene)
  root.rotation.y = 1.1
  root.position.set(4, 0.2, -6)
  const crew = crewTorso(scene, root)
  // The view turns the barrow frame about the axle by the same lift.
  const axle = new TransformNode('Axle', scene)
  axle.parent = root
  axle.position.set(0, barrowRig.wheelRadius, barrowRig.pushOffset + barrowRig.wheelZ)
  axle.rotation.x = barrowRig.lift
  const { grip } = barrowRig
  const [, barY, barZ, barWidth] = ridgeGliderTrim.controlBar
  assert.ok(ridgeGliderTrim.handSpread < barWidth / 2)
  for (const build of Object.keys(salon.build)) {
    for (const height of Object.values(salon.stature)) {
      crew.fit(build, height)
      for (const sign of [-1, 1]) {
        const arm = crew.arms[sign > 0 ? 1 : 0]
        applyHold(crew, sign, holdBarrow(arm, root, sign))
        const inFrame = Vector3.TransformCoordinates(palmOf(crew, sign), Matrix.Invert(axle.computeWorldMatrix(true)))
        assert.ok(Math.abs(inFrame.x - sign * grip.x) < 0.001)
        assert.ok(Math.abs(inFrame.y - (grip.y - barrowRig.wheelRadius)) < 0.001)
        assert.ok(Math.abs(inFrame.z - (grip.z - barrowRig.wheelZ)) < 0.09, 'the palm stays on the handle')
        assert.ok(arm.position.length() < 0.12, `the shoulder glides ${arm.position.length()}`)
        const bar = Vector3.TransformCoordinates(new Vector3(sign * ridgeGliderTrim.handSpread, barY, barZ), root.computeWorldMatrix(true))
        applyHold(crew, sign, holdPoint(arm, bar, sign))
        assert.ok(Vector3.Distance(palmOf(crew, sign), bar) < 0.001)
        assert.ok(arm.position.length() < 1e-6, 'the bar is within reach')
      }
    }
  }
})

test('swinging the elbow out leaves the palm on the cup', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const root = new TransformNode('Guest', scene)
  const crew = crewTorso(scene, root)
  const [, arm] = crew.arms
  const elbowAt = () => Vector3.TransformCoordinates(crew.hands[1].getPivotPoint(), worldOf(crew.hands[1]))
  for (const build of Object.keys(salon.build)) {
    for (const height of Object.values(salon.stature)) {
      crew.fit(build, height)
      crew.body.rotation.x = balance.bench.lean
      const cup = sipPoint(height)
      applyHold(crew, 1, holdPoint(arm, cup, 1))
      const before = elbowAt().x
      swivelElbow(arm, cup, balance.bench.sipSwivel)
      const miss = Vector3.Distance(palmOf(crew, 1), cup)
      assert.ok(miss < 0.001, `the palm misses by ${miss} m, ${build} ${height}`)
      assert.ok(elbowAt().x > before + 0.03, `the elbow opens ${elbowAt().x - before} m from the ribs, ${build} ${height}`)
    }
  }
})

test('the upper hand stays on the paddle and the blade dips and lifts at every height', (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const torso = crewTorso(scene)
  const joint = () => new TransformNode('Joint', scene)
  const crew = {
    ...torso,
    beat: {},
    pelvis: joint(),
    legs: [joint(), joint()],
    knees: [() => {}, () => {}],
    fingers: [{ curl() {} }, { curl() {} }],
    look() {},
    fitPose() {},
  }
  const { shaft, waterContact, dripHeight } = crewPaddle
  const top = shaft.centre[1] + shaft.length / 2
  // The waterline beside the seated paddler, in the paddler's own space.
  const water = 0.39
  for (const height of Object.values(salon.stature)) {
    torso.fit('medium', height)
    const size = height / salon.stature.medium
    const blade = []
    for (let stroke = -1; stroke <= 1; stroke += 0.1) {
      poseSkiffCrew(crew, stroke, -1, false, 1)
      const lower = palmOf(torso, -1), upper = palmOf(torso, 1)
      const shaftLine = upper.subtract(lower), reach = shaftLine.length() / size
      assert.ok(reach < top - 0.02, `the hand is ${reach} up a shaft that ends at ${top}, height ${height}, stroke ${stroke}`)
      blade.push(lower.y + shaftLine.y / reach * waterContact[1])
    }
    assert.ok(Math.min(...blade) < water && Math.max(...blade) > water, `${blade}`)
    assert.ok(Math.max(...blade) < water + dripHeight, `droplets leave the blade at ${Math.max(...blade) - water} m`)
  }
})
