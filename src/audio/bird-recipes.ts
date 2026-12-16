import { harborGullFlightStyle } from '../assets/recipes/harbor-gull-flight.ts'
import { birdRecipe } from '../assets/audio/birds.ts'
import { fullTurnRadians } from '../math/angles.ts'
import { addMode, band, finish, mixInto, recipeRate, samples, shape, strike, whiteNoise } from './dsp.ts'
import { jitter, variantRandom } from './recipe-kit.ts'
import type { Rendered } from './recipes.ts'

export type BirdCall = 'ledge' | 'slate' | 'paper' | 'kek' | 'mew' | 'flap' | 'song' | 'croak' | 'bell' | 'jay' | 'bark' | 'kitten' | 'owl' | 'pipe'
export type BirdTraits = { call: BirdCall }

type Range = readonly [number, number]
const between = (random: () => number, [low, high]: Range) => low + random() * (high - low)
const wholeBetween = (random: () => number, [low, high]: Range) => Math.floor(low + random() * (high - low + 1))

type Tone = {
  start: number
  seconds: number
  fromHz: number
  toHz: number
  harmonics: readonly number[]
  breath: number
  wobbleHz?: number
  wobbleDepth?: number
  pitchWobble?: boolean
}

// A voiced note gliding between two pitches, built from a few harmonics, with a breathy edge.
// A wobble either roughens its loudness (a gull's harshness) or bends its pitch (a vibrato).
function addTone(out: Float32Array, random: () => number, tone: Tone) {
  const first = Math.round(tone.start * recipeRate)
  const length = Math.min(out.length - first, Math.round(tone.seconds * recipeRate))
  const { attackSeconds, releaseSeconds } = birdRecipe
  let phase = 0
  for (let i = 0; i < length; i++) {
    const t = i / recipeRate
    const wobble = tone.wobbleHz ? Math.sin(fullTurnRadians * tone.wobbleHz * t) * (tone.wobbleDepth ?? 0) : 0
    const glide = tone.fromHz * (tone.toHz / tone.fromHz) ** (t / tone.seconds)
    phase += fullTurnRadians * glide * (tone.pitchWobble ? 1 + wobble : 1) / recipeRate
    let voice = 0
    for (const [k, weight] of tone.harmonics.entries()) voice += Math.sin(phase * (k + 1)) * weight
    const envelope = Math.min(1, t / attackSeconds, (tone.seconds - t) / releaseSeconds)
    out[first + i] += voice * envelope * (tone.pitchWobble ? 1 : 1 - Math.abs(wobble))
  }
  const breath = shape(band(whiteNoise(length, random), tone.fromHz, tone.fromHz * tone.harmonics.length), (t) => Math.min(1, t / attackSeconds, (tone.seconds - t) / releaseSeconds))
  mixInto(out, breath, tone.breath, first)
}

function kek(random: () => number) {
  const r = birdRecipe.kek
  const notes = wholeBetween(random, r.notes)
  const pitch = jitter(random, r.pitchJitter)
  const out = samples(notes * (r.noteSeconds + r.gapSeconds[1]))
  let start = 0
  for (let i = 0; i < notes; i++) {
    const seconds = r.noteSeconds * (1 - i * r.skip)
    const voice = { harmonics: r.harmonics, breath: r.breath, wobbleHz: r.modulationHz * jitter(random, r.variation), wobbleDepth: r.modulationDepth }
    const crest = r.crestHz * pitch * jitter(random, r.variation)
    const onset = seconds * r.onset
    addTone(out, random, { ...voice, start, seconds: onset + birdRecipe.releaseSeconds, fromHz: r.fromHz * pitch, toHz: crest })
    addTone(out, random, { ...voice, start: start + onset, seconds: seconds - onset, fromHz: crest, toHz: r.toHz * pitch * jitter(random, r.variation) })
    start += seconds + between(random, r.gapSeconds)
  }
  return out
}

function mew(random: () => number) {
  const r = birdRecipe.mew
  const out = samples(r.seconds)
  const pitch = jitter(random, r.pitchJitter)
  addTone(out, random, { start: 0, seconds: r.seconds, fromHz: r.fromHz * pitch, toHz: r.toHz * pitch, harmonics: r.harmonics, breath: r.breath, wobbleHz: r.vibratoHz, wobbleDepth: r.vibratoDepth, pitchWobble: true })
  return out
}

function kitten(random: () => number) {
  const r = birdRecipe.kitten
  const out = samples(r.seconds)
  const pitch = jitter(random, r.pitchJitter)
  const apex = r.highHz * pitch
  addTone(out, random, { ...r, start: 0, seconds: r.turn + birdRecipe.attackSeconds, fromHz: r.fromHz * pitch, toHz: apex, pitchWobble: true })
  addTone(out, random, { ...r, start: r.turn, seconds: r.seconds - r.turn, fromHz: apex, toHz: r.toHz * pitch, pitchWobble: true })
  return out
}

function flap(random: () => number) {
  const r = birdRecipe.flap
  const out = samples(r.length)
  const spacing = fullTurnRadians / harborGullFlightStyle.wingbeat.speedRadPerSecond
  const hiss = band(whiteNoise(out.length, random), ...r.vane)
  const shove = band(whiteNoise(out.length, random), ...r.plane)
  const catchAt = between(random, r.touch)
  mixInto(out, shape(band(whiteNoise(out.length, random), ...r.grain), strike(...r.click, catchAt)), r.scuff)
  for (const [i, level] of [1, r.tail].entries()) {
    const time = r.lift + i * spacing
    const down = strike(...r.drop, time - r.drop[0])
    const up = strike(...r.eddy, time - r.return)
    const rasp = r.rasp * jitter(random, r.variation)
    mixInto(out, shape(shove.slice(), (t) => down(t) + r.fold * up(t)), level)
    mixInto(out, shape(hiss.slice(), (t) => (down(t) + up(t)) * (1 + r.depth * Math.sin(t * rasp * fullTurnRadians))), r.rustle * level)
  }
  return out
}

