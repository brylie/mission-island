import { roadTones, signalEnvelope, sirenIntervalSeconds } from '../assets/audio/road-signals.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { fullTurnRadians } from '../math/angles.ts'
import type { Player } from '../protocol.ts'
import { finish, recipeRate, samples } from './dsp.ts'
import type { AudioEngine, Lane, Point3 } from './engine.ts'

export type RoadTone = keyof typeof roadTones

export function renderSignal(tone: RoadTone) {
  const { pitches, duration, sweep, harmonics } = roadTones[tone]
  const out = samples(duration)
  for (const pitch of pitches) {
    let phase = 0
    for (let i = 0; i < out.length; i++) {
      const t = i / recipeRate
      const envelope = Math.min(1, t / signalEnvelope.attack, (duration - t) / signalEnvelope.release)
      // A quick legato high-low pair rather than the chirp's continuous slide.
      const bend = tone === 'siren' ? 1 - smoothstep((t - signalEnvelope.sirenStep) / signalEnvelope.glide) : Math.sin(Math.PI * t / duration)
      phase += fullTurnRadians * (pitch + sweep * bend) / recipeRate
      for (let h = 0; h < harmonics.length; h++) out[i] += envelope * harmonics[h] * Math.sin(phase * (h + 1))
    }
  }
  return finish(out)
}

// Each pass is finite. Repeat only when a fresh host snapshot crosses a beat.
export function signalPlayer(engine: AudioEngine) {
  let lastHorn: number | undefined, lastBeat: number | undefined
  function sound(tone: RoadTone, position: Point3, lane?: Lane) {
    engine.play({
      key: 'road:' + tone,
      rate: recipeRate,
      gain: roadTones[tone].gain,
      job: { family: 'signal', traits: { tone }, seed: 0 },
    }, lane ? { lane } : { position })
  }
  return (driver: Player | undefined, position: Point3, lane?: Lane) => {
    const { horn, beacon } = driver ?? {}
    const beat = beacon?.siren ? Math.floor(beacon.elapsed / sirenIntervalSeconds) : undefined
    if (horn && horn.at !== lastHorn) sound(horn.chirp ? 'chirp' : 'horn', position, lane)
    if (beat !== undefined && beat !== lastBeat) sound('siren', position, lane)
    lastHorn = horn?.at
    lastBeat = beat
  }
}
