import assert from 'node:assert/strict'
import test from 'node:test'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { balance } from '../src/assets/geometry/crew-balance.ts'
import { cut, crewHipHeight, crewLegClothing } from '../src/assets/geometry/crew-clothing.ts'
import { bindLegMesh, rigCrewKnee } from '../src/assets/crew-knee.ts'

test('swapping leg garments while seated preserves the knee and rigid shoe fitting', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const hip = new TransformNode('Hip', scene)
  const garments = ['Trouser leg', 'Bare calf'].map((name) => {
    const mesh = new Mesh(name, scene)
    mesh.parent = hip
    mesh.setVerticesData(VertexBuffer.PositionKind, [0, -0.10, 0, 0, -0.305, 0, 0, -0.53, 0])
    return mesh
  })
  const [trousers, calf] = garments
  calf.setEnabled(false)
  const { bend: pose, skeleton } = rigCrewKnee(hip)
  assert.equal(trousers.skeleton, calf.skeleton)
  for (const mesh of garments) {
    const weights = mesh.getVerticesData(VertexBuffer.MatricesWeightsKind)
    const positions = mesh.getVerticesData(VertexBuffer.PositionKind)
    assert.ok(Math.abs(positions[4] + cut.knee) < 0.00001)
    assert.equal(weights[0], 1)
    assert.ok(Math.abs(weights[5] - 0.5) < 0.00001)
    assert.equal(weights[9], 1)
  }
  const sole = new Mesh('Outsole', scene)
  sole.setVerticesData(VertexBuffer.PositionKind, [0, -0.68, 0])
  bindLegMesh(sole, skeleton)
  assert.ok(Math.abs(sole.getVerticesData(VertexBuffer.PositionKind)[1] + crewHipHeight) < 0.00001)
  const shin = trousers.skeleton.bones[1]
  pose(1.05, 1)
  trousers.setEnabled(false)
  calf.setEnabled(true)
  assert.ok(Math.abs(shin.getRotation().x - 1.05) < 0.00001)
  const boot = new Mesh('Purchased boot', scene)
  const attachment = new TransformNode('Footwear fitting', scene)
  attachment.parent = hip
  boot.parent = attachment
  boot.setVerticesData(VertexBuffer.PositionKind, [0, -0.53, 0])
  bindLegMesh(boot, skeleton)
  assert.equal(boot.skeleton, calf.skeleton)
  assert.deepEqual([...boot.getVerticesData(VertexBuffer.MatricesWeightsKind)], [0, 1, 0, 0])
  // The supporting shin stays at the same angle while the foot rolls.
  // Both bought and base shoes keep the toe rigid.
  boot.setVerticesData(VertexBuffer.PositionKind, [0, -0.58, 0, 0, -0.67, 0.21])
  bindLegMesh(boot, skeleton)
  assert.deepEqual([...boot.getVerticesData(VertexBuffer.MatricesIndicesKind)], [1, 2, 0, 0, 1, 2, 0, 0])
  assert.deepEqual([...boot.getVerticesData(VertexBuffer.MatricesWeightsKind)], [0, 1, 0, 0, 0, 1, 0, 0])
  pose(1.05, 1, -0.87)
  assert.ok(Math.abs(skeleton.bones[2].getRotation().x + 0.87) < 0.00001)
  pose(1.05, 1, 0.16)
  assert.ok(Math.abs(skeleton.bones[2].getRotation().x - 0.16) < 0.00001)
  attachment.dispose()
  assert.ok(scene.skeletons.includes(skeleton))
  pose(0, 0.5)
  assert.ok(Math.abs(shin.getRotation().x - 0.525) < 0.00001)
  pose(0, 1)
  assert.ok(Math.abs(shin.getRotation().x) < 0.00001)
  hip.dispose()
  assert.equal(scene.skeletons.length, 0)
})

test('the inside of a seated knee compresses without folding the calf through itself', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const hip = new TransformNode('Hip', scene)
  const calf = new Mesh('Back of calf', scene)
  calf.parent = hip
  const rows = crewLegClothing.swimCalf.filter(([y]) => y > -0.5)
  calf.setVerticesData(VertexBuffer.PositionKind, rows.flatMap(([y, x, z, , d]) => [x, y, z - d]))
  rigCrewKnee(hip)
  const points = calf.getVerticesData(VertexBuffer.PositionKind)
  const weights = calf.getVerticesData(VertexBuffer.MatricesWeightsKind)
  // Project each blended point along the axis halfway between shin and
  // thigh. The rows must retain their order as the knee bends.
  const half = balance.bench.bend / 2
  let previous = -Infinity
  for (let i = 0; i < rows.length; i++) {
    const y = points[i * 3 + 1] + cut.knee
    const z = points[i * 3 + 2], flex = weights[i * 4 + 1]
    const along = y * Math.cos(half) + (1 - 2 * flex) * z * Math.sin(half)
    assert.ok(along > previous)
    previous = along
  }
})
