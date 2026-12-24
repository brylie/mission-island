import { pianoSubject } from './piano.ts'
import { pianoKeys } from './assets/audio/ferry-tune.ts'
import { headwaters } from './assets/geometry/headwaters.ts'
import { brushChoice } from './simulation/brush-shelter.ts'
import { yardStock, yard } from './assets/geometry/yard.ts'
import { seatName, withinReach } from './sitting.ts'
import { atGarden, available, type Garden } from './yard.ts'
import { mossBank } from './assets/geometry/moss-bank.ts'
import { bareRill, type Rill } from './moss-rill.ts'
import { meadow } from './assets/geometry/pasture.ts'
import type { Postbook } from './island-post.ts'
import { rooms } from './garden-sites.ts'
import { gathering, houseStock } from './assets/geometry/green-life.ts'
import { ferryServiceRestored } from './ferry-repair.ts'
import { heldItem } from './interactions/cargo.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './interactions/definition.ts'
import { carriedMaterial, repairQuantity } from './materials-work.ts'
import type { Player, Snapshot } from './protocol.ts'
import { calendarRate, daySeconds } from './weather.ts'
import { crewHomes, distance } from './world.ts'
import { highwoodStormFlow } from './worlds/starter/layout/storm-flow.ts'

const reach = 2.55
const pianoReach = 1.65
const aimRadius = 0.8
const displayHeight = 1
const benchHeight = 0.47
const cloudburstDay = highwoodStormFlow.storms.findIndex((storm) => storm?.name === 'cloudburst')
const peakAfterDawn = 0.325
const cloudburstAt = cloudburstDay + peakAfterDawn
const firstGrowth = 2
const youngGrowth = 5
const phraseLength = 1.8
export const greenActions = {
  'green-shop': 'default',
  'plan-yard': 'default',
  'sit-down': 'default',
  'stand-up': 'default',
  'buy-piece': 'explicit',
  'choose-finish': 'explicit',
  'play-piano': 'default',
  'next-tune': 'explicit',
  'piano-key': 'explicit',
  'call-flock': 'default',
  'turn-rill': 'default',
  'draw-brush': 'default',
  'take-bough': 'default',
  'clear-grate': 'default',
  'roll-bough': 'default',
  'winch-branch': 'explicit',
  'mend-settle': 'default',
  'read-bell': 'default',
  'read-stone': 'default',
} as const satisfies InteractionPolicies
export type GreenAction = keyof typeof greenActions
export type HouseItem = typeof houseStock[number]['id']
export interface Room {
  owned: HouseItem[]
  wall: HouseItem
  floor: HouseItem
}

export interface GreenLife {
  west?: import('./west-walk.ts').WestWalk
  windfish?: import('./windfish.ts').Windfish
  fold?: import('./sky-fold.ts').ShadowPlay
  garden?: Garden
  guests?: import('./post-perches.ts').GuestBook
  rill?: Rill
  pasture?: import('./simulation/pasture.ts').Pasture
  song?: import('./goldfinch.ts').RoadSong
  penny?: import('./penny-post.ts').PennyPost
  lantern?: import('./boat-loft.ts').Lantern
  rooms: Room[]
  repairs: number[]
  post?: Postbook
  gathered?: number
  verge?: { grate?: number, branch?: number }
  verse?: number
  answered?: number
}

export function firstGreen(): GreenLife {
  return { rooms: crewHomes.map(() => ({ owned: [], wall: 'cream', floor: 'pine' })), repairs: [] }
}

// The first storm predates arrival. Each subsequent cloudburst breaks a fresh
// bough above the same slowly decaying trunk. Jumping nights needs no catch-up loop.
export function succession(seconds: number, gathered?: number) {
  const day = seconds / daySeconds
  const cycle = highwoodStormFlow.storms.length
  const epoch = Math.max(0, 1 + Math.floor((day - cloudburstAt) / cycle))
  const age = epoch === 0 ? day : day - cloudburstAt - (epoch - 1) * cycle
  const branch = gathered !== epoch
  return { epoch, age, branch, mushrooms: age >= firstGrowth, sapling: age >= youngGrowth, shelter: age >= (branch ? firstGrowth : youngGrowth) }
}

const displays = [
  { wall: 'spruce', floor: 'skipper' },
  { wall: 'rose', floor: 'chess' },
] as const

export function workshopDisplay(islandTime: number) {
  return displays[Math.floor(islandTime / daySeconds) % displays.length]
}

export function canFit(room: Room, item: typeof houseStock[number], coins: number, islandTime: number) {
  const installed = item.category === 'wall' || item.category === 'floor'
    ? room[item.category] === item.id
    : room.owned.includes(item.id)
  const price = room.owned.includes(item.id) ? 0 : item.cost
  const stocked = !price || (item.category !== 'wall' && item.category !== 'floor')
    || workshopDisplay(islandTime)[item.category] === item.id
  return { installed, price, stocked, allowed: stocked && !installed && price <= coins }
}

function rillOptions(state: Snapshot, player: Player, current: Rill | undefined, options: InteractionOption<GreenAction>[]) {
  for (const [knob, post] of [mossBank.head, mossBank.crank].entries()) {
    if (distance(player, post) > mossBank.reach) continue
    const rill = current ?? bareRill()
    if (rill.crew[knob] !== null && state.islandTime - rill.turned[knob] < mossBank.travel * calendarRate(state.dayMinutes)) continue
    const { runs, target, height } = mossBank
    const side = knob ? rill.cradle : rill.source
    const next = runs[side ? 0 : 1].name
    const name = knob ? 'Lower slide' : 'Spring spout'
    const label = (knob ? 'Slide' : 'Turn') + ' to ' + next + ' · ' + (rill.source === rill.cradle ? 'running to ' + runs[side].name : 'water spilling')
    options.push({ action: 'turn-rill', key: 'E', name, label, subject: knob * runs.length + side, at: aimedAt(post, height), radius: target })
  }
}

