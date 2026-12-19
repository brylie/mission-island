import { winchReady } from '../src/rescue-winch.ts'
import { startMelody, pianoStrike } from '../src/piano.ts'
import { motionTime } from '../src/weather.ts'
import { westTrack } from '../src/storylines/west-track.ts'
import { clearedWest, validWest } from './west-walk.ts'
import { validWindfish } from './windfish.ts'
import { validStage } from '../src/sky-fold.ts'
import { validGarden } from '../src/yard.ts'
import { yardStock } from '../src/assets/geometry/yard.ts'
import { stopPrimary, stowTool } from './crew.ts'
import { purchase } from './yard.ts'
import { maxFamiliarity } from '../src/simulation/post-life.ts'
import { meadow } from '../src/assets/geometry/pasture.ts'
import { callSide, restingFlock, validPasture } from '../src/simulation/pasture.ts'
import { validSong } from './road-song.ts'
import { validPenny } from './penny-post.ts'
import { validLantern } from './boat-loft.ts'
import { validPost } from '../src/island-post.ts'
import { rooms } from '../src/garden-sites.ts'
import { houseStock } from '../src/assets/geometry/green-life.ts'
import { ferryServiceRestored } from '../src/ferry-repair.ts'
import { bareRill, turnRill } from '../src/moss-rill.ts'
import { mossBank } from '../src/assets/geometry/moss-bank.ts'
import { brushChoice, morningSide } from '../src/simulation/brush-shelter.ts'
import { canFit, firstGreen, succession, type GreenAction } from '../src/green-life.ts'
import { emptyMaterialPockets, repairQuantity } from '../src/materials-work.ts'
import type { Snapshot } from '../src/protocol.ts'
import type { CrewBroadcast } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

const pullSeconds = 3
const chordSize = 4
const chordWindow = 0.2
const repeatDelay = 0.08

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

function validRill(run: unknown, now: number) {
  if (run === undefined) return true
  const side = (value: unknown) => value === 0 || value === 1
  const pair = mossBank.runs.length
  if (!record(run) || !side(run.source) || !side(run.cradle) || typeof run.moved !== 'number'
    || !(run.moved >= 0 && run.moved <= now)) return false
  if (run.lined !== undefined && !(typeof run.lined === 'number' && run.lined >= 0 && run.lined <= now)) return false
  if (!Array.isArray(run.turned) || run.turned.length !== pair || !run.turned.every((v) => typeof v === 'number' && v >= 0)
    || Math.max(...run.turned as number[]) !== run.moved) return false
  if (!Array.isArray(run.crew) || run.crew.length !== pair || !run.crew.every((id) => id === null || side(id))) return false
  return Array.isArray(run.wet) && run.wet.length === pair
    && run.wet.every((age) => typeof age === 'number' && age >= 0)
    && run.wet[0] + run.wet[1] <= run.moved + roundoff
}

const roundoff = 0.000001

function repairsFit(ids: unknown): ids is number[] {
  return Array.isArray(ids) && ids.length <= repairQuantity && ids.every((id) => typeof id === 'number' && Number.isInteger(id) && Boolean(rooms[id]))
}

function validGuests(value: unknown, now: number) {
  if (value === undefined) return true
  if (!record(value) || typeof value.quiet !== 'number' || !Number.isInteger(value.quiet) || value.quiet < 1 || value.quiet > maxFamiliarity) return false
  const { returned, seen, away } = value
  if (returned === undefined) return seen === undefined && away === undefined
  if (typeof returned !== 'number' || !(returned >= 0 && returned <= now)) return false
  if (seen === undefined) return away === undefined
  return typeof seen === 'number' && seen >= 0 && seen <= returned && typeof away === 'boolean'
}

function validOutdoors(life: Record<string, unknown>, now: number) {
  return validWindfish(life.windfish, now) && validStage(life.fold, now) && validGarden(life.garden, now) && validGuests(life.guests, now) && validRill(life.rill, now) && validPasture(life.pasture, now)
}

function validStorm(value: unknown, now: number) {
  return value === undefined || (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= succession(now).epoch)
}

function validVerge(value: unknown, now: number) {
  return value === undefined || (record(value) && validStorm(value.branch, now) && validStorm(value.grate, now))
}

export function validGreenLife(life: unknown, now: number) {
  if (life === undefined) return true
  if (!record(life) || !validOutdoors(life, now) || !validLetters(life, now) || !validLantern(life.lantern, now) || !validRooms(life.rooms)
    || !repairsFit(life.repairs)) return false
  const { gathered, verse, answered } = life
  return validWest(life.west, now) && validStorm(gathered, now) && validVerge(life.verge, now)
    && (verse === undefined || (typeof verse === 'number' && verse >= 0 && verse <= now))
    && (answered === undefined || (life.repairs.length === repairQuantity && typeof verse === 'number' && typeof answered === 'number' && answered >= verse && answered <= now))
}

