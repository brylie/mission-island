import { birdTraces } from '../src/simulation/bird-traces.ts'
import { census } from '../src/wildlife-frame.ts'
import type { TrialRun } from '../src/live-checkpoints.ts'
import { prepareTrial } from './live-checkpoints.ts'
import { neighborhood } from './neighborhood.ts'
import { createMarsh } from '../src/simulation/alder-marsh.ts'
import { createDriftwoodSchool } from '../src/simulation/driftwood-school.ts'
import { createAviation } from './aviation.ts'
import { inSkiff } from '../src/actions.ts'
import { createJuniperHabitat } from '../src/juniper-habitat.ts'
import type { Snapshot } from '../src/protocol.ts'
import { tend, placeOrPlant } from './yard.ts'
import { createVehicleRecovery } from './vehicle-recovery.ts'
import { createCargoPhysics } from '../src/simulation/cargo.ts'
import type { CrewCommand } from './commands.ts'
import { roadSignal, stepSignals } from './road-signals.ts'
import { createLearnerFleet } from './learner-fleet.ts'
import { createCrewRoster, disconnect, standCrewmate, stopped, type CrewBroadcast, type CrewMember, type CrewNotice } from './crew.ts'
import { jump, prepareCrewMotion, walkCrew } from './crew-motion.ts'
import { createEquipment, setAppearance } from './equipment.ts'
import { advanceIsland } from './island-clock.ts'
import { createGameInteractions } from './game-interactions.ts'
import { prepareJuniperSave } from './juniper-save.ts'
import { restoreIsland, saveIsland } from './island-state.ts'
import { updateHeldItems } from './items.ts'
import { createFreight } from './freight.ts'
import { createJournal } from './journal.ts'
import { createOrders } from './orders.ts'
import { burningHotspots } from '../src/wildfire.ts'
import { toggleSeat, updateRiders } from './riders.ts'
import type { IslandSave } from './save.ts'
import { carryingBasket } from '../src/farmstead.ts'
import { farmingQualified } from '../src/farm-orders.ts'
import { rowTogether } from './skiff.ts'
import { crewInputTimeoutMs } from './host-time.ts'
import type { PlaytestMetricsRun } from './playtest-metrics.ts'
import type { PlaytestEvent } from '../src/playtest-events.ts'
import { playtestPlaces } from '../src/playtest-places.ts'
import { walkingHeight } from '../src/terrain.ts'

import { farmVisit } from '../src/simulation/pasture.ts'
import { createPierGulls } from '../src/simulation/pier-gulls.ts'
import { tickSeconds } from '../src/simulation/host-clock.ts'

const juniperUpdateIntervalTicks = 3

export { tickSeconds }
const barrowBlockedCommands = new Set<CrewCommand['type']>(['primary', 'equip', 'jump', 'seat', 'buy-seed', 'take-job', 'take-odd-job', 'mark'])

type GameOptions = {
  dayMinutes?: number
  clock?: () => number
  random?: () => number
  playtest?: TrialRun
  save?: IslandSave
  checkpoint?: () => void
  metrics?: PlaytestMetricsRun
  // Tooling hook for a checkpoint run: adjusts the prepared world before the first tick, such as a sim sweep reseeding island events.
  prepare?: (state: Snapshot) => void
}

// The truck carries its driver's input and records driven distance; the skiff moves with its rowers.
// Crate sound cues carry IDs that stay unique for the life of the host process.
const impactIdRadix = 36
const impactSession = Date.now().toString(impactIdRadix)
let impactCount = 0

