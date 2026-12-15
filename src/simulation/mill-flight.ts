import { crestSings } from '../bird-phrase.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { millNook } from '../mill-nook.ts'
import { bedAge, mossGrowth, type Rill } from '../moss-rill.ts'
import { groundHeight } from '../terrain.ts'
import type { Weather } from '../protocol.ts'
import { daySeconds, isNight } from '../weather.ts'
import { distance } from '../world.ts'
import { nearestVisitor, type Visitor } from './roe-trail.ts'
import type { WoodAnimal } from './forest-life.ts'

type Spot = { x: number, y: number, z: number, heading: number }
type Nook = NonNullable<ReturnType<typeof millNook>>
type Station = 'pine' | 'moss' | 'door' | 'retreat'
const name = 'crested-tit'
const id = 'mill/crest'
const wings = 0.21
const pine = 5.2
const moss = 3.8
const door = 4.7
const retreat = 6.1
const changeBranch = 12.4
const nursery = 13.7
const variation = 6.41
const stay = { pine, moss, door, retreat }
const slight = 0.61
const speed = 5.4
const rain = 0.68
const take = 1.78
const tuck = 1.41
const gap = 3.6
const turn = 0.43
const near = 0.65
const arc = 1.34
const escape = 0.29
const wait = 2.71
const first = 2.6
const sway = 0.56
const lowArc = 1.35

function yaw(a: number, b: number, t: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * smoothstep(t)
}

function glide(from: Spot, to: Spot, t: number, duration: number, bend: number) {
  const age = Math.min(1, t / duration)
  const n = Math.sin(age * Math.PI)
  const along = Math.atan2(to.x - from.x, to.z - from.z)
  const heading = yaw(yaw(from.heading, along, t / turn), to.heading, 1 - (duration - t) / turn)
  const x = from.x + (to.x - from.x) * age + Math.cos(along) * n * bend
  const z = from.z + (to.z - from.z) * age - Math.sin(along) * n * bend
  const spread = smoothstep(Math.min(t, duration - t) / wings)
  const y = Math.max(groundHeight({ x, z }) + spread * near, from.y + (to.y - from.y) * age + n * arc)
  return { x, y, z, heading, spread }
}

function feedingPatch(nook: Nook, rill: Rill | undefined, now: number, visit: number, nearest: (p: Spot) => number) {
  if (!rill) return
  const choices = nook.lots.filter((lot, i) => mossGrowth(bedAge(rill, i, now)).ready && nearest(lot) >= gap)
  return choices.length ? choices[visit % choices.length] : undefined
}

function canTrill(station: Station, tuft: boolean, danger: boolean, quiet: boolean) {
  return station === 'pine' && !tuft && !danger && !quiet
}

export function millFlight() {
  let index = 0, age = 0, waitHere = first
  let station: Station = 'pine'
  let perch: Spot | undefined
  let trip: { to: Spot, target: Station, duration: number, bend: number } | undefined
  let tuft = false, singing = false

  return (dt: number, now: number, weather: Weather, visitors: Visitor[], rill?: Rill): WoodAnimal | undefined => {
    const nook = millNook()
    if (!nook) return
    const { lookout, seat } = nook
    const quiet = isNight(weather.hour) || weather.rain >= rain
    perch ??= lookout
    age += dt
    function fly(to: Spot, target: Station) {
      if (!perch) return
      const length = Math.hypot(distance(perch, to), perch.y - to.y)
      // Return on the same side of the adjacent trunk. The transverse
      // direction in glide reverses along with the flight heading.
      const bend = target === 'retreat' ? lowArc : station === 'retreat' ? -lowArc : sway
      trip = { to, target, duration: length / speed, bend }
      age = 0
    }

    if (trip && age >= trip.duration) {
      perch = trip.to
      station = trip.target
      trip = undefined
      age = 0
      index++
      const season = index * wait + Math.floor(now / daySeconds)
      waitHere = stay[station] + slight * Math.sin(season)
      if (station === 'pine' && rill?.lined !== undefined && !tuft) waitHere += nursery + variation * Math.cos(season)
    }
    const nearest = (at: Spot) => nearestVisitor(at, visitors).gap
    const danger = nearest(perch) < gap
    // Match the entire recorded phrase even when weather or approach
    // changes within a note. Don't begin partway if the visitor steps back.
    if (age === 0) singing = canTrill(station, tuft, danger, quiet)
    if (singing && crestSings(age))
      return { id, species: name, tuft, ...perch, activity: 'trilling', phrase: age, speed: 0 }
    singing = false
    if (!trip) decide(nook)
    function branches(origin: Nook) {
      const away = origin.retreat
      if (station === 'retreat') {
        if (!quiet && nearest(lookout) >= gap && (danger || age >= waitHere)) fly(lookout, 'pine')
        return true
      }
      if (station === 'pine') {
        if (quiet) return true
        const lazy = age > waitHere + changeBranch && !feedingPatch(origin, rill, now, index, nearest)
        if (away && nearest(away) >= gap && ((danger && age > escape) || lazy)) {
          fly(away, 'retreat')
          return true
        }
      }
      return false
    }
    function decide(origin: Nook) {
      if (branches(origin)) return
      if (station !== 'pine' && (quiet || danger) && age > escape) fly(lookout, 'pine')
      else if (age >= waitHere) {
        const feeding = feedingPatch(origin, rill, now, index, nearest)
        if (station === 'door') fly(lookout, 'pine')
        else if (station === 'moss') {
          if (nearest(seat) >= gap) fly(seat, 'door')
          else fly(lookout, 'pine')
        }
        else if (!quiet && !danger) {
          if (tuft && nearest(seat) >= gap) fly(seat, 'door')
          else if (!tuft && feeding) fly(feeding, 'moss')
        }
      }
    }

    const identity = { id, species: name, tuft } as const
    if (trip) return { ...identity, ...glide(perch, trip.to, age, trip.duration, trip.bend), speed, activity: 'flying' }
    let activity = quiet ? 'sheltering' : danger ? 'alert' : 'watching'
    if (station === 'moss') {
      if (age > take) tuft = true
      activity = tuft ? 'carrying' : 'gathering'
    }
    if (station === 'door') {
      if (age > tuck) tuft = false
      activity = tuft ? 'lining' : 'nested'
    }
    return { ...identity, ...perch, tuft, activity, speed: 0 }
  }
}
