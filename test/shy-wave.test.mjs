import assert from 'node:assert/strict'
import test from 'node:test'
import { skinTones } from '../src/crew-appearance.ts'
import { cheekWash } from '../src/assets/crew-blush.ts'
import { facePose } from '../src/assets/crew-expression.ts'
import { sculptFace } from '../src/assets/face-surface.ts'
import { waveExchange } from '../src/wave-exchange.ts'

function pose(time, seed, expression = 'shy', shySince) {
  return facePose({ time, expression, seed, shySince, lids: 1, brow: 1, interest: 0, strain: 0, sunGlare: 0 }, 0, 0, 0)
}

test('the shy glance leads the nod, a small smile and a lingering wash of warmth', () => {
  for (const id of [0, 1]) {
    const start = pose(0, id), first = pose(0.18, id), peak = pose(0.9, id), end = pose(2.4, id)
    assert.equal(first.warmth, 0)
    assert.ok(first.gazeY < 0 && first.gazeX * (id ? -1 : 1) > 0)
    assert.ok(first.pitch < peak.pitch && peak.pitch > 0)
    assert.ok(peak.warmth > 0.9 && peak.smile > start.smile)
    assert.ok(pose(1.7, id).warmth < peak.warmth && pose(1.7, id).warmth > 0)
    assert.deepEqual(end, start)
    assert.equal(pose(100, id, 'auto').warmth, 0)
    assert.equal(pose(101, id, 'auto', 100).warmth, 1)
    assert.equal(pose(104.5, id, 'auto', 100).warmth, 0)
  }
})

test('blush uses the same cheek buffer across skin changes and restores the original colors exactly', () => {
  const { positions, colors } = sculptFace({ face: 'round', nose: 'small' })
  const { pixels, paint } = cheekWash(positions, colors)
  const original = Float32Array.from(colors)
  for (const { color } of Object.values(skinTones)) {
    assert.equal(paint(1, color), pixels)
    let change = 0
    for (let i = 0, j = 0; i < positions.length; i += 3, j += 4) {
      assert.equal(pixels[j + 3], 1)
      if (positions[i + 2] <= 0) assert.equal(pixels[j], original[j])
      change = Math.max(change, pixels[j] / original[j] - pixels[j + 1] / original[j + 1])
    }
    assert.ok(change > 0.22 && change < 0.6)
    assert.equal(paint(1, color), undefined)
  }
  assert.equal(paint(0, '#50312b'), pixels)
  assert.deepEqual(pixels, original)
  assert.equal(paint(0, '#50312b'), undefined)
})

function exchange() {
  const crew = [0, 1].map(() => ({ beat: { canWave: true } }))
  const players = [0, 1].map((id) => ({
    id,
    connected: true,
    x: id * 2.04,
    y: 1,
    z: 0,
    heading: (id ? -1 : 1) * Math.PI / 2,
    rightHandRaised: true,
  }))
  const update = waveExchange(crew)
  function check(time, since) {
    update(players, time)
    for (const { beat } of crew) assert.equal(beat.shySince, since)
  }
  return { players, crew, check }
}

test('an exchanged wave plays once, survives release and rearms when both hands lower', () => {
  const { players: [a, b], check } = exchange()
  b.rightHandRaised = false
  check(0)
  b.rightHandRaised = true
  check(1, 1)
  check(2, 1)
  check(4)
  a.rightHandRaised = false
  check(5)
  a.rightHandRaised = true
  check(6)
  a.rightHandRaised = b.rightHandRaised = false
  check(7)
  a.rightHandRaised = b.rightHandRaised = true
  check(8, 8)
  a.rightHandRaised = b.rightHandRaised = false
  check(9, 8)
})

test('only two free, nearby players looking at each other can exchange a wave', () => {
  for (const blocked of [{ connected: false }, { x: 3 }, { y: 2 }, { heading: 0 }]) {
    const { players: [, b], check } = exchange()
    Object.assign(b, blocked)
    check(1)
  }
  const { crew, players, check } = exchange()
  crew[0].beat.canWave = false
  check(1)
  crew[0].beat.canWave = true
  check(2)
  for (const p of players) p.rightHandRaised = false
  check(3)
  for (const p of players) p.rightHandRaised = true
  check(4, 4)
  crew[1].beat.canWave = false
  check(5)
})
