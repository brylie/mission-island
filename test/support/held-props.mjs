import assert from 'node:assert/strict'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js'
import { handSurface } from '../../src/assets/crew-hand.ts'
import { craft } from '../../src/assets/geometry/crew-craft.ts'
import { teaService } from '../../src/assets/geometry/tea-room.ts'
import { worldOf } from './crew-arm.mjs'

// Points of the hand skin beside a prop, in the space of the prop. The surface lists the palm first,
// then four fingers from little to index, then the thumb.
export function skinBeside(vertices, hand, prop) {
  const { sections, pad, thumb, fingers } = craft.palm
  const digits = [...fingers.map(() => pad.length), thumb.length].map((rings) => rings * sections + 1)
  const toWorld = worldOf(hand), toProp = Matrix.Invert(worldOf(prop))
  const all = Array.from({ length: vertices.length / 3 }, (_, i) =>
    Vector3.TransformCoordinates(Vector3.TransformCoordinates(new Vector3(...vertices.slice(i * 3, i * 3 + 3)), toWorld), toProp))
  let from = all.length - digits.reduce((sum, count) => sum + count, 0)
  const parts = digits.map((count) => all.slice(from, from += count))
  return { all, fingers: parts.slice(0, -1), thumb: parts.at(-1) }
}

export function skin(side, { curl, spread, turn, bend }) {
  const { vertices, pose } = handSurface(side)
  pose(curl, spread, 0, turn, bend)
  return (hand, prop) => skinBeside(vertices, hand, prop)
}

export function checkTrayHold({ all, fingers, thumb }, who) {
  const { w, d, lip, board } = teaService.tray
  const end = (w + board) / 2, under = -board / 2
  const index = fingers.at(-1).filter(({ x, z }) => Math.abs(x) < end - 0.02 && Math.abs(z) < d / 2)
  assert.ok(index.length, `the index finger is not under the board, ${who}`)
  const gap = under - Math.max(...index.map(({ y }) => y))
  assert.ok(Math.abs(gap) < 0.008, `the index finger is ${gap} m below the board, ${who}`)
  for (const finger of fingers) assert.ok(finger.every(({ x, y }) => Math.abs(x) > end || y < 0), `no finger comes through the board, ${who}`)
  const rest = Math.min(...thumb.map(({ x, y, z }) => Math.hypot(
    Math.max(0, Math.abs(x) - end, end - board - Math.abs(x)),
    Math.max(0, y - lip, -board / 2 - y),
    Math.max(0, Math.abs(z) - d / 2),
  )))
  assert.ok(rest < 0.006, `the thumb is ${rest} m off the rail, ${who}`)
  const depth = Math.max(...all.map(({ x, y, z }) => Math.min(end - Math.abs(x), board / 2 - Math.abs(y), d / 2 - Math.abs(z))))
  // Depth counts from the nearest face, so it cannot pass half the board. Keep this limit below that.
  assert.ok(depth < 0.006, `the hand sinks ${depth} m into the board, ${who}`)
  const rails = Math.max(...all.map(({ x, y, z }) => Math.min(y, lip - y, Math.max(
    Math.min(end - Math.abs(x), Math.abs(x) - (end - board), d / 2 - Math.abs(z)),
    Math.min((d + board) / 2 - Math.abs(z), Math.abs(z) - (d - board) / 2, w / 2 - Math.abs(x)),
  ))))
  assert.ok(rails < 0.004, `the hand sinks ${rails} m into a rail, ${who}`)
}

export function checkCupHold({ all, fingers, thumb }, who) {
  const { rim, height, foot, top } = teaService.cup
  const off = ({ x, y, z }) => Math.hypot(x, z) - (foot + (top - foot) * (y - rim) / height)
  const beside = ({ y }) => y > rim && y < rim + height
  for (const digit of [thumb, ...fingers.slice(2)]) assert.ok(digit.some(beside), `a digit is not level with the cup, ${who}`)
  const nearest = (points) => points.filter(beside).reduce((best, point) => off(point) < off(best) ? point : best)
  const contact = [nearest(thumb), ...fingers.slice(2).map(nearest)]
  for (const point of contact) assert.ok(off(point) < 0.012, `a digit is ${off(point)} m off the cup, ${who}`)
  const [, , index] = contact
  const apart = Math.acos((contact[0].x * index.x + contact[0].z * index.z) / Math.hypot(contact[0].x, contact[0].z) / Math.hypot(index.x, index.z))
  assert.ok(apart > 0.6, `the thumb and fingers are only ${apart} rad apart, ${who}`)
  const depth = Math.max(...all.filter(beside).map((point) => -off(point)))
  assert.ok(depth < 0.012, `the hand sinks ${depth} m into the cup, ${who}`)
}
