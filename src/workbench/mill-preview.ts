import type { Values } from './subject.ts'
import type { Weather } from '../protocol.ts'
import { mossBank as site } from '../assets/geometry/moss-bank.ts'
import { bareRill, bedAge, mossGrowth, turnRill } from '../moss-rill.ts'
import { millFlight } from '../simulation/mill-flight.ts'
import type { ForestFrame } from '../simulation/forest-life.ts'
import { stepS } from '../habitat/habitat-state.ts'

export const springDuration = 94
const start = 2
const swap = 46
const follow = 2
const nudge = 0.00001
const bank = site.runs[0]

function growth(rill: ReturnType<typeof bareRill>, now: number) {
  const bed = mossGrowth(bedAge(rill, rill.source, now))
  if (rill.source !== rill.cradle) return 'Spilling short'
  const state = bed.ready ? 'deep moss' : bed.green > 0 ? 'shoots' : 'damp'
  return site.runs[rill.source].name + ' · ' + state
}

// One observer's pass through the same bird, channels and calendar.
// Actions have a definite order, even after jumping ahead on the timeline.
export function previewMill() {
  let key = ''
  let rill = bareRill(), flight = millFlight()
  let tick = 0
  let bird: ReturnType<typeof flight>
  return (time: number, settings: Values, weather: Pick<Weather, 'hour' | 'rain'>) => {
    if (!settings.rillPath) return
    const next = [settings.rillPath, settings.switchBank, weather.hour, weather.rain].join('/')
    const target = Math.floor((time + nudge) / stepS)
    if (tick > target || next !== key) {
      key = next
      tick = 0
      rill = bareRill()
      flight = millFlight()
      bird = undefined
    }
    const above = settings.rillPath === bank.name ? 1 : 0
    const changing = settings.rillPath !== 'spill'
    while (tick < target) {
      const now = ++tick * stepS
      if (changing && tick === Math.round(start / stepS)) turnRill(rill, above, 0, now)
      if (changing && settings.switchBank) {
        if (tick === Math.round(swap / stepS)) turnRill(rill, 0, 0, now)
        if (tick === Math.round((swap + follow) / stepS)) turnRill(rill, 1, 1, now)
      }
      bird = flight(stepS, now, weather, [], rill)
      if (bird?.activity === 'nested') rill.lined ??= now
    }
    const frame: ForestFrame = { animals: bird ? [bird] : [], tracks: [] }
    const clock = tick * stepS
    const reason = [growth(rill, clock), bird?.activity, rill.lined !== undefined ? 'lined hollow' : ''].filter(Boolean).join(' · ')
    return { frame, reason, rill, clock }
  }
}
