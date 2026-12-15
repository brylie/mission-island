import { tyreMix as t, type MotorModel, roadVoices } from '../assets/audio/flatbed-engine.ts'
import type { RoadContact } from '../tyre-surface.ts'
import type { AudioEngine, Point3 } from './engine.ts'
import { countryCue } from './countryside-recipes.ts'
import { jitter, variantRandom } from './recipe-kit.ts'

export type Tracks = Record<MotorModel, RoadContact>

// Wheels share one contact envelope per vehicle. Keep the motor's smooth
// note on tarmac. On loose and wet surfaces small clusters travel with the
// vehicle. The first tyre to touch water throws a louder sheet than the wake.
export function rollingSound(engine: AudioEngine) {
  let last: RoadContact = 'road'
  let wait = 0, serial = 0
  return (kind: RoadContact, model: MotorModel, speed: number, at: Point3, dt: number) => {
    const entry = kind === 'ford' && last !== kind
    last = kind
    wait = Math.max(0, wait - dt)
    if (kind === 'road' || speed < t.roll || (wait && !entry) || engine.state() !== 'running') return
    const voice = roadVoices[model]
    const fraction = Math.min(1, speed / voice.cruise)
    const random = variantRandom(model, ++serial, 0)
    const level = Math.sqrt(fraction) * jitter(random, t.vary)
    const sound = t[kind]
    wait = Math.max(t.breath, jitter(random, t.scatter) * sound.spacing / speed)
    const gain = level * sound.gain * (entry ? t.first : 1)
    engine.play(countryCue(sound.hit, serial % t.variants), { position: at, gain, lateness: t.late })
  }
}
