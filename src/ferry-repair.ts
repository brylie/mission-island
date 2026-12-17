import { crateCredit } from './ore-contracts.ts'
import { starterFinished } from './storylines/starter.ts'
import { bellGuide, signalPads, song, validTune, type HomeTune } from './bay-bells.ts'
import { charterCount, charterText } from './ferry-charter.ts'
import { carriedMaterial, type RepairMaterial } from './materials-work.ts'
import { plank } from './gate-repair.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './interactions/definition.ts'
import { deliveryDrop, secondIslandGoal } from './jobs.ts'
import type { Item, Player, Snapshot } from './protocol.ts'
import { walkingHeight } from './terrain.ts'
import { crewHomes, distance, ferryTerminal, spawns } from './world.ts'
import type { Point } from './world.ts'
import { ferryBarrier, rampDeck, tallyBoard, tallyControlOffsetX, timberPickups, timberSlipHeight, timberStack, yardDrop } from './worlds/starter/ferry-terminal.ts'

// The ferry terminal is the crew's first community project. Each stage asks for coins from the crew bank and
// parts fitted locally or hauled from Seabrook. The amounts are trial values for the balance playtest (#52), not settled prices.
const coinsPerStage = 12
export const cratesPerStage = 2
export const ferryStages = [
  { id: 'brace', title: 'Brace the landing', acceptsStone: true, coins: coinsPerStage, crates: cratesPerStage },
  { id: 'deck', title: 'Lay the new deck', acceptsStone: false, coins: coinsPerStage, crates: cratesPerStage },
  { id: 'open', title: 'Open the ramp', acceptsStone: true, coins: coinsPerStage, crates: cratesPerStage },
] as const
const donationStep = 5
const tallyRadius = 2.6
const timberStackRadius = 8

// One ledger per started stage. Each array is indexed by crew slot, so the tally can name who gave what.
// The old crate columns count filled spaces. Local parts describe which of
// those spaces were fitted at the yard without dispatching freight.
export interface FittedPart { slot: number, material: RepairMaterial }
export interface FerryLedger { coins: number[], crates: number[], post?: number, fitted?: FittedPart[] }
export interface FerryRepair { tune?: HomeTune, stage: number, ledger: FerryLedger[], haul: number, restoredAt?: number }

export const ferryActions = {
  'ferry-order': 'explicit',
  'ferry-fit': 'explicit',
  'ferry-call': 'explicit',
  'ferry-donate': 'explicit',
  'ferry-tally': 'default',
} as const satisfies InteractionPolicies
export type FerryAction = keyof typeof ferryActions

export function emptyLedger(): FerryLedger {
  return { coins: spawns.map(() => 0), crates: spawns.map(() => 0) }
}

export function initialFerryRepair(): { ferryRepair: FerryRepair } {
  return { ferryRepair: { stage: 0, ledger: [emptyLedger()], haul: 0 } }
}

type CharterState = Pick<Snapshot, 'jobs' | 'mission'> & Partial<Pick<Snapshot, 'residents' | 'greenLife' | 'aviation'>>
type ProjectState = CharterState & Pick<Snapshot, 'ferryRepair'>
const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)

export function ferryServiceRestored({ ferryRepair }: Pick<Snapshot, 'ferryRepair'>) {
  return ferryRepair.stage >= ferryStages.length
}

// Until service is restored the striped barrier closes the lane. Afterwards the barrier arm is raised and the new
// deck carries the crew and the flatbed out to the berth.
const { x: laneX, z: barrierZ, width: laneWidth } = ferryTerminal
const half = 0.5
const halfLaneWidth = laneWidth * half
const deckThickness = 0.3
export const barrierSolids = [plank({ x: laneX - halfLaneWidth, z: barrierZ }, { x: laneX + halfLaneWidth, z: barrierZ }, ferryBarrier.thickness, ferryBarrier.height)]
const deckStep = (rampDeck.near - rampDeck.far) / rampDeck.segments
export const deckSolids = Array.from({ length: rampDeck.segments }, (_, i) => {
  const from = { x: laneX, z: rampDeck.near - i * deckStep }
  const top = rampDeck.nearTop + (rampDeck.farTop - rampDeck.nearTop) * (i + half) / rampDeck.segments
  return { ...plank(from, { x: laneX, z: from.z - deckStep }, laneWidth, 0), floor: top - deckThickness, top }
})

export function ferrySolids(state: Pick<Snapshot, 'ferryRepair'>) {
  return ferryServiceRestored(state) ? deckSolids : barrierSolids
}

