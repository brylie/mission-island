import { coastalDetails } from './assets/geometry/coastal-architecture.ts'

const turn = Math.PI + Math.PI
const half = 0.5
const { clock } = coastalDetails
type Hand = { position: { x: number, y: number }, rotation: { z: number } }

// The street looks along +Z, so local +X is the viewer's right. A hand is
// centred on the midpoint of the ray, +Y at noon. No accumulated state.
function point(hand: Hand, angle: number, length: number) {
  hand.rotation.z = -angle
  hand.position.x = Math.sin(angle) * length * half
  hand.position.y = Math.cos(angle) * length * half
}

export function setHallTime(hour: number, short: Hand, long: Hand) {
  point(short, hour * turn / clock.hours, clock.hour)
  point(long, hour * turn, clock.minute)
}
