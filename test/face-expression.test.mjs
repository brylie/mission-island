import assert from 'node:assert/strict'
import test from 'node:test'
import { expression, facePose } from '../src/assets/crew-expression.ts'
import { eyebrow, eyelid, foldSection, foldWeight, lipSection, surface } from '../src/assets/face-contours.ts'
import { faceDepth } from '../src/assets/face-surface.ts'
import { crewFace, expressions } from '../src/assets/geometry/crew-face.ts'
import { brows, eyes, fitting, fold, mouths } from '../src/assets/geometry/face-features.ts'

function pose(expression, time = 0, overrides = {}) {
  const beat = { time, expression, seed: 0, talking: false, lids: 1, brow: 1, interest: 0, strain: 0, sunGlare: 0, ...overrides }
  return facePose(beat, 0, 0, Number(beat.talking))
}

test('the eyes and inner brows convey attention with the mouth held still', () => {
  const rest = pose('rest'), focus = pose('focus'), curious = pose('curious')
  for (const expression of [focus, curious, pose('surprise'), pose('squint')]) {
    assert.equal(expression.smile, rest.smile)
    assert.equal(expression.jaw, rest.jaw)
  }
  assert.ok(curious.leftLift < curious.rightLift && curious.gazeX > 0 && curious.right > curious.left)
  assert.ok(pose('surprise').right > rest.right)
  for (const brow of Object.values(brows)) {
    const inner = (pose) => eyebrow(brow, -1, 1, pose)
    assert.ok(inner(focus).x < inner(rest).x && inner(focus).y < inner(rest).y)
    assert.ok(inner(pose('concern')).y > inner(rest).y)
    assert.ok(inner(pose('auto', 0, { strain: 1 })).x < inner(rest).x)
  }
})

test('blinks close at the lash without shrinking the iris and glare raises the lower lid', () => {
  const rest = pose('rest'), blink = pose('blink'), wink = pose('wink')
  assert.equal(wink.left, 0)
  assert.ok(wink.right > 0)
  for (const eye of Object.values(eyes)) {
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      const open = eyelid(eye, u, 1, rest), closed = eyelid(eye, u, 1, blink)
      assert.equal(closed.top, closed.bottom)
      assert.equal(closed.irisY, open.irisY)
    }
    const [shade, light, sun] = [0, 0.5, 1].map((sunGlare) => eyelid(eye, 0, 1, pose('auto', 0, { sunGlare })))
    assert.ok(shade.top > light.top && light.top > sun.top)
    assert.ok(shade.bottom < light.bottom && light.bottom < sun.bottom)
  }
})

test('a scrubbed syllable opens the same seam and keeps both corners joined', () => {
  const open = pose('talk'), closed = pose('talk', Math.PI / expressions.voice.beat)
  for (const mouth of Object.values(mouths)) {
    assert.deepEqual(lipSection(mouth, 0, closed), lipSection(mouth, 0, pose('rest')))
    assert.ok(lipSection(mouth, 0, open).bottom < lipSection(mouth, 0, closed).bottom)
    for (const u of [-1, 1]) {
      const corner = lipSection(mouth, u, open)
      assert.equal(corner.top, corner.bottom)
      assert.equal(corner.lower, corner.upper)
    }
  }
})

test('the fitted depth grid tracks all cheek and bridge shapes through extreme expressions', () => {
  const points = []
  for (const expression of ['surprise', 'focus', 'talk', 'blink', 'smile', 'scrunch', 'squint', 'wink']) {
    const state = pose(expression, 0, { lids: 1.09 })
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      for (const shape of Object.values(brows)) {
        const { x, y, thickness } = eyebrow(shape, u, 1, state)
        points.push([x, y + thickness], [x, y - thickness])
      }
      for (const shape of Object.values(mouths)) {
        const { x, upper, top, bottom, lower } = lipSection(shape, u, state)
        assert.ok(upper >= top && top >= bottom && bottom >= lower)
        points.push([x, upper], [x, lower])
      }
      for (const shape of Object.values(eyes)) {
        const { x, top, bottom, lash } = eyelid(shape, u, 1, state)
        points.push([x, top + lash], [x, bottom])
        for (const stroke of fold.strokes) {
          if (stroke.area === 'nose') continue
          const line = foldSection(stroke, u, foldWeight(stroke, state), shape, crewFace.noses.round)
          points.push([line.x - line.dx, line.y - line.dy], [line.x + line.dx, line.y + line.dy])
        }
      }
    }
  }
  for (const face of Object.keys(crewFace.faces)) {
    for (const nose of Object.keys(crewFace.noses)) {
      const depth = surface({ face, nose })
      const noseFold = fold.strokes.find((stroke) => stroke.area === 'nose')
      const curve = [-1, -0.5, 0, 0.5, 1].map((u) => {
        const { x, y } = foldSection(noseFold, u, 1, eyes.round, crewFace.noses[nose])
        return [x, y]
      })
      for (const [x, y] of [...points, ...curve]) {
        const delta = Math.abs(depth(x, y) - faceDepth(x, y, { face, nose }))
        assert.ok(delta < fitting.clearance, `${face} ${nose} at ${x},${y} missed by ${delta}`)
      }
    }
  }
})

test('automatic gaze leads a gentle turn and fixed poses retain the authored rotation', () => {
  let rotation, gaze
  const head = {
    blush() {},
    pivot: { position: {}, rotation: { set(...angles) {
      rotation = angles
    } } },
    features: { animate(pose) {
      gaze = pose.gazeX
    } },
  }
  const rig = expression(head, { position: {} }, 0)
  rig.blink(0.2)
  assert.ok(gaze > 0)
  assert.equal(Math.abs(rotation[1]), 0)
  rig.blink(1.7)
  assert.ok(rotation[1] > 0 && rotation[1] < 0.12)
  rig.beat.interest = 1
  rig.blink(1.5)
  assert.ok(Math.abs(rotation[2]) > 0.02)
  rig.look(0.2, 0.45, 0.1, 1)
  for (const expression of ['rest', 'focus', 'curious', 'talk']) {
    rig.beat.expression = expression
    rig.blink(2)
    assert.deepEqual(rotation, [0.2, 0.45, 0.1])
  }
})

test('skin folds taper away and return to zero width at rest', () => {
  for (const stroke of fold.strokes) {
    const active = stroke.area === 'nose' ? 'scrunch' : stroke.area === 'bridge' ? 'focus' : 'smile'
    const strength = foldWeight(stroke, pose(active))
    assert.ok(strength > 0)
    for (const u of [-1, 0, 1]) {
      const { dx, dy } = foldSection(stroke, u, strength, eyes.round, crewFace.noses.round)
      assert.equal(Math.hypot(dx, dy) > 0, u === 0)
    }
    for (const expression of ['rest', 'blink', 'auto']) {
      const quiet = foldWeight(stroke, pose(expression))
      assert.equal(quiet, 0)
      const { dx, dy } = foldSection(stroke, 0, quiet, eyes.round, crewFace.noses.round)
      assert.equal(Math.hypot(dx, dy), 0)
    }
    if (stroke.area === 'cheek') {
      assert.equal(foldWeight(stroke, pose('wink')) > 0, stroke.side < 0)
      const half = foldWeight(stroke, pose('auto', 0, { sunGlare: 0.5 }))
      assert.ok(half > 0 && half < foldWeight(stroke, pose('squint')))
    }
  }
})
