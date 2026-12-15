import { renderDrum, type DrumVoice } from './drum.ts'
import { coveVoice as k } from '../assets/audio/cove.ts'
import { waterAt } from '../lantern-water.ts'
import type { Snapshot } from '../protocol.ts'
import { distance } from '../world.ts'
import { addThump, band, finish, lowpass, mixInto, recipeRate, samples, shape, strike, whiteNoise } from './dsp.ts'
import { clamp01, jitter, variantRandom } from './recipe-kit.ts'
import type { AudioEngine, Point3 } from './engine.ts'

export type WaterVoice = DrumVoice | 'sink' | 'lift' | 'pocket' | 'kick'

// The individual pockets are brief pitches with a quick upward turn.
// Group them unevenly against a darker, later push of water.
function beads(out: Float32Array, count: number, random: () => number) {
  const b = k.pearls
  let onset = b.delay * random()
  for (let i = 0; i < count; i++) {
    const pitch = b.low + (b.upper - b.low) * random() * random()
    const bubble = samples(b.life + b.duration * random())
    const level = b.min + (b.max - b.min) * random()
    addThump(bubble, pitch, pitch * (1 + b.spark * random()), b.fall * jitter(random, b.taper), level)
    for (let j = 0; j < bubble.length; j++) bubble[j] *= Math.min(1, j / (recipeRate * b.bloom))
    mixInto(out, bubble, 1, Math.round(onset * recipeRate))
    onset += b.pace * random() * jitter(random, b.taper)
  }
}

export function renderCove(kind: WaterVoice, seed: number) {
  if (kind === 'blue' || kind === 'ochre' || kind === 'vane' || kind === 'canvas') return renderDrum(kind, seed)
  const out = samples(k.turn)
  const random = variantRandom(kind, seed, 0)
  const noise = whiteNoise(out.length, random)
  const arch = kind === 'kick' || kind === 'pocket'
  if (kind === 'sink') addThump(out, ...k.strike)
  for (const [low, high, attack, decay, gain] of [k.wash, k.hiss]) {
    const color = jitter(random, k.variation)
    const pressure = lowpass(band(noise, low, high * color), k.lowPass * color)
    const near = kind === 'lift' ? k.prelude : random() * k.bleed
    const pace = kind === 'kick' ? jitter(random, k.jaw) : color
    const front = strike(attack * pace, decay / color, near)
    const back = strike(attack * color, decay * pace, near + random() * k.drift)
    mixInto(out, shape(pressure, (t) => front(t) * front(t) + k.sweep * back(t)), gain * (kind === 'pocket' ? k.breeze : 1))
  }
  beads(out, arch ? k.pearls.little : k.pearls.long, random)
  return finish(out)
}

type Passage = { x: number, z: number, under?: number, metres: number, strokes: number, next: number }

function step(last: Passage, now: Passage, clock: number, play: (kind: WaterVoice, level: number) => void) {
  if (last.under === undefined || now.under === undefined) {
    if (last.under !== now.under) play(now.under === undefined ? 'lift' : 'sink', k.close)
    return
  }
  if (last.under < k.liftWeight && now.under >= k.liftWeight) {
    play('pocket', k.ear)
    return
  }
  now.metres = last.metres + Math.hypot(distance(last, now), (now.under - last.under) * k.liftWeight)
  const random = variantRandom('fins', last.strokes, 0)
  if (now.metres > k.take * jitter(random, k.variation)) {
    now.metres = 0
    play('kick', k.fin)
  }
  else if (clock >= now.next) play('pocket', k.ear)
}

export function hearCove(engine: AudioEngine) {
  const crew = new Map<number, Passage>()
  return (ear: Point3, state?: Snapshot) => {
    const depth = waterAt(ear) - ear.y
    engine.muffle(depth)
    if (!state || engine.state() !== 'running') {
      crew.clear()
      return
    }
    const clock = engine.now()
    for (const p of state.players) {
      if (!p.connected || !p.swimming || p.seat) {
        crew.delete(p.id)
        continue
      }
      const last = crew.get(p.id)
      const now = { x: p.x, z: p.z, under: p.under, metres: 0, strokes: last?.strokes ?? p.id, next: last?.next ?? clock + k.hold }
      crew.set(p.id, now)
      if (!last || distance(now, last) > k.jump) continue
      step(last, now, clock, (kind, level) => {
        const seed = ++now.strokes % k.seeds
        now.next = clock + k.breathing * k.shades[seed]
        const position = { x: p.x, z: p.z, y: waterAt(p) - k.lift - (p.under ?? 0) }
        const gap = Math.hypot(distance(ear, p), position.y - ear.y)
        if (gap > k.reach) return
        const share = depth > 0 || kind === 'lift' ? 1 : k.above
        const gain = level * k.shades[seed] * share * clamp01(1 - gap / k.reach)
        const job = { family: 'cove' as const, traits: { kind }, seed }
        engine.play({ key: 'cove/' + kind + '/' + seed, job, gain, rate: recipeRate }, { position: gap > k.hand ? position : undefined })
      })
    }
  }
}
