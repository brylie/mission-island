import { meadow as m } from '../assets/geometry/pasture.ts'
import { firstPasture, callSide, stepPasture, grazingStep } from '../simulation/pasture.ts'
import type { Weather } from '../protocol.ts'
import type { Values } from './subject.ts'

export const pastureDuration = 78
const callAt = 10
const timing = 0.00001
export function previewPasture() {
  let p = firstPasture(0)
  let last = 0, key = ''
  return (time: number, settings: Values, weather: Pick<Weather, 'hour' | 'rain'>) => {
    const side = m.calls.findIndex(({ name }) => name === settings.pastureBell)
    const recipe = [side, weather.hour, weather.rain].join('/')
    const target = Math.floor((time + timing) / grazingStep)
    if (target < last || recipe !== key) {
      p = firstPasture(0)
      key = recipe
      last = 0
    }
    while (last < target) {
      const now = ++last * grazingStep
      if (now >= callAt && side >= 0 && p.side === undefined) callSide(p, side, now)
      stepPasture(p, now, weather, [])
    }
    return p
  }
}

export function followFlock(settings: Values, p: ReturnType<typeof firstPasture>) {
  const i = m.flock.findIndex(({ name }) => name === settings.grazer)
  const watching = p.sheep[i]
  const at = watching ?? { x: Number(settings.x), z: Number(settings.z) }
  const who = watching ? m.flock[i].name : 'Two bells'
  const feeding = p.sheep.filter((a) => a.chew > 0).length
  return { at, label: who + ' · ' + feeding + ' grazing' }
}
