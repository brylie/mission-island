import { heldItem } from '../src/interactions/cargo.ts'
import { inTeaRoom, readyToSip, type TeaAction } from '../src/interactions/tea.ts'
import { teaService } from '../src/assets/geometry/tea-room.ts'
import type { Snapshot } from '../src/protocol.ts'
import { motionTime } from '../src/weather.ts'
import { stopPrimary, stowTool } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

export function createTeaRoom(state: Snapshot) {
  const interactions: InteractionHandlers<TeaAction> = {
    'pour-tea'(member, blend) {
      stopPrimary(member)
      stowTool(member)
      member.player.tea = { blend, sips: teaService.sips }
    },
    'sip-tea'({ player }) {
      const { tea } = player
      if (!tea || !readyToSip(state, tea)) return
      tea.sips--
      tea.sippedAt = motionTime(state)
    },
    'read-cups': (member) => member.notify?.({ type: 'green-news', text: teaService.crewCups.note }),
  }
  // Cups stay in the room. Leaving, taking up a tool or a crate, or standing
  // from an empty cup returns it to the counter without another key press.
  function tick() {
    for (const player of state.players) {
      if (!player.tea) continue
      const finished = !player.tea.sips && player.sitting === undefined
      if (finished || !player.connected || player.equipped || player.seat || !inTeaRoom(player) || heldItem(state, player)) delete player.tea
    }
  }
  return { interactions, tick }
}
