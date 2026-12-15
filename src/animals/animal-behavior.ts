import { animalBehaviors, type AnimalId } from './animal-catalog.ts'
import type { AnimalBehavior, BehaviorState, Condition, Reaction } from '../assets/recipes/animal-motion.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { seededRandom } from '../seeded-random.ts'
import { isNight } from '../weather.ts'
import type { Point } from '../world.ts'
import { animalClips, blendPose, clipPose, clipSpeed, type AnimalPose } from './animal-pose.ts'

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
const half = 0.5
const fullTurn = Math.PI + Math.PI
const wanderTurnShare = 0.6
const wanderTurnPeriodS = 2.5
const homePull = 0.85
// How far a simulation's speed may slow or hurry a travelling clip before the legs look wrong.
const maxPace = 2
// Below this share of a clip's stride speed the animal counts as stopped and stands instead of stepping on the spot.
const stoppedShare = 0.2
const speedSmoothingS = 0.3

// Measures how fast something travels from the distance it moved each frame. A simulation moves its
// animals in steps several frames apart, so the raw per-frame speed is zero, zero, zero, then a jump.
// This averages over about a third of a second, and gives the same answer at any frame rate.
export function createSpeedMeter() {
  let speed: number | undefined
  return (movedM: number, elapsedS: number) => {
    if (elapsedS <= 0) return speed
    const sample = movedM / elapsedS
    speed = speed === undefined ? sample : speed + (sample - speed) * (1 - Math.exp(-elapsedS / speedSmoothingS))
    return speed
  }
}

export const animalBehavior = (id: AnimalId): AnimalBehavior => animalBehaviors[id]
// The island has one clock: an animal's day is the weather's day.
export const isDaylight = (hour: number) => !isNight(hour)

