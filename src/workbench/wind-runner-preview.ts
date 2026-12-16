import type { WalkJournal } from '../walks.ts'
import { freeWheels } from '../wind-runners.ts'

const large = 2
const small = 6

// Scrub from the start to see the cord come off one axle at a time.
// The study has its own clock and never opens a live game journal.
export function previewRunners(time: number): WalkJournal {
  const turn = (by: number, at: number) => time >= at ? { by, freeAt: at, spinAt: at } : null
  return { heard: [], visited: ['birds'], ribbons: [], wheels: [turn(0, large), turn(1, small)] }
}

export function previewRunnerLabel(time: number) {
  return ['Two cords · start at 0 s', 'Big wheel free · little wheel at 6 s', 'Both turning · rewind to 0 s for the cords'][freeWheels(previewRunners(time))]
}
