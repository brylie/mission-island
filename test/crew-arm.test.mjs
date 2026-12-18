import assert from 'node:assert/strict'
import test from 'node:test'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js'
import { Scene } from '@babylonjs/core/scene.js'
import { gestureArm, greeting } from '../src/assets/crew-gesture.ts'
import { wristNormals } from '../src/assets/crew-wrist.ts'
import { handSurface } from '../src/assets/crew-hand.ts'
import { poseSwimming } from '../src/assets/crew-poses.ts'
import { divingKit } from '../src/assets/geometry/crew-dive.ts'
import { createSwimArm } from '../src/assets/crew-swim-arm.ts'
import { crewArmClothing } from '../src/assets/geometry/crew-clothing.ts'
import { craft } from '../src/assets/geometry/crew-craft.ts'
import { shopTopFit } from '../src/assets/geometry/shop-top-fit.ts'
import { tailor } from '../src/assets/geometry/tailor.ts'

test('knit and work cuffs cover the wrist but leave the heel of the hand free', () => {
  const [wristY, x, z, width, depth] = crewArmClothing.forearm[0]
  for (const sleeve of [shopTopFit.sleeve, tailor.sleeve]) {
    const [y, cx, cz, w, d] = sleeve[0]
    assert.ok(craft.palm.rings[0][0] < y && y < wristY)
    assert.ok(Math.abs(cx - x) + width < w && Math.abs(cz - z) + depth < d)
  }
})

test('a free wave moves the elbow, fans the palm and turns the chest, but yields to a task', () => {
  const grip = []
  const rig = {
    beat: { seed: 0, time: 0 },
    arms: [null, { position: { y: 0 } }],
    fingers: [null, { curl(...args) { grip.push(args) } }],
  }
  const task = { arm: -0.5, side: 0.1, elbow: 0.4 }
  const body = { y: 0, z: 0 }
  function lift(free, reach = 0, stoop = 0) {
    const motion = greeting(rig, body, free, reach, stoop, true, true)
    return gestureArm(rig, 1, motion, task, 1, 1)
  }
  const first = lift(true)
  rig.beat.time = 0.22
  const next = lift(true)
  assert.ok(first.elbow > 1 && next.elbow > first.elbow && body.y < 0 && body.z > 0)
  assert.ok(grip[0][0] === 0 && grip[0][2] > 0 && grip[0][4] < 0)
  assert.notEqual(grip[0][5], grip[1][5])
  for (const args of [[false], [true, 1], [true, 0, 0.7]]) {
    assert.equal(lift(...args), task)
    assert.equal(rig.beat.canWave, false)
    assert.deepEqual(grip.at(-1), [1, 1, 0, 0, 0, 0])
  }
})

function armScene(t) {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const meshes = {
    shadows: { addShadowCaster() {} },
    surface(name, positions, indices, color, parent) {
      const mesh = new Mesh(name, scene)
      mesh.parent = parent
      const data = new VertexData()
      Object.assign(data, { positions, indices, normals: [] })
      VertexData.ComputeNormals(positions, indices, data.normals)
      data.applyToMesh(mesh)
      return mesh
    },
  }
  const body = new TransformNode('Body', scene)
  function limb(side) {
    const { pivot, elbow } = crewArmClothing
    const arm = new TransformNode('Shoulder', scene)
    arm.parent = body
    arm.position.set(side * pivot.x, pivot.y, pivot.z)
    const hand = new TransformNode('Elbow', scene)
    hand.parent = arm
    hand.setPivotPoint(new Vector3(side * elbow.x, elbow.y, elbow.z))
    return { arm, hand }
  }
  return { scene, meshes, body, limb }
}

