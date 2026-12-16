import { pierCircuit, pilingVisits } from '../assets/geometry/pier-gulls.ts'
import { gullAt, gullsSeekShelter, sampleGullFlight, type GullPerch } from '../gull-flight.ts'
import { starterGullPerches } from '../gull-sites.ts'
import { quarterTurnRadians } from '../math/angles.ts'
import type { Snapshot, Weather } from '../protocol.ts'
import { seededRandom } from '../seeded-random.ts'
import { dawnHour, motionTime } from '../weather.ts'
import { smoothRange } from '../wildlife-motion.ts'
import { crewSprintMultiplier, crewWalkSpeed, type Point } from '../world.ts'

// Publish intentions, not positions. Each listener / lens can sample the
// exact same arc every frame. This short-lived activity isn't a save field.
export interface PierVisit {
  depart?: number
  wet: boolean
  alert?: 'visitor' | 'oar' | 'flock'
}

const roosting = (hour: number) => hour < dawnHour || hour >= roostHour
type Harbor = Pick<Snapshot, 'islandTime' | 'dayMinutes' | 'weather' | 'skiff' | 'pier'> & { players: Pick<Snapshot['players'][number], 'id' | 'connected' | 'sleeping' | 'throwing' | 'seat' | 'x' | 'z'>[] }
const roostHour = 19.25
const westPosts = 2
const fairLapS = 17.8
const shortLapS = 13.4
const turnS = 1.48
const tailClearS = 0.64
const settleS = 1.36
const clockGrains = 100
const perchSeed = 7153
const shortStay = 0.68
const wander = 0.84
const wetStay = 1.64
const watchS = 0.28
const pauseS = 0.45
const echoS = 0.53
const hearNeighborM = 3.08
const boatReachM = 4.12
const paddleSpeed = 0.4
const suddenMotionM = 1.21
const strideSound = 0.4
const stepAllowanceMps = 0.1
const maxStrideMps = crewWalkSpeed * crewSprintMultiplier + stepAllowanceMps
const lastDepartureS = 0.32
const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z)
const lap = (index: number, wet: boolean) => (wet ? shortLapS : fairLapS) * pilingVisits[index].reach

function nextVisit(index: number, time: number, wet: boolean, first: boolean, sunrise: boolean) {
  const { first: offset, stay } = pilingVisits[index]
  const dice = seededRandom(Math.round(time * clockGrains) + (index + 1) * perchSeed)
  const delay = first ? (sunrise ? Math.abs(offset) : offset) : stay * (shortStay + dice() * wander)
  return { depart: time + delay * (wet && delay > 0 ? wetStay : 1), wet }
}

export function approachPier(visit: PierVisit, time: number, index: number, alert: PierVisit['alert']): PierVisit {
  if (!alert || visit.depart === undefined) return visit
  const pause = watchS + pauseS * pilingVisits[index].tolerance + (alert === 'flock' ? echoS : 0)
  const depart = time + pause + turnS
  return visit.depart > depart ? { ...visit, depart, alert } : visit
}

function reaction(state: Harbor, index: number, time: number, previous: Map<number, Point>, dt: number) {
  const post = starterGullPerches[index]
  if (Math.abs(state.skiff.speed) > paddleSpeed && distance(post, state.skiff) < boatReachM) return 'oar'
  const { tolerance } = pilingVisits[index]
  for (const p of state.players) {
    if (!p.connected || p.sleeping || p.seat) continue
    const speed = distance(p, previous.get(p.id) ?? p) / dt
    const noise = speed > maxStrideMps ? 0 : Math.min(crewWalkSpeed, speed) * strideSound
    if (distance(p, post) < tolerance + (p.throwing ? suddenMotionM : noise)) return 'visitor'
  }
  // One hop only. A nervous bird can alarm its neighbor without emptying
  // the entire jetty in a chain reaction.
  if (state.pier?.some(({ alert, depart }, other) => other !== index && alert && alert !== 'flock'
    && depart !== undefined && time >= depart && time - depart < lastDepartureS
    && distance(post, starterGullPerches[other]) < hearNeighborM)) return 'flock'
}

export function createPierGulls() {
  const previous = new Map<number, Point>()
  return (state: Harbor, dt: number, jump = false): PierVisit[] => {
    const time = motionTime(state)
    const { hour } = state.weather
    const dark = roosting(hour)
    const wet = gullsSeekShelter(state.weather)
    if (jump) previous.clear()
    const visits = starterGullPerches.map((_, index) => {
      const current = jump ? undefined : state.pier?.[index]
      if (current?.depart !== undefined) {
        const since = time - current.depart
        if (since >= -turnS && since < lap(index, current.wet) + settleS) return current
        if (since < 0 && !dark) {
          const visit = current.wet === wet ? current : { ...current, wet }
          return approachPier(visit, time, index, reaction(state, index, time, previous, dt))
        }
      }
      if (dark) return { wet: true }
      return nextVisit(index, time, wet, current?.depart === undefined, !!current)
    })
    previous.clear()
    for (const p of state.players) if (p.connected && !p.sleeping && !p.seat) previous.set(p.id, { x: p.x, z: p.z })
    return visits
  }
}

export function pierGull(time: number, index: number, perch: GullPerch, weather: Weather, weatherAt?: (time: number) => Weather, visit?: PierVisit) {
  if (!visit) return gullAt(time, index, perch, weather, weatherAt)
  const sign = index < westPosts ? -1 : 1
  const { depart, wet, alert } = visit
  const { turn, reach } = pilingVisits[index]
  const age = depart === undefined ? -Infinity : time - depart
  const duration = lap(index, wet)
  const pose = sampleGullFlight(age, index, { ...perch, heading: quarterTurnRadians }, 0, duration, wet, depart === undefined, pierCircuit, reach)
  const turning = smoothRange(-turnS, -tailClearS, age)
  const facing = -quarterTurnRadians + turn
  const landed = smoothRange(0, settleS, age - duration)
  const heading = age < 0
    ? facing + (quarterTurnRadians - facing) * turning
    : age >= duration ? -quarterTurnRadians + turn * landed : pose.heading
  const attentive = alert ? smoothRange(-turnS - watchS, -turnS, age) * (1 - turning) : 0
  return {
    ...pose,
    x: perch.x + sign * (pose.x - perch.x),
    heading: sign * heading,
    bank: sign * pose.bank,
    pivot: Math.sin(Math.PI * turning),
    attentive,
  }
}

// Precompute one sequence per fixed sky. Repeat only after a whole
// number of landings. Scrubbing even a very late shot is constant work.
const sequenceLength = 6
function reviewSequence(index: number, wet: boolean) {
  const length = lap(index, wet) + settleS
  const visits = [nextVisit(index, 0, wet, true, false)]
  for (let i = 1; i <= sequenceLength; i++) {
    visits.push(nextVisit(index, visits[i - 1].depart + length, wet, false, false))
  }
  const end = visits.pop()!
  const first = visits[0].depart
  const period = end.depart - first
  return (time: number) => {
    const shift = Math.max(0, Math.floor((time - first) / period)) * period
    const visit = visits.find((v) => time - shift < v.depart + length) ?? end
    return { depart: visit.depart + shift, wet }
  }
}

const quiet = pilingVisits.map((_, i) => reviewSequence(i, false))
const sheltered = pilingVisits.map((_, i) => reviewSequence(i, true))
export function quietPier(time: number, weather: Weather): PierVisit[] {
  if (roosting(weather.hour)) return pilingVisits.map(() => ({ wet: true }))
  return (gullsSeekShelter(weather) ? sheltered : quiet).map((visit) => visit(time))
}
