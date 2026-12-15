import { firstGreen } from '../src/green-life.ts'
import { postSeats, type GuestBook } from '../src/post-perches.ts'
import type { Snapshot } from '../src/protocol.ts'
import { residentAt } from '../src/residents/schedule.ts'
import { createForestLife } from '../src/simulation/forest-life.ts'
import { visitingBirds } from '../src/simulation/post-life.ts'
import { tove } from '../src/worlds/starter/residents/tove.ts'
import { distance, type Point } from '../src/world.ts'

const radius = 83
const engine = 2.71
const foot = 0.41
const cap = 1.86
const leap = 2.34

// The two visitors have lives even while the household is out. Keep
// their flight and Tove's line of sight on one clock. Only send the
// poses while one of the crew can see the roofs or hear the calls.
export function neighborhood() {
  const life = createForestLife()
  const last = new Map<number, Point>()
  let pair: ReturnType<typeof visitingBirds> | undefined
  let book: GuestBook | undefined
  return (state: Snapshot, dt: number) => {
    const forest = life(state, dt)
    const green = state.greenLife ??= firstGreen()
    book ??= green.guests ?? { quiet: 0 }
    const now = state.islandTime
    pair ??= visitingBirds(now, book)
    const people = state.players.filter((p) => p.connected && !p.sleeping).map((p) => {
      const travel = distance(last.get(p.id) ?? p, p)
      last.set(p.id, { x: p.x, z: p.z })
      const noise = p.seat ? engine : travel > leap ? 0 : Math.min(cap, travel / dt * foot)
      return { x: p.x, z: p.z, noise }
    })
    const staffed = residentAt(tove.schedule, state).stop === 'work'
    const guests = pair({ now, weather: state.weather, people, staffed, book }, dt)
    if (book.quiet) green.guests = book
    if (!people.some((p) => distance(p, postSeats.rail) < radius)) return forest
    const frame = forest ?? { animals: [], tracks: [] }
    frame.animals.push(...guests)
    return frame
  }
}
