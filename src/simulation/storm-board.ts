import { flotsam as f } from '../assets/geometry/keepsakes.ts'
import { smoothstep } from '../math/smoothstep.ts'
import { shellglassHigh, shellglassLow, shellglassTideAt } from '../shellglass-tide.ts'
import { hoursFromShower } from '../weather.ts'

// Follow the same strand after each squall. The next tide takes it back
// before the earliest possible new squall. No local visit clock or loot flag.
export function stormBoard(seconds: number) {
  const age = hoursFromShower(seconds)
  const tide = (shellglassTideAt(seconds).level - shellglassLow) / (shellglassHigh - shellglassLow)
  const landed = smoothstep((age - f.start) / f.duration) * (1 - smoothstep((age - f.settle) / f.disappear))
  const afloat = 1 - landed
  return { x: f.x + f.cross * afloat, z: f.z - f.drift * afloat + tide * f.twig * landed, yaw: f.turn + f.twist * afloat, landed }
}