function stepVehicles(
  state: Snapshot,
  members: CrewMember[],
  active: (member: CrewMember) => boolean,
  physics: ReturnType<typeof createCargoPhysics>,
  freight: ReturnType<typeof createFreight>,
  fleet: ReturnType<typeof createLearnerFleet>,
  notifyAll: (notice: CrewNotice) => void,
) {
  // A truck seat without a learner vehicle is the flatbed's.
  const driver = members.find((member) => member.player.seat === 'driver' && !member.player.vehicle)
  const before = state.truck
  physics.placeBarrow(state.farmWork.barrow)
  state.truck = physics.step(state.items, before, driver && active(driver) ? driver.input : stopped, tickSeconds, fleet.fleetStep(members, active))
  fleet.afterStep()
  for (const impact of physics.drainImpacts()) notifyAll({ type: 'crate-impact', id: `${impactSession}:${++impactCount}`, ...impact })
  if (driver && active(driver)) freight.recordDrive(driver.player, state.items, Math.hypot(state.truck.x - before.x, state.truck.z - before.z))
  const rowers = members.filter((member) => inSkiff(member.player.seat) && active(member))
  const still = rowTogether(state, rowers.map((member) => member.input), tickSeconds)
  updateRiders(state)
  for (const member of members) {
    const { player, input } = member
    player.rowing = Boolean(inSkiff(player.seat) && active(member) && (input.x || input.z))
  }
  return { before, still }
}

function stepWildlife(state: Snapshot, driftwood: ReturnType<typeof createDriftwoodSchool>, juniper: ReturnType<typeof createJuniperHabitat>, marsh: ReturnType<typeof createMarsh>, forest: ReturnType<typeof neighborhood>, pier: ReturnType<typeof createPierGulls>, tick: number, jump: boolean) {
  state.driftwood = driftwood.step(state.players, state.skiff)
  // Animal motion follows real simulation ticks, even when the crew sleeps through the night.
  if (jump || tick % juniperUpdateIntervalTicks === 0) farmVisit(state)
  if (jump || !state.pier || tick % juniperUpdateIntervalTicks === 0) state.pier = pier(state, tickSeconds * juniperUpdateIntervalTicks, jump)
  if (tick % juniperUpdateIntervalTicks === 0) {
    state.forest = forest(state, tickSeconds * juniperUpdateIntervalTicks)
    const rill = state.greenLife?.rill
    if (rill && rill.lined === undefined && state.forest?.animals.some((a) => a.species === 'crested-tit' && a.activity === 'nested'))
      rill.lined = state.islandTime
    state.frogs = marsh(state, tickSeconds * juniperUpdateIntervalTicks)
    state.juniper = juniper(tick * tickSeconds, state.weather, state.players.filter((p) => p.connected && !p.sleeping), burningHotspots(state.events.fire))
  }
}

// A checkpoint can arrange the ferry stage, the truck and loose crates, so physics follows the arranged world.
function settleTrial<T>(state: Snapshot, physics: ReturnType<typeof createCargoPhysics>, fleet: ReturnType<typeof createLearnerFleet>, trial: T, prepare?: (state: Snapshot) => void) {
  prepare?.(state)
  physics.placeFerry(state)
  physics.placeGarden(state)
  state.truck = physics.parkTruck(state.truck)
  fleet.park()
  for (const item of state.items) physics.restore(item)
  return trial
}

// Moves the crewmate who asked to a named place, standing on its walking surface.
function sendCrewmate(state: Snapshot, crew: ReturnType<typeof createCrewRoster>, token: string | undefined, placeId: string) {
  const player = token === undefined ? undefined : crew.profile(token)
  const place = playtestPlaces.find(({ id }) => id === placeId)
  if (!player?.connected || !place) return { ok: false, text: 'Join the crew first.' }
  if (player.seat || state.aviation.flight?.pilotId === player.id) return { ok: false, text: 'Leave your seat or land first.' }
  if (carryingBasket(state.basket, player.id)) return { ok: false, text: 'Set down the market basket first.' }
  if (state.farmWork.barrow?.handler === player.id) return { ok: false, text: 'Set down the barrow first.' }
  const member = crew.members().find((each) => each.player === player)
  if (!member) return { ok: false, text: 'Join the crew first.' }
  // A held item travels with its holder.
  const spot = player.id && place.partner ? place.partner : place.point
  standCrewmate(member, { x: spot.x, z: spot.z, y: walkingHeight(spot), heading: place.heading ?? player.heading })
  return { ok: true, text: `Sent to ${place.label}.` }
}

