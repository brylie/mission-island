import { signals } from './assets/geometry/west-signals.ts'
import { smoothstep } from './math/smoothstep.ts'
import type { Player, Snapshot } from './protocol.ts'
import { besideWalker, westShelter, type WestWalk } from './west-walk.ts'
import { distance } from './world.ts'

// A saved arrival keeps the photograph, but only a crew who watched
// the last leg sees Jo stay at the doorway.
export function reachedShelter(west?: WestWalk, previous?: WestWalk) {
  return Boolean(previous?.outing?.guiding && west && !west.outing
    && west.arrivedRevision === west.revision && west.revision === previous.revision + 1)
}

export function shelterVisit() {
  let previous: WestWalk | undefined
  let visit: number | undefined
  return (state?: Snapshot) => {
    const west = state?.greenLife?.west
    if (reachedShelter(west, previous)) visit = west?.revision
    previous = west
    if (state && west && !west.outing && visit !== undefined && visit === west.arrivedRevision && visit === west.revision) {
      // Only fade beyond name-tag range, once both players walk away.
      let nearest = Infinity
      for (const player of state.players) {
        if (player.connected) nearest = Math.min(nearest, distance(player, westShelter))
      }
      const opacity = 1 - smoothstep((nearest - signals.tagRange) / signals.departureM)
      if (opacity > 0) return opacity
    }
    visit = undefined
    return 0
  }
}

export function printAtShelter(state: Snapshot, player: Player) {
  const west = state.greenLife?.west
  return Boolean(west?.print && !west.outing && besideWalker(player, westShelter))
}
