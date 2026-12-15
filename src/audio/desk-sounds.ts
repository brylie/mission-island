import { pagePull, jayTag, gullTag, postSeats } from '../post-perches.ts'
import type { Snapshot } from '../protocol.ts'
import type { Point3, AudioEngine } from './engine.ts'
import { distance } from '../world.ts'
import { birdCue, type BirdCall } from './bird-recipes.ts'
import { birdRecipe } from '../assets/audio/birds.ts'

const radius = 13
const feetGain = 0.18
const brushGain = 0.217
const pause = 0.81
const mewGain = 0.079
const sea = 17
const reply = 0.34
const feel = 1.41
const under = (a: string) => a === 'flying' || a === 'hopping'

export function deskSounds(engine: AudioEngine) {
  const past = new Map<string, { pose: string, age: number }>()
  const { count, choices } = birdRecipe.landing
  return (listener: Point3, state: Pick<Snapshot, 'forest' | 'islandTime'>) => {
    const here = state.forest?.animals.filter((a) => a.id === jayTag || a.id === gullTag)
    if (!here?.length) {
      past.clear()
      return
    }
    const seed = Math.floor(state.islandTime) % count
    for (const a of here) {
      const gull = a.id === gullTag
      const pose = a.activity
      const age = a.phrase ?? 0
      const prior = past.get(a.id)
      past.set(a.id, { pose, age })
      const reach = gull ? sea : radius
      const level = 1 - distance(a, listener) / reach
      if (!prior || level <= 0 || pose === 'sheltering') continue
      function strike(call: BirdCall, gain: number) {
        engine.play(birdCue({ call }, seed % choices), { bus: 'ambience', position: a, gain: gain * level })
      }
      if (under(prior.pose) && !under(pose) && age < pause)
        strike(a.y > postSeats.books.y + feel ? 'slate' : 'ledge', feetGain)
      if (pose === 'reading' && prior.pose === pose && age - prior.age < pause && prior.age < pagePull && age >= pagePull) strike('paper', brushGain)
      if (gull && pose === 'mewing' && prior.pose === 'watching' && age < reply) strike('mew', mewGain)
    }
  }
}