function song(random: () => number) {
  const r = birdRecipe.song
  const notes = wholeBetween(random, r.notes)
  const plan = Array.from({ length: notes }, () => ({ seconds: between(random, r.noteSeconds), gap: between(random, r.gapSeconds), from: between(random, [r.lowHz, r.highHz]), to: between(random, [r.lowHz, r.highHz]) }))
  const out = samples(plan.reduce((sum, note) => sum + note.seconds + note.gap, 0))
  let start = 0
  for (const note of plan) {
    addTone(out, random, { start, seconds: note.seconds, fromHz: note.from, toHz: note.to, harmonics: r.harmonics, breath: r.breath })
    start += note.seconds + note.gap
  }
  return out
}

function bark(random: () => number) {
  const r = birdRecipe.bark
  const out = samples(r.spacing * r.impacts.length)
  const stick = jitter(random, r.pitchJitter)
  for (let n = 0; n < r.impacts.length; n++) {
    const at = r.impacts[n]
    const gain = (1 - r.tail * n / r.impacts.length) * jitter(random, r.irregular)
    const tip = band(whiteNoise(Math.round(r.spacing * recipeRate), random), ...r.scrape)
    mixInto(out, shape(tip, strike(...r.tip)), gain, Math.round(at * recipeRate))
    for (const [hz, decay, level] of r.wood) addMode(out, hz * stick, decay, gain * level, at)
  }
  return out
}

function croak(random: () => number, r: typeof birdRecipe.croak | typeof birdRecipe.jay = birdRecipe.croak) {
  const out = samples(r.seconds)
  addTone(out, random, { ...r, start: 0, fromHz: r.fromHz * (1 + (random() - 1) * r.pitchJitter) })
  return out
}

function phrase(random: () => number, r: typeof birdRecipe.owl | typeof birdRecipe.pipe) {
  const out = samples(r.seconds)
  const pitch = jitter(random, r.jitter)
  for (const [start, seconds, from, to] of r.voice) {
    const note = samples(seconds)
    addTone(note, random, {
      start: 0,
      seconds,
      fromHz: pitch * from,
      toHz: pitch * to,
      harmonics: r.harmonics,
      breath: r.breath,
      wobbleHz: r.vibrato,
      wobbleDepth: r.bend,
      pitchWobble: true,
    })
    shape(note, (t) => Math.sin(Math.PI * t / seconds) ** r.shape)
    mixInto(out, note, 1, Math.round(start * recipeRate))
  }
  return out
}

function bell(random: () => number) {
  const r = birdRecipe.bell
  const out = samples(r.seconds)
  addTone(out, random, { ...r, start: 0 })
  const decay = 4
  for (let i = 0; i < out.length; i++) out[i] *= Math.exp(-decay * i / out.length)
  return out
}

function feet(random: () => number, slate: boolean) {
  const r = birdRecipe.landing
  const out = samples(r.seconds)
  const tone = slate ? r.tick : r.landing
  const dust = band(whiteNoise(out.length, random), ...r.air)
  for (const at of r.feet) {
    const delay = at * jitter(random, r.jitter)
    const pressure = r.wear + r.swing * random()
    for (const note of tone) addMode(out, note * jitter(random, r.jitter), r.decay, pressure * r.toe, delay)
    shapeTap(out, dust, delay, r.grain, pressure)
  }
  return out
}

function shapeTap(out: Float32Array, noise: Float32Array, delay: number, duration: number, gain: number) {
  const r = birdRecipe.landing
  const start = Math.floor(delay * recipeRate)
  const end = Math.min(out.length, start + duration * recipeRate)
  for (let i = start; i < end; i++) {
    const time = (i - start) / recipeRate
    out[i] += noise[i] * gain * Math.min(1, time / r.edge) * Math.exp(-r.count * time / duration)
  }
}

function paper(random: () => number) {
  const r = birdRecipe.landing
  const out = samples(r.paper)
  const leaf = band(whiteNoise(out.length, random), ...r.leaf)
  for (const at of r.flick) shapeTap(out, leaf, at * jitter(random, r.jitter), r.toe, r.brush + random())
  const felt = band(whiteNoise(out.length, random), ...r.ripple)
  for (const at of r.flick) shapeTap(out, felt, r.slide + at, r.roll, r.drift + random())
  const tip = r.tassel * jitter(random, r.jitter)
  for (const [note, decay, gain] of r.brass) addMode(out, note, decay, gain, tip)
  shapeTap(out, leaf, tip, r.grain, r.rub)
  return out
}

const calls: Record<BirdCall, (random: () => number) => Float32Array> = { ledge: (random) => feet(random, false), slate: (random) => feet(random, true), paper, owl: (random) => phrase(random, birdRecipe.owl), pipe: (random) => phrase(random, birdRecipe.pipe), kitten, kek, mew, flap, song, croak, bell, bark, jay: (random) => croak(random, birdRecipe.jay) }

export function renderBird(traits: BirdTraits, seed: number): Float32Array {
  return finish(calls[traits.call](variantRandom(`bird-${traits.call}`, seed, 0)))
}

export function birdCue(traits: BirdTraits, seed: number): Rendered {
  return { key: `bird:${traits.call}:${seed}`, job: { family: 'bird', traits: { call: traits.call }, seed }, gain: 1, rate: recipeRate }
}