// The restored deck's surface, for anything that reads height directly rather than through the solids.
export function deckTop({ x, z }: Point) {
  if (Math.abs(x - laneX) > halfLaneWidth || z > rampDeck.near || z < rampDeck.far) return -Infinity
  const segment = Math.min(rampDeck.segments - 1, Math.floor((rampDeck.near - z) / deckStep))
  return deckSolids[segment].top
}

// Each order or signature contributes to the same four-place charter.
export function ferryProjectOpen(state: CharterState) {
  return starterFinished(state) && charterCount(state) >= secondIslandGoal
}

export function stageNeeds({ ferryRepair }: Pick<Snapshot, 'ferryRepair'>) {
  const stage = ferryStages[ferryRepair.stage]
  const ledger = ferryRepair.ledger[ferryRepair.stage]
  if (!stage || !ledger) return undefined
  const coinsGiven = sum(ledger.coins), cratesGiven = sum(ledger.crates)
  return { ...stage, number: ferryRepair.stage + 1, coinsGiven, cratesGiven, coinsLeft: stage.coins - coinsGiven, cratesLeft: stage.crates - cratesGiven }
}

export function donationAmount(state: ProjectState & Pick<Snapshot, 'crewCoins'>) {
  const needs = ferryProjectOpen(state) ? stageNeeds(state) : undefined
  return needs ? Math.max(0, Math.min(donationStep, needs.coinsLeft, state.crewCoins)) : 0
}

export const timberDriverXp = crateCredit

// Timber rides in the depot crates, so an order waits until no delivery uses them and none is in anyone's hands.
export function canOrderTimber(state: ProjectState & Pick<Snapshot, 'items'>) {
  const needs = ferryProjectOpen(state) ? stageNeeds(state) : undefined
  return Boolean(needs && needs.cratesLeft > 0) && state.ferryRepair.haul === 0 && deliveryDrop(state) === undefined
    && state.items.every((item) => item.kind !== 'crate' || (item.delivered && item.holder === null))
}

function timberCrates(state: Pick<Snapshot, 'ferryRepair' | 'items'>) {
  return state.ferryRepair.haul > 0 ? state.items.filter((item) => item.kind === 'crate' && !item.delivered) : []
}

// A timber crate set down at the yard stack counts toward the current stage.
export function ferryDrop(state: Pick<Snapshot, 'ferryRepair'>, player: Point, item: Pick<Item, 'kind' | 'delivered'>) {
  return item.kind === 'crate' && !item.delivered && state.ferryRepair.haul > 0 && distance(player, yardDrop) < yardDrop.radius
}

function standing(player: Player) {
  return player.grounded && !player.seat && !player.onBed && !player.swimming && !player.sleeping && !player.truckSurface
}

