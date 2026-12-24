import assert from 'node:assert/strict'
import test from 'node:test'
import { crewFraming } from '../src/workbench/crew-framing.ts'
import { atPosePreset, compositionFit } from '../src/workbench/composition-fit.ts'
import { crewStudyStage } from '../src/assets/recipes/workbench-crew-study.ts'
import { publicBuildings } from '../src/worlds/starter/layout/places.ts'

test('the full-height crew shot clearing the Seabrook frontage also frames a jump', () => {
  const hall = publicBuildings.find(({ frontage }) => frontage === 'hall')
  const offset = { ...crewStudyStage.seabrook, y: 1.3 }
  for (const state of ['walk', 'sprint', 'raise', 'jump', 'carry', 'throw']) {
    const { angle, cameraRadius, cameraBeta, cameraFocus, composition } = crewFraming({ state }, { offset })
    const [x, y, z] = cameraFocus
    assert.equal(x, offset.x)
    const span = 2 * cameraRadius * Math.tan(composition.fov / 2)
    if (state !== 'jump') assert.ok(1.76 / span > 0.63 && 1.76 / span < 0.72)
    assert.ok(y - span / 2 < offset.y)
    assert.ok(y + span / 2 > offset.y + (state === 'jump' ? 3.5 : 2.12))
    assert.ok(z + cameraRadius * Math.sin(cameraBeta) * Math.sin(angle) < hall.z - hall.d / 2)
    assert.deepEqual(crewFraming({ state }).cameraFocus.map((value, i) => value + [offset.x, offset.y, offset.z][i]), cameraFocus)
  }
  assert.ok(crewFraming({ state: 'carry' }).angle < crewFraming({ state: 'walk' }).angle)
  assert.equal(crewFraming({ state: 'paddle' }), undefined)
})

test('only an untouched pose preset follows the next animation automatically', () => {
  const entry = { framing: crewFraming, ...crewFraming({ state: 'sprint' }) }
  const camera = { alpha: entry.angle, beta: entry.cameraBeta, radius: entry.cameraRadius, fov: entry.composition.fov, target: { asArray: () => entry.cameraFocus } }
  assert.ok(atPosePreset(entry, camera, 1))
  assert.ok(atPosePreset(entry, { ...camera, radius: camera.radius * 1.5 }, 1.5))
  for (const edit of [{ alpha: 0 }, { beta: 1 }, { radius: 4 }, { fov: 0.5 }, { target: { asArray: () => [0, 0, 0] } }]) {
    assert.equal(atPosePreset(entry, { ...camera, ...edit }, 1), false)
  }
  assert.equal(atPosePreset({ ...entry, framing: undefined }, camera, 1), false)
})

test('fixed wardrobe captions have room around the crew on a phone', () => {
  const values = { state: 'sprint' }
  const entry = crewFraming(values)
  let width = 781, height = 442
  const engine = {
    getAspectRatio: () => width / height,
    getRenderWidth: () => width,
    getRenderHeight: () => height,
    onResizeObservable: { add() {} },
  }
  const camera = { onDisposeObservable: { add() {} } }
  const lens = compositionFit(entry, values, camera, engine)
  assert.equal(lens.factor(), 1)
  width = 390
  height = 291
  assert.ok(lens.factor() > 1.1 && lens.factor() < 1.2)
})
