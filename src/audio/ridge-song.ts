import { ridgeSong as r } from '../assets/audio/ridge-song.ts'
import { platforms, walks } from '../assets/geometry/curiosity.ts'
import { windBirds } from '../assets/geometry/wind-birds.ts'
import { atWalk } from '../curiosity-sites.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import type { Snapshot } from '../protocol.ts'
import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { stoneSong } from '../walks.ts'
import { calendarRate, motionTime } from '../weather.ts'
import type { WalkJournal } from '../walks.ts'
import { windRunner } from '../wind-runners.ts'
import { distance } from '../world.ts'
import { addMode, band, finish, recipeRate, samples, whiteNoise } from './dsp.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import type { Rendered } from './recipes.ts'

const rope = r.pitches.length
const firstAxle = rope + 1
const axles = windBirds.hands.map(({ x, y }) => ({
  ...atWalk('birds', [x, 0]),
  y: groundHeight(walks.birds) + y,
}))
// The amplitude envelope peaks midway through the note.
const midpoint = 0.5
const crest = r.duration * midpoint
const sources = platforms.pipes.map(([x, z, , h]) => {
  const at = atWalk('stones', [x, z])
  return { ...at, y: groundHeight(at) + r.height * h }
})
const perch = { ...atWalk('house'), y: platforms.house.level + r.seat }

function ropeSound(out: Float32Array, noise: Float32Array) {
  for (const [hz, decay, level] of r.wood) addMode(out, hz, decay, level)
  // The seat knocks first. The fibres catch and slip as the rope takes
  // the weight, then the short rising rub falls away again.
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / recipeRate
    const ease = (t - r.loose) / r.friction
    const tension = Math.exp(-ease * ease)
    const grain = Math.sin(t * r.judder * turn + r.slip * Math.sin(t * r.flutterHz * turn))
    phase += (r.strain + tension * r.flex) * (1 + r.grain * grain) * turn / recipeRate
    const fibre = r.pull * Math.sin(phase) + r.catch * Math.sin(phase + phase) + noise[i] * r.rub
    out[i] += tension * fibre * (1 + r.slip * grain)
  }
  return finish(out)
}

function knock(index: number) {
  const { decay, grain, tap, modes } = r.axle
  const out = samples(decay)
  for (const [hz, tail, gain] of modes[index]) addMode(out, hz, tail, gain)
  const noise = whiteNoise(out.length, seededRandom(r.seed + firstAxle + index))
  for (let i = 0; i < out.length; i++) out[i] += noise[i] * tap * Math.exp(-i / (grain * recipeRate))
  return finish(out)
}

export function renderRidge(index: number) {
  if (index >= firstAxle) return knock(index - firstAxle)
  const creak = index === rope
  const out = samples(creak ? r.creak : r.duration)
  const [low, high] = creak ? r.fibre : r.noise
  const noise = band(whiteNoise(out.length, seededRandom(r.seed + index)), low, high)
  if (creak) return ropeSound(out, noise)
  let phase = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / recipeRate
    const lilt = Math.sin(t * r.pulse * turn)
    const air = Math.sin(Math.PI * i / out.length)
    phase += r.pitches[index] * (1 - (1 - air) * r.bend + r.flutter * lilt) * turn / recipeRate
    let sample = noise[i] * r.breath
    for (const [partial, gain] of r.harmonics) sample += gain * Math.sin(phase * partial)
    out[i] = sample * air * air * (1 + r.rush * lilt)
  }
  return finish(out)
}

function cue(index: number): Rendered {
  return { key: 'ridge/' + index, job: { family: 'ridge', traits: { index }, seed: 0 }, gain: 1, rate: recipeRate }
}

type Clock = Pick<Snapshot, 'islandTime' | 'weather'> & Partial<Pick<Snapshot, 'dayMinutes' | 'journal'>>

// One peg per axle. Only a fresh push produces audible knocks, even
// though the light breeze keeps the freed wings moving afterwards.
function hearWheels(engine: AudioEngine) {
  const pegs = axles.map(() => ({ spin: -1, lap: 0 }))
  let previous = -Infinity
  return (ear: Point3, state: Clock, wheels: WalkJournal['wheels']) => {
    const time = motionTime(state)
    const gap = time - previous
    const near = distance(ear, walks.birds) < r.axle.reach && engine.state() === 'running'
    previous = near ? time : -Infinity
    if (!near || !wheels) return
    const rate = calendarRate(state.dayMinutes)
    wheels.forEach((wheel, i) => {
      if (!wheel) return
      const { energy, angle } = windRunner(i, wheel, time, rate)
      const lap = Math.floor(Math.abs(angle) / turn)
      const peg = pegs[i]
      const tap = peg.spin !== wheel.spinAt || peg.lap !== lap
      peg.spin = wheel.spinAt
      peg.lap = lap
      if (!tap || gap < 0 || gap > r.late || energy <= 0) return
      engine.play(cue(firstAxle + i), {
        position: axles[i],
        gain: r.axle.gain * energy,
        lateness: r.late,
      })
    })
  }
}

// Leave space between breaths. Both players hear the same reed at the same
// world position. Skipping a night must never queue the intervening notes.
export function hearRidge(engine: AudioEngine) {
  let slot = -1, pushed: number | undefined, joined = false
  const clack = hearWheels(engine)
  return (ear: Point3, state: Clock, wheels = state.journal?.walks?.wheels) => {
    clack(ear, state, wheels)
    const now = state.journal?.walks?.swingAt
    const age = now === undefined ? Infinity : (state.islandTime - now) / calendarRate(state.dayMinutes)
    const newPush = joined && pushed !== now && age >= 0 && age <= r.late
    pushed = now
    joined = true
    if (engine.state() !== 'running') return
    if (newPush && distance(ear, perch) < r.reach) engine.play(cue(rope), { position: perch, gain: r.twine })
    const d = distance(ear, walks.stones)
    if (d >= r.reach) return
    const current = Math.floor(motionTime(state) / r.beat)
    if (slot === current) return
    slot = current
    for (const [index, position] of sources.entries()) {
      const wind = stoneSong(slot * r.beat + crest, state.weather.rain, index)
      if (wind < r.threshold) continue
      engine.play(cue(index), { position, bus: 'ambience', gain: r.gain * wind * (1 - d / r.reach), lateness: r.late })
    }
  }
}
