import type { SwimMode } from './crew-dive.ts'
import { divingKit } from './geometry/crew-dive.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { surface as s } from './geometry/crew-surface.ts'

// Times are fractions of one stroke. The legs recover late in the arm pull,
// then drive while the hands are already reaching out into clear water.
function pulse(t: number, [start, peak, end]: readonly number[]) {
  return smoothstep(t < peak ? (t - start) / (peak - start) : (end - t) / (end - peak))
}

export function breaststroke(time: number) {
  const phase = time / s.seconds
  const t = phase - Math.floor(phase)
  const tuck = pulse(t, s.recover)
  const open = pulse(t, s.drive)
  const pull = pulse(t, s.catch)
  const fold = pulse(t, s.gather)
  const lean = s.lean - fold * s.breathe
  return {
    lean,
    rise: s.neck * (1 - Math.cos(lean)) + s.lift * fold,
    hip: s.glide - s.fold * tuck,
    spread: s.open * open + s.knee * tuck,
    turn: -s.turn * open,
    bend: s.bend + s.tuck * tuck,
    ankle: s.point - s.flex * open,
    arm: -s.reach + s.pull * fold,
    side: s.edge + s.sweep * pull - s.gatherIn * fold,
    elbow: s.soft + s.cup * fold,
  }
}

// The foot trails the alternating kick. A blade already extends along
// the shin, so it only needs a small response to the change of direction.
export function flutterKick(phase: number, speed: number, side: number, mode: SwimMode) {
  const feet = divingKit.feet
  const toe = feet[mode]
  const kick = side * Math.sin(phase)
  const trail = side * Math.sin(phase - feet.delay)
  return {
    hip: -feet.shift + (feet.rest + feet.thrust * speed) * kick,
    knee: feet.bend * (1 - kick),
    ankle: toe.point + toe.extend * speed + (toe.drift + toe.flex * speed) * trail,
  }
}
