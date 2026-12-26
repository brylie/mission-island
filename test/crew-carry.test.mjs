import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { fistPoint, hangOddLoad } from '../src/assets/crew-reach.ts'
import { poseCrew } from '../src/assets/crew-poses.ts'
import { soles } from '../src/assets/crew-stride.ts'
import { crewLegClothing, cut } from '../src/assets/geometry/crew-clothing.ts'
import { crewHandleGrip, triggerGrip } from '../src/assets/geometry/crew-equipment.ts'
import { handSurface } from '../src/assets/crew-hand.ts'
import { carryWith } from '../src/held-item.ts'
import { moveTo } from '../src/island-render-pose.ts'
import { oddCarry, oddHold, oddPropModels } from '../src/assets/geometry/odd-jobs.ts'
import { firstAidKitModel, flashlightModel, gearHold, radioModel, rescueGearScale, ringBuoyModel, throwBagModel, whistleModel } from '../src/assets/geometry/rescue-gear.ts'
import { pickupExtinguisherScale } from '../src/assets/geometry/response-pickup.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { legInset, trouserCuts } from '../src/assets/geometry/shop-legwear.ts'
import { crateGrip, crateSize, extinguisherModel, loanToolboxModel } from '../src/assets/geometry/supply-props.ts'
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

