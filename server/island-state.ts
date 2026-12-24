import { setPace } from './island-clock.ts'
import { firstGreen } from '../src/green-life.ts'
import type { DriftwoodFrame } from '../src/simulation/driftwood-school.ts'
import { restoreFarmWork } from '../src/farm-orders.ts'
import { restoreFarmstead } from './farmstead-save.ts'
import { openingGarden } from '../src/farmstead.ts'
import { farmPlots } from '../src/farm.ts'
import { initialMaterialsWork } from '../src/materials-work.ts'
import type { createJuniperHabitat } from '../src/juniper-habitat.ts'
import type { AviationProgress } from '../src/aviation.ts'
import type { Snapshot } from '../src/protocol.ts'
import { crateHalfSize, type createCargoPhysics } from '../src/simulation/cargo.ts'
import { weatherAt } from '../src/weather.ts'
import { truckBed, truckStart } from '../src/world.ts'
import { learnerVehicleIds, learnerVehicles, savedPracticeTour, type LearnerVehicleId } from '../src/learner-vehicles.ts'
import { truckSurface } from '../src/truck-pose.ts'
import { initialGateRepair } from '../src/gate-repair.ts'
import { initialFerryRepair } from '../src/ferry-repair.ts'
import { initialResidents } from '../src/residents/trust.ts'
import { starterResidents } from '../src/worlds/starter/residents.ts'
import { makeItems, restingHeight, settleTool, updateStowedItems } from './items.ts'
import { originalCoastRadius, walkingHeight } from '../src/terrain.ts'
import { authoredShare } from '../src/worlds/starter/generation/protection.ts'
import { highwoodAuthoredLimit } from '../src/worlds/starter/layout/highwood-planting.ts'
import { cornerDepth, stackedOn } from './crate-seat.ts'
import { initialEvents } from './wildfire.ts'
import { restoreJournal } from './journal.ts'
import type { IslandSave } from './save.ts'
import { currentSaveVersion } from './save-version.ts'
import { restoreOddJobs } from './odd-jobs-save.ts'
import { restoreSkiff } from './skiff.ts'

function restoreAviation(saved: AviationProgress | undefined): Snapshot['aviation'] {
  return { qualified: saved?.qualified ?? false, surveyed: saved?.surveyed ?? false, aerial: [...saved?.aerial ?? []], flight: null, marked: false }
}

const savedFerry = (save?: IslandSave) => save?.world ?? initialFerryRepair()

function learnerRecord<T>(value: (id: LearnerVehicleId) => T) {
  return Object.fromEntries(learnerVehicleIds.map((id) => [id, value(id)])) as Record<LearnerVehicleId, T>
}

const restoreWorld = ({ world }: IslandSave) => ({ ...structuredClone(world), farmstead: restoreFarmstead(world.farmstead) })

export function restoreIsland(
  physics: Pick<ReturnType<typeof createCargoPhysics>, 'parkTruck' | 'parkLearner' | 'restore' | 'relocate' | 'placeFerry'>,
  juniper: ReturnType<typeof createJuniperHabitat>,
  driftwood: DriftwoodFrame,
  save?: IslandSave,
  random?: () => number,
  dayMinutes?: number,
) {
  const islandTime = save?.islandTime ?? 0
  // Place the barrier or the restored deck before parking, so a truck saved on the ramp parks on it.
  physics.placeFerry(savedFerry(save))
  const state: Snapshot = {
    crewCoins: save?.crewCoins ?? 0,
    lastStarterPay: save?.lastStarterPay,
    type: 'state',
    players: [],
    items: makeItems(),
    mission: 'delivery',
    fire: 1,
    ...openingGarden(Boolean(save)),
    ...initialGateRepair(),
    ...initialFerryRepair(),
    ...(save && restoreWorld(save)),
    events: structuredClone(save?.world.events ?? initialEvents(random)),
    skiff: restoreSkiff(save?.world.skiff),
    truck: physics.parkTruck(save?.world.truck ?? truckStart),
    vehicles: learnerRecord((id) => physics.parkLearner(id, save?.world.vehicles?.[id] ?? learnerVehicles[id].park)),
    practice: learnerRecord((id) => savedPracticeTour(id, save?.world.practice?.[id], save?.world.practiceTours?.[id]).index),
    practiceTours: learnerRecord((id) => structuredClone(savedPracticeTour(id, save?.world.practice?.[id], save?.world.practiceTours?.[id]).record)),
    weather: weatherAt(islandTime),
    islandTime,
    driftwood,
    juniper: juniper(0, weatherAt(islandTime), []),
    jobs: structuredClone(save?.world.jobs ?? { active: null, completed: 0 }),
    oddJobs: restoreOddJobs(save, random),
    // A resident added since the save starts as a stranger.
    residents: { ...initialResidents(starterResidents), ...structuredClone(save?.world.residents) },
    aviation: restoreAviation(save?.world.aviation),
    greenLife: structuredClone(save?.world.greenLife ?? firstGreen()),
    journal: restoreJournal(save),
    farmWork: restoreFarmWork(save?.world.produce),
    materialsWork: structuredClone(save?.world.materialsWork ?? initialMaterialsWork()),
    // Marks belong to connected crewmates, so a restarted host starts with none.
    marks: [],
  }
  updateStowedItems(state)
  // A carried hinge pin goes back to the mending bench when the host stops.
  state.gateRepair.pinHolder = null
  const growth = save?.growth.slice() ?? farmPlots.map(() => 0)
  restoreItems(state, physics, Boolean(save))
  setPace(state, save?.dayMinutes, dayMinutes)
  return { state, growth }
}

