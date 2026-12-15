import { springSound } from './assets/audio/spring.ts'
import { birdRecipe } from './assets/audio/birds.ts'
import { smoothstep } from './math/smoothstep.ts'

const { bark, jay } = birdRecipe
const barkPhrase = bark.spacing * bark.impacts.length

export function sounding(state: string, age: number) {
  return (state === 'mewing' && age < birdRecipe.mew.seconds) || (state === 'probing' && age < barkPhrase) || (state === 'calling' && age < jay.seconds)
}

const tapHalfWidth = 0.068
const mouth = 0.063
const half = 0.5
const headRush = 0.023
const trill = 27

// Each tap is the same instant in the detached model study and the two
// listeners' waveforms. The small variations are in the wood, not the clock.
export function billReach(age: number) {
  let nearest = Infinity
  for (const onset of bark.impacts) nearest = Math.min(nearest, Math.abs(age - onset))
  return 1 - smoothstep((nearest - headRush) / (tapHalfWidth - headRush))
}

export function callGape(age: number) {
  const edge = smoothstep(Math.min(age, jay.seconds - age) / mouth)
  return edge * (half + half * Math.sin(age * trill))
}

export function trillGape(age: number) {
  for (const [at, duration] of springSound.song.turns) {
    if (age >= at && age < at + duration) return Math.sin(Math.PI * (age - at) / duration)
  }
  return 0
}

export function crestSings(age: number) {
  return age < springSound.song.span
}
