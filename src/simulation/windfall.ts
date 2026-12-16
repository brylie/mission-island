import { seededRandom } from '../seeded-random.ts'
import { distance, type Point } from '../world.ts'
import { pearClose } from '../worlds/starter/layout/wildlife.ts'
import type { Weather } from '../protocol.ts'

const early = 16.3
const late = 19.2
const chance = 0.62
const dwell = 4.7
const shy = 8
const nose = 0.75
const leave = 3
const stream = 824
const fruit = pearClose.pears[0]

// This is a pause on an existing path. No second fox or attraction from afar.
export function windfall(seed: number) {
  const roll = seededRandom(seed + stream)
  let tried = false, remaining = 0
  return (dt: number, at: Point, gap: number, weather: Weather, unsafe: boolean) => {
    const d = distance(at, fruit)
    if (d > leave) tried = false
    if (unsafe || gap < shy || weather.hour < early || weather.hour > late) {
      remaining = 0
      return false
    }
    if (!tried && d < nose) {
      tried = true
      if (roll() < chance) remaining = dwell
    }
    remaining -= dt
    return remaining > 0
  }
}

export const windfallHeading = (at: Point) => Math.atan2(fruit.x - at.x, fruit.z - at.z)
