import { createCrew, poseCrew } from '../assets/crew'
import { footPlant } from '../assets/crew-stride'
import { canGrow, groundCommunity } from '../assets/floor-community'
import { shoesAt } from '../crew-floor'
import { contactDuration, impactForce, treadsPerWalker, type FootContacts } from '../foot-contact'
import type { MeshFactory } from '../island-meshes'
import { strideCycleMetres, walkGait } from '../island-render-pose'
import { crewGroundClearance } from '../island-render-settings'
import { waterAt } from '../lantern-water'
import type { ShaderQuality } from '../shader-studies'
import { groundHeight } from '../terrain'
import { offset, type Point } from '../world'
import type { Values } from './subject'

const first = 2.4, second = 3.2
const passes = [first, second]
const pace = 1.83
const lanes = 0.43
const shoes = 2
const decimal = 100
const percent = (p: number) => Math.round(decimal * p) + '%'
const { stride } = walkGait(pace, 1, false)
const span = strideCycleMetres(stride)

// Draw the same soles at a known speed. Reconstruct the last few contacts
// analytically, so a seek in either direction leaves the same trail.
export function previewUnderfoot(meshes: MeshFactory) {
  const rigs = passes.map((_, i) => createCrew(meshes, i))
  return (time: number, settings: Values) => {
    const x = Number(settings.x), z = Number(settings.z)
    const centre = { x, z, heading: Number(settings.course) }
    const walkers: Point[] = []
    const steps: FootContacts = [[], []]
    for (const [i, rig] of rigs.entries()) {
      const shown = settings.underfoot === 'pair' || (i === 0 && settings.underfoot === 'solo')
      rig.root.setEnabled(shown)
      if (!shown) continue
      const lane = settings.underfoot === 'pair' ? (i ? lanes : -lanes) : 0
      const along = (time - passes[i]) * pace
      const at = offset(centre, lane, along)
      const phase = (along + passes[i] * pace) / span
      walkers.push(at)
      rig.root.position.set(at.x, groundHeight(at) + crewGroundClearance, at.z)
      rig.root.rotation.y = centre.heading
      poseCrew(rig, phase, stride, false, undefined, 0, 1, 0, false, false, shoesAt(rig.root))
      const trail = steps[i]
      for (let j = 0; j < treadsPerWalker; j++) {
        const cycle = (Math.floor(phase * shoes) - j) / shoes
        const age = (phase - cycle) * span / pace
        if (cycle < 0 || age > contactDuration) break
        const foot = footPlant(cycle, stride, span)
        const point = offset(centre, lane + foot.side, along - pace * age + foot.along)
        trail.push({ ...point, age, heading: centre.heading, force: impactForce(pace) })
      }
    }
    const y = groundHeight(centre), dry = y - waterAt(centre)
    const grade = Math.hypot(groundHeight({ x: x + 1, z }) - y, groundHeight({ x, z: z + 1 }) - y)
    const { abundance, litter, heath, bracken, moss } = groundCommunity(centre, y, grade, dry)
    const label = dry < 0
      ? 'Below water'
      : !canGrow(centre)
          ? 'Clear of growth'
          : `Cover chance ${percent(abundance)} · litter ${percent(litter)} · bracken ${percent(bracken)} · moss ${percent(moss)} · heath ${percent(heath)}`
    const quality: ShaderQuality = settings.grassQuality === 'off' ? 'off' : settings.grassQuality === 'low' ? 'low' : 'full'
    return { walkers, steps, label, quality, floorSeed: Number(settings.scatter) }
  }
}
