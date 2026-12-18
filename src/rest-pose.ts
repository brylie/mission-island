import { poseCrew, type createCrew } from './assets/crew'
import { crewHipHeight } from './assets/geometry/crew-clothing'
import { loft } from './assets/geometry/boat-loft'
import { moveTo } from './island-render-pose'
import { smoothstep } from './math/smoothstep'
import type { Player, Snapshot } from './protocol'
import { fitSleeper, restPlace } from './rest'
import { groundHeight, walkingHeight } from './terrain'

const settleSeconds = 0.61
const mattressClearance = 0.145
const pillowLift = 0.12
const shoulderDrop = 0.207
const elbow = 0.14
const gather = 0.26
const handCurl = 0.21
const chin = 0.025
const headTurn = 0.16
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
    const fit = fitSleeper(bed, rig.body.scaling.y)
    const knees = Math.sin(Math.PI * phase) * (1 - fit.lift)
    const floor = bed.heading === Math.PI ? groundHeight(loft) : walkingHeight(bed)
    moveTo(rig.root, fit, floor, phase === 1 ? 1 : blend)
    poseCrew(rig, 0, 0, false)
    rig.beat.canWave = false
    rig.pelvis.position.y = (bed.top + mattressClearance - crewHipHeight) * recline
    rig.body.rotation.x = (pillowLift - rightAngle) * recline
    rig.look(chin * recline, (player.id ? -headTurn : headTurn) * recline, 0, 1)
    for (const [i, leg] of rig.legs.entries()) {
      leg.rotation.x = -(rightAngle + fit.lift) * recline - knees
      rig.knees[i](fit.knee * recline + knees, 1, fit.ankle * recline)
      const arm = rig.arms[i].rotation
      arm.x += (shoulderDrop - arm.x) * recline
      arm.z += ((i ? -gather : gather) - arm.z) * recline
      const wrist = rig.hands[i].rotation
      wrist.x += (-elbow - wrist.x) * recline
      rig.fingers[i].curl(handCurl, recline)
    }
    rig.fitPose()
    return true
  }
}