test('the left fist stays on the toolbox handle and the ring buoy’s grab line where the host puts them', (t) => {
  const rig = walker(t)
  const { line } = ringBuoyModel
  const grips = { 'toolbox': [0, loanToolboxModel.handle.y, 0], 'ring-buoy': [line.diameter / 2, line.y, 0] }
  for (const [kind, grip] of Object.entries(grips)) {
    const handle = drawn(heldBy(carrier, kind), grip)
    for (const moment of walks(rig, carryPose(kind))) {
      const miss = Vector3.Distance(palmOf(rig.crew, -1, crewHandleGrip), handle)
      assert.ok(miss < 0.001, `the fist misses the ${kind} by ${miss} m, ${moment}`)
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

// The room between a load and the widest trousers in the shop, whose hem reaches further out than any boot.
// On the walking leg meshes a lifted foot brings the hem up to 0.42 m. Above that, the short culottes are the widest.
function legGap(parts, out, base) {
  const reach = (halfWidth) => crewLegClothing.pivot.x + cut.leg * (halfWidth - legInset)
  const { ankleOverrides, cuff, wide } = trouserCuts
  const trim = Math.max(...cuff.map(([, , extra]) => extra))
  const hem = reach(ankleOverrides['night-flares'] + trim)
  const thigh = reach(Math.max(wide.width, ankleOverrides['oat-culottes'] + trim))
  const liftedHem = 0.42
  return Math.min(...parts.flatMap(({ shape, at, size }) => {
    const upright = shape === 'round'
    const height = upright ? size[2] : size[1]
    return Array.from({ length: 11 }, (_, i) => {
      const half = upright ? (size[1] + (size[0] - size[1]) * i / 10) / 2 : Math.abs(at[2]) + size[2] / 2
      return out - half - (base + at[1] + height * (i / 10 - 0.5) < liftedHem ? hem : thigh)
    })
  }))
}

test('odd-job loads hang by their handles from the right fist, off the ground and clear of the leg', (t) => {
  const rig = walker(t)
  const { crew, scene } = rig
  for (const load of Object.keys(oddCarry)) {
    const parts = oddPropModels[load]
    const top = Math.max(...parts.map(({ at, size }) => at[1] + size[1] / 2))
    const prop = new TransformNode(load, scene)
    for (const moment of walks(rig, undefined, { oddLoad: load })) {
      hangOddLoad(prop, load, crew.hands[1], crew.root.rotation.y)
      const palm = palmOf(crew, 1, crewHandleGrip)
      const miss = Math.hypot(palm.x - prop.position.x, palm.z - prop.position.z)
      assert.ok(miss < 0.001, `the palm is ${miss} m to the side of the ${load}, ${moment}`)
      const above = palm.y - prop.position.y - top
      assert.ok(above <= 0.01 && above > -0.04, `the palm is ${above} m from the top of the ${load}, ${moment}`)
      assert.ok(prop.position.y - carrier.y > 0.1, `the ${load} drags, ${moment}`)
      const local = Vector3.TransformCoordinates(palm, worldOf(crew.root).clone().invert())
      const reach = Vector3.Distance(local, new Vector3(oddCarry[load].out, oddHold.y, oddHold.z))
      assert.ok(reach < 0.001, `the fist is ${reach} m from where the ${load} should be held, ${moment}`)
      const gap = legGap(parts, local.x, prop.position.y - carrier.y)
      assert.ok(gap > 0.005, `the ${load} is ${gap} m from the leg, ${moment}`)
      assert.ok(crew.arms[1].position.length() < 0.09, `the shoulder glides ${crew.arms[1].position.length()} m, ${load}, ${moment}`)
      assert.equal(rig.fists[1], 1, 'the fist is closed')
    }
  }
})

test('the closed fingers go all the way round a carried handle', () => {
  const hand = handSurface(1)
  hand.pose(1, 0, 0, 0, 0)
  const { offsetX, y, z } = crewHandleGrip
  const angles = []
  for (let i = 0; i < hand.vertices.length; i += 3) {
    const [px, py, pz] = hand.vertices.slice(i, i + 3)
    if (Math.abs(pz - z) < 0.05 && py < y + 0.12) angles.push(Math.atan2(py - y, px - offsetX))
  }
  angles.sort((a, b) => a - b)
  const widest = Math.max(angles[0] + 2 * Math.PI - angles.at(-1), ...angles.slice(1).map((angle, i) => angle - angles[i]))
  assert.ok(widest < Math.PI / 4, `an opening of ${widest} rad`)
})

test('the handle stays in the fist while the figure on screen catches up with a jump and a sharp turn', (t) => {
  const { crew, scene } = walker(t)
  const node = new TransformNode('Item', scene)
  const { line } = ringBuoyModel
  const grips = { 'toolbox': [0, loanToolboxModel.handle.y, 0], 'ring-buoy': [line.diameter / 2, line.y, 0] }
  for (const [kind, grip] of Object.entries(grips)) {
    for (let frame = 0; frame < 30; frame++) {
      const holder = { ...carrier, x: carrier.x + frame * 0.1, y: carrier.y + Math.sin(frame / 10), heading: carrier.heading + Math.PI * Math.min(1, frame / 5) }
      moveTo(crew.root, holder, holder.y + crewGroundClearance, 0.3)
      poseCrew(crew, frame / 30, 0.8, true, carryPose(kind))
      carryWith(node, heldBy(holder, kind), holder, crew.root)
      const handle = Vector3.TransformCoordinates(new Vector3(...grip), node.computeWorldMatrix(true))
      const miss = Vector3.Distance(palmOf(crew, -1, crewHandleGrip), handle)
      assert.ok(miss < 0.001, `the ${kind} is ${miss} m from the fist in frame ${frame}`)
    }
  }
})

test('with a load in the right hand, the left hand waves and neither drifts to the temple', (t) => {
  const { crew } = walker(t)
  for (const raised of [false, true]) for (let time = 0; time < 40; time += 0.5) {
    crew.beat.time = time
    poseCrew(crew, 0, 0, false, undefined, 0, 1, 0, false, raised, { oddLoad: 'bucket' })
    assert.ok(fistPoint(crew.hands[1], 1).y < carrier.y + 0.8, `the load rises at ${time} s`)
    const left = fistPoint(crew.hands[0], -1).y - carrier.y
    assert.equal(left > 1.3, raised, `the left hand is ${left} m up`)
    assert.equal(crew.beat.canWave, true, 'a wave still reaches a partner')
  }
})

// The part of each piece that the hand holds, as a box on the unscaled model.
const barrel = ({ y, z, diameter, length }) => ({ at: [0, y, z], size: [diameter, diameter, length], round: true })
const heldParts = {
  'radio': { at: [0, radioModel.body.y, 0], size: radioModel.body.size },
  'whistle': { at: [0, whistleModel.barrel.y, 0], size: whistleModel.barrel.size },
  'flashlight': barrel(flashlightModel.grip),
  'first-aid': { at: [0, firstAidKitModel.handle.y, firstAidKitModel.handle.z], size: firstAidKitModel.handle.size },
  'throw-bag': { at: [0, throwBagModel.loop.y, 0], size: throwBagModel.loop.size },
}

test('the right hand touches each piece of small gear where the host puts it, at every height', (t) => {
  const rig = walker(t)
  const { crew } = rig
  const hand = handSurface(1)
  for (const [kind, { at, size, round }] of Object.entries(heldParts)) {
    const item = heldBy(carrier, kind)
    const { rotation: r } = item
    const back = (r ? new Quaternion(r.x, r.y, r.z, r.w) : Quaternion.RotationYawPitchRoll(item.heading, 0, 0)).invert()
    hand.pose(gearHold[kind].curl, 0, 0, 0, 0)
    for (const moment of walks(rig, carryPose(kind), { gear: kind })) {
      assert.equal(rig.fists[1], gearHold[kind].curl, 'the hand closes as far as the piece allows')
      assert.ok(crew.arms[1].position.length() < 0.09, `the shoulder glides ${crew.arms[1].position.length()} m, ${kind}, ${moment}`)
      const world = worldOf(crew.hands[1])
      let nearest = Infinity, buried = 0, count = 0
      for (let i = 0; i < hand.vertices.length; i += 3) {
        const point = Vector3.TransformCoordinates(new Vector3(...hand.vertices.slice(i, i + 3)), world)
          .subtractInPlace(new Vector3(item.x, item.y, item.z)).applyRotationQuaternionInPlace(back).scaleInPlace(1 / rescueGearScale).asArray()
        const outside = point.map((along, axis) => Math.abs(along - at[axis]) - size[axis] / 2)
        if (round) outside.splice(0, 2, Math.hypot(point[0] - at[0], point[1] - at[1]) - size[0] / 2)
        nearest = Math.min(nearest, Math.hypot(...outside.map((gap) => Math.max(0, gap))) * rescueGearScale)
        count++
        if (Math.max(...outside) < 0) buried++
      }
      assert.ok(buried / count < 0.45, `${buried} of ${count} points of the hand are inside the ${kind}, ${moment}`)
      assert.ok(nearest < 0.01, `the hand is ${nearest} m from the ${kind}, ${moment}`)
    }
  }
})

test('gear at the side clears the widest trousers and the ground', () => {
  const { ankleOverrides, cuff } = trouserCuts
  const hem = crewLegClothing.pivot.x + cut.leg * (ankleOverrides['night-flares'] + Math.max(...cuff.map(([, , extra]) => extra)) - legInset)
  const { case: kit, handle, lid } = firstAidKitModel
  const { bag, loop } = throwBagModel
  const { head, grip } = flashlightModel
  // How far each reaches from the grip, toward the leg and down.
  const reach = {
    'first-aid': { inward: handle.y, down: kit.size[2] / 2 - handle.z },
    'throw-bag': { inward: bag.diameter / 2, down: loop.y },
    'flashlight': { inward: gearHold.flashlight.grip[0] + head.diameter / 2, down: grip.diameter },
  }
  assert.ok(lid.y > handle.y, 'the lid with its cross faces away from the leg')
  for (const [kind, { inward, down }] of Object.entries(reach)) {
    const [out, up] = gearHold[kind].fist
    assert.ok(out - inward * rescueGearScale > hem + 0.005, `the ${kind} is ${out - inward * rescueGearScale - hem} m from the hem`)
    assert.ok(up - down * rescueGearScale > 0.1, `the ${kind} is ${up - down * rescueGearScale} m off the ground`)
  }
})

test('both palms stay on a crate the host carries, at rest and wound up to throw', (t) => {
  const rig = walker(t)
  const { crew } = rig
  for (const power of [0, 0.4, 1]) {
    const crate = heldBy({ ...carrier, charge: { kind: 'throw', power } }, 'crate')
    for (const stature of Object.values(salon.stature)) {
      crew.fit('medium', stature)
      poseCrew(crew, 0.3, 0.8, false, 'crate', 0, 1, power)
      for (const sign of [-1, 1]) {
        const mark = drawn(crate, [sign * crateGrip.x, -crateGrip.down, -crateSize / 2 - crateGrip.pad])
        const miss = Vector3.Distance(palmOf(crew, sign), mark)
        assert.ok(miss < 0.001, `a palm is ${miss} m from the crate, height ${stature}, power ${power}`)
      }
    }
  }
})

test('the hand meets the extinguisher handle where the host puts it', (t) => {
  const rig = walker(t)
  const { x, y, z } = extinguisherModel.handle
  for (const scale of [1, pickupExtinguisherScale]) {
    const handle = drawn(heldBy(carrier, 'extinguisher'), [x * scale, y * scale, z * scale])
    for (const moment of walks(rig, 'extinguisher', { extinguisherScale: scale }, 0)) {
      const miss = Vector3.Distance(palmOf(rig.crew, -1, triggerGrip), handle)
      assert.ok(miss < 0.001, `the hand misses the handle by ${miss} m at scale ${scale}, ${moment}`)
    }
  }
})

test('an odd-job load is drawn only while the right hand is free to hold it', (t) => {
  const { crew } = walker(t)
  const shown = (carrying, focus) => {
    poseCrew(crew, 0, 0, false, carrying, 0, 1, 0, false, false, focus)
    return crew.beat.hanging
  }
  const free = [undefined, 'tool', 'toolbox', 'ring-buoy', 'extinguisher', 'line']
  for (const carrying of free) assert.equal(shown(carrying, { oddLoad: 'bucket' }), 'bucket', `with ${carrying}`)
  for (const carrying of ['crate', 'barrow']) assert.equal(shown(carrying, { oddLoad: 'bucket' }), undefined, `with ${carrying}`)
  assert.equal(shown('gear', { oddLoad: 'bucket', gear: 'radio' }), undefined, 'the radio is in that hand')
  assert.equal(shown(undefined, {}), undefined, 'there is nothing to hang')
})

test('the parcel’s cord loop leaves room for fingers above the lid', () => {
  const [box] = oddPropModels.parcel
  const lid = box.at[1] + box.size[1] / 2
  const bar = oddPropModels.parcel.find(({ at }) => Math.abs(at[1] - oddCarry.parcel.drop) < 0.001)
  assert.ok(bar, 'the fist closes on the loop')
  assert.ok(bar.at[1] - bar.size[1] / 2 - lid > 0.05, 'fingers fit under it')
})

test('a toolbox and an odd-job load hang one from each hand', (t) => {
  const rig = walker(t)
  const handle = drawn(heldBy(carrier, 'toolbox'), [0, loanToolboxModel.handle.y, 0])
  for (const moment of walks(rig, 'toolbox', { oddLoad: 'parcel' })) {
    const miss = Vector3.Distance(palmOf(rig.crew, -1, crewHandleGrip), handle)
    assert.ok(miss < 0.001, `the left fist misses the toolbox by ${miss} m, ${moment}`)
    const right = Vector3.TransformCoordinates(palmOf(rig.crew, 1, crewHandleGrip), worldOf(rig.crew.root).clone().invert())
    assert.ok(right.x > 0.3 && right.y < 0.8, `the parcel hand is at ${right}, ${moment}`)
    assert.deepEqual(rig.fists, [1, 1])
  }
})
