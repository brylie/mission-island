import assert from 'node:assert/strict'
import console from 'node:console'
import test from 'node:test'
import { runnerImport } from 'vite'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js'
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder.js'
import { Scene } from '@babylonjs/core/scene.js'
import '@babylonjs/core/Shaders/pbr.vertex.js'
import '@babylonjs/core/Shaders/pbr.fragment.js'

async function field(t, canvas = null) {
  const { module: { guardGround } } = await runnerImport('./src/ground-guard.ts')
  t.mock.method(console, 'warn', () => {})
  const engine = new NullEngine()
  engine.getDeltaTime = () => 50
  engine.getRenderingCanvas = () => canvas
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  new FreeCamera('eye', new Vector3(0, 5, -8), scene).setTarget(Vector3.Zero())
  guardGround(scene, 200, 200)
  const announced = new Promise((resolve) => {
    scene.onNewMeshAddedObservable.addOnce(() => resolve())
  })
  const turf = new PBRMaterial('turf', scene)
  const land = CreateGround('land', { width: 9, height: 9 }, scene)
  land.material = turf
  // Babylon announces a new mesh a moment later.
  await announced
  const frames = (count) => {
    for (let i = 0; i < count; i++) scene.render()
  }
  return { scene, engine, land, turf, frames }
}

test('land whose shader never becomes ready is drawn plain, then gets its own finish back', async (t) => {
  const { scene, land, turf, frames } = await field(t)
  let blocked = true
  const ready = turf.isReadyForSubMesh.bind(turf)
  turf.isReadyForSubMesh = (...args) => !blocked && ready(...args)
  frames(3)
  assert.equal(land.material.name, 'turf', 'a short wait changes nothing')
  frames(4)
  assert.equal(land.material.name, 'turf · plain')
  assert.equal(console.warn.mock.callCount(), 1, 'reported once')
  blocked = false
  frames(1)
  await scene.whenReadyAsync()
  frames(2)
  assert.equal(land.material.name, 'turf')
})

test('one stretch of land that stays broken does not hold back the rest', async (t) => {
  const { scene, land, turf, frames } = await field(t)
  const far = CreateGround('far land', { width: 9, height: 9 }, scene)
  far.material = turf
  await new Promise((resolve) => {
    scene.onNewMeshAddedObservable.addOnce(() => resolve())
  })
  const broken = new Set([land, far])
  const ready = turf.isReadyForSubMesh.bind(turf)
  turf.isReadyForSubMesh = (mesh, ...rest) => !broken.has(mesh) && ready(mesh, ...rest)
  frames(7)
  assert.deepEqual([land, far].map(({ material }) => material.name), ['turf · plain', 'turf · plain'])
  broken.delete(far)
  frames(1)
  await scene.whenReadyAsync()
  frames(2)
  assert.deepEqual([land, far].map(({ material }) => material.name), ['turf · plain', 'turf'])
})

test('land that draws normally is left alone', async (t) => {
  const { scene, land, frames } = await field(t)
  await scene.whenReadyAsync()
  frames(30)
  assert.equal(land.material.name, 'turf')
  assert.equal(console.warn.mock.callCount(), 0)
})

function fakeCanvas() {
  const marks = new Set()
  return { marks, style: {}, toggleAttribute: (name, on) => on ? marks.add(name) : marks.delete(name) }
}

test('the view stays covered until the land has been drawn', async (t) => {
  const canvas = fakeCanvas()
  const { scene, turf, frames } = await field(t, canvas)
  let blocked = true
  const ready = turf.isReadyForSubMesh.bind(turf)
  turf.isReadyForSubMesh = (...args) => !blocked && ready(...args)
  assert.ok(canvas.marks.has('data-land-waiting'), 'covered before the first frame')
  frames(3)
  assert.equal(canvas.style.opacity, '0', 'covered while the sea would show')
  blocked = false
  await scene.whenReadyAsync()
  frames(4)
  assert.equal(canvas.marks.size, 0)
  assert.equal(canvas.style.opacity, '')
})

test('land that never compiles still opens the view, on plain ground', async (t) => {
  const canvas = fakeCanvas()
  const { land, turf, frames } = await field(t, canvas)
  turf.isReadyForSubMesh = () => false
  frames(12)
  assert.equal(land.material.name, 'turf · plain')
  assert.equal(canvas.marks.size, 0)
})

test('a slow computer reaches the plain ground in seconds, not in a set number of frames', async (t) => {
  const { engine, land, turf, frames } = await field(t)
  engine.getDeltaTime = () => 500
  turf.isReadyForSubMesh = () => false
  frames(2)
  assert.equal(land.material.name, 'turf · plain')
})
