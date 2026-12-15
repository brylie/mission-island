import { sounding } from '../bird-phrase.ts'
import { pagePull, jayTag, gullTag, postSeats, type Stop, type GuestBook } from '../post-perches.ts'
import type { Weather } from '../protocol.ts'
import { seededRandom } from '../seeded-random.ts'
import { daySeconds, isNight } from '../weather.ts'
import { distance } from '../world.ts'
import type { WoodAnimal } from './forest-life.ts'
import { approach, turn } from './post-flight.ts'
import { nearestVisitor, type Visitor } from './roe-trail.ts'

const young = 2
export const maxFamiliarity = 6
const check = 1.65
const pause = 5.18
const inspect = 3.64
const keep = 8.1
const wait = 12.62
const weatherhold = 0.62
const surprise = 0.38
const close = 1.74
const noWitness = 16
const leave = 0.21
const settle = 0.41
const gap = 1.17
const daybreak = 10
const teaTime = 15
const bias = 0.37
const noon = 0.14
const span = 0.058
const returnGap = daySeconds * span
const retreat = 0.64
const gullScare = 2.45
const spread = 1.82
const swivel = 0.29
const knock = 0.31
const songDelay = 1.41
const mewChance = 0.235
const changes = 1073
const stream = 7223
const home = ['roof', 'market', 'school', 'tea'] as const
const outside = ['eave', 'market', 'school'] as const

interface Street {
  now: number
  weather: Weather
  people: readonly Visitor[]
  staffed: boolean
  book: GuestBook
}

const shop = (pad: Stop) => pad === 'desk' || pad === 'rail' || pad === 'books'
function inspectDoor({ book, people }: Street) {
  const shyness = book.quiet < young ? close + gap : close
  return nearestVisitor(postSeats.books, people).gap < shyness
    || nearestVisitor(postSeats.rail, people).gap < shyness
    || nearestVisitor(postSeats.desk, people).gap < shyness
}

function visible(street: Street) {
  return street.staffed && nearestVisitor(postSeats.rail, street.people).gap >= close
}

function record(street: Street) {
  const { book, people, now } = street
  book.returned = now
  if (!visible(street)) return
  book.seen = now
  book.away = people.every((p) => distance(p, postSeats.rail) > noWitness)
}

function rests(pad: Stop, random: () => number, gull: boolean) {
  const jitter = random()
  if (gull) return keep + jitter * wait
  if (pad === 'rail') return gap + jitter
  if (pad === 'desk') return keep + jitter * inspect
  if (pad === 'books') return inspect + jitter * check
  return pause + jitter * inspect
}

function select<T>(choices: readonly T[], random: () => number) {
  return choices[Math.floor(random() * choices.length)]
}

function curious(street: Street, random: () => number) {
  const { hour, rain } = street.weather
  const morning = hour < daybreak || hour >= teaTime
  const shy = street.book.quiet < young
  const interest = bias + (morning ? bias : noon) + (shy ? noon : 0)
  if (street.now - (street.book.returned ?? -Infinity) < returnGap) return false
  return random() < interest - rain * surprise
}

function high(pad: Stop, gull: boolean, busy: Stop, street: Street, random: () => number): Stop {
  const free = (choice: Stop) => choice !== pad && choice !== busy
  if (gull) return select(home.filter(free), random)
  if (pad === 'tea' && free('roof')) return 'roof'
  const eager = !inspectDoor(street) && street.weather.rain < weatherhold && curious(street, random)
  if (pad === 'eave' && eager) return 'books'
  if (pad !== 'tea' && free('eave') && eager) return 'eave'
  const choices = pad === 'eave' ? outside : home
  return select(choices.filter(free), random)
}