function holds(when: Condition, at: Point, { threat, hour, rain }: AnimalStimuli) {
  const range = threat ? Math.hypot(threat.x - at.x, threat.z - at.z) : Infinity
  return (when.threatWithinM === undefined || range <= when.threatWithinM)
    && (when.threatBeyondM === undefined || range > when.threatBeyondM)
    && (when.daylight === undefined || when.daylight === isDaylight(hour))
    && (when.rainAbove === undefined || rain > when.rainAbove)
    && (when.rainBelow === undefined || rain <= when.rainBelow)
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

interface Refuge {
  radius: number
  settle: string
}

export function createAnimalRun(id: AnimalId, seed: number, home: Point = { x: 0, z: 0 }, refuge?: Refuge) {
  const behavior = animalBehavior(id)
  const states: Readonly<Record<string, BehaviorState>> = behavior.states
  const reactions: readonly Reaction[] = behavior.reactions
  let random = seededRandom(seed)
  let clock = 0
  let dwellS = 0
  let drift = 0
  let now: AnimalSnapshot
  let cornered = false

  function enter(state: string, cue?: string) {
    const [shortest, longest] = states[state].dwellS
    dwellS = shortest + random() * (longest - shortest)
    now = { ...now, previous: now.state, state, sinceS: 0, cue }
  }
  function reset() {
    random = seededRandom(seed)
    clock = 0
    cornered = false
    now = { state: behavior.start, previous: behavior.start, sinceS: 0, x: home.x, z: home.z, heading: random() * fullTurn }
    enter(behavior.start)
    drift = 0
  }
  function decide(stimuli: AnimalStimuli) {
    // A state lasts at least one blend, which doubles as a reaction time and keeps poses from snapping.
    if (now.sinceS < transitionSeconds(id, now.previous, now.state)) return
    const reactionFrom = (name: string) => reactions.find(({ when, from }) => (!from || from.includes(name)) && holds(when, now, stimuli))
    if (cornered) {
      // A walker between us and home blocks the retreat. If they
      // approach from the bank instead, leap back into the pocket.
      const p = stimuli.threat
      const inward = p && (p.x - now.x) * (home.x - now.x) + (p.z - now.z) * (home.z - now.z)
      if (inward && inward > 0 && reactionFrom(now.state)) return
      cornered = false
    }
    const reaction = reactionFrom(now.state)
    if (reaction && reaction.to !== now.state) return enter(reaction.to, reaction.cue)
    const state = states[now.state]
    const held = reaction !== undefined || [state.holdWhile ?? []].flat().some((when) => holds(when, now, stimuli))
    if (held || now.sinceS < dwellS) return
    // If the next state would be sent straight on again, go there directly: a disturbed sleeper settles
    // back down without a step of travel in between.
    const next = pick(state.next, random())
    const onward = reactionFrom(next)
    if (onward && onward.to !== now.state) enter(onward.to, onward.cue)
    else enter(next)
  }
  function steer({ movement }: BehaviorState, threat: Point | undefined) {
    const fromHome = Math.hypot(now.x - home.x, now.z - home.z)
    const homeward = Math.atan2(home.x - now.x, home.z - now.z)
    const limit = behavior.turnRadPerS * stepS
    // Only an animal that is watching or fleeing a walker turns for them. A grazing one keeps its heading.
    if (threat && (movement === 'face' || movement === 'away')) {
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
    if (refuge && Math.hypot(now.x - home.x, now.z - home.z) > refuge.radius) {
      now.x -= Math.sin(now.heading) * speed * stepS
      now.z -= Math.cos(now.heading) * speed * stepS
      now.heading = Math.atan2(home.x - now.x, home.z - now.z)
      cornered = true
      enter(refuge.settle, 'reached cover')
    }
  }
  reset()

  return {
    position: (): Point => ({ x: now.x, z: now.z }),
    // Advances to `time`. Asking for an earlier time replays from the start, so scrubbing stays exact.
    at(time: number, stimuli: AnimalStimuli): AnimalSnapshot {
      if (time < clock) reset()
      while (clock + stepS <= time) step(stimuli)
      // Time since the last whole step is added back, so blends do not advance in steps.
      return { ...now, sinceS: now.sinceS + time - clock }
    },
  }
}

// Take time over a quiet head dip and lift. Leave the startle and
// travelling transitions responsive to activity in the clearing.
function transitionSeconds(id: AnimalId, before: string, after: string) {
  const { blendS, browseBlendS } = animalBehavior(id)
  const browsing = (after === 'grazing' && before !== 'resting') || (before === 'grazing' && after === 'watching')
  return before !== after && browsing && browseBlendS ? browseBlendS : blendS
}

export function snapshotPose(id: AnimalId, snapshot: AnimalSnapshot, time: number) {
  const { states } = animalBehavior(id)
  const blendS = transitionSeconds(id, snapshot.previous, snapshot.state)
  const target = clipPose(id, states[snapshot.state].clip, time)
  if (snapshot.sinceS >= blendS || snapshot.previous === snapshot.state) return target
  const source = clipPose(id, states[snapshot.previous].clip, time)
  // The stride settles at its usual pace, even on a leisurely dip.
  const bodyS = source.speed ? animalBehavior(id).blendS : blendS
  return blendPose(id, source, target, smoothstep(snapshot.sinceS / blendS), smoothstep(snapshot.sinceS / bodyS))
}

// Poses an animal whose behaviour is decided elsewhere, such as by a habitat simulation. It remembers the
// last state it was given and cross-fades from it, holds each state for at least the blend time so a
// quick change of mind cannot snap, and plays a travelling clip at the pace of the animal's real speed
// (smoothed by createSpeedMeter) so its feet keep their grip. A state the animal does not have is an error, not a silent fallback.
export function createPoseBlender(id: AnimalId) {
  const { states, start, stopped, blendS } = animalBehavior(id)
  let interrupted: AnimalPose | undefined
  let state: string | undefined
  let previous = start
  let changedAt = 0
  let last = 0
  let phase = 0
  const first = (movement: string) => Object.keys(states).find((name) => states[name].movement === movement)
  const standing = stopped ?? first('still') ?? first('face') ?? start
  // An animal stopped while fleeing is cornered: it faces the threat rather than going back to feeding.
  const cornered = first('face') ?? standing
  const strideSpeed = (name: string) => clipSpeed(animalClips(id)[states[name].clip])
  return (asked: string, time: number, speedMps?: number) => {
    if (!(asked in states)) throw new Error(`${id} has no "${asked}" state to pose`)
    // An animal the simulation has stopped, whatever it calls the behaviour, stands rather than stepping on the spot.
    const wanted = speedMps !== undefined && speedMps < strideSpeed(asked) * stoppedShare ? (states[asked].movement === 'away' ? cornered : standing) : asked
    if (state === undefined || time < last) {
      interrupted = undefined
      state = previous = wanted
      changedAt = -Infinity
      phase = last = time
    }
    else if (wanted !== state && time - changedAt >= blendS) {
      // A passer-by can interrupt a leisurely browse. Take off from
      // this exact pose instead of waiting for the whole dip to finish.
      interrupted = !interrupted && time - changedAt < transitionSeconds(id, previous, state)
        ? snapshotPose(id, { state, previous, sinceS: time - changedAt, x: 0, z: 0, heading: 0 }, phase)
        : undefined
      previous = state
      state = wanted
      changedAt = time
    }
    const clipMps = strideSpeed(state)
    const pace = speedMps === undefined || clipMps === 0 ? 1 : Math.min(maxPace, speedMps / clipMps)
    phase += (time - last) * pace
    last = time
    if (interrupted) {
      const weight = smoothstep((time - changedAt) / blendS)
      return blendPose(id, interrupted, clipPose(id, states[state].clip, phase), weight)
    }
    return snapshotPose(id, { state, previous, sinceS: time - changedAt, x: 0, z: 0, heading: 0 }, phase)
  }
}
