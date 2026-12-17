import assert from 'node:assert/strict'
import test from 'node:test'
import { URL } from 'node:url'
import { portraitStage } from '../src/assets/recipes/workbench-crew-study.ts'
import { studioCamera } from '../src/assets/recipes/workbench-stage.ts'
import { atPosePreset, composedView, compositionFit } from '../src/workbench/composition-fit.ts'
import { crewFraming } from '../src/workbench/crew-framing.ts'
import { readSubjectLink, subjectLink } from '../src/workbench/subject-link.ts'

function viewport(entry) {
  let resize, width = 1400
  const engine = {
    getAspectRatio: () => width / 400,
    getRenderWidth: () => width,
    getRenderHeight: () => 400,
    onResizeObservable: { add(callback) { resize = callback } },
    resize() { resize() },
  }
  const camera = { upperRadiusLimit: 20, radius: 4, onDisposeObservable: { add() {} } }
  const lens = compositionFit(entry, {}, camera, engine)
  return {
    camera,
    lens,
    layout(next, saved) {
      width = next
      if (!saved) return resize()
      const subject = entry.framing ? { framing: entry.framing } : entry
      composedView(subject, saved).afterLayout(engine, { setCamera: lens.restoreRadius })
    },
  }
}

function shared(camera, id = 'portraits', field = false) {
  const shot = { version: 1, name: 'Pose', camera, time: 0, options: {}, grid: true, wireframe: false }
  const url = new URL(subjectLink('https://example.org/', id, field, shot, 'daylight'))
  return readSubjectLink(url.hash).shot.camera
}

test('portrait links and session cameras preserve relative zoom across repeated layout changes', () => {
  const { camera, lens, layout } = viewport({ composition: { aspect: () => portraitStage.lineup } })
  const zoomed = portraitStage.radius * 1.4
  const state = { alpha: 0.6, beta: 1.23, fov: 0.19, target: [0.2, 1.6, -0.3], radius: zoomed, viewportFit: lens.factor() }
  const saved = shared(state)
  assert.deepEqual(saved, state)
  layout(1400, saved)
  assert.equal(camera.radius, zoomed)
  layout(260, saved)
  assert.equal(camera.radius, zoomed * lens.factor())
  assert.ok(camera.upperRadiusLimit >= camera.radius)
  const narrow = { ...saved, radius: camera.radius, viewportFit: lens.factor() }
  layout(260, shared(narrow))
  assert.equal(camera.radius, narrow.radius)
  layout(1400, JSON.parse(JSON.stringify(narrow)))
  for (let i = 0; i < 10; i++) {
    layout(260)
    layout(1400)
    assert.ok(Math.abs(camera.radius - zoomed) < 1e-10)
  }
  for (const viewportFit of [undefined, 0, -1, '2', 1e30]) {
    layout(260, shared({ ...saved, viewportFit }))
    assert.equal(camera.radius, zoomed)
  }
})

test('portrait links restore relative zoom up to and including the maximum viewport fit', () => {
  const entry = { composition: { aspect: () => portraitStage.lineup } }
  const maximum = portraitStage.lineup / studioCamera.fit.minAspect
  const source = viewport(entry)
  const zoomed = portraitStage.radius * 0.8
  source.camera.radius = zoomed
  source.layout(100)
  const saved = shared({ alpha: 0.6, beta: 1.23, target: [0, 1.6, 0], radius: source.camera.radius, viewportFit: source.lens.factor() })
  assert.equal(saved.viewportFit, maximum)
  const above = maximum * (1 + Number.EPSILON)
  const invalid = shared({ ...saved, viewportFit: above })
  assert.ok(above > maximum)
  assert.equal(invalid.viewportFit, above)

  const { camera, layout } = viewport(entry)
  layout(1400, saved)
  assert.ok(Math.abs(camera.radius - zoomed) < 1e-10)
  layout(1400, invalid)
  assert.equal(camera.radius, saved.radius)
})

test('crew framing keeps the jump preset on island and in studio after a narrow reopen', () => {
  for (const field of [undefined, { offset: { x: 25, y: 1, z: 15 } }]) {
    const entry = { framing: crewFraming, ...crewFraming({ state: 'jump' }, field) }
    const { camera, lens, layout } = viewport(entry)
    const saved = shared({ alpha: entry.angle, beta: entry.cameraBeta, target: entry.cameraFocus, fov: lens.fov, radius: entry.cameraRadius, viewportFit: lens.factor() }, 'crew', Boolean(field))
    layout(390, saved)
    assert.ok(lens.factor() > 1)
    assert.ok(atPosePreset(entry, { ...saved, radius: camera.radius, target: { asArray: () => saved.target } }, lens.factor()))
  }
})
