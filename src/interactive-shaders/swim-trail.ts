import { surface } from '../assets/geometry/crew-surface.ts'
import { contactDuration, treadsPerWalker, type Contact } from '../foot-contact.ts'
import type { Player } from '../protocol.ts'
import { distance } from '../world.ts'

type Swimmer = Pick<Player, 'x' | 'z' | 'heading' | 'swimming' | 'under'>
const surfaceDepth = 0.28
const maximumGap = 0.5
const speedLimit = 5
const slack = 0.2
const restingSpeed = 0.25
const movingStrength = 0.57
const restingStrength = 0.14
const peaks = [surface.catch[1], surface.drive[1]]

// Sample the crossing of a stroke beat between host poses. A wave keeps
// its own world position and water height, even after the swimmer leaves.
export function swimTrail(id: number) {
  const marks: Contact[] = []
  let previous: Swimmer | undefined
  let last: number | undefined
  return (time: number, actor: Swimmer | undefined, level: number) => {
    const delta = last === undefined ? 0 : time - last
    if (!delta && last !== undefined) return marks
    if (delta < 0 || delta > maximumGap) {
      marks.length = 0
      previous = undefined
    }
    for (const mark of marks) mark.age += delta
    while (marks.length && marks[marks.length - 1].age >= contactDuration) marks.pop()
    const active = actor?.swimming && (actor.under ?? 0) < surfaceDepth
    if (active && previous && delta > 0) {
      const travel = distance(actor, previous)
      const moving = travel > restingSpeed * delta
      if (travel <= speedLimit * delta + slack) {
        for (const peak of peaks) {
          if (!moving && peak !== peaks[0]) continue
          const clock = time + id - peak * surface.seconds
          const cycle = Math.floor(clock / surface.seconds)
          if (cycle === Math.floor((last! + id - peak * surface.seconds) / surface.seconds)) continue
          const age = clock - cycle * surface.seconds
          const fraction = age / delta
          const x = actor.x + (previous.x - actor.x) * fraction
          const z = actor.z + (previous.z - actor.z) * fraction
          const force = (moving ? movingStrength : restingStrength) * (1 - (actor.under ?? 0) / surfaceDepth)
          marks.unshift({ x, z, heading: actor.heading, wet: level, age, force })
          if (marks.length > treadsPerWalker) marks.pop()
        }
      }
    }
    previous = active ? { x: actor.x, z: actor.z, heading: actor.heading, swimming: true } : undefined
    last = time
    return marks
  }
}
