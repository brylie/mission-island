import { roost as r } from '../assets/geometry/roost.ts'
import { lanternWater as pond } from '../assets/geometry/lantern-site.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { calendarRate, dawnHour, daySeconds, hoursPerDay, motionTime } from '../weather.ts'
import type { Snapshot } from '../protocol.ts'

type Evening = Pick<Snapshot, 'islandTime' | 'dayMinutes' | 'weather'>
const hourSeconds = daySeconds / hoursPerDay
const fullTurn = Math.PI + Math.PI
const half = 0.5
const seedPower = 2
const seedStride = 113

// Weather changes how many leave, never the positions of those in the air.
// Dawn and evening are calendar events, but wing beats stay in real time.
export function batFlight(world: Evening, time = motionTime(world)) {
  const { hour, rain } = world.weather
  if (hour < r.departure || hour > r.last) return []
  const day = Math.floor(world.islandTime / daySeconds)
  const rate = calendarRate(world.dayMinutes)
  const start = (day * daySeconds + (r.departure - dawnHour) * hourSeconds) / rate
  const y = groundHeight(r) + r.opening
  const active = Math.max(1, Math.round(r.count * (1 - rain * r.space)))
  return Array.from({ length: r.count }, (_, i) => {
    const random = seededRandom(r.seed + day * seedStride + i)
    const delay = r.separation * i + random() * r.jitter
    const elapsed = time - start - delay
    const until = (r.last - r.departure) * hourSeconds / rate - delay - (r.count - 1 - i) * r.separation - random() * r.jitter
    if (elapsed < 0 || elapsed > until || i >= active) return undefined
    const phase = random() * fullTurn
    const speed = r.turn + random() * r.pace
    const size = r.space + random() * (1 - r.space)
    const up = random() * r.offset
    const lift = random() ** seedPower * r.arc
    const direction = random() > half ? 1 : -1
    function at(t: number) {
      const sway = phase + direction * speed * t
      const angle = sway + r.drift * Math.sin(sway * r.twist)
      const cross = Math.sin(angle), arc = Math.cos(phase + angle * r.twist)
      const height = pond.level + r.rise + up + lift * (half + half * Math.cos(angle)) + Math.sin(sway * r.twist) * r.bob + arc * r.high
      const x = pond.x + r.across * size * cross
      const z = pond.z + r.along * size * Math.cos(angle) + r.space * arc
      const flight = smoothstep(Math.min(t, until - t) / r.launch)
      return {
        x: r.x + r.lean + (x - r.x - r.lean) * flight,
        z: r.z + (z - r.z) * flight,
        y: y + (height - y) * flight - r.low * Math.sin(flight * Math.PI),
      }
    }
    const p = at(elapsed), ahead = at(elapsed + r.sample)
    const dx = ahead.x - p.x, dz = ahead.z - p.z
    return {
      ...p,
      heading: Math.atan2(dx, dz),
      pitch: Math.atan2(ahead.y - p.y, Math.hypot(dx, dz)),
      roll: direction * r.bank * Math.sin(phase + speed * elapsed),
      beat: Math.sin(phase + elapsed * (r.flutter + speed) * fullTurn),
      behavior: elapsed < r.launch ? 'emerging' : until - elapsed < r.launch ? 'returning' : 'hunting',
    }
  })
}
