import { crewStudyStage } from '../assets/recipes/workbench-crew-study.ts'
import { studioCamera } from '../assets/recipes/workbench-stage.ts'
import type { FieldSite } from './field-site'
import type { Values } from './subject'

// The skiff needs its full hull. On foot the inactive props and jump arc
// would otherwise pull the camera back through the houses at Seabrook.
const shot = crewStudyStage.framing
const composition = { fov: studioCamera.fov, fill: 0, aspect: () => shot.aspect, clearance: shot.clearance }

export function crewFraming({ state }: Values, field?: FieldSite) {
  if (state === 'paddle') return
  const { x, y, z } = field?.offset ?? { x: 0, y: 0, z: 0 }
  const jump = state === 'jump'
  const crate = state === 'carry' || state === 'throw'
  return {
    angle: crate ? shot.crateAngle : jump ? shot.jumpAngle : shot.angle,
    cameraBeta: shot.beta,
    cameraRadius: jump ? shot.jumpRadius : shot.radius,
    cameraFocus: [x, y + (jump ? shot.jumpHeight : shot.height), z + (crate ? shot.crateLead : 0)] as const,
    composition,
  }
}