function lodger(gull: boolean, seed: number) {
  const random = seededRandom(seed)
  const calls = seededRandom(seed + stream)
  let mew = false
  let pad: Stop = gull ? 'market' : 'eave'
  let before: Stop = pad
  let age = 0, duration = rests(pad, random, gull)
  let trip: ReturnType<typeof approach> | undefined
  let singing = false, paid = false, met = false, first = false
  let bearing = postSeats[pad].heading
  const character = gull ? { id: gullTag, species: 'gull' } as const : { id: jayTag, species: 'jay' } as const

  function go(next: Stop) {
    trip = approach(pad, next, bearing, gull)
    age = 0
  }

  function arrive(room: Stop, quiet: boolean) {
    before = pad
    pad = room
    trip = undefined
    age = 0
    duration = rests(pad, random, gull)
    paid = met = false
    mew = gull && !quiet && calls() < mewChance
    bearing = postSeats[pad].heading
    singing = !gull && !shop(pad) && !quiet && random() < knock
  }

  function decide(street: Street, busy: Stop, quiet: boolean, risk: boolean) {
    if (shop(pad)) {
      if ((quiet || risk) && age > leave) go(pad === 'books' ? 'eave' : pad === 'desk' ? 'rail' : 'books')
      else if (age >= duration) {
        if (pad === 'desk') go('rail')
        else if (pad === 'rail') go(before === 'books' ? 'desk' : 'books')
        else {
          const recent = street.now - (street.book.returned ?? -Infinity) < returnGap
          go(before === 'rail' || recent || street.book.quiet < young || random() > retreat ? 'eave' : 'rail')
        }
      }
      return
    }
    if (quiet || (age < duration && !risk)) return
    go(high(pad, gull, busy, street, random))
  }

  function settleAt(street: Street, quiet: boolean, risk: boolean) {
    if (risk || quiet || age < check) return
    if (pad === 'books' && !paid && before === 'eave') {
      street.book.quiet = Math.min(maxFamiliarity, street.book.quiet + 1)
      paid = true
    }
    if (pad === 'desk' && age >= pagePull && !met) {
      record(street)
      met = true
    }
  }

  function rest(quiet: boolean, activity: string) {
    const spot = postSeats[pad]
    const facing = pad === 'rail' && before === 'desk' ? -Math.PI * retreat : spot.heading
    const lookingBack = Math.min(1, Math.max(0, age - pagePull - settle))
    const swivelBy = pad === 'desk' ? -spread * lookingBack : swivel * Math.sin(age * retreat)
    const target = facing - swivelBy
    bearing = turn(bearing, target, surprise)
    return { ...spot, heading: bearing, activity: quiet ? 'sheltering' : activity, speed: 0, phrase: age }
  }

  function reading() {
    return first ? 'reading' : 'browsing'
  }

  function cruising() {
    if (trip) return { ...character, ...trip.sample(age) }
  }
  function available(other?: WoodAnimal) {
    if (shop(pad) || !other) return true
    if (other.activity !== 'flying') return true
    return other.y < postSeats.books.y + spread
  }

  function step(street: Street, dt: number, neighbor: WoodAnimal | undefined, reserved: Stop): WoodAnimal {
    const quiet = isNight(street.weather.hour) || street.weather.rain >= weatherhold
    age += dt
    if (trip && age >= trip.duration) {
      first = street.book.returned === undefined
      arrive(trip.to, quiet)
    }
    const next = cruising()
    if (next) return next
    if (singing && sounding('calling', age)) return { ...character, ...rest(false, 'calling') }
    singing = false
    const nearGull = !gull && neighbor && distance(neighbor, postSeats[pad]) < gullScare && Math.abs(neighbor.y - postSeats[pad].y) < spread
    const risk = Boolean(nearGull || (shop(pad) && inspectDoor(street)))
    settleAt(street, quiet, risk)
    if (age >= leave && available(neighbor)) decide(street, reserved, quiet, risk)
    const takeOff = cruising()
    if (takeOff) return takeOff
    if (mew && !quiet && age >= songDelay && sounding('mewing', age - songDelay))
      return { ...character, ...rest(false, 'mewing'), phrase: age - songDelay }
    const activity = risk ? 'alert' : pad === 'desk' ? reading() : age < settle ? 'alighting' : 'watching'
    return { ...character, ...rest(quiet, activity) }
  }
  return { step, claim: () => trip?.to ?? pad }
}

export function visitingBirds(now: number, book: GuestBook) {
  const seed = Math.floor(now / daySeconds) + stream + changes * book.quiet
  const jay = lodger(false, seed)
  const gull = lodger(true, seed + changes)
  let last: WoodAnimal | undefined
  return (street: Street, dt: number) => {
    const big = gull.step(street, dt, last, jay.claim())
    const small = jay.step(street, dt, big, gull.claim())
    last = small
    return [small, big]
  }
}
