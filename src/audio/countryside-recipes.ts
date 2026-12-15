import { countryside as a } from '../assets/audio/countryside.ts'
import { fullTurnRadians } from '../math/angles.ts'
import { addMode, addThump, lowpass, band, finish, mixInto, normalize, recipeRate, samples, seamlessNoise, shape, strike, whiteNoise } from './dsp.ts'
import { jitter, variantRandom } from './recipe-kit.ts'
import type { Rendered } from './recipes.ts'

export type WaterBed = keyof typeof a.loops
type Event = keyof typeof a.impulses
export type CountrySound = WaterBed | Event | 'string'

const lengthAt = (seconds: number) => Math.round(seconds * recipeRate)
const isBed = (name: CountrySound): name is WaterBed => Object.hasOwn(a.loops, name)

export function countryCue(name: CountrySound, seed: number): Rendered {
  const shape = name === 'string' ? a.string : isBed(name) ? a.loops[name] : a.impulses[name]
  return { key: 'country:' + name + ':' + seed, job: { family: 'country', traits: { name }, seed }, gain: shape.gain, rate: recipeRate }
}

function bed(name: WaterBed, seed: number) {
  const r = a.loops[name], s = a.shimmer
  const random = variantRandom(name, seed, 0)
  const n = lengthAt(r.length)
  const layer = (range: readonly [number, number]) => seamlessNoise(n, random, (white) => lowpass(band(white, range[0], range[1]), a.bed[name]), lengthAt(s.join))
  const out = layer(r.low)
  const crest = layer(r.high)
  // Modulation is periodic over each bed, at unrelated lengths across beds.
  for (let i = 0; i < n; i++) {
    const t = i * fullTurnRadians / n
    const wave = Math.sin(t + Math.cos(t * s.harmonics) * s.depth)
    out[i] = out[i] * (s.base + s.drift * wave) + crest[i] * r.colour * (s.base + s.tone * Math.sin(s.harmonics * t + wave))
  }
  return normalize(out)
}

function string(seed: number) {
  const r = a.string
  const random = variantRandom('box', seed, 0)
  const out = samples(r.length)
  const hz = r.hz[seed % r.hz.length]
  const bite = jitter(random, r.pressure)
  const beat = jitter(random, r.uneven) * r.beat
  const onset = r.attack * jitter(random, r.uneven)
  // Vary the scrape and very brief bright modes at release. The other
  // course sounds a little late and beats against the long note.
  const rasp = band(whiteNoise(lengthAt(r.resonance), random), ...r.scrape)
  mixInto(out, shape(normalize(rasp), strike(onset, r.tail)), r.noise * bite)
  for (const [ratio, gain, decay] of r.partials) {
    const level = gain * (ratio === 1 ? 1 : bite)
    addMode(out, hz * ratio, decay, level, onset + random() * r.stagger)
  }
  addMode(out, hz + beat, r.sustain, r.double, onset + r.catch)
  for (const [f, decay, level] of r.body) addMode(out, f, decay, level * bite, onset)
  addThump(out, r.click, r.hollow, r.tick, r.tap * bite)
  // Short, dark returns off the sides and high roof, folded into the
  // cached note rather than an extra live room or voice per listener.
  const room = lowpass(out, r.room)
  for (const [delay, level] of r.returns) mixInto(out, room, level, lengthAt(delay))
  return finish(out)
}

// The release is a scatter of short resonances below a sharper leading
// lip. Keep the loudest bubbles close together but allow isolated tails.
function waterTail(out: Float32Array, random: () => number, length: number) {
  const b = a.beads
  const centre = b.drift * random()
  for (let i = 0; i < b.n; i++) {
    const t = (centre + b.scatter * random() * random()) * length
    const f = b.low + random() * random() * b.pitch
    const level = b.gain * random() * (1 - t / length)
    const ring = b.bubble * jitter(random, b.tail)
    addMode(out, f, ring, level, t)
    addMode(out, f * (1 + b.pop), ring, level * b.pop, t + ring)
  }
  return lowpass(out, b.cutoff)
}

