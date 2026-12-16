import { nightWatch as sky } from './assets/recipes/night-watch.ts'
import type { Snapshot, Weather } from './protocol.ts'
import { calendarRate, motionTime, weatherAt } from './weather.ts'

const half = 0.5
const windowAt = (index: number) => sky.windows[sky.order[index % sky.order.length]]
const clearSky = ({ hour, rain }: Weather) => rain === 0 && (hour >= sky.minHour || hour < sky.maxHour)

type NightState = Pick<Snapshot, 'islandTime' | 'dayMinutes' | 'weather' | 'events'>
type Call = { index: number, first: number, calledAt: number, pace: number | undefined }

// The whole crew follows one window through the gap between the streaks.
export function stillWatching(state: NightState, call: Call) {
  const now = motionTime(state)
  return !state.events.fire && clearSky(state.weather) && state.dayMinutes === call.pace
    && now >= call.calledAt && now < call.first + sky.echo + sky.flight
}

// Look ahead far enough for the other player to turn. A call just before
// dawn or a shower mustn't point them at a sky that will have gone light.
export function nextPair(state: NightState, call?: Call) {
  if (state.events.fire || !clearSky(state.weather)) return
  const now = motionTime(state)
  const index = call && stillWatching(state, call)
    ? call.index
    : Math.ceil((now + sky.lead - sky.first) / sky.interval)
  const first = sky.first + index * sky.interval
  const end = (first + sky.echo + sky.flight) * calendarRate(state.dayMinutes)
  if (clearSky(weatherAt(end))) return { ...windowAt(index), index, first, calledAt: now, pace: state.dayMinutes, seconds: Math.ceil(first - now) }
}

const timeStep = 10
export function pairCue({ first, calledAt }: Call) {
  const wait = first - calledAt
  if (wait <= -sky.flight) return 'Watch for the second star!'
  if (wait < sky.lead) return 'Watch now for shooting stars!'
  if (wait < timeStep) return 'Two shooting stars soon.'
  const seconds = Math.round(wait / timeStep) * timeStep
  return `Two shooting stars in about ${seconds}s.`
}

// A late joiner sees the same streak at the same place in the sky.
// Wrap longitude in the shader so a westbound trail can cross ±π.
export function fallingStar(time: number) {
  if (time < sky.first) return
  const index = Math.floor((time - sky.first) / sky.interval)
  const age = time - sky.first - index * sky.interval
  const second = age >= sky.echo
  const phase = (age - (second ? sky.echo : 0)) / sky.flight
  if (phase > 1) return
  const drift = sky.span * sky.reverse[Number(second)]
  const x = windowAt(index).azimuth + (phase - half) * drift
  const y = sky.heights[Number(second)] - phase * sky.drop
  return { x, y, phase, drift }
}