// How far above its resting height a restored Highwood item may sit before it settles.
const settleToleranceM = 0.25

// How deep a corner of a restored crate may sit before the crate is lifted. A crate the physics has
// settled on a slope can have a corner up to about 0.05 m in the ground.
const cornerToleranceM = 0.1

// How far the truck's bed must have risen through its load before the load is lifted.
const bedRiseToleranceM = 0.1

// How far a crate must rise to clear ground that has risen since the save, so the physics never
// starts any of it underground.
function liftOf(crate: Snapshot['items'][number]) {
  const ground = walkingHeight(crate)
  const lift = crate.y - crateHalfSize < ground ? ground + crateHalfSize - crate.y : 0
  // A tilted crate's corners reach lower than its centre shows.
  const depth = cornerDepth({ ...crate, y: crate.y + lift })
  return depth > cornerToleranceM ? lift + depth : lift
}

// Lifts loose crates on to the ground. Every crate stacked on a lifted one rises at least as far,
// so a buried stack keeps its shape.
function liftCrates(state: Snapshot) {
  const loose = state.items.filter((item) => item.kind === 'crate' && item.holder === null && !item.delivered && !item.onBed)
  const rises = new Map(loose.map((item) => [item, 0]))
  for (const crate of loose) {
    const lift = liftOf(crate)
    if (lift > 0) for (const item of stackedOn([crate], loose)) rises.set(item, Math.max(lift, rises.get(item) ?? 0))
  }
  for (const [item, rise] of rises) item.y += rise
}

// The truck is parked again on ground that has risen since the save, so its load rises with it. Only
// the crates touching the bed are marked as on it; crates stacked on those rise by the same amount.
function liftBedLoad(state: Snapshot) {
  const loose = state.items.filter((item) => item.kind === 'crate' && item.holder === null && !item.delivered)
  const load = loose.filter((item) => item.onBed)
  const rise = crateHalfSize - Math.min(...load.map((item) => item.y - truckSurface(state.truck, item, truckBed.top).y))
  if (rise <= bedRiseToleranceM) return
  for (const item of stackedOn(load, loose)) item.y += rise
}

function restoreItems(state: Snapshot, physics: Pick<ReturnType<typeof createCargoPhysics>, 'restore' | 'relocate'>, saved: boolean) {
  if (saved) {
    liftBedLoad(state)
    liftCrates(state)
  }
  for (const item of state.items) {
    item.spraying = false
    if (saved) physics.restore(item)
    else physics.relocate(item, item)
    if (!saved || item.kind === 'crate' || item.holder !== null || item.stowed || item.onBed) continue
    // Ground that has risen since the save (Highwood) lifts loose gear back onto it. Highwood's
    // ground can also have dropped, under a road cut or the reshaped Cairn, so gear left there
    // settles back down; elsewhere gear may rest on a dock or a crate above the ground.
    settleTool(state, item)
    const floor = restingHeight(item)
    const sunk = authoredShare(item, originalCoastRadius(item)) < highwoodAuthoredLimit && item.y > floor + settleToleranceM
    if (item.y < floor || sunk) item.y = floor
  }
}

export function saveIsland(state: Snapshot, growth: number[], crew: IslandSave['crew']): IslandSave {
  const { truck, skiff, items, mission, fire, farm, jobs, lookoutFireClearedAt, gate, gateRepair, residents, lastFavorPay, journal, materialsWork, ferryRepair, events } = state
  const { x, z, heading } = truck
  const vehicles = learnerRecord((id) => {
    const { x, z, heading } = state.vehicles[id]
    return { x, z, heading }
  })
  const { qualified, surveyed, aerial } = state.aviation
  return {
    version: currentSaveVersion,
    green: true,
    loft: true,
    mill: true,
    playgrounds: true,
    passage: true,
    outfitter: true,
    shoreWalk: true,
    printStand: true,
    headwaters: true,
    windRail: true,
    walkSites: true,
    westFold: true,
    packetOffice: true,
    countingDesk: true,
    lockers: true,
    counter: true,
    croft: true,
    farmCourt: true,
    crewCoins: state.crewCoins,
    islandTime: state.islandTime,
    dayMinutes: state.dayMinutes,
    growth: growth.slice(),
    ...(state.lastStarterPay && { lastStarterPay: state.lastStarterPay }),
    world: structuredClone({ farmstead: state.farmstead, greenLife: state.greenLife, oddJobs: state.oddJobs, truck: { x, z, heading }, vehicles, practice: state.practice, practiceTours: state.practiceTours, skiff, items, mission, fire, events, farm, jobs, aviation: { qualified, surveyed, aerial }, gate, gateRepair, residents, journal, materialsWork, ferryRepair, produce: state.farmWork.progress, ...(lookoutFireClearedAt !== undefined && { lookoutFireClearedAt }), ...(lastFavorPay && { lastFavorPay }) }),
    crew,
  }
}
