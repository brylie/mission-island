import assert from 'node:assert/strict'
import { test } from 'node:test'
import { appearanceParts, defaultAppearance, everydayPortrait, readAppearance, uniforms } from '../src/crew-appearance.ts'
import { faceDepth, sculptFace, softenNose } from '../src/assets/face-surface.ts'
import { faceMarks } from '../src/assets/face-details.ts'
import { starterResident } from '../src/worlds/starter/residents.ts'
import { crewFace, faceDetails } from '../src/assets/geometry/crew-face.ts'

test('the waterline tracks a real nose tip and the fitting surface follows the skin', () => {
  const { sides, frontQuarter } = crewFace.skull
  for (const nose of Object.keys(appearanceParts.nose.choices)) {
    const look = { ...defaultAppearance, nose }
    const { anchor, positions, colors } = sculptFace(look)
    assert.equal(colors.length, positions.length / 3 * 4)
    assert.ok(colors.every((value) => value > 0 && value <= 1))
    let furthest = 0
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = positions.slice(i, i + 3)
      if ((i / 3) % sides <= frontQuarter * 2) assert.equal(z, faceDepth(x, y, look))
      furthest = Math.max(furthest, z)
    }
    const [x, y, z] = anchor
    assert.ok(y > 0.17 && y < 0.21)
    assert.equal(z, furthest)
    assert.equal(z, faceDepth(x, y, look))
  }
})

test('brows, cheeks and lips cross smooth sections with distinct jaw shapes', () => {
  const jawDepths = new Set()
  for (const face of Object.keys(appearanceParts.face.choices)) {
    const look = { ...defaultAppearance, face }
    jawDepths.add(faceDepth(0.16, 0.095, look))
    for (const x of [0, 0.035, 0.105, 0.15]) {
      for (let y = 0.1; y < 0.35; y += 0.001) {
        const z = faceDepth(x, y, look)
        assert.equal(z, faceDepth(-x, y, look))
        assert.ok(Math.abs(z - faceDepth(x, y + 0.001, look)) < 0.003)
      }
    }
    assert.ok(Number.isFinite(faceDepth(0.4, 0.27, look)))
  }
  assert.equal(jawDepths.size, Object.keys(appearanceParts.face.choices).length)
})

test('saved face choices round-trip while transient expressions stay out of the wardrobe', () => {
  const old = { ...defaultAppearance, nose: 'high', mouth: 'quiet', eyes: 'narrow' }
  assert.deepEqual(readAppearance({ ...old, brows: 'constructor' }), old)
  const look = { ...defaultAppearance, face: 'angular', ears: 'swept', nose: 'straight', mouth: 'bow', eyes: 'lifted', brows: 'full' }
  assert.deepEqual(readAppearance({ ...look, expression: 'blink' }), look)
})

test('under-tip light softens the downward normal without changing the back of the skull', () => {
  const values = softenNose([0, -0.8, 0.6, 0, 0, -1], [0, 0.174, 0.275, 0, 0.174, -0.182], defaultAppearance)
  assert.ok(values[1] > -0.3 && values[1] < 0)
  assert.ok(Math.abs(Math.hypot(...values.slice(0, 3)) - 1) < 1e-6)
  assert.deepEqual([...values.slice(3)], [0, 0, -1])
})

test('the starting pair keeps its identity across work outfits without carrying over the default bare head', () => {
  const portraits = [0, 1].map((base) => everydayPortrait(defaultAppearance, base))
  for (const part of ['face', 'eyes', 'nose', 'brows', 'hair', 'iris']) assert.notEqual(portraits[0][part], portraits[1][part])
  for (const [base, portrait] of portraits.entries()) {
    const { hat, ...identity } = portrait
    assert.equal(hat, 'none')
    for (const uniform of Object.keys(uniforms)) {
      assert.deepEqual(everydayPortrait({ ...defaultAppearance, uniform }, base), { ...identity, uniform })
    }
  }
  assert.deepEqual(defaultAppearance, { uniform: 'default', skin: 'default' })
})

test('personal choices and resident looks take priority over player defaults', () => {
  const look = { uniform: 'rescue', skin: 'deep', hair: 'waves', hairColor: 'silver', iris: 'amber', face: 'angular', eyes: 'soft', brows: 'full', nose: 'broad', mouth: 'wide', hat: 'none' }
  for (const base of [0, 1]) assert.deepEqual(everydayPortrait(look, base), look)
  const resident = { ...defaultAppearance, eyes: 'narrow', hat: 'amber' }
  assert.deepEqual(everydayPortrait(resident, 2), resident)
})

test('players and residents share the same fitted cheek and bridge details', () => {
  assert.equal(faceMarks(defaultAppearance), undefined)
  assert.equal(faceMarks({ ...defaultAppearance, details: 'none' }), undefined)
  const kit = starterResident('kit').appearance.look
  const mara = starterResident('mara').appearance.look
  assert.equal(kit.details, 'freckles')
  assert.equal(mara.details, 'dusting')
  assert.ok(faceMarks(mara).indices.length > faceMarks(kit).indices.length)
  for (const look of [kit, mara, { ...defaultAppearance, details: 'beauty' }]) {
    const { positions, indices, colors } = faceMarks(look)
    assert.ok(indices.length && indices.every((index) => index >= 0 && index < positions.length / 3))
    assert.equal(colors.length, positions.length / 3 * 4)
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = positions.slice(i, i + 3)
      const gap = z - faceDepth(x, y, look)
      assert.ok(gap > 0 && gap < 0.002)
    }
  }
})

test('freckle clusters vary in size, shape and pigment without drifting between fittings', () => {
  const { sides } = faceDetails
  const beauty = faceMarks({ ...defaultAppearance, details: 'beauty' })
  for (const details of ['freckles', 'dusting']) {
    const look = { ...defaultAppearance, details }
    const marks = faceMarks(look)
    assert.deepEqual(marks, faceMarks(look))
    const { positions, colors } = marks
    const widths = new Set(), tones = new Set()
    for (let i = 0; i < positions.length / 3; i += sides + 1) {
      const rim = positions.slice((i + 1) * 3, (i + sides + 1) * 3)
      const radii = Array.from({ length: sides }, (_, j) =>
        Math.hypot(rim[j * 3] - positions[i * 3], rim[j * 3 + 1] - positions[i * 3 + 1]))
      assert.ok(Math.max(...radii) > Math.min(...radii) * 1.05)
      widths.add(Math.round(Math.max(...radii) * 1000))
      tones.add(colors[i * 4])
      assert.ok(colors[i * 4] > beauty.colors[0])
      assert.ok(colors[i * 4] < colors[(i + 1) * 4])
    }
    assert.ok(widths.size >= 3 && tones.size >= 5)
  }
})
