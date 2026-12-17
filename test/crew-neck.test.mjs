import assert from 'node:assert/strict'
import test from 'node:test'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Scene } from '@babylonjs/core/scene.js'
import { blendJaw, rigCrewNeck } from '../src/assets/crew-neck.ts'
import { crewExposedSkin, cut } from '../src/assets/geometry/crew-clothing.ts'
import { crewHeadFit } from '../src/assets/geometry/crew-face.ts'
import { salon } from '../src/assets/geometry/salon.ts'
import { headSection } from '../src/assets/crew-scalp.ts'

test('shirt and swim necklines stay pinned while the upper nape follows a tilted, turning head', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const head = new TransformNode('Head', scene)
  head.position.set(...crewHeadFit.position)
  const [x, y, z] = crewHeadFit.scale
  head.scaling.set(x / cut.width, y / salon.stature.medium, z / cut.depth)
  const { neck, collar, swimCollarbone } = crewExposedSkin
  const variants = [collar, swimCollarbone].map((base) => {
    const mesh = new Mesh('Neck', scene)
    const points = [...base, ...neck].flatMap(([height, , center, width, depth]) =>
      [width, height, center, 0, height, center - depth, 0, height, center + depth])
    mesh.setVerticesData(VertexBuffer.PositionKind, points)
    return mesh
  })
  rigCrewNeck(head, variants)
  const [shirt, swim] = variants
  assert.equal(shirt.skeleton, swim.skeleton)
  const rest = head.computeWorldMatrix(true).clone().invert()
  head.rotation.set(-0.49, 0.55, 0.12)
  head.scaling.set(x * salon.face.long[0] / (cut.width * salon.build.lean), y * salon.face.long[1] / salon.stature.tall, z / (cut.depth * salon.chest.lean))
  const posed = head.computeWorldMatrix(true)
  shirt.skeleton.prepare(true)
  for (const mesh of variants) {
    const points = mesh.getVerticesData(VertexBuffer.PositionKind)
    const deformed = mesh.getPositionData(true)
    assert.ok(deformed.every(Number.isFinite))
    assert.deepEqual(deformed.slice(0, 9), points.slice(0, 9))
    for (let i = points.length - 9; i < points.length; i += 3) {
      const local = Vector3.TransformCoordinates(Vector3.FromArray(points, i), rest)
      const section = headSection(local.y)
      assert.ok(Math.hypot(local.x / section.width, (local.z - section.center) / section.depth) < 1)
      const expected = Vector3.TransformCoordinates(local, posed)
      assert.ok(Vector3.Distance(Vector3.FromArray(deformed, i), expected) < 1e-5)
    }
  }
  head.dispose()
  assert.equal(scene.skeletons.length, 0)
})

test('jaw and throat share a light response through the seam but leave the lips and collar unchanged', () => {
  const [x, y, z] = crewHeadFit.scale
  const scale = new Vector3(x / cut.width, y / salon.stature.medium, z / cut.depth)
  const origin = Vector3.FromArray(crewHeadFit.position)
  const sample = (point, throat) => {
    const positions = (throat ? point.multiply(scale).add(origin) : point).asArray()
    const normals = Float32Array.from(throat ? [1, 0, 0] : [0, -1, 0])
    const colors = throat ? [1, 1, 1, 1] : [0.8, 0.8, 0.8, 1]
    blendJaw(positions, normals, colors, throat)
    const normal = Vector3.FromArray(normals)
    if (throat) normal.multiplyInPlace(scale).normalize()
    return { normal, colors }
  }
  for (const point of [new Vector3(0, 0.012, 0.14), new Vector3(0.16, 0.057, 0), new Vector3(0, 0.11, -0.15)]) {
    const face = sample(point, false), throat = sample(point, true)
    assert.ok(Vector3.Distance(face.normal, throat.normal) < 1e-5)
    assert.ok(face.colors.every((value, i) => Math.abs(value - throat.colors[i]) < 1e-5))
  }
  assert.deepEqual(sample(new Vector3(0, 0.12, 0.22), false).colors, [0.8, 0.8, 0.8, 1])
  assert.deepEqual(sample(new Vector3(0, -0.15, 0.1), true).colors, [1, 1, 1, 1])
})
