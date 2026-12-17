import assert from 'node:assert/strict'
import test from 'node:test'
import { appearanceParts, defaultAppearance, everydayPortrait } from '../src/crew-appearance.ts'
import { expressionNames } from '../src/assets/crew-expression.ts'
import { portraitFeatures, portraitLineup } from '../src/workbench/portrait-lineup.ts'
import { compositionFit } from '../src/workbench/composition-fit.ts'
import { portraitStage } from '../src/assets/recipes/workbench-crew-study.ts'

const look = { uniform: 'default', skin: 'deep', eyes: 'lifted', hairColor: 'copper', iris: 'amber', brows: 'full', glasses: 'square' }

test('a portrait comparison varies one feature, keeps the selected option centered and leaves the original alone', () => {
  const original = Object.freeze({ ...look })
  for (const feature of portraitFeatures) {
    for (const option of Object.keys(appearanceParts[feature].choices)) {
      const trio = portraitLineup(original, { compare: feature, expression: 'concern', view: 'quarter', [feature]: option })
      assert.equal(trio[1].appearance[feature], option)
      assert.equal(new Set(trio.map(({ appearance }) => appearance[feature])).size, 3)
      for (const frame of trio) {
        assert.equal(frame.view, 'quarter')
        assert.equal(frame.expression, 'concern')
        assert.deepEqual(frame.appearance, { ...look, [feature]: frame.appearance[feature] })
      }
    }
  }
})

test('angle and expression studies hold the same physical fitting across poses', () => {
  for (const expression of Object.keys(expressionNames)) {
    const options = { expression, skin: 'original', brows: 'original', mouth: 'bow' }
    const [single] = portraitLineup(look, { ...options, compare: 'single' })
    const angles = portraitLineup(look, { ...options, compare: 'angles' })
    const poses = portraitLineup(look, { ...options, compare: 'expression' })
    assert.deepEqual(angles.map((frame) => frame.view), ['front', 'quarter', 'profile'])
    assert.equal(new Set(poses.map((frame) => frame.expression)).size, 3)
    assert.deepEqual(poses[1], single)
    for (const frame of [...poses, ...angles]) assert.deepEqual(frame.appearance, { ...look, mouth: 'bow' })
  }
})

test('portrait framing preserves a relative zoom across resize and unregisters on disposal', () => {
  let resize, dispose, width = 4
  const camera = { radius: portraitStage.radius, onDisposeObservable: { add(callback) {
    dispose = callback
  } } }
  const engine = {
    getAspectRatio: () => width,
    onResizeObservable: {
      add(callback) { resize = callback },
      remove() { resize = undefined },
    },
  }
  const composition = { aspect: () => portraitStage.lineup, fov: portraitStage.fov }
  const lens = compositionFit({ composition }, {}, camera, engine)
  camera.radius *= 0.8
  const zoomed = camera.radius
  width = 0.6
  resize()
  assert.equal(camera.radius, zoomed * lens.factor())
  width = 4
  resize()
  assert.ok(Math.abs(camera.radius - zoomed) < 1e-8)
  dispose()
  assert.equal(resize, undefined)
})

test('both crew presets keep their own eye, brow and mouth choices at the center', () => {
  for (const id of [0, 1]) {
    const source = everydayPortrait(defaultAppearance, id)
    for (const compare of ['eyes', 'brows', 'mouth', 'face', 'iris', 'nose', 'ears']) {
      const trio = portraitLineup(source, { compare, expression: 'rest' })
      assert.equal(trio[1].appearance[compare], source[compare] ?? 'regular')
    }
  }
})