export function crewName(state: Pick<Snapshot, 'players'>, slot: number) {
  return state.players.find((player) => player.id === slot)?.name.trim() || crewHomes[slot]?.name || `Crewmate ${slot + 1}`
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

function boardPoint(dx: number, height: number) {
  const point = { x: tallyBoard.x + dx, z: tallyBoard.z }
  return { x: point.x, y: walkingHeight(point) + height, z: point.z }
}

const palletReach = 2.45
const palletHeight = 0.63
const palletRadius = 0.77
const partIndex = 2

// A spare piece at the pallet replaces a consignment before it is ordered.
// For a footing or ramp weight use stone first, saving wood for the deck.
export function fitting(state: ProjectState & Pick<Snapshot, 'items'>, player: Player) {
  if (state.ferryRepair.haul || !standing(player) || distance(player, yardDrop) > palletReach
    || state.items.some((item) => item.holder === player.id) || !ferryProjectOpen(state)) return
  const needs = stageNeeds(state)
  if (!needs || !needs.cratesLeft) return
  const stone = needs.acceptsStone && carriedMaterial(player, 'stone') > 0
  if (!stone && !carriedMaterial(player, 'timber')) return
  const use = stone
    ? (needs.id === 'brace' ? 'a stone footing' : 'a stone counterweight')
    : needs.id === 'deck' ? 'a timber plank' : 'a timber brace'
  const index = state.ferryRepair.stage * cratesPerStage + needs.cratesGiven
  return {
    subject: index * partIndex + Number(stone),
    label: 'Fit ' + use + ' · from your pocket',
    material: stone ? 'stone' as const : 'timber' as const,
  }
}

// The tally board has three things to aim at: the board itself, the coin box and the order slip.
const controlAimRadius = 0.35
const coinBoxAimHeight = 1.05
const boardAimHeight = 1.55
const boardAimRadius = 0.7

export function ferryInteractions(state: ProjectState & Pick<Snapshot, 'crewCoins' | 'items'>, player: Player): InteractionOption<FerryAction>[] {
  if (ferryServiceRestored(state) && standing(player) && !state.items.some((i) => i.holder === player.id)) {
    const pads = signalPads(state.ferryRepair.tune, player)
    if (pads.length) return pads
  }
  const fit = fitting(state, player)
  if (fit) return [{ action: 'ferry-fit', key: 'E', name: 'Ferry yard pallet', subject: fit.subject, label: fit.label, at: aimedAt(yardDrop, palletHeight), radius: palletRadius }]
  if (!standing(player) || distance(player, tallyBoard) >= tallyRadius) return []
  const options: InteractionOption<FerryAction>[] = []
  const needs = stageNeeds(state)
  if (needs && canOrderTimber(state)) {
    const subject = state.ferryRepair.stage * cratesPerStage + needs.cratesLeft
    options.push({ action: 'ferry-order', subject, key: 'E', label: `Order ${plural(needs.cratesLeft, 'timber crate')} from Seabrook`, name: 'Timber order slip', at: boardPoint(tallyControlOffsetX, timberSlipHeight), radius: controlAimRadius })
  }
  const coins = donationAmount(state)
  if (needs && coins > 0) {
    // Bind the receipt to the exact line on the board, including how
    // much was already in the till. Replaying a press cannot buy the next line.
    const subject = (state.ferryRepair.stage * coinsPerStage + needs.coinsGiven) * donationStep + coins
    options.push({ action: 'ferry-donate', subject, key: 'E', label: `Donate ${plural(coins, 'coin')} from the crew bank (${needs.coinsGiven}/${needs.coins})`, name: 'Repair coin box', at: boardPoint(-tallyControlOffsetX, coinBoxAimHeight), radius: controlAimRadius })
  }
  // A normal press facing the board reads it. Only a deliberate aim at
  // a side control or a choice inside the tally can commit the crew.
  options.unshift({ action: 'ferry-tally', key: 'E', label: 'Read the ferry tally board', name: 'Ferry tally board', at: boardPoint(0, boardAimHeight), radius: boardAimRadius })
  return options
}

function contributors(state: Pick<Snapshot, 'players'>, ledger: FerryLedger) {
  const given: string[] = []
  for (const [slot, coins] of ledger.coins.entries()) {
    const name = crewName(state, slot)
    const parts = ledger.fitted?.filter((part) => part.slot === slot) ?? []
    const crates = ledger.crates[slot] - parts.length
    const gifts = [coins && plural(coins, 'coin'), crates && plural(crates, 'timber crate')].filter(Boolean)
    if (gifts.length) given.push(name + ': ' + gifts.join(', '))
    if (parts.length) given.push(name + ' fitted ' + parts.map(({ material }) => material).join(' and '))
  }
  if (ledger.post) given.push(`Includes ${ledger.post} from the village post`)
  return given.length ? given.join(' · ') : 'Nothing given yet'
}

export function ferryNextStep(state: ProjectState & Pick<Snapshot, 'items' | 'crewCoins'>) {
  if (!ferryProjectOpen(state)) {
    return starterFinished(state)
      ? `Finish ${plural(secondIslandGoal - charterCount(state), 'more harbor order')} or help a new neighbour for each missing signature`
      : 'Finish the starter shift. Your neighbours’ signatures will be waiting.'
  }
  const needs = stageNeeds(state)
  if (!needs) return bellGuide(state.ferryRepair.tune)
  const { haul } = state.ferryRepair
  if (haul > 0) {
    const timber = timberCrates(state)
    if (timber.some((item) => item.onBed)) return `Drive the timber to the ferry yard and stack ${plural(haul, 'crate')} by the tally board`
    return timber.some((item) => distance(item, timberStack) < timberStackRadius)
      ? `Collect ${plural(haul, 'timber crate')} from the ${timberStack.name} and haul them to the ferry yard`
      : `Stack ${plural(haul, 'timber crate')} on the ferry yard pallet by the tally board`
  }
  if (needs.cratesLeft > 0 && canOrderTimber(state)) return 'Order timber at the ferry tally board or fit local parts on the yard pallet'
  if (needs.cratesLeft > 0) return 'Finish the current delivery, then order timber at the ferry tally board'
  return state.crewCoins > 0
    ? `Donate ${plural(needs.coinsLeft, 'more coin')} at the ferry tally board`
    : `Earn ${plural(needs.coinsLeft, 'coin')} for the repair, then donate at the ferry tally board`
}

export function ferryProgress(state: Pick<Snapshot, 'ferryRepair'>) {
  const needs = stageNeeds(state)
  return needs
    ? `Stage ${needs.number}/${ferryStages.length} · ${needs.coinsGiven}/${needs.coins} coins · ${needs.cratesGiven}/${needs.crates} parts`
    : 'Ferry service restored'
}

// What the tally board shows: the stage in hand, who gave what, and each finished stage with its contributors.
export function tallyLines(state: ProjectState & Pick<Snapshot, 'players' | 'items' | 'crewCoins'>) {
  if (!ferryProjectOpen(state)) {
    return { title: 'Ferry terminal · Closed for repairs', lines: [
      charterText(state),
      'Finish the opening shift and fill the charter together. Try helping a new neighbour, flying the ridge or carrying the village post.',
      ferryNextStep(state),
    ] }
  }
  const { ferryRepair } = state
  const needs = stageNeeds(state)
  const done = ferryRepair.ledger.slice(0, ferryRepair.stage).map((ledger, i) => `Done · ${ferryStages[i].title} · ${contributors(state, ledger)}`)
  if (!needs) {
    const tune = state.ferryRepair.tune
    if (tune?.first) done.push('First welcome for Kestrel · ' + song(tune.first))
    if (tune?.refrain) done.push('On the ship today · ' + song(tune.refrain))
    return { title: 'Ferry terminal · Service restored', lines: [...done, charterText(state), ferryNextStep(state)] }
  }
  const ledger = ferryRepair.ledger[ferryRepair.stage]
  return { title: `Ferry repair · Stage ${needs.number} of ${ferryStages.length}: ${needs.title}`, lines: [
    `Coins ${needs.coinsGiven}/${needs.coins} · Parts ${needs.cratesGiven}/${needs.crates}${ferryRepair.haul ? ` · ${ferryRepair.haul} on the way` : ''}`,
    contributors(state, ledger),
    charterText(state),
    ...needs.cratesLeft > 0 && !ferryRepair.haul ? ['Bring timber to the yard pallet before placing an order. Stone fits the footings and ramp weights too.'] : [],
    'The brass pocket on the clock hall starts a village post round. Reply letters pay towards this stage.',
    `Next: ${ferryNextStep(state)}`,
    ...done,
  ] }
}

function isCount(value: unknown, max = Infinity): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max
}

