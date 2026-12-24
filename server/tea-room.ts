import { heldItem } from '../src/interactions/cargo.ts'
import { cupHeldUp, inTeaRoom, readyToSip, sharingTable, type Cup, type TeaAction } from '../src/interactions/tea.ts'
import { teaService } from '../src/assets/geometry/tea-room.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { motionTime } from '../src/weather.ts'
import type { CrewMember } from './crew.ts'
import { stopPrimary, stowTool } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

export function createTeaRoom(state: Snapshot) {
  // Whoever poured last hears about their own cup.
  const drinkers = new Map<number, CrewMember>()
  function sip(tea: Cup) {
    if (!cupHeldUp(tea)) delete tea.raisedAt
    tea.sips--
    tea.sippedAt = motionTime(state)
  }
  const interactions: InteractionHandlers<TeaAction> = {
    'pour-tea'(member, blend) {
      stopPrimary(member)
      stowTool(member)
      member.player.tea = { blend, sips: teaService.sips }
      drinkers.set(member.player.id, member)
    },
    'sip-tea'({ player }) {
      const { tea } = player
      if (!tea || !readyToSip(state, tea)) return
      // A second tap while the cup is still going up is a double press, not a change of mind.
      if (cupHeldUp(tea) && motionTime(state) - tea.raisedAt! < teaService.toast.rise) return
      const friend = sharingTable(state, player)?.tea
      // The second press lifts both cups on the same tick. The first one waits.
      if (friend && cupHeldUp(friend)) {
        sip(friend)
        sip(tea)
      }
      else if (friend && !cupHeldUp(tea)) tea.raisedAt = motionTime(state)
      else sip(tea)
    },
    'read-cups': (member) => member.notify?.({ type: 'green-news', text: teaService.crewCups.note }),
  }
  // Nobody has to hold a cup up for ever. After a while it is an ordinary sip.
  function lower(player: Player, tea: Cup) {
    if (player.sitting === undefined) {
      delete tea.raisedAt
      return
    }
    const waited = motionTime(state) - tea.raisedAt!
    if (waited > teaService.toast.waits || waited < 0 || !sharingTable(state, player)) sip(tea)
  }
  // Cups stay in the room. Leaving, taking up a tool or a crate, or standing
  // from an empty cup returns it to the counter without another key press.
  function tick() {
    for (const player of state.players) {
      if (!player.tea) continue
      const finished = !player.tea.sips && player.sitting === undefined
      if (finished || !player.connected || player.equipped || player.seat || !inTeaRoom(player) || heldItem(state, player)) {
        if (player.connected && player.tea.sips) drinkers.get(player.id)?.notify?.({ type: 'green-news', text: teaService.returned })
        delete player.tea
      }
      else if (cupHeldUp(player.tea)) lower(player, player.tea)
    }
  }
  return { interactions, tick }
}
