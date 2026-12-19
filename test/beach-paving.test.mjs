import assert from 'node:assert/strict'
import test from 'node:test'
import { runnerImport } from 'vite'
import { beachTrail } from '../src/routes.ts'
import { pavingAttribute } from '../src/assets/effects/quay-flags.ts'

test('Beach trail masonry carries one continuous measure round both bends', async () => {
  const { module: { createTrail } } = await runnerImport('./src/assets/routes.ts')
  const { name, points, width, surface } = beachTrail
  let courses
  const mesh = {
    freezeWorldMatrix() { return this },
    setVerticesData(kind, data, _, stride) {
      assert.equal(kind, pavingAttribute)
      assert.equal(stride, 3)
      courses = data
    },
  }
  createTrail({ surface: () => mesh }, name, points, width, surface, undefined, {})
  let run = 0
  for (const [i, p] of points.entries()) {
    if (i) run += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z)
    assert.deepEqual(courses.slice(i * 6, i * 6 + 6), [0, run, width, width, run, width])
  }
})