// Live playtests can start an island event on demand. Ordinary games refuse.
function runPlaytestEvent(state: Snapshot, { wildfire, odd, crew }: Pick<ReturnType<typeof createGameInteractions>, 'wildfire' | 'odd'> & { crew: ReturnType<typeof createCrewRoster> }, event: PlaytestEvent, token?: string) {
  if (!state.playtest) return { ok: false, text: 'Island events start on demand only in a live playtest.' }
  if (!state.playtest.started) return { ok: false, text: 'Start the checkpoint before starting an event.' }
  if (event.type === 'go-to') return sendCrewmate(state, crew, token, event.place)
  if (event.type === 'odd-job') return odd.force(event.id)
  return event.type === 'wildfire' ? wildfire.start(event) : wildfire.end()
}

// A crewmate who leaves puts down what only they could hold: the hinge pin, the barrow, the winch, a flight and their mark.
function releaseCrewmate(member: CrewMember, held: Pick<ReturnType<typeof createGameInteractions>, 'gate' | 'farm' | 'marks' | 'green' | 'odd'> & { aviation: ReturnType<typeof createAviation> }) {
  held.green.stopWinch(member.player.id)
  held.gate.releasePin(member.player.id)
  held.farm.recover(member.player.id)
  held.aviation.interrupt(member)
  held.marks.drop(member.player.id)
  held.odd.release(member.player.id)
}

// Boarding a learner vehicle before its tour's first stop introduces the tour.
function changeSeat(state: Snapshot, member: CrewMember, fleet: ReturnType<typeof createLearnerFleet>, stopWinch: (driver: number) => void) {
  const wasSeated = Boolean(member.player.seat)
  toggleSeat(state, member)
  if (wasSeated && !member.player.seat) stopWinch(member.player.id)
  if (!wasSeated && member.player.seat) fleet.boarded(member)
}

function observeCrewNotices(state: Snapshot, notifyCrew: CrewBroadcast, metrics?: PlaytestMetricsRun): CrewBroadcast {
  if (!metrics) return notifyCrew
  return (notice, slot) => {
    notifyCrew(notice)
    metrics.notice(state, notice, slot)
  }
}

function receiveInput(member: CrewMember, message: Extract<CrewCommand, { type: 'input' }>, now: number) {
  member.input = message.input
  member.lastInput = now
  if (member.input.x || member.input.z) {
    member.player.sleeping = false
    member.player.sitting = undefined
  }
}

// A sleeping player's interaction wakes them. Otherwise individual keys are live audio only.
function livePianoNote(member: CrewMember, message: Extract<CrewCommand, { type: 'interact' }>) {
  return message.choice?.action === 'piano-key' && !member.player.sleeping
}

function prepareAction(state: Snapshot, member: CrewMember, message: CrewCommand) {
  if (message.type !== 'input' && message.type !== 'interact' && message.type !== 'appearance' && message.type !== 'crew-name')
    member.player.sitting = undefined
  return state.farmWork.barrow?.handler === member.player.id || carryingBasket(state.basket, member.player.id)
}

function actionBlocked(state: Snapshot, member: CrewMember, message: CrewCommand, aviation: ReturnType<typeof createAviation>) {
  const pushing = prepareAction(state, member, message)
  if ((pushing || state.handcart?.grips.includes(member.player.id)) && barrowBlockedCommands.has(message.type)) return true
  if (aviation.hasFlight(member)) {
    if (message.type === 'respawn') aviation.interrupt(member)
    if (message.type !== 'input' && message.type !== 'appearance' && message.type !== 'crew-name') return true
  }
  else if (message.type === 'interact' && !pushing && aviation.interact(member)) return true
  return false
}

function changeLook(state: Snapshot, member: CrewMember, message: Extract<CrewCommand, { type: 'appearance' | 'crew-name' }>) {
  if (message.type === 'crew-name') member.player.name = message.name
  else setAppearance(member.player, message.appearance, state.mission, farmingQualified(state.farmWork.progress.stage))
}