test('bending and lifting keeps both exposed wrists on the palm and each shoulder rooted', (t) => {
  const { meshes, body, limb } = armScene(t)
  const { pivot, forearm, sleeve } = crewArmClothing
  for (const side of [-1, 1]) {
    const { arm, hand } = limb(side)
    const { vertices, pose } = handSurface(side)
    pose(0, 0.75, 0, -0.7, 0.1)
    const palmNormals = []
    wristNormals(side)(vertices, palmNormals)
    const upper = shopTopFit.sleeve.findIndex(([y]) => y >= shopTopFit.shoulderBase)
    for (const [lower, cap] of [[forearm], [forearm, 'rolled'], [sleeve.slice(0, 1), sleeve.slice(1)], [shopTopFit.sleeve.slice(0, upper), shopTopFit.sleeve.slice(upper)]]) {
      const rows = lower.map(([y, x, z, w, d]) => [y, side * x, z, w, d])
      const { fitPose, mesh } = createSwimArm(meshes, body, arm, side, '#ffffff', rows, cap, hand)
      let shoulder
      for (const [pitch, roll, bend] of [[0, 0, 0], [-1.46, 0.81, -1.65], [-1.6, -0.2, -2.13], [-2.7, 0.32, -0.4]]) {
        arm.rotation.set(pitch, 0, side * roll)
        arm.position.y = pivot.y - pitch * 0.01
        fitPose()
        hand.rotation.x = bend
        fitPose()
        const points = mesh.getVerticesData(VertexBuffer.PositionKind)
        const normals = mesh.getVerticesData(VertexBuffer.NormalKind)
        assert.ok(points.every(Number.isFinite) && normals.every(Number.isFinite))
        if (cap !== 'rolled') {
          shoulder ??= points.slice(-3)
          assert.deepEqual(points.slice(-3), shoulder)
        }
        if (Array.isArray(cap)) continue
        const world = hand.computeWorldMatrix(true)
        for (let i = 0; i < craft.palm.sides; i++) {
          const step = side > 0 ? i : craft.palm.sides * 1.5 - i
          const index = (step + craft.palm.edge) % craft.palm.sides
          const wrist = Vector3.FromArray(points, i * 3).add(mesh.position)
          const palm = Vector3.TransformCoordinates(Vector3.FromArray(vertices, index * 3), world)
          assert.ok(Vector3.Distance(wrist, palm) < 1e-6)
          const normal = Vector3.FromArray(normals, i * 3)
          const expected = Vector3.TransformNormal(Vector3.FromArray(palmNormals, index * 3), world)
          assert.ok(Vector3.Distance(normal, expected) < 1e-6)
        }
      }
      arm.position.y = pivot.y
    }
  }
})

test('surface and diving strokes fit the wrist once after any hauling override', (t) => {
  const { scene, meshes, body, limb } = armScene(t)
  const { arm, hand } = limb(-1)
  const other = limb(1)
  const rows = crewArmClothing.forearm.map(([y, x, z, w, d]) => [y, -x, z, w, d])
  const skin = createSwimArm(meshes, body, arm, -1, '#ffffff', rows, undefined, hand)
  const { vertices } = handSurface(-1)
  const edge = (craft.palm.sides / 2 + craft.palm.edge) % craft.palm.sides
  const palm = Vector3.FromArray(vertices, edge * 3)
  const fits = []
  const rig = {
    beat: {},
    body,
    look() {},
    root: new TransformNode('Root', scene),
    pelvis: new TransformNode('Pelvis', scene),
    legs: [-1, 1].map(() => new TransformNode('Hip', scene)),
    knees: [() => {}, () => {}],
    fingers: [{ curl() {} }, { curl() {} }],
    arms: [arm, other.arm],
    hands: [hand, other.hand],
    fitPose(mode) {
      fits.push([mode, arm.rotation.x, arm.rotation.z, hand.rotation.x])
      skin.fitPose()
    },
  }
  for (const mode of [undefined, 'snorkel', 'fins']) {
    for (const hauling of [true, false]) {
      for (const blend of [0.37, 1]) {
        poseSwimming(rig, 0.63, 0.86, blend, mode, hauling)
        if (hauling) assert.equal(hand.rotation.x, divingKit.grip.elbow)
        assert.deepEqual(fits.splice(0), [[mode, arm.rotation.x, arm.rotation.z, hand.rotation.x]])
        const wrist = Vector3.FromArray(skin.mesh.getVerticesData(VertexBuffer.PositionKind))
        const point = Vector3.TransformCoordinates(wrist, skin.mesh.computeWorldMatrix(true))
        assert.ok(Vector3.Distance(point, Vector3.TransformCoordinates(palm, hand.computeWorldMatrix(true))) < 1e-6)
      }
    }
  }
})
