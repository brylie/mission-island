import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { hangOddLoad, palmPoint } from '../src/assets/crew-reach.ts'
import { poseCrew } from '../src/assets/crew-poses.ts'
import { soles } from '../src/assets/crew-stride.ts'
import { crewLegClothing } from '../src/assets/geometry/crew-clothing.ts'
import { oddCarry, oddPropModels } from '../src/assets/geometry/odd-jobs.ts'
import { ringBuoyModel } from '../src/assets/geometry/rescue-gear.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { loanToolboxModel } from '../src/assets/geometry/supply-props.ts'
import { crewGroundClearance } from '../src/island-render-settings.ts'
import { carryPose } from '../src/rescue-gear.ts'
import { updateHeldItems } from '../server/items.ts'
import { crewTorso, palmOf, worldOf } from './support/crew-arm.mjs'

const carrier = { id: 0, x: 4, y: 0.7, z: -6, heading: 1.1 }
const strides = Array.from({ length: 12 }, (_, i) => i / 12)

function walker(t) {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const node = (name, parent) => Object.assign(new TransformNode(name, scene), { parent })
  const root = node('Crew')
  root.position.set(carrier.x, carrier.y + crewGroundClearance, carrier.z)
  root.rotation.y = carrier.heading
  const pelvis = node('Balance', root)
  const torso = crewTorso(scene, pelvis)
  const fists = [0, 0]
  const crew = {
    ...torso,
    root,
    pelvis,
    beat: { time: 3, seed: 1, strain: 0, interest: 0, air: 0, landing: 0 },
    head: { pivot: node('Head', torso.body) },
    legs: [-1, 1].map((side) => {
      const leg = node('Hip', pelvis)
      leg.position.set(side * crewLegClothing.pivot.x, crewLegClothing.pivot.y, crewLegClothing.pivot.z)
      return leg
    }),
    knees: [() => {}, () => {}],
    fingers: [0, 1].map((i) => ({ curl(amount) { fists[i] = amount } })),
    sole: () => soles.boot,
    look() {},
    fitPose() {},
  }
  return { crew, scene, fists }
}

// Calls back at each moment of a walk, at every build and height, on the ground and in the air.
function* walks({ crew }, carrying, focus, stride = 0.8) {
  for (const build of Object.keys(salon.build)) for (const height of Object.keys(salon.stature)) {
    crew.fit(build, salon.stature[height])
    for (const cycle of strides) for (const airborne of [false, true]) {
      poseCrew(crew, cycle, stride, airborne, carrying, 0, 1, 0, false, false, focus)
      yield `${build} ${height} at ${cycle}, ${airborne ? 'in the air' : 'on the ground'}`
    }
  }
}

function heldBy(player, kind) {
  const item = { id: 0, kind, holder: player.id }
  updateHeldItems({ items: [item], players: [player] })
  return item
}

// A point on the model as the scene draws it.
function drawn({ x, y, z, heading, rotation }, [px, py, pz]) {
  const turn = rotation ? new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w) : Quaternion.RotationYawPitchRoll(heading, 0, 0)
  return new Vector3(px, py, pz).applyRotationQuaternion(turn).addInPlaceFromFloats(x, y, z)
}

test('the left palm stays on the toolbox handle and the ring buoy’s grab line where the host puts them', (t) => {
  const rig = walker(t)
  const { line } = ringBuoyModel
  const grips = { 'toolbox': [0, loanToolboxModel.handle.y, 0], 'ring-buoy': [line.diameter / 2, line.y, 0] }
  for (const [kind, grip] of Object.entries(grips)) {
    const handle = drawn(heldBy(carrier, kind), grip)
    for (const moment of walks(rig, carryPose(kind))) {
      const miss = Vector3.Distance(palmOf(rig.crew, -1), handle)
      assert.ok(miss < 0.001, `the palm misses the ${kind} by ${miss} m, ${moment}`)
      assert.ok(rig.crew.arms[0].position.length() < 0.09, `the shoulder glides ${rig.crew.arms[0].position.length()} m, ${kind}, ${moment}`)
      assert.equal(rig.fists[0], 1, 'the fist is closed')
    }
  }
})

test('the ring buoy hangs clear of the ground', () => {
  const { line, ring } = ringBuoyModel
  const buoy = heldBy(carrier, 'ring-buoy')
  const lowest = Math.max(line.diameter + line.thickness, ring.diameter + ring.thickness) / 2
  const { y } = drawn(buoy, [-lowest, line.y, 0])
  assert.ok(y - carrier.y > 0.05, `${y - carrier.y} m`)
})

test('odd-job loads hang by their handles from the right palm, off the ground and clear of the leg', (t) => {
  const rig = walker(t)
  const { crew, scene } = rig
  // The boot is the widest part of the leg below the hip.
  const legEdge = Math.max(...crewLegClothing.boot.map(([, x, , wide]) => crewLegClothing.pivot.x + x + wide / 2))
  for (const load of Object.keys(oddCarry)) {
    const parts = oddPropModels[load]
    const top = Math.max(...parts.map(({ at, size }) => at[1] + size[1] / 2))
    const width = Math.max(...parts.map(({ shape, size }) => shape === 'round' ? Math.max(size[0], size[1]) : size[2]))
    const prop = new TransformNode(load, scene)
    for (const moment of walks(rig, undefined, { oddLoad: load })) {
      hangOddLoad(prop, load, crew.hands[1], crew.root.rotation.y)
      const palm = palmOf(crew, 1)
      const miss = Math.hypot(palm.x - prop.position.x, palm.z - prop.position.z)
      assert.ok(miss < 0.001, `the palm is ${miss} m to the side of the ${load}, ${moment}`)
      const above = palm.y - prop.position.y - top
      assert.ok(above <= 0.01 && above > -0.04, `the palm is ${above} m from the top of the ${load}, ${moment}`)
      assert.ok(prop.position.y - carrier.y > 0.1, `the ${load} drags, ${moment}`)
      const local = Vector3.TransformCoordinates(palm, worldOf(crew.root).clone().invert())
      assert.ok(local.x - width / 2 > legEdge + 0.02, `the ${load} is ${local.x - width / 2} m from the middle, ${moment}`)
      assert.ok(crew.arms[1].position.length() < 0.09, `the shoulder glides ${crew.arms[1].position.length()} m, ${load}, ${moment}`)
      assert.equal(rig.fists[1], 1, 'the fist is closed')
    }
  }
})

test('a hand full of an odd-job load does not wave or drift to the temple', (t) => {
  const { crew } = walker(t)
  for (let time = 0; time < 40; time += 0.5) {
    crew.beat.time = time
    poseCrew(crew, 0, 0, false, undefined, 0, 1, 0, false, true, { oddLoad: 'bucket' })
    assert.ok(palmPoint(crew.hands[1], 1).y < carrier.y + 0.8, `the hand rises at ${time} s`)
    assert.equal(crew.beat.canWave, false)
  }
})
