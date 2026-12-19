import assert from 'node:assert/strict'
import test from 'node:test'
import { appearanceParts, defaultAppearance, everydayPortrait, fittedHat, uniforms } from '../src/crew-appearance.ts'
import { brushed, cloud } from '../src/assets/brushed.ts'
import { sculptFace } from '../src/assets/face-surface.ts'
import { crewCanvasCap } from '../src/assets/geometry/crew-face.ts'
import { locks } from '../src/assets/geometry/crew-hair.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { marketCrownProfiles } from '../src/assets/geometry/market-headwear.ts'
import { buoyWatchCap, gullSkipper, jellybellBonnet, jellybellDetails, moonpoolBucket } from '../src/assets/geometry/shop-headwear.ts'
import { tailoringGeometry } from '../src/assets/geometry/shop-tailoring.ts'

test('only the worn reed crown keeps the open fitting when switching uniforms', () => {
  const saved = Object.freeze({ ...defaultAppearance, hat: 'reed-crown', hair: 'puff' })
  for (const uniform of Object.keys(uniforms)) {
    const look = everydayPortrait({ ...saved, uniform }, 0)
    const expected = { blue: saved.hat, amber: saved.hat, farmer: 'rain-brim' }
    assert.equal(fittedHat(look), expected[uniform])
    assert.equal(fittedHat({ ...look, hat: 'none' }), 'none')
    assert.equal(fittedHat(saved), 'reed-crown')
  }
  assert.equal(fittedHat({ uniform: 'blue', shirt: 'lagoon' }), 'none')
  assert.equal(fittedHat({ ...saved, shirt: 'lagoon' }), 'reed-crown')
})

const factory = {
  shadows: { addShadowCaster() {} },
  surface(name, positions) { return { positions, setVerticesData() {} } },
}

// Compare a point against the interpolated superellipse of the band or crown.
function checkFit(positions, roll = 0) {
  const market = Object.values(marketCrownProfiles)
  const shop = [buoyWatchCap, gullSkipper, jellybellBonnet, moonpoolBucket].map((hat) => hat.profile)
  for (const rows of [crewCanvasCap.crown.contour, ...market, ...shop]) {
    const power = 2 / (rows === crewCanvasCap.crown.contour ? crewCanvasCap.crown.softness : tailoringGeometry.softness)
    for (let i = 0; i < positions.length; i += 3) {
      const y = positions[i + 1] * Math.cos(roll) + positions[i] * Math.sin(roll)
      if (y < rows[0][0]) continue
      const x = positions[i] * Math.cos(roll) - positions[i + 1] * Math.sin(roll)
      const upper = rows.findIndex(([height]) => height >= y)
      assert.ok(upper >= 0, 'crown covers the skull')
      const a = rows[Math.max(0, upper - 1)], b = rows[Math.max(1, upper)]
      const t = (y - a[0]) / (b[0] - a[0])
      const at = (k) => a[k] + t * (b[k] - a[k])
      assert.ok(Math.abs((x - at(1)) / at(3)) ** power + Math.abs((positions[i + 2] - at(2)) / at(4)) ** power < 1)
    }
  }
}

test('closed hats cover every skull and the tucked locks at both limits of sway', () => {
  for (const face of Object.keys(appearanceParts.face.choices)) checkFit(sculptFace({ face }).positions)
  const angle = locks.swing * (1 + locks.idle)
  for (const hair of ['waves', 'short', 'coils']) {
    const { positions } = brushed(factory, {}, '#50382f', hair, true)
    for (const roll of [-angle, 0, angle]) checkFit(positions, roll)
  }
  const { positions } = cloud(factory, {}, '#50382f')
  const lowest = jellybellBonnet.profile[0][0] - jellybellDetails.scallops.lift
  for (let i = 0; i < positions.length; i += 3) {
    assert.ok(salon.puffUnderHat + Math.hypot(...positions.slice(i, i + 3)) < lowest)
  }
})
