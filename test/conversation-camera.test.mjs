import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { conversationFit, conversationFrame } from '../src/conversation-camera.ts'

test('conversation faces leave the right side free on either shoulder', () => {
  for (const aspect of [1.28, 1.69, 2.2]) {
    const fov = 0.94
    for (const gap of [0.8, 1.35, 1.8]) {
      const { range, along, sideways, separation, spread } = conversationFit(gap, aspect, fov)
      assert.ok(range - gap * along > 0.7)
      const width = 2 * aspect * Math.tan(fov / 2)
      for (const side of [-1, 1]) {
        const angle = (Math.atan(spread) + side * Math.atan(separation)) / 2
        const resident = 0.5 - Math.tan(angle) / width
        const player = 0.5 + Math.tan(side * Math.atan2(gap * sideways, range - gap * along) - angle) / width
        assert.ok(Math.max(player, resident) < 0.51)
        assert.ok(Math.min(player, resident) > 0.15)
      }
    }
  }
})

test('only nearby standing conversations with room beside the card move in', () => {
  const anchor = new Vector3(0, 40, 0)
  const speaker = { position: new Vector3(0, 40, 1.35), isEnabled: () => true }
  function frame(width, height, seated = false) {
    const camera = {
      position: new Vector3(),
      fov: 0.94,
      getEngine: () => ({ getRenderingCanvas: () => ({ clientWidth: width, clientHeight: height }) }),
      setTarget() {},
    }
    conversationFrame(camera, speaker, anchor, width / height, seated)
    return camera.position
  }
  const eye = speaker.position.add(new Vector3(0, 1.6, 0))
  assert.ok(Vector3.Distance(frame(1320, 780), eye) < 3)
  assert.ok(Vector3.Distance(frame(846, 598), eye) < 3)
  assert.ok(Vector3.Distance(frame(390, 725), eye) > 4)
  assert.ok(Vector3.Distance(frame(1320, 450), eye) > 4)
  assert.equal(frame(1320, 780, true).length(), 0)
  speaker.position.z = 5
  assert.equal(frame(1320, 780).length(), 0)
})
