import { sameChoice } from './interaction-options.ts'
import type { Interaction } from './interaction-options.ts'

const defaultTargetRadius = 0.5

type Vec = { x: number, y: number, z: number }
export interface AimRay { origin: Vec, direction: Vec, reach: number }

// The focus keeps a little extra radius so it does not flicker at the edge of a target.
const stickiness = 0.12

// Which interaction the reticle is on: the nearest target sphere the camera ray passes through
// before it reaches a wall. Interactions without a place in the world are never aimed at.
export function aimedInteraction(options: readonly Interaction[], ray: AimRay | undefined, previous?: Interaction) {
  if (!ray) return
  let best: Interaction | undefined
  let nearest = Infinity
  for (const option of options) {
    if (!option.at) continue
    const offset = { x: option.at.x - ray.origin.x, y: option.at.y - ray.origin.y, z: option.at.z - ray.origin.z }
    const along = offset.x * ray.direction.x + offset.y * ray.direction.y + offset.z * ray.direction.z
    if (along <= 0 || along > ray.reach) continue
    const miss = Math.hypot(offset.x - ray.direction.x * along, offset.y - ray.direction.y * along, offset.z - ray.direction.z * along)
    const radius = (option.radius ?? defaultTargetRadius) + (previous && sameChoice(option, previous) ? stickiness : 0)
    if (miss <= radius && along < nearest) {
      best = option
      nearest = along
    }
  }
  return best
}

const closeFocus = 0.32

// A bird still fills the lenses after it has a notebook entry. Keep it
// ahead of a more distant subject, but trim generous interaction radii
// while they compete so a known landmark cannot hide a new discovery.
export function lensSubject(fresh: readonly Interaction[], seen: readonly Interaction[], ray: AimRay) {
  const note = aimedInteraction(fresh, ray)
  if (!note) return { known: aimedInteraction(seen, ray) }
  const foreground = seen.map((item) => ({ ...item, radius: Math.min(closeFocus, item.radius ?? defaultTargetRadius) }))
  const target = aimedInteraction([note, ...foreground], ray)
  return target === note ? { note } : { known: target }
}
