import type { BirdTraces } from './bird-traces.ts'
import { firstGreen } from '../green-life.ts'
import { postSeats, type GuestBook } from '../post-perches.ts'
import type { Snapshot } from '../protocol.ts'
import { residentAt } from '../residents/schedule.ts'
import { createForestLife } from './forest-life.ts'
import { visitingBirds } from './post-life.ts'
import { tove } from '../worlds/starter/residents/tove.ts'
import { distance, type Point } from '../world.ts'

const radius = 83
const engine = 2.71
const foot = 0.41
const cap = 1.86
const leap = 2.34

// The two visitors have lives even while the household is out. Keep
// their flight and Tove's line of sight on one clock. Only send the
// poses while one of the crew can see the roofs or hear the calls.
export function neighborhood(memory?: BirdTraces) {
  const life = createForestLife(undefined, memory)
  const last = new Map<number, Point>()
  let pair: ReturnType<typeof visitingBirds> | undefined
  let book: GuestBook | undefined
  return (state: Pick<Snapshot, 'greenLife' | 'gateRepair' | 'islandTime' | 'dayMinutes' | 'weather'> & { players: Pick<Snapshot['players'][number], 'id' | 'connected' | 'sleeping' | 'seat' | 'x' | 'z'>[] }, dt: number) => {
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
