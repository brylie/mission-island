import { schoolBellRope as rope } from './assets/geometry/school-room.ts'
import { schoolBellSound as sound } from './assets/audio/school-bell.ts'
import type { Snapshot } from './protocol.ts'
import { belfry } from './school-paving.ts'
import { motionTime } from './weather.ts'
import { distance, type Point } from './world.ts'

const quarter = 0.25
const circle = Math.PI + Math.PI

// Seconds since somebody pulled the rope, or nothing once the bell hangs still.
export function bellRungFor(state: Pick<Snapshot, 'islandTime' | 'dayMinutes' | 'schoolBell'>) {
  if (state.schoolBell === undefined) return
  const age = motionTime(state) - state.schoolBell
  return age >= 0 && age < rope.settles ? age : undefined
}

// The bell's lean in radians. Both screens work it out from the same pull.
export function bellSwing(age?: number) {
  if (age === undefined) return 0
  return rope.swing * Math.sin(age / rope.period * circle) * Math.exp(-age / rope.fade) * (1 - age / rope.settles)
}

// The clapper meets the bell each time it stops to turn back.
export const strikeAt = (count: number) => rope.period * (quarter + count * (quarter + quarter))

export const bellRange = (ear: Point & { y: number }) => Math.hypot(distance(ear, belfry), belfry.y - ear.y)

const captionMs = 2900

// The moment the first stroke reaches a far listener, in words. It does not need
// the sound to be on, so nobody is left counting.
export function bellCaption(state: Snapshot, before: Snapshot | undefined, playerId: number) {
  const ear = state.players.find(({ id }) => id === playerId)
  const age = bellRungFor(state)
  if (!ear || !before || age === undefined || state.schoolBell === undefined) return
  // The earlier snapshot may be from before the pull. A late update still gets its words.
  const earlier = motionTime(before) - state.schoolBell
  const range = bellRange(ear)
  const due = strikeAt(0) + range / sound.speed
  if (range < sound.caption || range >= sound.reach || earlier >= due || age < due) return
  return { key: 'Bell', label: rope.arrival, until: performance.now() + captionMs }
}
