import { groundHeight, originalCoastRadius, waterLevel } from '../../terrain.ts'
import type { Point } from '../../world.ts'
import { authoredShare } from './generation/protection.ts'
import { habitatFromGround, highwoodGroundAt, type HabitatWeights } from './highwood-habitat.ts'

// Highwood's ground as a habitat simulation reads it (docs/design/living-habitats.md): whether a
// point is generated land, its habitat shares and its soil water. An edit shifts a ground driver
// across the whole area before the habitats are worked out, so a tool can ask what the wood would
// become if the soil were wetter, the wind stronger or the canopy more open.

export interface GroundEdit {
  // Each from -1 to 1, added to the driver it names.
  wetter?: number
  windier?: number
  // Opens gaps in the canopy.
  opened?: number
}

const landMarginM = 0.2
const unit = (value: number) => Math.max(0, Math.min(1, value))

// True on Highwood's generated ground above the water, where the habitat rules apply.
export function onHighwood(point: Point) {
  return groundHeight(point) > waterLevel + landMarginM && authoredShare(point, originalCoastRadius(point)) < 1
}

export function highwoodSample(point: Point, { wetter = 0, windier = 0, opened = 0 }: GroundEdit = {}): { land: boolean, weights: HabitatWeights, wetness: number } {
  const ground = highwoodGroundAt(point)
  const edited = { ...ground, wetness: unit(ground.wetness + wetter), exposure: unit(ground.exposure + windier), gapPatch: unit(ground.gapPatch + opened) }
  return { land: onHighwood(point), weights: habitatFromGround(edited), wetness: edited.wetness }
}
