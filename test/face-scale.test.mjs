import assert from 'node:assert/strict'
import test from 'node:test'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { headPixels, opticalWeight } from '../src/assets/face-scale.ts'
import { facePose } from '../src/assets/crew-expression.ts'
import { eyebrow, eyelid, lipSection } from '../src/assets/face-contours.ts'
import { brows, eyes, mouths } from '../src/assets/geometry/face-features.ts'

test('the ruler follows focal length, depth, effective scale and viewport, including orthographic studies', (t) => {
  const engine = new NullEngine({ renderWidth: 960, renderHeight: 600 })
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const head = new TransformNode('Head', scene)
  const crew = new TransformNode('Crew', scene)
  head.parent = crew
  const camera = new FreeCamera('Portrait', Vector3.Zero(), scene)
  camera.fov = Math.PI / 2
  function check(expected) {
    head.computeWorldMatrix(true)
    scene.updateTransformMatrix(true)
    assert.ok(Math.abs(headPixels(head) - expected) < 1e-4)
  }
  head.position.z = 5
  check(33)
  head.rotation.y = Math.PI / 2
  check(33)
  crew.scaling.y = 2
  check(66)
  head.position.z = 10
  check(33)
  camera.fov = 2 * Math.atan(0.5)
  check(66)
  camera.viewport.height = 0.5
  check(33)
  head.position.z = -5
  check(0)
  camera.mode = FreeCamera.ORTHOGRAPHIC_CAMERA
  camera.orthoBottom = -2.5
  camera.orthoTop = 2.5
  head.position.z = 5
  check(66)
  head.position.z = 50
  check(66)
})

function pose(expression) {
  return facePose({ time: 0, seed: 0, lids: 1, brow: 1, expression }, 0, 0, 0)
}

test('small faces gain bounded stroke width without an abrupt switch, a floating lash or a second mouth', () => {
  assert.equal(opticalWeight(10), 1)
  assert.equal(opticalWeight(180), 0)
  let last = 1
  for (let height = 10; height <= 180; height++) {
    const next = opticalWeight(height)
    assert.ok(next <= last && last - next < 0.021)
    last = next
  }
  const rest = pose('rest'), blink = pose('blink'), talk = pose('talk')
  for (const height of [24, 30, 45, 60]) {
    const weight = opticalWeight(height), pixels = height / 0.55
    for (const shape of Object.values(mouths)) {
      const mouth = lipSection(shape, 0, rest, weight)
      assert.ok((mouth.top - mouth.bottom) * pixels >= 0.8)
      for (const u of [-1, 1]) {
        const corner = lipSection(shape, u, talk, weight)
        assert.equal(corner.top, corner.bottom)
        assert.equal(corner.upper, corner.lower)
      }
    }
    for (const eye of Object.values(eyes)) {
      const closed = eyelid(eye, 0, 1, blink, weight)
      assert.equal(closed.top, closed.bottom)
      const open = eyelid(eye, 0, 1, rest, weight)
      assert.ok((open.top - open.bottom) * pixels > 1.4)
      assert.ok(open.lash * pixels > 0.7)
      assert.equal(open.relief, eyelid(eye, 0, 1, rest).relief)
      assert.equal(open.irisX, closed.irisX)
      assert.equal(open.irisY, closed.irisY)
    }
    for (const brow of Object.values(brows)) {
      assert.ok(eyebrow(brow, 0, 1, rest, weight).thickness * 2 * pixels > 1)
    }
  }
})
