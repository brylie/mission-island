import { springSound as s } from '../assets/audio/spring.ts'
import { mossBank } from '../assets/geometry/moss-bank.ts'
import { fullTurnRadians as turn } from '../math/angles.ts'
import type { Rill } from '../moss-rill.ts'
import type { ForestFrame } from '../simulation/forest-life.ts'
import { groundHeight } from '../terrain.ts'
import { distance, type Point } from '../world.ts'
import { addMode, band, finish, recipeRate, samples, whiteNoise } from './dsp.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { variantRandom } from './recipe-kit.ts'
import type { Rendered } from './recipes.ts'

export type SpringVoice = 'pivot' | 'slide' | 'trickle' | 'spill' | 'twitter'
const springCue = (kind: SpringVoice, seed: number): Rendered => ({
  key: 'mill-spring-' + kind + '-' + seed,
  job: { family: 'spring', traits: { kind }, seed },
  gain: 1,
  rate: recipeRate,
})

function slide(index: number, random: () => number) {
  const b = s.wheel
  const stop = s.motors[index]
  const out = samples(b.duration)
  const grain = band(whiteNoise(out.length, random), b.rub, b.hiss)
  for (let k = 0; k < out.length; k++) {
    const t = k / recipeRate
    if (t <= stop.delay || t >= b.notch) continue
    const u = (t - stop.delay) / (b.notch - stop.delay)
    out[k] = grain[k] * b.scrub * Math.sin(u * Math.PI) * (1 + Math.cos(turn * u * b.tooth))
  }
  for (const [ratio, gain] of b.impact) {
    addMode(out, ratio * stop.tone, stop.fall, gain, b.edge)
    addMode(out, ratio * stop.wood, stop.fall, gain, b.notch)
    addMode(out, ratio * stop.tone * b.tooth, stop.ring, gain * stop.ring, b.notch + b.knock)
  }
  return finish(out)
}

function droplets(random: () => number, spill: boolean) {
  const d = s.drops
  const run = spill ? d.under : d.along
  const out = samples(d.span)
  const water = band(whiteNoise(out.length, random), d.bass, d.hiss)
  // Many tiny contacts form a continuous stream. A few larger air
  // pockets ring out below it. A free fall has a harder, higher spray.
  for (let i = 0; i < d.count; i++) {
    const start = random() * (d.span - d.size)
    const bubble = i < run.pockets
    const base = bubble ? run.low : run.high
    const hz = base * (1 + random() * (bubble ? d.large : d.fine))
    const life = (bubble ? d.gulp : d.fall) * (d.small + random())
    const amp = (bubble ? run.round : d.flick) * (d.soft + random())
    const bend = random() * run.rise
    let phase = 0
    const first = Math.round(start * recipeRate)
    for (let n = first; n < first + d.size * recipeRate; n++) {
      const t = (n - first) / recipeRate
      const u = t / life
      phase += Math.min(d.ceiling, hz * (1 + bend * (1 - Math.exp(-u)))) * turn / recipeRate
      const puff = run.air * water[n] + Math.sin(phase) + d.overtone * Math.sin(d.partial * phase)
      out[n] += amp * puff * Math.exp(-u) * Math.min(1, u / d.attack)
    }
  }
  for (let i = 0; i < water.length; ++i) out[i] += water[i] * run.floor
  return finish(out, recipeRate, d.edge)
}

function twitter(random: () => number) {
  const song = s.song
  const out = samples(song.span)
  const breath = band(whiteNoise(out.length, random), song.throat, song.hiss)
  const rate = 1 - s.centre * song.wander + random() * song.wander
  for (const [at, duration, floor, bend, level] of song.turns) {
    const start = Math.round(at * recipeRate)
    let phase = 0
    const stretch = duration * (1 + (random() - s.centre) * song.wander)
    for (let n = start; n < start + stretch * recipeRate; n++) {
      const t = (n - start) / recipeRate / stretch
      const u = Math.sin(t * Math.PI)
      phase += (floor + bend * u) * rate * turn / recipeRate
      const edge = song.grain * Math.cos(turn * t * song.rough)
      const tone = Math.sin(phase) + Math.sin(phase * song.vowel) * edge
      out[n] += level * u * u * (tone + song.air * breath[n])
    }
  }
  return finish(out)
}

export function renderSpring(kind: SpringVoice, seed: number) {
  const random = variantRandom(kind, seed, 0)
  switch (kind) {
    case 'trickle': return droplets(random, false)
    case 'spill': return droplets(random, true)
    case 'twitter': return twitter(random)
    case 'pivot': return slide(0, random)
    case 'slide': return slide(1, random)
  }
}

const stands = [mossBank.head, mossBank.crank]
const rill = mossBank.runs

export function hearSpring(engine: AudioEngine) {
  let last = -Infinity
  const turned: (number | undefined)[] = []
  let previous: string | undefined, reply = -Infinity

  return (listener: Point3, time: number, run?: Rill, forest?: ForestFrame, rate = 1) => {
    const before = last
    last = time
    const bird = forest?.animals.find((a) => a.species === 'crested-tit')
    const landed = previous === 'flying'
    previous = bird?.activity
    const skip = time < before || time - before > s.gap
    if (skip) reply = -Infinity
    function play(at: Point, height: number, kind: SpringVoice, gain: number, variation: number) {
      const fade = 1 - distance(listener, at) / s.reach
      if (fade <= 0) return
      const voice = springCue(kind, variation % s.versions)
      const bus = kind === 'pivot' || kind === 'slide' ? 'effects' : 'ambience'
      engine.play(voice, { bus, position: { x: at.x, y: height, z: at.z }, gain: gain * Math.sqrt(fade) })
    }

    handles()
    function handles() {
      for (const [i, post] of stands.entries()) {
        const at = run?.turned[i]
        const changed = turned[i] !== at
        turned[i] = at
        if (skip || !changed || at === undefined || !run || run.crew[i] === null) continue
        if (time - at / rate < s.gap) play(post, groundHeight(post) + mossBank.height, i ? 'slide' : 'pivot', s.throw[i], Math.floor(time))
      }
    }
    if (skip || distance(listener, mossBank.head) > s.reach + s.reach) return
    if (bird && landed && bird.activity === 'trilling' && time - reply >= s.voiceGap) {
      reply = time
      play(bird, bird.y, 'twitter', s.answer, Math.floor(time))
    }
    const slot = Math.floor(time / s.interval)
    if (slot <= Math.floor(before / s.interval)) return
    const bank = rill[run?.source ?? 0]
    const joined = run && run.source === run.cradle
    const bed = joined ? bank.foot : bank.joint
    play(bed, groundHeight(bed), joined ? 'trickle' : 'spill', s.wet * (1 - s.eddy * Math.sin(slot)), slot)
  }
}
