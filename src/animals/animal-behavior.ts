import { animalBehaviors, type AnimalId } from './animal-catalog.ts'
import type { AnimalBehavior, BehaviorState, Condition, Reaction } from '../assets/recipes/animal-motion.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { seededRandom } from '../seeded-random.ts'
import type { Point } from '../world.ts'
import { animalClips, blendPose, clipPose, clipSpeed } from './animal-pose.ts'

// One animal's behaviour: a state machine stepped at a fixed rate from a seed and what it senses
// (docs/craft/animal-kit.md). The same seed and stimuli always give the same run.

export interface AnimalStimuli {
  // The nearest walker, if any.
  threat?: Point
  hour: number
  rain: number
}

export interface AnimalSnapshot {
  state: string
  previous: string
  sinceS: number
  // Why it entered this state: a reaction's cue, or undefined when the last state simply ran out.
  cue?: string
  x: number
  z: number
  heading: number
}

const stepsPerSecond = 60
const stepS = 1 / stepsPerSecond
const dawnHour = 5.5
const duskHour = 20.5
const half = 0.5
const fullTurn = Math.PI + Math.PI
const wanderTurnShare = 0.6
const wanderTurnPeriodS = 2.5
const homePull = 0.85

export const animalBehavior = (id: AnimalId): AnimalBehavior => animalBehaviors[id]
export const isDaylight = (hour: number) => hour >= dawnHour && hour < duskHour

function holds(when: Condition, at: Point, { threat, hour, rain }: AnimalStimuli) {
  const range = threat ? Math.hypot(threat.x - at.x, threat.z - at.z) : Infinity
  return (when.threatWithinM === undefined || range <= when.threatWithinM)
    && (when.threatBeyondM === undefined || range > when.threatBeyondM)
    && (when.daylight === undefined || when.daylight === isDaylight(hour))
    && (when.rainAbove === undefined || rain > when.rainAbove)
}

function pick(weights: Readonly<Record<string, number>>, roll: number) {
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0)
  let left = roll * total
  for (const [name, weight] of Object.entries(weights)) {
    left -= weight
    if (left < 0) return name
  }
  return Object.keys(weights)[0]
}

const turnToward = (heading: number, target: number, limit: number) => {
  const turn = Math.atan2(Math.sin(target - heading), Math.cos(target - heading))
  return heading + Math.max(-limit, Math.min(limit, turn))
}

export function createAnimalRun(id: AnimalId, seed: number, home: Point = { x: 0, z: 0 }) {
  const behavior = animalBehavior(id)
  const states: Readonly<Record<string, BehaviorState>> = behavior.states
  const reactions: readonly Reaction[] = behavior.reactions
  let random = seededRandom(seed)
  let clock = 0
  let dwellS = 0
  let drift = 0
  let now: AnimalSnapshot

  function enter(state: string, cue?: string) {
    const [shortest, longest] = states[state].dwellS
    dwellS = shortest + random() * (longest - shortest)
    now = { ...now, previous: now.state, state, sinceS: 0, cue }
  }
  function reset() {
    random = seededRandom(seed)
    clock = 0
    now = { state: behavior.start, previous: behavior.start, sinceS: 0, x: home.x, z: home.z, heading: random() * fullTurn }
    enter(behavior.start)
    drift = 0
  }
  function decide(stimuli: AnimalStimuli) {
    // A state lasts at least one blend, which doubles as a reaction time and keeps poses from snapping.
    if (now.sinceS < behavior.blendS) return
    const reaction = reactions.find(({ when, from }) => (!from || from.includes(now.state)) && holds(when, now, stimuli))
    if (reaction && reaction.to !== now.state) return enter(reaction.to, reaction.cue)
    const state = states[now.state]
    const held = reaction !== undefined || (state.holdWhile !== undefined && holds(state.holdWhile, now, stimuli))
    if (!held && now.sinceS >= dwellS) enter(pick(state.next, random()))
  }
  function steer({ movement }: BehaviorState, threat: Point | undefined) {
    const fromHome = Math.hypot(now.x - home.x, now.z - home.z)
    const homeward = Math.atan2(home.x - now.x, home.z - now.z)
    const limit = behavior.turnRadPerS * stepS
    if (threat && movement !== 'wander') {
      const toThreat = Math.atan2(threat.x - now.x, threat.z - now.z)
      now.heading = turnToward(now.heading, movement === 'away' ? toThreat + Math.PI : toThreat, limit)
    }
    else if (movement === 'wander') {
      // Meander on a slow seeded drift, and turn for home near the edge of the range.
      if (Math.floor(clock / wanderTurnPeriodS) !== Math.floor((clock - stepS) / wanderTurnPeriodS)) drift = (random() - half) * wanderTurnShare
      now.heading = fromHome > behavior.rangeM * homePull ? turnToward(now.heading, homeward, limit) : now.heading + drift * limit
    }
  }
  function step(stimuli: AnimalStimuli) {
    clock += stepS
    now.sinceS += stepS
    decide(stimuli)
    const state = states[now.state]
    steer(state, stimuli.threat)
    if (state.movement === 'still' || state.movement === 'face') return
    const settled = smoothstep(now.sinceS / behavior.blendS)
    const speed = clipSpeed(animalClips(id)[state.clip]) * settled
    now.x += Math.sin(now.heading) * speed * stepS
    now.z += Math.cos(now.heading) * speed * stepS
  }
  reset()

  return {
    // Advances to `time`. Asking for an earlier time replays from the start, so scrubbing stays exact.
    at(time: number, stimuli: AnimalStimuli): AnimalSnapshot {
      if (time < clock) reset()
      while (clock + stepS <= time) step(stimuli)
      // Time since the last whole step is added back, so blends do not advance in steps.
      return { ...now, sinceS: now.sinceS + time - clock }
    },
  }
}

export function snapshotPose(id: AnimalId, snapshot: AnimalSnapshot, time: number) {
  const { states, blendS } = animalBehavior(id)
  const target = clipPose(id, states[snapshot.state].clip, time)
  if (snapshot.sinceS >= blendS || snapshot.previous === snapshot.state) return target
  return blendPose(clipPose(id, states[snapshot.previous].clip, time), target, smoothstep(snapshot.sinceS / blendS))
}

// Poses an animal whose behaviour is decided elsewhere, such as by a habitat simulation: it remembers
// the last behaviour it was given and cross-fades from it. An unknown behaviour plays the starting state.
export function createPoseBlender(id: AnimalId) {
  const { states, start } = animalBehavior(id)
  let state: string | undefined
  let previous = start
  let changedAt = 0
  return (behavior: string, time: number) => {
    const next = behavior in states ? behavior : start
    if (state === undefined || time < changedAt) {
      state = previous = next
      changedAt = -Infinity
    }
    else if (next !== state) {
      previous = state
      state = next
      changedAt = time
    }
    return snapshotPose(id, { state, previous, sinceS: time - changedAt, x: 0, z: 0, heading: 0 }, time)
  }
}
