import assert from 'node:assert/strict'
import test from 'node:test'
import { tickSeconds } from '../src/simulation/host-clock.ts'
import { worldPoseResponse } from '../src/island-render-settings.ts'
import { landMotionBlend, moveTo, walkGait } from '../src/island-render-pose.ts'
import { crewCarrySpeed, crewHipHeight, crewSprintMultiplier, crewWalkSpeed } from '../src/world.ts'

test('the supporting foot moves back at the pace the crew cover the ground', () => {
  const frame = 1 / 60, stroll = 2.4
  for (const pace of [stroll, crewCarrySpeed, crewWalkSpeed, crewWalkSpeed * crewSprintMultiplier]) {
    const { cycles, stride } = walkGait(pace * frame, frame, false)
    // The leg swings as stride * sin(phase), so the sole is fastest under the hip.
    const footSpeed = crewHipHeight * stride * 2 * Math.PI * cycles / frame
    assert.ok(Math.abs(footSpeed - pace) < 1e-9)
  }
  assert.equal(walkGait(0, frame, false).cycles, 0)
  assert.equal(walkGait(0, 0, false).stride, 0)
})

test('two walkers keep a steady pace across render frames and shared snapshots', () => {
  for (const [fps, hostHz] of [[60, 30], [120, 30], [144, 30], [20, 30], [30, 29], [60, 29]]) {
    const blend = landMotionBlend()
    const delta = 1 / fps
    const speeds = [crewWalkSpeed, -crewCarrySpeed]
    const positions = [0, 0]
    let error = 0
    for (let frame = 0; frame < fps * 5; frame++) {
      const host = Math.floor(frame * hostHz / fps) * tickSeconds
      const factor = blend(host, delta)
      for (const [id, speed] of speeds.entries()) {
        const step = (speed * host - positions[id]) * factor
        positions[id] += step
        if (frame >= fps) error += (step / (delta * speed) - 1) ** 2
      }
    }
    const rms = Math.sqrt(error / (fps * 4 * speeds.length))
    assert.ok(rms < (hostHz === 30 ? 0.01 : 0.08), `${fps} fps / ${hostHz} Hz: ${rms}`)
  }
})

test('a late snapshot stops feet at the host position and a night skip cannot queue travel', () => {
  const blend = landMotionBlend()
  const delta = tickSeconds / 2
  let position = 0
  assert.equal(blend(0, 0), 0)
  for (let frame = 0; frame < 20; frame++) {
    const step = (1 - position) * blend(tickSeconds, delta)
    assert.ok(step >= 0 && step <= 1 - position)
    position += step
  }
  assert.ok(position > 0.999)
  const first = blend(3600, delta)
  assert.ok(first >= delta / (delta + 1 / worldPoseResponse) && first <= 1)
})

test('walkers absorb a late tick delivered alongside the next one', () => {
  for (const fps of [30, 60, 144]) {
    const blend = landMotionBlend()
    const delta = 1 / fps
    let position = 0, error = 0
    for (let frame = 0; frame < fps * 5; frame++) {
      const tick = Math.floor(frame * 30 / fps)
      const host = (tick % 10 === 1 ? tick - 1 : tick) * tickSeconds
      const step = (host - position) * blend(host, delta)
      position += step
      assert.ok(step >= 0 && position <= host)
      if (frame >= fps) error += (step / delta - 1) ** 2
    }
    assert.ok(Math.sqrt(error / (fps * 4)) < 0.18)
  }
})

test('the shared truck transform and bed cargo travel together between snapshots', () => {
  for (const fps of [18, 60, 144]) {
    const blend = landMotionBlend()
    const delta = 1 / fps
    const node = (z) => ({ position: { x: 0, y: 0, z }, rotation: { y: 0 }, isEnabled: () => true, setEnabled() {} })
    const truck = node(0), cargo = node(-1)
    const speed = 14
    let error = 0
    for (let frame = 0; frame < fps * 5; frame++) {
      const host = Math.floor(frame * 30 / fps) * tickSeconds
      const factor = blend(host, delta)
      const before = truck.position.z
      const pose = { x: 0, z: host * speed, heading: 0 }
      moveTo(truck, pose, 0, factor)
      moveTo(cargo, { ...pose, z: pose.z - 1 }, 0, factor)
      assert.ok(Math.abs(truck.position.z - cargo.position.z - 1) < 1e-9)
      const step = truck.position.z - before
      if (frame >= fps) error += (step / (delta * speed) - 1) ** 2
    }
    assert.ok(Math.sqrt(error / (fps * 4)) < 0.02)
  }
})
