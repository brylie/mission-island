import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Scene } from '@babylonjs/core/scene.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { groundLayer as g } from '../src/assets/geometry/ground-layer.ts'
import { grassRadius, grassSpray } from '../src/assets/grass-spray.ts'

test('Automatic replaces grass in place even when a second switch interrupts a strip', async (t) => {
  const { module: { groundLayer } } = await runnerImport('./src/assets/ground-layer.ts')
  const engine = new NullEngine()
  const scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const paint = groundLayer({
    scene,
    shadows: { getLight: () => ({ shadowEnabled: false }) },
    surface(name, positions, indices, material) {
      const mesh = new Mesh(name, scene)
      mesh.setVerticesData('position', positions)
      mesh.setIndices(indices)
      mesh.material = material
      return mesh
    },
  })
  // Freeze time to fill by upload count, then force a yield after every strip.
  let now = 0, step = 0
  t.mock.method(globalThis.performance, 'now', () => now += step)
  const frame = { camera: { x: -25, z: 23, y: 5 }, time: 0, threats: [], weather: { hour: 10, rain: 0 } }
  const tiles = () => scene.meshes.filter((m) => m.name === 'Moss and bent grass')
  function settle(quality) {
    const low = quality === 'low'
    const limit = (2 * grassRadius(low ? g.low : g.range) + 1) ** 2
    for (let i = 0; i < limit; i += g.perFrame) paint(frame, 1, quality)
    const settled = tiles()
    assert.ok(settled.length > g.perFrame && settled.length <= limit)
    const vertices = grassSpray(low).pos.length / 3
    assert.ok(settled.every((m) => m.getTotalVertices() === vertices))
    return settled
  }
  const high = settle('full')
  step = g.frameMs + 1
  paint(frame, 1, 'low')
  const kept = tiles()
  assert.ok(kept.length <= 25 && kept.some((m) => m.isEnabled()))
  assert.ok(kept.every((m) => high.includes(m)))
  paint(frame, 1, 'full')
  assert.equal(tiles().length, kept.length)
  assert.ok(kept.every((m) => !m.isDisposed()))
  step = 0
  const low = settle('low')
  paint(frame, 1, 'full')
  assert.ok(low.filter((m) => m.isDisposed()).length <= g.perFrame)
  const back = settle('low')
  assert.equal(back.length, low.length)
  assert.ok(back.filter((m) => !low.includes(m)).length <= g.perFrame)
  step = g.frameMs + 1
  paint({ ...frame, floorSeed: g.seed + 1 }, 1, 'low')
  assert.equal(scene.meshes.length, 0)
})
