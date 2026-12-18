import { poseCrew, type createCrew } from './assets/crew'
import { crewHipHeight } from './assets/geometry/crew-clothing'
import { loft } from './assets/geometry/boat-loft'
import { moveTo } from './island-render-pose'
import { smoothstep } from './math/smoothstep'
import type { Player, Snapshot } from './protocol'
import { restPlace } from './rest'
import { groundHeight, walkingHeight } from './terrain'

const settleSeconds = 0.61
const mattressClearance = 0.145
const pillowLift = 0.12
const legLift = 0.095
const kneeFlex = 0.19
const armLift = 0.08
const chin = 0.13
const half = 0.5
const rightAngle = Math.PI * half

// Keep the camera anchor on the floor. The shoulders and thighs rotate independently
// about the same hip height, with the knees coming up first and relaxing onto the quilt.
export function restPose() {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let elapsed = 0
  return (state: Snapshot, player: Player, rig: ReturnType<typeof createCrew>, delta: number, blend: number) => {
    const bed = player.sleeping && restPlace(state, player)
    if (!bed) {
      elapsed = 0
      return false
    }
    elapsed = Math.min(settleSeconds, elapsed + delta)
    const phase = motion.matches ? 1 : elapsed / settleSeconds
    const recline = smoothstep(phase)
    const knees = Math.sin(Math.PI * phase)
    const floor = bed.heading === Math.PI ? groundHeight(loft) : walkingHeight(bed)
    moveTo(rig.root, bed, floor, phase === 1 ? 1 : blend)
    poseCrew(rig, 0, 0, false)
    rig.beat.canWave = false
    rig.pelvis.position.y = (bed.top + mattressClearance - crewHipHeight) * recline
    rig.body.rotation.x = (pillowLift - rightAngle) * recline
    rig.look(chin * recline, 0, 0, 1)
    for (const [i, leg] of rig.legs.entries()) {
      leg.rotation.x = -(rightAngle + legLift) * recline - knees
      rig.knees[i](kneeFlex * recline + knees, 1, 0)
      rig.arms[i].rotation.x = -armLift * recline
    }
    rig.fitPose()
    return true
  }
}
