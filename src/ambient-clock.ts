import { quietPier } from './simulation/pier-gulls.ts'
import type { Snapshot, Weather } from './protocol.ts'
import { motionTime, motionWeather } from './weather.ts'
import * as rendering from './island-render-settings.ts'

// Follow host motion between packets. A fixed review time takes the
// same quiet flight sample for rendering and audio as the Workbench.
export function ambience(last: Snapshot | undefined, time: number, previous: number, delta: number, sky: { weather: Weather, weatherAt?: unknown }, fixed?: number) {
  const motion = last ? motionTime(last) : time
  const error = motion - previous
  const next = Math.abs(error) > rendering.ambientClockSnapSeconds ? motion : previous + delta * (1 + error * rendering.ambientClockCorrectionRate)
  const flightTime = fixed ?? next
  const pier = fixed === undefined ? last?.pier : quietPier(flightTime, sky.weather)
  return { next, flightTime, pier, clock: last?.islandTime ?? time, weatherAt: sky.weatherAt ? motionWeather(last?.dayMinutes) : undefined }
}
