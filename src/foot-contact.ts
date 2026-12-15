import { onFerryBoards } from './landing-surface.ts'
import { poolDeck, waterAt } from './lantern-water.ts'
import type { Player } from './protocol.ts'
import { waterDepth } from './terrain.ts'
import { offset, onDock, type Pose, type Point } from './world.ts'

const spacing = 0.116
const lead = 0.134
const fullPace = 6.8
const minimum = 0.31
const recoveryPower = 2
const plantTime = 0.18
const jumpSpeed = 17
const shallow = 0.024
export const contactDuration = 1.15
export const treadsPerWalker = 3

export interface Contact extends Pose {
  age: number
  force: number
  wet?: number
}

export const impactForce = (speed: number) => minimum + (1 - minimum) * Math.min(1, speed / fullPace)

export function pressure(contact: Contact) {
  const age = Math.max(0, contact.age - plantTime) / (contactDuration - plantTime)
  return contact.force * Math.max(0, 1 - age) ** recoveryPower
}

// An impact lives in world space through the next two strides. A render
// clock keeps the spring-back independent of the chosen calendar pace.
export function footContacts() {
  const marks: [Contact[], Contact[]] = [[], []]
  const side = [-1, 1]
  function step(count: number, player: Player, at: Point, speed: number, plant?: { side: number, along: number, heading: number }, ferryOpen = false) {
    if (!count || !player.grounded || player.swimming || player.sleeping || player.seat || speed > jumpSpeed || player.truckSurface) return
    if (onFerryBoards(at, player.y, ferryOpen)) return
    const id = player.id
    const heading = plant?.heading ?? player.heading
    const point = offset({ x: at.x, z: at.z, heading }, plant?.side ?? spacing * side[id], plant?.along ?? lead)
    side[id] *= -1
    const wet = !onDock(at) && poolDeck(at) === undefined && waterDepth(point) > shallow ? waterAt(point) : undefined
    const force = impactForce(speed)
    const trail = marks[id]
    trail.unshift({ ...point, heading, force, wet, age: 0 })
    if (trail.length > treadsPerWalker) trail.pop()
  }
  function advance(delta: number) {
    for (const trail of marks) {
      for (const mark of trail) mark.age += delta
      while (trail.length && trail[trail.length - 1].age >= contactDuration) trail.pop()
    }
  }
  return { marks, step, advance }
}

export type FootContacts = ReturnType<typeof footContacts>['marks']
