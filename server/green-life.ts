import { meadow } from '../src/assets/geometry/pasture.ts'
import { callSide, restingFlock, validPasture } from '../src/simulation/pasture.ts'
import { validSong } from './road-song.ts'
import { validPenny } from './penny-post.ts'
import { validLantern } from './boat-loft.ts'
import { validPost } from '../src/island-post.ts'
import { rooms } from '../src/garden-sites.ts'
import { houseStock } from '../src/assets/geometry/green-life.ts'
import { ferryServiceRestored } from '../src/ferry-repair.ts'
import { canFit, firstGreen, succession, type GreenAction } from '../src/green-life.ts'
import { emptyMaterialPockets, repairQuantity } from '../src/materials-work.ts'
import type { Snapshot } from '../src/protocol.ts'
import type { CrewBroadcast } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isRoom(value: unknown) {
  if (!record(value) || !Array.isArray(value.owned)) return false
  const owned: unknown[] = value.owned
  return new Set(owned).size === owned.length
    && owned.every((id) => houseStock.some((item) => item.id === id && item.cost > 0))
    && (['wall', 'floor'] as const).every((part) => houseStock.some((item) =>
      item.category === part && item.id === value[part] && (!item.cost || owned.includes(item.id))))
}

function validRooms(value: unknown) {
  return Array.isArray(value) && value.length === rooms.length && value.every(isRoom)
}

function validLetters(life: Record<string, unknown>, now: number) {
  const hasPrint = record(life.penny) && life.penny.print !== undefined
  return validSong(life.song, now) && validPenny(life.penny, now) && validPost(life.post, now, hasPrint)
}

export function validGreenLife(life: unknown, now: number) {
  if (life === undefined) return true
  if (!record(life) || !validPasture(life.pasture, now) || !validLetters(life, now) || !validLantern(life.lantern, now) || !validRooms(life.rooms)
    || !Array.isArray(life.repairs) || life.repairs.length > repairQuantity || !life.repairs.every((id) => typeof id === 'number' && Number.isInteger(id) && Boolean(rooms[id]))) return false
  const { gathered, verse, answered } = life
  return (gathered === undefined || (typeof gathered === 'number' && Number.isInteger(gathered) && gathered >= 0 && gathered <= succession(now).epoch))
    && (verse === undefined || (typeof verse === 'number' && verse >= 0 && verse <= now))
    && (answered === undefined || (life.repairs.length === repairQuantity && typeof verse === 'number' && typeof answered === 'number' && answered >= verse && answered <= now))
}

// Every choice, including the stock index, was checked against the live options
// by the dispatcher. A second packet sees the new balance, bough or brace count.
export function createGreenLife(state: Snapshot, notify: CrewBroadcast, checkpoint?: () => void): InteractionHandlers<GreenAction> {
  const life = state.greenLife ??= firstGreen()
  const message = (text: string) => notify({ type: 'green-news', text })
  return {
    'green-shop': (member) => member.notify?.({ type: 'green-shop' }),
    'choose-finish'({ player }, index) {
      const room = life.rooms[player.id]
      const item = houseStock[index]
      const { price } = canFit(room, item, state.crewCoins)
      state.crewCoins -= price
      if (price > 0) room.owned.push(item.id)
      if (item.category === 'wall' || item.category === 'floor') room[item.category] = item.id
      checkpoint?.()
    },
    'play-piano'(_, index) {
      const music = state.music ??= {}
      music[index] = state.islandTime
    },
    'call-flock'(_, subject) {
      if (!life.pasture) return
      const post = subject % meadow.calls.length
      callSide(life.pasture, post, state.islandTime)
      const side = life.pasture.side
      const wait = restingFlock(state.weather)
      const text = side === undefined ? 'Both sides open' : (wait ? 'Sheep resting · next stop' : 'Sheep called to') + ' the ' + meadow.calls[side].name + ' side'
      notify({ type: 'green-news', post, text })
      checkpoint?.()
    },
    'take-bough'({ player }, epoch) {
      life.gathered = epoch
      const pocket = player.materials ??= emptyMaterialPockets()
      pocket.timber++
      message('One bough for repairs. The fallen trunk stays in the wood.')
      checkpoint?.()
    },
    'mend-settle'({ player }) {
      player.materials!.timber--
      life.repairs.push(player.id)
      message(life.repairs.length === repairQuantity ? 'The ferry bench is back together. There’s a line of music under the seat.' : 'One more timber for the seat. After testing Wren’s repaired gate, try the marked windfall by Meadow Slope Path.')
      checkpoint?.()
    },
    'read-stone'(member) {
      if (life.verse === undefined) {
        life.verse = state.islandTime
        checkpoint?.()
      }
      member.notify?.({ type: 'green-news', text: '“Two notes outward. Three notes home.” A ferry is scratched into the stone. The bell on Ferry Green has the other half.' })
    },
    'read-bell'(member) {
      if (life.verse === undefined) {
        member.notify?.({ type: 'green-news', text: '“For the crew who walked home.” A line points northwest beyond the last bend of the west track, towards a cleft in the trees.' })
      }
      else if (life.repairs.length < repairQuantity) {
        member.notify?.({ type: 'green-news', text: 'The tune breaks off by the broken bench. Bring two timbers, one at a time or together.' })
      }
      else if (!ferryServiceRestored(state)) {
        member.notify?.({ type: 'green-news', text: '“When the ramp opens, ring me home.” Look for the tally at the ferry terminal.' })
      }
      else {
        state.bellAt = state.islandTime
        if (life.answered !== undefined) return
        life.answered = state.islandTime
        message('The missing tune rings across the green. There’s a little brass ferry at both cottages.')
        checkpoint?.()
      }
    },
  }
}
