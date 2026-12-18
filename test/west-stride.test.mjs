import assert from 'node:assert/strict'
import { test } from 'node:test'
import { stridePose } from '../src/assets/crew-stride.ts'
import { landMotionBlend, strideCycleMetres } from '../src/island-render-pose.ts'
import { maxFrameSeconds } from '../src/island-render-settings.ts'
import { tickSeconds } from '../src/simulation/host-clock.ts'
import { walkingHeight } from '../src/terrain.ts'
import { westStride } from '../src/west-stride.ts'
import { westPine } from '../src/west-walk.ts'
import { distance } from '../src/world.ts'

test('Jo keeps stepping through the final waiting snapshot, then plants both boots', () => {
  let enabled = false
  const root = {
    position: { set(x, y, z) { Object.assign(this, { x, y, z }) } },
    rotation: {},
    scaling: { z: 0.9 },
    isEnabled: () => enabled,
    setEnabled: (value) => { enabled = value },
  }
  const walk = westStride(root)
  const spot = { ...westPine, heading: -Math.PI / 2, moving: false }
  let pose = walk(spot, 1, 0.02)
  assert.equal(pose.cycle, 0)
  const swings = new Set()
  const blend = landMotionBlend()
  let elapsed = 0, host = 0
  for (let i = 0; i < 50; i++) {
    const frame = [1 / 15, 1 / 60, 1 / 30][i % 3]
    const dt = Math.min(maxFrameSeconds, frame)
    elapsed += frame
    const next = Math.floor(elapsed / tickSeconds) * tickSeconds
    spot.moving = i < 20
    if (i <= 20) spot.x -= 8 * (next - host)
    else spot.heading = Math.PI
    host = next
    const before = { ...root.position }
    const previous = pose.cycle
    pose = walk(spot, blend(host, dt), dt)
    assert.equal(root.position.y, walkingHeight(root.position))
    const span = strideCycleMetres(pose.stride)
    const travelled = distance(before, root.position)
    if (travelled > 0.005) {
      assert.ok(pose.stride > 0)
      assert.ok(Math.abs((pose.cycle - previous) * span * root.scaling.z - travelled) < 1e-8)
    }
    const legs = stridePose(pose.cycle, pose.stride, span)
    legs.feet.forEach((foot, index) => {
      if (!foot.contact) swings.add(index)
    })
  }
  assert.equal(swings.size, 2)
  assert.equal(pose.stride, 0)
  assert.ok(Math.abs(root.rotation.y + Math.PI) < 1e-5)
  root.setEnabled(false)
  assert.equal(walk({ ...spot, ...westPine }, 1, 0.03).cycle, pose.cycle)
})
