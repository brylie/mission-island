import assert from 'node:assert/strict'
import test from 'node:test'
import '@babylonjs/core/Materials/standardMaterial.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Ray } from '@babylonjs/core/Culling/ray.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { Scene } from '@babylonjs/core/scene.js'
import { createFireWatch } from '../src/assets/fire-watch.ts'
import { fireWatchGeometry } from '../src/assets/geometry/fire-watch.ts'
import { fireWatch } from '../src/fire-watch.ts'

test('the batched lookout has boards on every landing and handrails alongside every flight', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const { colors, rail, stringer, flights, landings, treadRise } = fireWatchGeometry
  const boards = [], rails = []
  createFireWatch({
    scene,
    box(x, y, z, width, height, depth, color, root) {
      const mesh = CreateBox('board', { width, height, depth }, scene)
      mesh.parent = root
      mesh.position.set(x, y, z)
      if (color === colors.tread) boards.push(mesh)
      if (color === colors.rail) rails.push(mesh)
      return mesh
    },
    cylinder: () => ({ rotation: {} }),
    paint: () => ({ emissiveColor: { setAll() {} } }),
    surface() {},
    batchModel() {},
  }, 0)
  const floor = Mesh.MergeMeshes(boards, true, true)
  const guards = Mesh.MergeMeshes(rails, true, true)
  function hits(mesh, x, y, z) {
    const ray = new Ray(new Vector3(fireWatch.x + x, y + 0.1, fireWatch.z + z), Vector3.Down(), 0.2)
    return ray.intersectsMesh(mesh).pickedPoint !== null
  }
  for (const { area: [left, right, start, end], top } of landings) {
    assert.ok(hits(floor, (left + right) / 2, top, (start + end) / 2), 'landing at ' + top)
  }
  for (const { area: [left, right, start, end], rise: [from, to] } of flights) {
    // Look horizontally through the former gap between the two middle treads.
    const direction = Math.sign(to - from)
    const middle = fireWatch.z + (start + end) / 2
    const eye = new Vector3(fireWatch.x + (left + right) / 2, (from + to) / 2, middle - direction * treadRise)
    const across = new Ray(eye, new Vector3(0, 0, direction), treadRise * 2)
    assert.ok(across.intersectsMesh(floor).pickedPoint, 'closed riser between ' + [from, to])
    for (const fraction of [0.15, 0.5, 0.85]) {
      const z = start + (end - start) * fraction
      const y = from + (to - from) * fraction + rail.height
      for (const x of [left + stringer.width / 2, right - stringer.width / 2]) assert.ok(hits(guards, x, y, z), 'rail at ' + [x, y, z])
    }
  }
})
