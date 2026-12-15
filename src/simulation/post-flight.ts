import { smoothstep } from '../math/smoothstep.ts'
import { postSeats, type Pad, type Stop } from '../post-perches.ts'
import { distance } from '../world.ts'

const spreadTime = 0.39
const steeringTime = 0.34
const far = 7.3
const climb = 0.31
const high = 2.67
const swoop = 1.458
const hop = 0.197
const flutter = 0.577
const fold = 0.217
const street = 1.17
const turnIn = 0.225
const pause = 0.91
const sky = 0.111
const slope = 0.97

export function turn(a: number, b: number, time: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * smoothstep(time)
}

export function approach(from: Stop, to: Stop, heading: number, gull: boolean) {
  const a = postSeats[from], b = postSeats[to]
  const across = distance(a, b)
  const length = Math.hypot(across, b.y - a.y)
  const short = from === 'rail' || to === 'rail'
  const dive = !short && (from === 'books' || to === 'books')
  const near = !short && !dive && across < high
  const into = to === 'desk', out = from === 'desk'
  const duration = short ? flutter : dive ? swoop : near ? pause : spreadTime + length / far
  const rise = short ? hop : dive ? flutter : near ? slope : high + across * climb
  const route = Math.atan2(b.x - a.x, b.z - a.z)
  const bow = dive ? street : (into || out) ? turnIn : 0
  const tilt = Math.sign(Math.sin(route - heading))
  function point(t: number) {
    const arc = Math.sin(t * Math.PI)
    const x = a.x + (b.x - a.x) * t
    const y = a.y + (b.y - a.y) * t + rise * arc
    const z = a.z + (b.z - a.z) * t - arc * bow
    return { x, y, z }
  }
  function frame(t: number, start: number, finish: number, at: Omit<Pad, 'heading'>) {
    const along = Math.atan2(b.x - a.x, b.z - a.z - bow * Math.PI * Math.cos(t * Math.PI))
    const entering = turn(heading, along, start / steeringTime)
    const bearing = turn(entering, b.heading, 1 - finish / steeringTime)
    const spread = smoothstep(Math.min(start, finish) / spreadTime)
    const lean = tilt * spread * Math.cos(Math.PI * t) * (gull ? sky : fold)
    return { ...at, heading: bearing, spread: short ? spread * fold : spread, lean, speed: length / duration, activity: short ? 'hopping' : 'flying' }
  }
  function sample(age: number) {
    const fraction = Math.min(1, age / duration)
    const t = short || dive ? smoothstep(fraction) : fraction
    return frame(t, age, duration - age, point(t))
  }
  return { to, duration, sample }
}