function handsFree(state: Snapshot, player: Player) {
  return player.grounded && !player.onBed && !player.truckSurface && !player.swimming && !player.sleeping && !player.seat && !heldItem(state, player)
}

// The two pieces can be tidied independently, or at the same time. Keep
// the epoch as the subject so a choice cannot clear next storm's litter.
function roadsideOptions(player: Player, seconds: number, life: GreenLife, options: InteractionOption<GreenAction>[]) {
  const { branch, grate, reach, lift } = headwaters
  const byBranch = distance(player, branch) <= reach
  const byGrate = distance(player, grate) <= reach
  if (!byBranch && !byGrate) return
  const { epoch } = succession(seconds)
  const shared = { key: 'E', subject: epoch, radius: aimRadius }
  if (byBranch && life.verge?.branch !== epoch) options.push({ ...shared, action: 'roll-bough', name: 'Fallen branch', label: 'Roll the branch off the track', at: aimedAt(branch, lift) })
  if (byGrate && life.verge?.grate !== epoch) options.push({ ...shared, action: 'clear-grate', name: 'Blocked drain', label: 'Lift the leaves off the grate', at: aimedAt(grate, lift) })
}

export function greenInteractions(state: Snapshot, player: Player): InteractionOption<GreenAction>[] {
  if (player.sitting !== undefined) return [{ action: 'stand-up', name: seatName(player.sitting), label: 'Stand up', key: 'E' }]
  if (!handsFree(state, player)) return []
  const { stall, bell, bench, blowdown, archive } = gathering
  const life = state.greenLife
  if (!life) return []
  const options: InteractionOption<GreenAction>[] = []
  function option(action: GreenAction, name: string, label: string, at: ReturnType<typeof aimedAt>, subject?: number) {
    options.push({ action, key: 'E', name, label, subject, at, radius: aimRadius })
  }
  const brush = brushChoice(state.events, state.islandTime, player, state.dayMinutes)
  if (brush) option('draw-brush', 'Fallen brush', (brush.record.refuge ? 'Move shelter to the ' : 'Shelter the ') + brush.bed.name, aimedAt(brush.bed, benchHeight), brush.subject)
  rillOptions(state, player, life.rill, options)
  roadsideOptions(player, state.islandTime, life, options)
  const pasture = life.pasture
  if (pasture) meadow.calls.forEach((post, index) => {
    if (distance(player, post) <= pianoReach) {
      const current = pasture.side === index
      option('call-flock', 'Pasture bell', current ? 'Let the sheep roam both sides' : 'Call the sheep to the ' + post.name + ' side', aimedAt(post, displayHeight), current ? index + meadow.calls.length : index)
    }
  })
  if (distance(player, stall) <= reach) {
    option('green-shop', 'Ferry Green workshop', 'Step inside Kit’s showroom', aimedAt(stall, displayHeight))
    yardStock.forEach((item, subject) => {
      if (item.price > 0 && !available(life, item) && state.crewCoins >= item.price)
        options.push({ action: 'buy-piece', subject, name: item.id, label: item.name, key: '' })
    })
    houseStock.forEach((item, subject) => {
      if (canFit(life.rooms[player.id], item, state.crewCoins, state.islandTime).allowed) options.push({ action: 'choose-finish', subject, name: item.id, label: item.label, key: '' })
    })
  }
  rooms.forEach(({ piano }, index) => {
    if (!life.rooms[index].owned.includes('piano') || distance(player, piano) > pianoReach) return
    option('play-piano', 'Piano', 'Play a tune and try the keys', aimedAt(piano, displayHeight), index)
    options.push({ action: 'next-tune', key: '', name: 'Piano', label: 'Next tune', subject: index })
    pianoKeys.forEach(([, label], note) => {
      options.push({ action: 'piano-key', key: '', name: 'Piano', label, subject: pianoSubject(index, note) })
    })
  })
  if (distance(player, blowdown) <= reach && carriedMaterial(player, 'timber') < repairQuantity) {
    const { branch, epoch } = succession(state.islandTime, life.gathered)
    if (branch) option('take-bough', 'Storm wood', 'Take a loose bough for repairs', aimedAt(blowdown, benchHeight), epoch)
  }
  const done = life.repairs.length
  if (distance(player, bench) <= reach && done < repairQuantity && carriedMaterial(player, 'timber'))
    option('mend-settle', 'Ferry bench', `Fit one timber · ${done + 1} of ${repairQuantity}`, aimedAt(bench, benchHeight), done)
  if (distance(player, bell) <= reach && state.islandTime - (state.bellAt ?? -Infinity) >= phraseLength * calendarRate(state.dayMinutes))
    option('read-bell', 'Ferry bell', life.verse !== undefined && done === repairQuantity && ferryServiceRestored(state) ? 'Ring the old ferry bell' : 'Read the old ferry bell', aimedAt(bell, displayHeight))
  if (distance(player, archive) <= reach)
    option('read-stone', 'A scratched stone', 'Trace the worn letters', aimedAt(archive, displayHeight))
  for (const seat of withinReach(state, player)) option('sit-down', seatName(seat.id), 'Sit here', { x: seat.x, z: seat.z, y: seat.top }, seat.id)
  if (atGarden(player)) option('plan-yard', 'Our garden', 'Arrange the garden', aimedAt(yard.invitation, yard.invitation.y))
  return options
}