function validPart(value: unknown) {
  if (typeof value !== 'object' || value === null) return false
  const { slot, material } = value as Record<string, unknown>
  return isCount(slot, spawns.length - 1) && (material === 'stone' || material === 'timber')
}

function isLedger(value: unknown): value is FerryLedger {
  if (typeof value !== 'object' || value === null) return false
  const { coins, crates, post, fitted } = value as Record<string, unknown>
  if (post !== undefined && !isCount(post, coinsPerStage)) return false
  if (fitted !== undefined && (!Array.isArray(fitted) || fitted.length > cratesPerStage
    || !fitted.every(validPart))) return false
  return [coins, crates].every((list) => Array.isArray(list) && list.length === spawns.length && list.every((entry) => isCount(entry)))
}

// Saved progress must add up: finished stages exactly met their needs, and the stage in hand has not overshot.
export function isFerryRepair(value: unknown, islandTime: number): value is FerryRepair {
  if (typeof value !== 'object' || value === null) return false
  const { stage, ledger, haul, restoredAt, tune } = value as Record<string, unknown>
  if (!validTune(tune, restoredAt, islandTime)) return false
  if (!isCount(stage, ferryStages.length) || !isCount(haul, timberPickups.length) || !Array.isArray(ledger) || !ledger.every(isLedger)) return false
  const restored = stage === ferryStages.length
  if (ledger.length !== (restored ? stage : stage + 1)) return false
  const met = ledger.every((entry, i) => {
    const coins = sum(entry.coins), crates = sum(entry.crates), needs = ferryStages[i]
    if ((entry.post ?? 0) > coins) return false
    const fitted = entry.fitted ?? []
    if (!needs.acceptsStone && fitted.some((part) => part.material === 'stone')) return false
    if (entry.crates.some((n, slot) => n < fitted.filter((part) => part.slot === slot).length)) return false
    const finished = coins === needs.coins && crates === needs.crates
    return i < stage ? finished : !finished && coins <= needs.coins && crates + haul <= needs.crates
  })
  const timed = restored ? typeof restoredAt === 'number' && restoredAt >= 0 && restoredAt <= islandTime : restoredAt === undefined
  return met && timed && (!restored || haul === 0)
}
