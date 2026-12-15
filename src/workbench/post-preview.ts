import { postSeats, type GuestBook } from '../post-perches.ts'
import type { Values } from './subject.ts'
import type { Weather } from '../protocol.ts'
import { visitingBirds } from '../simulation/post-life.ts'
import type { ForestFrame } from '../simulation/forest-life.ts'
import { stepS } from '../habitat/habitat-state.ts'
import { residentAt, secondsAtIslandHour } from '../residents/schedule.ts'
import { tove } from '../worlds/starter/residents/tove.ts'

const nudge = 0.00001
const market = 6.7
const confident = 3

export function previewDesk() {
  let key = ''
  let book: GuestBook, visit: ReturnType<typeof visitingBirds>
  let tick = 0
  let frame: ForestFrame
  return (time: number, settings: Values, weather: Weather) => {
    if (!settings.postCover) return
    const next = [settings.postCover, settings.familiar, weather.hour, weather.rain].join('/')
    const target = Math.floor((time + nudge) / stepS)
    const now = secondsAtIslandHour(weather.hour)
    if (tick > target || next !== key) {
      key = next
      tick = 0
      book = { quiet: settings.familiar ? confident : 0 }
      visit = visitingBirds(now, book)
      frame = { animals: [], tracks: [] }
    }
    const observer = { x: postSeats.rail.x, z: postSeats.rail.z - (settings.postCover === 'busy' ? 0 : market), noise: 0 }
    const people = settings.postCover === 'empty' ? [] : [observer]
    const staffed = residentAt(tove.schedule, { islandTime: now, gateRepair: { stage: 'sagging', pinHolder: null } }).stop === 'work'
    while (tick < target) {
      frame = { animals: visit({ now: now + ++tick * stepS, book, people, staffed, weather }, stepS), tracks: [] }
    }
    const bird = frame.animals[0]
    const record = book.seen !== undefined ? 'Tove noticed' : book.returned !== undefined ? 'Ribbon loose' : 'Ribbon tucked'
    const reason = [bird?.activity, record, staffed ? 'At work' : 'Away'].filter(Boolean).join(' · ')
    return { frame, reason, book }
  }
}
