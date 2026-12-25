import { pianoSubject } from './piano.ts'
import { pianoKeys } from './assets/audio/ferry-tune.ts'
import { headwaters } from './assets/geometry/headwaters.ts'
import { brushChoice } from './simulation/brush-shelter.ts'
import { yard, patio } from './assets/geometry/yard.ts'
import { seatName, withinReach } from './sitting.ts'
import { atGarden, type Garden, type Patio } from './yard.ts'
import { workshopOffers } from './workshop.ts'
import { mossBank } from './assets/geometry/moss-bank.ts'
import { bareRill, type Rill } from './moss-rill.ts'
import { meadow } from './assets/geometry/pasture.ts'
import type { Postbook } from './island-post.ts'
import { atPatio, onPatioMark, patios, rooms } from './garden-sites.ts'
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
  'buy-patio': 'explicit',
  'touch-up': 'explicit',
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
  patio?: Patio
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

function gardenOptions(player: Player, life: GreenLife, options: InteractionOption<GreenAction>[]) {
  const home = player.id
  if (atGarden(player)) {
    const at = aimedAt(yard.invitation, yard.invitation.y)
    options.push({ action: 'plan-yard', name: 'Shared lawn', label: 'Arrange the shared lawn', key: 'E', at, radius: aimRadius })
  }
  if (!atPatio(player, home)) return
  const name = crewHomes[home].name
  const at = aimedAt(patios[home].front, patio.marker.height)
  const gift = life.rooms[home].patio?.pieces.some((piece) => piece.at) ? '' : ' · Try the free flower tub'
  options.push({ action: 'plan-yard', name, label: 'Arrange ' + name + ' patio' + gift, key: 'E', subject: home, at, radius: aimRadius })
  if (!life.rooms[home].patio?.painted) options.push({ action: 'touch-up', subject: home, name, label: 'Touch up the paint', key: '' })
}

function workshopOptions(state: Snapshot, player: Player, life: GreenLife, options: InteractionOption<GreenAction>[]) {
  const { stall } = gathering
  if (!life.rooms[player.id] || distance(player, stall) > reach) return
  const at = aimedAt(stall, displayHeight)
  options.push({ action: 'green-shop', name: 'Ferry Green workshop', label: 'Step inside Kit’s showroom', key: 'E', at, radius: aimRadius })
  for (const { action, name, id, subject, allowed } of workshopOffers(life, player.id, state.islandTime, state.crewCoins)) {
    if (allowed) options.push({ action, subject, name: id, label: name, key: '' })
  }
}

export function greenInteractions(state: Snapshot, player: Player): InteractionOption<GreenAction>[] {
  if (player.sitting !== undefined) return [{ action: 'stand-up', name: seatName(player.sitting), label: 'Stand up', key: 'E' }]
  if (!handsFree(state, player)) return []
  const { bell, bench, blowdown, archive } = gathering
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
  workshopOptions(state, player, life, options)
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
  // Leave both targets available for aiming. On your own emblem a bare
  // press opens storage even when an inward-facing chair is within reach.
  const onMark = onPatioMark(player, player.id)
  if (onMark) gardenOptions(player, life, options)
  for (const seat of withinReach(state, player)) option('sit-down', seatName(seat.id), 'Sit here', { x: seat.x, z: seat.z, y: seat.top }, seat.id)
  if (!onMark) gardenOptions(player, life, options)
  return options
}
