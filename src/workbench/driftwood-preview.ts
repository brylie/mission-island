import type { Point } from '../world.ts'
import { landscapeDuration } from '../playtest-link.ts'
import { createDriftwoodSchool } from '../simulation/driftwood-school.ts'
import { schoolStep } from '../simulation/fish-school.ts'

// A saved landscape view can seek in either direction without a game connection.
const previewSchoolSeed = 68

export function previewDriftwood() {
  let school = createDriftwoodSchool(previewSchoolSeed, true)
  let frame = school.frame(), tick = 0
  return (time: number, camera?: Point) => {
    const target = Math.floor(Math.min(landscapeDuration, Math.max(0, time)) / schoolStep)
    if (target < tick) {
      school = createDriftwoodSchool(previewSchoolSeed, true)
      frame = school.frame()
      tick = 0
    }
    while (tick < target) {
      frame = school.step([], undefined, camera)
      tick++
    }
    return frame
  }
}
