import assert from 'node:assert/strict'
import test from 'node:test'
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer.js'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js'
import { Mesh } from '@babylonjs/core/Meshes/mesh.js'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { Scene } from '@babylonjs/core/scene.js'
import { fittedHips, hipPattern } from '../src/assets/crew-hips.ts'
import { crewLegClothing, cut, patternHip, rise } from '../src/assets/geometry/crew-clothing.ts'
import { tailoringGeometry } from '../src/assets/geometry/shop-tailoring.ts'
import { crewHips, thighJoin } from '../src/assets/geometry/crew-hips.ts'

test('both thighs share one inseam from front to back', () => {
  assert.equal(crewHips.softness, tailoringGeometry.softness)
  assert.equal(crewHips.sides, tailoringGeometry.sides)
  for (const swim of [false, true]) {
    const { thighs, indices } = hipPattern(swim)
    const edges = new Set()
    for (let i = 0; i < indices.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = indices[i + j], b = indices[i + (j + 1) % 3]
        if (!edges.delete(`${b}/${a}`)) edges.add(`${a}/${b}`)
      }
    }
    assert.equal(edges.size, crewHips.sides * 3, 'one waist and two leg openings')
    const [left, right] = thighs
    assert.deepEqual(left.waist.slice(crewHips.sides / 2), right.waist.slice(crewHips.sides / 2))
  }
})

test('walking, sitting and swimming keep the hem on the independently posed thigh', (t) => {
  const engine = new NullEngine(), scene = new Scene(engine)
  t.after(() => {
    scene.dispose()
    engine.dispose()
  })
  const meshes = {
    surface(name, positions, indices, color, root) {
      const mesh = new Mesh(name, scene)
      const data = new VertexData()
      data.positions = positions
      data.indices = indices
      data.normals = []
      VertexData.ComputeNormals(positions, indices, data.normals)
      data.applyToMesh(mesh)
      mesh.parent = root
      return mesh
    },
    shadows: { addShadowCaster() {} },
  }
  const body = new TransformNode('Spine', scene)
  body.setPivotPoint(new Vector3(0, patternHip, 0))
  const legs = [-1, 1].map((sign) => {
    const node = new TransformNode('Hip', scene)
    const { x, y, z } = crewLegClothing.pivot
    node.position.set(sign * x, y, z)
    return node
  })
  for (const swim of [true, false]) {
    const pattern = hipPattern(swim)
    const { mesh, fitPose } = fittedHips(meshes, body, legs, '#ffffff', 'Waist', pattern)
    for (const [pitch, left, right, build] of [[0.08, -0.5, 0.41, 0.86], [0.06, -1.395, -1.395, 1], [0.29, -0.26, 0.2, 1.17]]) {
      body.position.y = rise + 0.004
      body.scaling.set(cut.width * build, 0.95, cut.depth / build)
      body.rotation.set(pitch, -0.05, 0.08)
      legs[0].rotation.set(left, 0.05, -0.12)
      legs[1].rotation.set(right, -0.11, 0.07)
      legs[0].position.x += 0.01
      fitPose()
      const vertices = mesh.getVerticesData(VertexBuffer.PositionKind)
      assert.ok(vertices.every(Number.isFinite))
      for (const [i, leg] of legs.entries()) {
        const inverse = leg.computeWorldMatrix(true).clone().invert()
        const loop = pattern.thighs[i].rows[swim ? 0 : 1].loop
        const world = mesh.computeWorldMatrix(true)
        const [y, x, z, width, depth] = swim ? crewLegClothing.swimCalf.at(-1) : thighJoin
        const normals = mesh.getVerticesData(VertexBuffer.NormalKind)
        const normalTransform = Matrix.Transpose(world.clone().invert())
        for (const [j, v] of loop.entries()) {
          const point = Vector3.TransformCoordinates(Vector3.FromArray(vertices, v * 3), world)
          const local = Vector3.TransformCoordinates(point, inverse)
          const u = (local.x / cut.leg - (i ? x : -x)) / width
          const w = (local.z / cut.calf - z) / depth
          const span = Math.abs(u) ** (2 / crewHips.softness) + Math.abs(w) ** (2 / crewHips.softness)
          const height = local.y * cut.patternKnee / cut.knee
          if (swim) {
            assert.ok(height < y && height > -0.225, 'turned hem falls below the top of the bare leg')
            assert.ok(span < 1, 'inner edge tucks against the thigh')
          }
          else {
            assert.ok(Math.abs(height - y) < 1e-5)
            assert.ok(Math.abs(span - 1) < 1e-5)
            // Compare in world space with the radial normals of the lower
            // trouser leg. The body and the knee rig scale independently.
            const angle = j * 2 * Math.PI / crewHips.sides - Math.PI / 2
            const radial = new Vector3((i ? 1 : -1) * Math.cos(angle), 0, Math.sin(angle))
            const lower = Vector3.TransformNormal(radial, leg.getWorldMatrix())
            const upper = Vector3.TransformNormal(Vector3.FromArray(normals, v * 3), normalTransform).normalize()
            assert.ok(Vector3.Distance(lower, upper) < 1e-5)
          }
        }
      }
    }
  }
})