function observeWildlife(state: Snapshot) {
  const connected = state.players.filter((p) => p.connected)
  if (!connected.length || (state.playtest && !state.playtest.started)) return null
  return census(state, connected.filter((p) => !p.sleeping))
}

function initialIsland(original: IslandSave | undefined, clock: () => number, random: () => number, dayMinutes?: number) {
  const save = prepareJuniperSave(original)
  const physics = createCargoPhysics()
  const pier = createPierGulls(), marsh = createMarsh(), juniper = createJuniperHabitat()
  const driftwood = createDriftwoodSchool(clock() >>> 0)
  const { state, growth } = restoreIsland(physics, juniper, driftwood.frame(), save, random, dayMinutes)
  const memory = birdTraces(save?.seedCaches, state.islandTime)
  const forest = neighborhood(memory)
  return { save, physics, state, growth, pier, marsh, forest, memory, juniper, driftwood }
}

export function createGame({ dayMinutes, clock = Date.now, random = Math.random, save: original, checkpoint, playtest, metrics, prepare }: GameOptions = {}) {
  const { save, physics, state, growth, pier, marsh, forest, memory, juniper, driftwood } = initialIsland(original, clock, random, dayMinutes)
  const recover = createVehicleRecovery(state, physics, checkpoint)
  const fleet = createLearnerFleet(state, physics, (notice) => crew.notifyAll(notice), checkpoint)
  const trial = playtest && settleTrial(state, physics, fleet, prepareTrial(state, playtest), prepare)
  let wildlifeTick = 0
  const crew = createCrewRoster(state, save?.crew ?? [], clock, physics, checkpoint, playtest?.seats)
  const freight = createFreight(crew, state, clock, checkpoint)
  const orders = createOrders(state, physics, crew.notifyAll, freight.creditCrate, checkpoint, metrics?.gameplay)
  const journal = createJournal(state, checkpoint, metrics?.gameplay)
  const equipment = createEquipment(state, physics, tickSeconds, random, journal.landed, checkpoint, metrics?.gameplay, fleet.gear)
  const { interactions, gate, residents, farm, wildfire, marks, green, tea, west, odd, loft, mail, music, windfish, lanterns, bells, play } = createGameInteractions({ state, growth }, physics, { notifyCrew: observeCrewNotices(state, crew.notifyAll, metrics), orders, freight, journal, clock, random, checkpoint, metrics: metrics?.gameplay })
  const aviation = createAviation(state, crew.notifyAll, checkpoint, metrics?.gameplay)

  function tick(): Readonly<Snapshot> {
    const now = clock()
    if (trial && !state.playtest?.started && !trial.startWhenReady()) {
      crew.expireCrew(now)
      return state
    }
    const skippedFrom = advanceIsland(state, growth, tickSeconds, checkpoint)
    if (skippedFrom !== undefined) crew.notifyAll({ type: 'rested' })
    crew.expireCrew(now)
    tend(state, checkpoint)
    for (const routine of [gate, residents, farm.day]) routine.tick()
    for (const place of [physics.placeGateLeaf, physics.placeFerry, physics.placeGarden]) place(state)
    const members = crew.members()
    const active = (member: CrewMember) => member.player.connected && member.lastInput >= now - crewInputTimeoutMs
    const { before, still } = stepVehicles(state, members, active, physics, freight, fleet, crew.notifyAll)
    for (const item of state.items) item.spraying = false
    for (const member of members) {
      const { player } = member
      stepSignals(member, now, tickSeconds)
      const connected = active(member)
      if (aviation.tick(member, connected)) continue
      prepareCrewMotion(member, connected, now)
      equipment.updateFishing(member, connected && equipment.isReadyToCast(member) && (!inSkiff(player.seat) || still))
      if (player.seat) {
        member.verticalSpeed = 0
        member.reachUntil = 0
        continue
      }
      walkCrew(state, member, before, connected, now, tickSeconds, { completeFire: orders.completeFire, wildfire: (player, seconds) => wildfire.spray(player, seconds) || odd.spray(player, seconds) }, journal.explore)
      farm.tick(player)
    }
    for (const story of [green, tea, west, loft, mail, music, windfish, lanterns]) story.tick(tickSeconds)
    odd.tick(tickSeconds, skippedFrom !== undefined)
    bells.tick()
    play.tick(tickSeconds, members, now)
    wildfire.tick(tickSeconds)
    updateHeldItems(state)
    stepWildlife(state, driftwood, juniper, marsh, forest, pier, ++wildlifeTick, skippedFrom !== undefined)
    metrics?.sample(state, skippedFrom, { members, now })
    return state
  }

  function handleAction(member: CrewMember, message: Exclude<CrewCommand, { type: 'mark' | 'clear-mark' | 'recover-vehicle' | 'road-signal' | 'take-job' | 'take-odd-job' | 'set-aside' }>) {
    switch (message.type) {
      case 'input':
        receiveInput(member, message, clock())
        break
      case 'primary':
        equipment.handlePrimary(member, message, clock())
        break
      case 'equip':
        equipment.equip(member, message.item)
        break
      case 'sailbloom': case 'arrange':
        if (placeOrPlant(state, member, message)) checkpoint?.()
        break
      case 'appearance':
      case 'crew-name':
        changeLook(state, member, message)
        checkpoint?.()
        break
      case 'buy-seed':
        orders.buySeed(member.player)
        break
      case 'buy-angler':
        member.notify?.({ type: 'angler-purchase', result: orders.buyClothing(member.player, 'angler') })
        break
      case 'buy-clothing': {
        const result = orders.buyClothing(member.player, message.item)
        member.notify?.({ type: 'clothing-purchase', item: message.item, result })
        break
      }
      case 'interact': {
        const liveNote = livePianoNote(member, message)
        interactions.interact(member, message.choice)
        // Save order progress, completion, and crew payouts together.
        return liveNote ? undefined : checkpoint?.()
      }
      case 'seat':
        if (!member.player.sleeping) changeSeat(state, member, fleet, green.stopWinch)
        break
      case 'jump':
        jump(member)
        break
      case 'respawn':
        interactions.respawn(member)
        farm.recover(member.player.id)
        break
    }
  }

  function dispatch(member: CrewMember, message: CrewCommand) {
    if (message.type === 'road-signal') return roadSignal(member, message.signal, clock())
    if (message.type === 'recover-vehicle') return recover(member, message.vehicle)
    if (actionBlocked(state, member, message, aviation)) return
    if (message.type === 'mark' || message.type === 'clear-mark') marks.command(member, message)
    else if (message.type === 'take-job') orders.startJob(member, message.id)
    else if (message.type === 'take-odd-job' || message.type === 'set-aside') odd.command(member, message)
    else handleAction(member, message)
  }

  function join(token: string, notify: (message: CrewNotice) => void) {
    const member = crew.join(token, notify)
    if (typeof member === 'string') return { type: member } as const
    if (trial && !state.playtest?.started) trial.place(member.player)
    else metrics?.sample(state)
    return {
      type: 'joined' as const,
      id: member.player.id,
      dispatch(message: CrewCommand) {
        if (member.notify === notify && (!trial || state.playtest?.started)) dispatch(member, message)
      },
      disconnect() {
        if (member.notify !== notify) return
        disconnect(member, clock())
        west.release()
        releaseCrewmate(member, { gate, farm, aviation, marks, green, odd })
        if (!trial || state.playtest?.started) metrics?.sample(state)
      },
    }
  }

  return {
    tick,
    join,
    freight,
    playtestEvent: (event: PlaytestEvent, token?: string) => runPlaytestEvent(state, { wildfire, odd, crew }, event, token),
    snapshotForSave: () => ({ ...saveIsland(state, growth, aviation.groundSavedPilot(crew.savedProfiles())), ...memory.save() }),
    observeWildlife: () => observeWildlife(state),
    get crewCoins() { return state.crewCoins },
  }
}
