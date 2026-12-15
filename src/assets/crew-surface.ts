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
