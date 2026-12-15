import { footKeys as k } from '../assets/audio/westfell.ts'
import { fold } from '../assets/geometry/sky-fold.ts'
import { atFold, meet, type ShadowPlay } from '../sky-fold.ts'
import { seededRandom } from '../seeded-random.ts'
import { groundHeight } from '../terrain.ts'
import { distance } from '../world.ts'
import { addMode, addThump, band, finish, mixInto, recipeRate, samples, shape, strike, whiteNoise } from './dsp.ts'
import type { AudioEngine, Point3 } from './engine.ts'

export type FoldVoice = 'fall' | 'catch' | 'crossing'

export function renderSail(kind: FoldVoice, seed: number) {
  const song = kind === 'crossing'
  const out = samples(song ? k.long : k.room)
  const [low, high, start, end, amount] = k.scrape
  const grain = band(whiteNoise(out.length, seededRandom(seed)), low, high)
  const hand = seed % k.chimes.length
  const speed = k.variants[seed % k.variants.length]
  if (!song) {
    addThump(out, ...k.bone)
    mixInto(out, shape(grain, strike(start, end)), amount)
    for (const [pitch, decay, gain, at] of k.wood) addMode(out, pitch * speed, decay, gain, at / speed)
  }
  const phrase = song ? k.release : kind === 'catch' ? [[k.ring, k.chimes[hand]]] : []
  for (const [delay, hz] of phrase) {
    mixInto(out, shape(grain, strike(start, k.ring, delay)), amount)
    for (const [ratio, decay, gain] of k.glass) addMode(out, hz * ratio, decay, gain, delay)
  }
  return finish(out)
}

// The two ears hear the same cuts of timber. A rejoin, opening the
// Workbench study or skipping the night must not sound yesterday's chimes.
export function hearSail(engine: AudioEngine) {
  let last: number[] | undefined, previous = -Infinity, joined = false
  const inside = fold.planks.map(() => false)
  const quiet = fold.planks.map(() => -Infinity)
  return (listener: Point3, time: number, stage?: ShadowPlay) => {
    const gap = distance(listener, fold)
    if (gap >= k.reach || engine.state() !== 'running') {
      last = undefined
      return
    }
    const now = stage?.image ?? fold.start
    const lit = stage?.joined !== undefined
    const play = (kind: FoldVoice, seed: number, position: Point3, gain: number) => {
      const job = { family: 'sail' as const, traits: { kind }, seed }
      engine.play({ key: 'fold/' + kind + '/' + seed, job, gain: gain * (1 - gap / k.reach), rate: recipeRate }, { position })
    }
    const deck = groundHeight(fold) + fold.deck.top
    if (!last || time < previous || time - previous > k.reset) {
      last = [...now]
      for (const [i, offset] of now.entries()) inside[i] = Math.abs(offset) <= meet
      quiet.fill(-Infinity)
    }
    else if (lit && !joined) play('crossing', 0, { ...atFold(fold.screen), y: deck + fold.screen.y }, k.answer)
    else if (!lit) {
      for (const [i, lamp] of fold.planks.entries()) {
        // A very small correction can cross the catch twice before
        // the wood travels far enough to sound another scrape.
        const balanced = Math.abs(now[i]) <= meet
        const enters = !inside[i] && balanced
        inside[i] = balanced
        if (!enters && (Math.abs(last[i] - now[i]) < k.shift || time < quiet[i])) continue
        play(enters ? 'catch' : 'fall', i, { ...atFold(lamp), y: deck }, enters ? k.latch : k.touch)
        last[i] = now[i]
        quiet[i] = time + k.rest
      }
    }
    previous = time
    joined = lit
  }
}
