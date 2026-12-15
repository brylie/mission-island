import { penny as p } from '../assets/geometry/penny-post.ts'
import { lanternWater as pond } from '../assets/geometry/lantern-site.ts'
import { driftLetter, postLaunch, type Craft, type Mailboat, type PennyPost } from '../penny-post.ts'
import { tickSeconds } from '../simulation/host-clock.ts'
import type { Values } from './subject.ts'

const duration = 32
const release = 2
const decimals = 1

export const crossingDuration = duration
export const letterHeight = 0.26

export function previewLetter() {
  let key = ''
  let ticks = 0
  let boat: Mailboat
  return (time: number, values: Values, rain: number) => {
    const kind = values.penny === 'wood' ? 'wood' : 'sail'
    const side = values.bank === 'west' ? p.cradle : p.loom
    const signature = [kind, side.x, rain].join('/')
    const target = Math.floor(Math.max(0, Math.min(time, duration) - release) / tickSeconds)
    if (signature !== key || ticks > target) {
      key = signature
      boat = postLaunch(0, side.x)
      ticks = 0
    }
    while (ticks < target) {
      driftLetter(boat, kind, tickSeconds, rain, [])
      ticks++
    }
    return view(values, kind, boat)
  }
}

function view(values: Values, kind: Craft, boat: Mailboat) {
  const found = values.penny !== 'wreck'
  const story: PennyPost = found ? { runs: 0, repair: { by: 0, kind, at: 0 }, found: 0, loan: 0 } : { runs: 0 }
  const afloat = found ? boat : undefined
  const centre = afloat ?? p.broken
  const status = !found ? 'Caught in the screen' : boat.moored ? 'Moored' : boat.elapsed ? 'Crossing' : 'At the slip'
  const side = boat.x < pond.x ? 'west' : 'east'
  const label = status + (found ? ' · ' + boat.elapsed.toFixed(decimals) + ' s · ' + Math.abs(boat.x - pond.x).toFixed(decimals) + ' m ' + side + ' of inlet' : '')
  return { story, boat: afloat, centre, label, cloth: Number(values.pennant) }
}