function createWinch(state: Snapshot, message: (text: string) => void, complete: (epoch: number) => void) {
  function stopWinch(driver: number) {
    const pull = state.winch
    if (!pull || pull.driver !== driver) return
    delete state.winch
    if (state.greenLife?.verge?.branch !== pull.epoch) message('Winch stopped · park facing the branch to retry')
  }
  function tick(seconds: number) {
    const pull = state.winch
    if (!pull) return
    const driver = state.players.find((p) => p.id === pull.driver)
    if (!driver || !winchReady(state, driver) || pull.epoch !== succession(state.islandTime).epoch) {
      stopWinch(pull.driver)
      return
    }
    pull.progress += seconds / pullSeconds
    if (pull.progress < 1) return
    delete state.winch
    complete(pull.epoch)
  }
  return { tick, stopWinch }
}

// Every choice, including the stock index, was checked against the live options
// by the dispatcher. A second packet sees the new balance, bough or brace count.
export function createGreenLife(state: Snapshot, notify: CrewBroadcast, checkpoint?: () => void) {
  const strikes = new Map<number, { note: number, at: number }[]>()
  const life = state.greenLife ??= firstGreen()
  const message = (text: string) => notify({ type: 'green-news', text })
  function clearVerge(piece: 'branch' | 'grate', epoch: number) {
    const verge = life.verge ??= {}
    verge[piece] = epoch
    const invited = !life.west && verge.grate !== undefined && verge.branch !== undefined
    if (invited) life.west = clearedWest(state.islandTime)
    const report = verge.grate === epoch && verge.branch === epoch
      ? 'Headwaters · The bend is clear. Who walked through the wet cement?'
      : piece === 'branch' ? 'The branch is off the track. Leaves are caught on the grate.' : 'The grate is clear. A branch still lies in the wheel tracks.'
    message(invited ? report + ' Kit · ' + westTrack.lead : report)
    checkpoint?.()
  }
  const winch = createWinch(state, message, (epoch) => clearVerge('branch', epoch))
  const interactions: InteractionHandlers<GreenAction> = {
    'winch-branch': ({ player }, epoch) => { state.winch = { driver: player.id, epoch, progress: 0 } },
    'stand-up': ({ player }) => { player.sitting = undefined },
    'sit-down'(member, subject) {
      if (member.input.x || member.input.z) return
      stopPrimary(member)
      stowTool(member)
      member.player.sitting = subject
    },
    'plan-yard': (member) => member.notify?.({ type: 'plan-yard' }),
    'buy-piece'({ player }, index) {
      purchase(state, yardStock[index].id, player.id)
      checkpoint?.()
    },
    'green-shop': (member) => member.notify?.({ type: 'green-shop' }),
    'choose-finish'({ player }, index) {
      const room = life.rooms[player.id]
      const item = houseStock[index]
      const { price, allowed } = canFit(room, item, state.crewCoins, state.islandTime)
      if (!allowed) return
      state.crewCoins -= price
      if (price > 0) room.owned.push(item.id)
      if (item.category === 'wall' || item.category === 'floor') room[item.category] = item.id
      checkpoint?.()
    },
    'play-piano'(member, room) {
      member.notify?.({ type: 'open-piano', room })
      startMelody(state, room)
    },
    'next-tune': (_, room) => startMelody(state, room),
    'piano-key'({ player }, subject) {
      const { room, note } = pianoStrike(subject)
      const now = motionTime(state)
      const recent = (strikes.get(player.id) ?? []).filter(({ at }) => now - at < chordWindow)
      if (recent.length >= chordSize || recent.some((key) => key.note === note && now - key.at < repeatDelay)) return
      recent.push({ note, at: now })
      strikes.set(player.id, recent)
      notify({ type: 'piano-key', room, note })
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
    'turn-rill'({ player }, subject) {
      const current = life.rill ??= bareRill()
      const knob = subject >= mossBank.runs.length ? 1 : 0
      const path = turnRill(current, knob, player.id, state.islandTime)
      if (path) message(path.name + ' bank · Water reaches the moss. Leave it quiet. Look back from uphill later.')
      else message(knob ? 'Water falls short. Try the spring spout above.' : 'Water falls short. Move the slide below.')
      checkpoint?.()
    },
    'draw-brush'({ player }, subject) {
      const current = brushChoice(state.events, state.islandTime, player, state.dayMinutes)
      if (!current || current.subject !== subject) return
      const { record, bed } = current
      const grown = morningSide(record, state.islandTime)
      record.refuge = { at: state.islandTime, side: bed.side, by: player.id, ...(record.refuge && { moved: true }), ...(grown !== undefined && { grown }) }
      message('Brush round the ' + bed.name + ' · Look here tomorrow in the sun.')
      checkpoint?.()
    },
    'roll-bough': (_, epoch) => clearVerge('branch', epoch),
    'clear-grate': (_, epoch) => clearVerge('grate', epoch),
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
  return { interactions, ...winch }
}
