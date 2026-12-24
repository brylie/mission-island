import assert from 'node:assert/strict'
import test from 'node:test'
import { nameOffset } from '../src/map-labels.ts'

const box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height })
const screen = box(0, 87, 720, 443)

test('crew tags stay by their dots on open ground and can move sideways at the coast', () => {
  const name = box(200, 190, 50, 16)
  assert.deepEqual(nameOffset(name, screen, []), { dx: 0, dy: 0 })
  const edge = nameOffset(box(679, 202, 80, 16), screen, [])
  assert.ok(679 + edge.dx + 80 <= screen.right)
  assert.equal(edge.dy, 0)
  const shifts = nameOffset(name, screen, [box(240, 178, 130, 48)])
  assert.ok(shifts.dx < 0 && name.right + shifts.dx < 240)
  assert.equal(shifts.dy, 0)
})

test('in a short island view both market visitors clear the place labels and the Controls button', () => {
  // Two players by the same counter on a 720 × 530 checkpoint screen.
  const occupied = [
    box(513, 369, 85, 21),
    box(521, 397, 85, 20),
    box(452, 423, 100, 21),
    box(638, 420, 72, 21),
    box(581, 448, 96, 21),
    box(624, 487, 80, 26),
    box(535, 487, 72, 26),
    box(235, 439, 250, 36),
  ]
  for (const x of [652, 650]) {
    const { dx, dy } = nameOffset(box(x, 433, 44, 16), screen, occupied)
    const name = box(x + dx, 433 + dy, 44, 16)
    assert.ok(name.right <= screen.right && name.bottom <= screen.bottom)
    assert.ok(occupied.every((other) => name.top > other.bottom || name.bottom < other.top
      || name.left > other.right || name.right < other.left))
    occupied.push(name)
  }
})
