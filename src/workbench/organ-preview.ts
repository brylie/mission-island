import { goldfinch as g, organKit } from '../assets/geometry/goldfinch.ts'
import { cartPose, emptyCart, emptySong, rollCart, type MusicFrame } from '../goldfinch.ts'
import { tickSeconds } from '../simulation/host-clock.ts'
import { daySeconds } from '../weather.ts'
import { offset } from '../world.ts'
import type { Values } from './subject.ts'

const pickup = 4
const call = 1
const loose = 1.25
const precision = 2
const sign = { name: 'Guest', id: 0 }
export const organDuration = 35

// Replay at host cadence. Each virtual walker pulls to the same reach the
// game allows, with the selected bearing across the axle.
export function previewOrgan() {
  let key = '', ticks = 0, song = emptySong(), cart = emptyCart()
  function reset() {
    ticks = 0
    song = emptySong()
    cart = emptyCart()
  }
  return (time: number, values: Values) => {
    const stall = values.musicBox === 'market'
    const along = Number(values.pullAcross)
    const target = Math.floor(Math.max(0, Math.min(time, organDuration) - pickup) / tickSeconds)
    const next = [values.musicBox, along, values.pulley, values.harmony].join('/')
    if (next !== key || ticks > target) reset()
    key = next
    if (stall) {
      song.home = song.free = 0
      song.along = g.stage
      cart.chorus = values.harmony && time >= call ? call : undefined
    }
    else if (values.musicBox !== 'waiting') {
      if (values.pulley) song.line = sign
      while (ticks < target && song.free === undefined) {
        const d = Math.min(g.tether, loose + ticks * tickSeconds * g.walking)
        const traces = g.handles.map((x, i) => i && values.musicBox === 'solo' ? undefined : offset(cartPose(song), x + Math.sin(along) * d, g.pad + d * Math.cos(along)))
        rollCart(song, cart, traces, tickSeconds)
        ticks++
        if (song.along >= g.stage) {
          song.free = pickup + ticks * tickSeconds
          cart.speed = 0
        }
      }
    }
    cart.reply = !stall && song.free !== undefined ? song.free : time >= call ? call : undefined
    const sample: MusicFrame = { song, cart, time, now: time + daySeconds, hour: Number(values.hour) }
    if (stall && values.performers) {
      sample.rehearsal = true
      const keys = organKit.keysAtMarket
      const solo = !values.harmony && time >= call && time < call + g.call
      sample.watching = { x: g.market.x - (solo ? keys.reachX : 0), z: g.market.z + keys.threshold }
    }
    if (!stall) sample.whistle = call
    const label = stall
      ? 'Market · ' + (values.harmony ? 'duet' : 'low part')
      : song.along.toFixed(precision) + ' m · ' + (song.free ? 'free at ' + song.free.toFixed(precision) + ' s' : cart.speed.toFixed(precision) + ' m/s')
    return { sample, centre: stall ? g.market : cartPose(song), label }
  }
}
