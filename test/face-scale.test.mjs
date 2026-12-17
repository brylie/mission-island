import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Frustum } from '@babylonjs/core/Maths/math.frustum.js'
import { extractMinAndMax } from '@babylonjs/core/Maths/math.functions.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { headPixels, opticalWeight } from '../src/assets/face-scale.ts'
import { expressionNames, facePose } from '../src/assets/crew-expression.ts'
import { crewFace } from '../src/assets/geometry/crew-face.ts'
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
  return facePose({ time: 0, seed: 0, lids: 1, brow: 1, interest: 1, strain: 0, sunGlare: 0, expression }, 0, 0, 1)
}

test('a raised brow enters the frame before upload and every expression fits the same local bounds', async (t) => {
  const { module: { createFaceFeatures } } = await runnerImport('./src/assets/face-features.ts')
  const engine = new NullEngine({ renderWidth: 600, renderHeight: 600 })
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const head = new TransformNode('Head', scene)
  head.position.z = 5
  const camera = new FreeCamera('Portrait', Vector3.Zero(), scene)
  camera.mode = FreeCamera.ORTHOGRAPHIC_CAMERA
  camera.orthoBottom = 0.34
  camera.orthoTop = camera.orthoBottom + 16.5
  scene.updateTransformMatrix(true)
  const features = createFaceFeatures({ scene }, head)
  features.fit({}, crewFace.base)
  const [mesh] = scene.meshes
  mesh.computeWorldMatrix(true)
  const bounds = mesh.getBoundingInfo()
  assert.equal(mesh.subMeshes[0].getBoundingInfo(), bounds)
  const extent = () => extractMinAndMax(mesh.getVerticesData('position'), 0, mesh.getTotalVertices())
  features.animate(pose('surprise'))
  assert.ok(extent().maximum.y < camera.orthoBottom)
  assert.ok(mesh.isInFrustum(Frustum.GetPlanes(scene.getTransformMatrix())))
  mesh.onBeforeRenderObservable.notifyObservers(mesh)
  assert.ok(extent().maximum.y > camera.orthoBottom)

  let index = 0
  for (const face of Object.keys(crewFace.faces)) {
    for (const nose of Object.keys(crewFace.noses)) {
      const pick = (shapes) => Object.keys(shapes)[index % Object.keys(shapes).length]
      features.fit({ face, nose, eyes: pick(eyes), brows: pick(brows), mouth: pick(mouths) }, crewFace.base)
      index++
      for (const pixels of [20, 60, 120]) {
        camera.orthoTop = camera.orthoBottom + 600 * 0.55 / pixels
        scene.updateTransformMatrix(true)
        for (const expression of Object.keys(expressionNames)) {
          features.animate(pose(expression))
          mesh.onBeforeRenderObservable.notifyObservers(mesh)
          const { minimum, maximum } = extent()
          for (const axis of ['x', 'y', 'z']) {
            assert.ok(minimum[axis] >= bounds.minimum[axis] && maximum[axis] <= bounds.maximum[axis], `${face} ${nose} ${expression} at ${pixels}px escaped on ${axis}`)
          }
        }
      }
    }
  }
})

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
