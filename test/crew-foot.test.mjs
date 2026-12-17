import assert from 'node:assert/strict'
import test from 'node:test'
import { dressBareLegs, footSurface } from '../src/assets/crew-foot.ts'
import { soles } from '../src/assets/crew-stride.ts'
import { barefoot, patternHip, cut } from '../src/assets/geometry/crew-clothing.ts'

test('the heel, ball and toe follow the gait contacts through the ankle roll', () => {
  for (const fullLeg of [true, false]) {
    const { vertices } = footSurface(1, fullLeg)
    for (const pitch of [-0.5, -0.21, 0, 0.49, 0.87, 1.12]) {
      const along = Math.sin(pitch), up = Math.cos(pitch)
      const reach = ({ heel, toe, height }) => height * up + Math.max(-heel * along, toe * along)
      const expected = Math.max(reach(soles.bare), reach(soles.bare.rim))
      let lowest = -Infinity
      for (let i = 0; i < vertices.length; i += 3) {
        const height = cut.ankle - (patternHip + vertices[i + 1])
        lowest = Math.max(lowest, height * up + vertices[i + 2] * cut.calf * along)
      }
      assert.ok(Math.abs(lowest - expected) < 1e-6)
    }
  }
})

test('the barefoot surface is closed and the raised medial arch mirrors across the body', () => {
  const { vertices, indices } = footSurface(1, true)
  const left = footSurface(-1, true)
  for (const [i, v] of vertices.entries()) assert.equal(left.vertices[i], i % 3 === 0 ? -v : v)
  const edge = barefoot.sides / 4
  assert.ok(vertices[3 * edge * 3 + 1] > vertices[edge * 3 + 1])
  const open = new Set()
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j], b = indices[i + (j + 1) % 3]
      assert.notEqual(a, b)
      if (!open.delete(`${b}/${a}`)) open.add(`${a}/${b}`)
    }
  }
  assert.equal(open.size, 0)
})

test('water reveals the selected skin under shorts, a swimsuit or trousers and restores the dry fit', () => {
  const part = () => ({
    setEnabled(value) { this.visible = value },
  })
  const foot = part(), calf = part(), leg = part()
  const kit = { bareFeet: [foot], swimCalves: [calf], swimBareFeet: [leg] }
  const visible = () => [foot, calf, leg].filter((mesh) => mesh.visible)
  for (const calves of [true, false]) for (const bare of [false, true]) {
    const skin = { name: 'Sienna' }
    dressBareLegs(kit, skin, calves, bare, false)
    const ashore = calves ? [bare ? leg : calf] : bare ? [foot] : []
    dressBareLegs(kit, skin, calves, bare, true)
    assert.deepEqual(visible(), [calves ? leg : foot])
    assert.equal(visible()[0].material, skin)
    dressBareLegs(kit, skin, calves, bare, false)
    assert.deepEqual(visible(), ashore)
    for (const mesh of visible()) assert.equal(mesh.material, skin)
  }
})