function accents(name: Event, out: Float32Array, random: () => number, pulse: (delay: number, gain: number) => void) {
  const p = a.passage
  if (name === 'mallet') pulse(p.tap, p.nick)
  if (name === 'paper' || name === 'canvas') {
    pulse(p.snap * random(), p.nick)
    pulse(p.fold + p.snap * random(), 1)
    pulse(p.second + p.fold * random(), p.tail)
  }
  if (name === 'launch') {
    addMode(out, p.knock, p.decay, p.nick)
    pulse(p.snap, 1)
    return finish(waterTail(out, random, a.impulses.launch.length))
  }
}

const splashes = new Set<Event>(['plunge', 'stroke', 'mud', 'laplet', 'bow'])

export function countryBuffer(name: CountrySound, seed: number) {
  if (name === 'string') return string(seed)
  if (isBed(name)) return bed(name, seed)
  const r = a.impulses[name]
  const random = variantRandom(name, seed, 0)
  const out = samples(r.length)
  const pulse = (delay: number, gain: number) => {
    const air = band(whiteNoise(out.length - lengthAt(delay), random), r.band[0], r.band[1])
    mixInto(out, shape(air, strike(r.start, r.tail * jitter(random, a.shimmer.drift))), gain * r.noise, lengthAt(delay))
    for (const f of r.hz) {
      addMode(out, f * jitter(random, a.shimmer.drift), r.decay, gain * r.tone, delay + random() * r.start)
    }
  }
  pulse(0, 1)
  const wet = accents(name, out, random, pulse)
  if (wet) return wet
  const b = a.court
  if (name === 'rim' || name === 'ringer') pulse(b.rattle * jitter(random, b.skip), b.echo)
  if (name === 'scrunch' || name === 'grit' || name === 'earth' || name === 'hemp') {
    // Random grains bounce separately after the leading contact. In the
    // net the little taps bunch towards the centre of the fall.
    for (let i = 0; i < b.voices; i++) {
      const dt = random() * b.cadence
      const weight = name === 'hemp' ? Math.sin(Math.PI * dt / b.cadence) : 1 - dt / b.cadence
      if (dt + b.gravel < r.length) pulse(dt, random() * weight * (name === 'earth' ? b.peak : 1))
    }
  }
  const c = a.chorus
  if (name === 'wing' || name === 'grass') {
    const count = name === 'wing' ? c.wingbeats : c.pulses
    const gap = name === 'wing' ? c.flutter : c.gap
    for (let i = 1; i < count; i++) pulse(gap * i, c.body * jitter(random, c.grain))
  }
  if (name === 'hemp') {
    // The top cords tighten, then flick separately as the ball leaves.
    const { net, flick, tick } = a.rubber
    const time = net * jitter(random, b.dry)
    pulse(time, 1)
    const snap = band(whiteNoise(lengthAt(net), random), ...a.impulses.hemp.band)
    mixInto(out, shape(snap, strike(flick, tick)), 1, lengthAt(time + tick))
  }
  if (name === 'leather') {
    const { from, to, fall, body, spring, ring, snap, drift, delay } = a.rubber
    addThump(out, from * jitter(random, b.dry), to, fall, body)
    addMode(out, spring * jitter(random, drift), ring, snap, delay)
    pulse(delay * jitter(random, b.skip), b.pressure)
  }
  if (name === 'board') {
    const heel = a.boot
    addThump(out, heel.from * jitter(random, heel.flex), heel.to, heel.fall, heel.body)
    const delay = heel.toe + random() * heel.drag
    pulse(delay, heel.echo)
    addMode(out, heel.rim * jitter(random, heel.grain), heel.rattle, heel.strike, delay)
  }
  if (splashes.has(name)) return finish(waterTail(out, random, r.length))
  return finish(out)
}
