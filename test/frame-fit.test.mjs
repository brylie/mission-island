import assert from 'node:assert/strict'
import test from 'node:test'
import { faceDepth } from '../src/assets/face-surface.ts'
import { frameFit } from '../src/assets/frame-fit.ts'
import { crewFace } from '../src/assets/geometry/crew-face.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { fittings } from '../src/frames.ts'

test('the thickest rims clear the nose and cheeks at every bridge height', () => {
  for (const nose of Object.keys(crewFace.noses)) {
    for (const bridge of Object.keys(salon.bridge)) {
      for (const span of Object.keys(salon.span)) {
        for (const glasses of Object.keys(fittings.glasses.choices)) {
          if (glasses === 'none') continue
          const look = { nose, bridge, span, glasses, gauge: 'chunky', face: 'round' }
          const { rim, z, radius, seat, y } = frameFit(look)
          for (const { px, py, offset } of rim) assert.ok(z - offset - radius > faceDepth(px, py, look), JSON.stringify(look))
          assert.equal(seat, faceDepth(0, y + salon.arch, look) + radius)
        }
      }
    }
  }
})
