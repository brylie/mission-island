import { Quaternion, Vec3 } from 'cannon-es'
import type { Snapshot } from '../src/protocol.ts'
import { crateHalfSize } from '../src/simulation/cargo.ts'
import { groundHeight } from '../src/terrain.ts'

// How a restored crate's box, with its saved tilt, meets the ground and the crates around it.

type Crate = Pick<Snapshot['items'][number], 'x' | 'y' | 'z' | 'rotation'>

// How far apart stacked crates may have settled.
const contactGapM = 0.1
// An axis that leans less than this from level is one of a crate's sides.
const levelAxis = 0.7
const up = new Vec3(0, 1, 0)
const ends = [-1, 1]

function axesOf({ rotation }: Crate) {
  const turn = rotation ? new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w) : new Quaternion()
  return [new Vec3(1, 0, 0), new Vec3(0, 1, 0), new Vec3(0, 0, 1)].map((axis) => turn.vmult(axis))
}

// How far a crate reaches from its centre along a direction.
const reach = (axes: readonly Vec3[], along: Vec3) => crateHalfSize * axes.reduce((sum, axis) => sum + Math.abs(axis.dot(along)), 0)

// How deep a crate's lowest corner sits in the ground under that corner; below zero when clear. Each
// corner meets its own ground, so a crate resting on a slope counts as clear.
export function cornerDepth(crate: Crate) {
  const [a, b, c] = axesOf(crate).map((axis) => axis.scale(crateHalfSize))
  const corners = ends.flatMap((i) => ends.flatMap((j) => ends.map((k) => a.scale(i).vadd(b.scale(j)).vadd(c.scale(k)))))
  return Math.max(...corners.map((corner) => groundHeight({ x: crate.x + corner.x, z: crate.z + corner.z }) - crate.y - corner.y))
}

// Whether one crate rests on another: above it, close enough to touch, and with their sides overlapping.
function restsOn(item: Crate, under: Crate) {
  const between = new Vec3(item.x - under.x, item.y - under.y, item.z - under.z)
  const own = axesOf(item), below = axesOf(under)
  if (between.y <= crateHalfSize || between.y > reach(own, up) + reach(below, up) + contactGapM) return false
  return [...own, ...below].filter((axis) => Math.abs(axis.y) < levelAxis).every((axis) => Math.abs(between.dot(axis)) < reach(own, axis) + reach(below, axis))
}

// A load of crates and every crate stacked on it, however many layers up.
export function stackedOn<T extends Crate>(load: readonly T[], crates: readonly T[]) {
  const riding = new Set(load)
  // A set's loop also visits what is added on the way.
  for (const under of riding) {
    for (const item of crates) if (restsOn(item, under)) riding.add(item)
  }
  return riding
}
