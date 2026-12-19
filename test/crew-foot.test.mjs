import assert from 'node:assert/strict'
import test from 'node:test'
import { dressBareLegs, footSurface, shoeCut } from '../src/assets/crew-foot.ts'
import { soles } from '../src/assets/crew-stride.ts'
import { barefoot, patternHip, cut, crewLegClothing } from '../src/assets/geometry/crew-clothing.ts'
import { appearanceParts, defaultAppearance, fittedLegwear } from '../src/crew-appearance.ts'
import { shopBottoms, shopShoes } from '../src/wardrobe-stock.ts'
import { shoeCuts, trouserCuts } from '../src/assets/geometry/shop-legwear.ts'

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

test('the shod ankle reaches inside the lining and both trouser hems', () => {
  const { shodAnkle, swimCalf, trouserHem, boot } = crewLegClothing
  const [collar] = shoeCuts.lowCollar.collar
  for (const hem of [trouserHem[0][0], trouserCuts.hemHeight.long]) {
    assert.ok(collar < hem)
    assert.ok(shodAnkle.at(-1)[0] > hem)
    assert.ok(boot.at(-1)[0] > hem)
    assert.ok(shoeCuts.bootCollar.at(-1).highTopY > hem)
    assert.ok(shoeCuts.bootCollar.at(-1).bootY > hem)
  }
  assert.ok(shodAnkle[0][0] < collar - shoeCuts.closedOpening)
  assert.deepEqual(shodAnkle.slice(0, -1), swimCalf.slice(0, shodAnkle.length - 1))
})

test('water reveals the selected skin under shorts, a swimsuit or trousers and restores the dry fit', () => {
  const part = () => ({
    setEnabled(value) { this.visible = value },
  })
  const ankle = part(), foot = part(), calf = part(), leg = part()
  const kit = { ankles: [ankle], bareFeet: [foot], swimCalves: [calf], swimBareFeet: [leg] }
  const visible = () => [ankle, foot, calf, leg].filter((mesh) => mesh.visible)
  const cuts = ['bare', 'boot', ...Object.keys(shopShoes).map(shoeCut)]
  assert.deepEqual(Object.keys(shopShoes).filter((id) => shoeCut(id) === 'low'), ['crab-clogs', 'moth-shoes', 'ribbon-flats', 'penny-loafers', 'quay-sneakers'])
  for (const calves of [true, false]) for (const style of cuts) {
    const bare = style === 'bare' || style === 'open'
    const skin = { name: 'Sienna' }
    dressBareLegs(kit, skin, calves, style, false)
    const ashore = calves ? [bare ? leg : calf] : bare ? [foot] : style === 'low' ? [ankle] : []
    assert.deepEqual(visible(), ashore)
    dressBareLegs(kit, skin, calves, style, true)
    assert.deepEqual(visible(), [calves ? leg : foot])
    assert.equal(visible()[0].material, skin)
    dressBareLegs(kit, skin, calves, style, false)
    assert.deepEqual(visible(), ashore)
    for (const mesh of visible()) assert.equal(mesh.material, skin)
  }
})

test('work uniforms replace everyday shorts, footwear and dye without changing saved choices', () => {
  const farmer = fittedLegwear({ ...defaultAppearance, uniform: 'farmer' })
  assert.deepEqual(farmer, {
    bottom: 'crab-cargo',
    footwear: 'puddle-wellies',
    cuff: undefined,
    bare: false,
    trouserColor: shopBottoms['crab-cargo'].color,
    shoeColor: shopShoes['puddle-wellies'].color,
  })
  for (const uniform of ['farmer', 'courier', 'angler', 'rescue']) {
    const expected = fittedLegwear({ ...defaultAppearance, uniform })
    for (const trousers of Object.keys(appearanceParts.trousers.choices)) {
      for (const shoes of Object.keys(appearanceParts.shoes.choices)) {
        const saved = Object.freeze({ ...defaultAppearance, trousers, shoes })
        const everyday = fittedLegwear(saved)
        assert.deepEqual(fittedLegwear({ ...saved, uniform }), expected)
        assert.deepEqual(fittedLegwear(saved), everyday)
      }
    }
  }
})
