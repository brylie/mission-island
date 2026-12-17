import type { Player } from './protocol'
import { crewFace } from './assets/geometry/crew-face.ts'

const reach = 2.6
const step = 0.65
const facing = Math.SQRT1_2
type Rig = { beat: { canWave: boolean, shySince?: number } }

function faceToFace(a: Player, b: Player) {
  const x = b.x - a.x, z = b.z - a.z
  const gap = Math.hypot(x, z)
  if (gap > reach || Math.abs(a.y - b.y) > step) return false
  return Math.sin(a.heading) * x + Math.cos(a.heading) * z > gap * facing
    && Math.sin(b.heading) * x + Math.cos(b.heading) * z < -gap * facing
}

// Consume the two raised hands even when the exchange is out of range.
// Walking closer or putting a tool down cannot turn a held input into a wave.
export function waveExchange(crew: Rig[]) {
  let held = false
  let since: number | undefined
  return ([a, b]: Player[], time: number) => {
    const together = a?.connected && b?.connected
    const raised = together && a.rightHandRaised && b.rightHandRaised
    const available = together && (raised || since !== undefined) && crew[a.id].beat.canWave && crew[b.id].beat.canWave && faceToFace(a, b)
    if (!available || (since !== undefined && time - since >= crewFace.shy.warmth[3])) since = undefined
    if (raised && !held && available && since === undefined) since = time
    if (!together || (!a.rightHandRaised && !b.rightHandRaised)) held = false
    else if (raised) held = true
    for (const { beat } of crew) beat.shySince = since
  }
}
