import test from 'node:test'
import assert from 'node:assert/strict'
import { handSurface, palmRings } from '../src/assets/crew-hand.ts'
import { craft } from '../src/assets/geometry/crew-craft.ts'
import { crewArmClothing } from '../src/assets/geometry/crew-clothing.ts'

test('palm, web, fingers and thumb share one surface open only at the forearm', () => {
  const { vertices, indices } = handSurface(1)
  const edges = new Set()
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j], b = indices[i + (j + 1) % 3]
      assert.ok(a >= 0 && a < vertices.length / 3 && a !== b)
      assert.ok(!edges.has(`${a}/${b}`))
      if (!edges.delete(`${b}/${a}`)) edges.add(`${a}/${b}`)
    }
  }
  const sides = craft.palm.sides
  assert.equal(edges.size, sides)
  for (let i = 0; i < sides; i++) assert.ok(edges.has(`${(i + 1) % sides}/${i}`))
  assert.deepEqual(palmRings[0].slice(0, 5), crewArmClothing.forearm[0])
})

test('grasp, point and wave mirror without shifting the wrist or accumulating drift', () => {
  const right = handSurface(1), left = handSurface(-1)
  const rest = right.vertices.slice()
  const fold = -0.63
  const wrist = rest.slice(0, 3 * craft.palm.sides)
  for (const pose of [[1, 0, 0, 0, 0], [0.35, 0.3, 1, 0.25, -0.15], [0, 0.8, 0, -0.7, 0.12], [0, 0, 0, 0, 0]]) {
    right.pose(...pose)
    left.pose(...pose)
    assert.deepEqual(right.vertices.slice(0, wrist.length), wrist)
    for (const [i, v] of right.vertices.entries()) {
      assert.ok(Number.isFinite(v))
      assert.equal(left.vertices[i], i % 3 === 0 ? -v : v)
    }
    const lowest = Math.min(...right.vertices.filter((_, i) => i % 3 === 1))
    if (pose[0] === 1) assert.ok(lowest > fold, 'fingers wrapped')
    if (pose[2] === 1) assert.ok(lowest < fold, 'index extended')
  }
  assert.deepEqual(right.vertices, rest)
})
