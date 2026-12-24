import assert from 'node:assert/strict'
import test from 'node:test'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js'
import { Scene } from '@babylonjs/core/scene.js'
import { createFarmOrderSign } from '../src/assets/farm.ts'
import { fingerpost, forks } from '../src/assets/geometry/wayfinding.ts'
import { vergePosts } from '../src/assets/wayfinding.ts'

test('road and farm lettering occupies the solid board itself and reads upright from both sides', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const labels = []
  const brush = {
    fillRect() {},
    strokeRect() {},
    translate() {},
    fillText(text, x, y) { labels.push({ text, x, y }) },
  }
  engine.createCanvas = () => ({ getContext: () => brush })
  const boards = []
  const factory = {
    scene,
    batchModel() {},
    surface() { assert.fail('an overlay would compete for depth with the board') },
    box(x, y, z, width, height, depth, material) {
      if (typeof material === 'string') return
      const mesh = CreateBox('board', { width, height, depth }, scene)
      mesh.material = material
      boards.push(mesh)
      return mesh
    },
  }
  vergePosts(factory)
  createFarmOrderSign(factory, { x: 37.9, z: 7.65, heading: 0.32 }, 'PRODUCE ORDERS')
  assert.equal(boards.length, forks.length + 1)
  assert.equal(labels.length, forks.length * 2 + 1)
  boards.forEach((board, row) => {
    const site = forks[row]
    assert.ok(!board.material.needAlphaBlending())
    assert.equal(board.material.emissiveTexture, board.material.diffuseTexture, 'the letters stay readable at dusk')
    const points = board.getVerticesData('position')
    const normals = board.getVerticesData('normal')
    const uv = board.getVerticesData('uv')
    for (let i = 0; i < board.getTotalVertices(); i++) {
      const side = normals[3 * i + 2]
      const u = uv[2 * i], v = uv[2 * i + 1]
      if (!side) {
        assert.deepEqual([u, v], [0, 0])
        continue
      }
      const right = side < 0 ? points[3 * i] > 0 : points[3 * i] < 0
      const top = points[3 * i + 1] > 0
      const column = site && side > 0 ? 1 : 0
      if (site) {
        const { width, height } = fingerpost.print
        const label = labels.find(({ x, y }) => Math.floor(x / width) === column && Math.floor(y / height) === row)
        assert.equal(label.text, side < 0 ? site.out : site.back)
      }
      assert.equal(u, (column + Number(right)) / (site ? 2 : 1))
      assert.ok(Math.abs(v - (site ? 1 - (row + Number(!top)) / forks.length : Number(top))) < 1e-6)
    }
  })
})
