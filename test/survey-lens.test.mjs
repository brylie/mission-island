import assert from 'node:assert/strict'
import test from 'node:test'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Scene } from '@babylonjs/core/scene.js'
import { walks, platforms } from '../src/assets/geometry/curiosity.ts'
import { surveyLens } from '../src/survey-lens.ts'
import { groundHeight } from '../src/terrain.ts'

test('the requesting camera actually looks through both brass sights and releases with the next step', (t) => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => engine.dispose())
  const ordinary = new FreeCamera('Over shoulder', Vector3.Zero(), scene)
  const brass = surveyLens(scene)
  const { survey } = walks
  const { sight } = platforms
  const player = { ...survey, grounded: true }
  // The follow camera selects itself on every frame. Only the player who
  // got the host acknowledgement should replace it for this render.
  const frame = (time, at = player) => {
    scene.activeCamera = ordinary
    const lens = brass.view(time, at)
    assert.equal(scene.activeCamera, lens ?? ordinary)
    return lens
  }
  assert.equal(frame(0), undefined)
  brass.toggle(1)
  const eye = frame(2)
  assert.ok(eye && eye !== ordinary)
  const ahead = eye.getDirection(Vector3.Forward())
  for (const z of [sight.front, sight.back]) {
    const target = new Vector3(survey.x, groundHeight(survey) + sight.rise, survey.z + z)
    const gap = target.subtract(eye.position)
    assert.ok(Vector3.Dot(ahead, gap.normalize()) > 0.99999)
  }
  brass.toggle(3)
  assert.equal(frame(3), undefined)
  brass.toggle(4)
  assert.equal(frame(5, { ...player, x: player.x + 1 }), undefined)
  assert.equal(frame(6), undefined)
  brass.toggle(7)
  assert.equal(frame(11), undefined)
})
