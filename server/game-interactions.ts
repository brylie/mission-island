import { createOddJobs } from './odd-jobs.ts'
import { createWestWalk } from './west-walk.ts'
import { walkHandlers } from './walks.ts'
import { lanternStage } from '../src/sky-fold.ts'
import { createGoldfinch } from './goldfinch.ts'
import { createWindfish } from './windfish.ts'
import { createMailboat } from './penny-post.ts'
import { createRecreation } from './recreation.ts'
import { createLoft } from './boat-loft.ts'
import { createPost } from './island-post.ts'
import { createGreenLife } from './green-life.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import type { createCargoPhysics } from '../src/simulation/cargo.ts'
import { mergeDisjoint } from '../src/interactions/definition.ts'
import { starterResidents } from '../src/worlds/starter/residents.ts'
import { repairSupplyFavor, wren } from '../src/worlds/starter/residents/wren.ts'
import { cargoInteractions } from './cargo-interactions.ts'
import type { CrewBroadcast } from './crew.ts'
import { practiceTourHandlers } from './driving-practice.ts'
import { createFarmOrders } from './farm-orders.ts'
import { createFerryRepair } from './ferry-repair.ts'
import { fireWatchInteractions } from './fire-watch-interactions.ts'
import type { createFreight } from './freight.ts'
import { createGateRepair } from './gate-repair.ts'
import { createGateSwell } from './gate-swell.ts'
import { homeInteractions } from './home-interactions.ts'
import { schoolRoomHandlers } from './school-room.ts'
import { createTeaRoom } from './tea-room.ts'
import { createInteractions } from './interactions.ts'
import type { GameplayPlaytestMetrics } from './gameplay-playtest-metrics.ts'
import type { createJournal } from './journal.ts'
import { createMaterialsWork } from './materials-work.ts'
import type { createOrders } from './orders.ts'
import { createFarmstead } from './farmstead.ts'
import { createResidents } from './residents.ts'
import { createWildfire } from './wildfire.ts'
import { createCrewMarks } from './crew-marks.ts'

interface Options {
  notifyCrew: CrewBroadcast
  orders: Pick<ReturnType<typeof createOrders>, 'deliverCrate' | 'interactions'>
  freight: Pick<ReturnType<typeof createFreight>, 'creditCrate'>
  journal: Pick<ReturnType<typeof createJournal>, 'hearMara' | 'interactions'>
  clock: () => number
  random?: () => number
  checkpoint?: () => void
  metrics?: GameplayPlaytestMetrics
}

export function createGameInteractions(
  { state, growth }: { state: Snapshot, growth: number[] },
  physics: ReturnType<typeof createCargoPhysics>,
  { notifyCrew, orders, freight, journal, clock, random, checkpoint, metrics }: Options,
) {
  const gate = createGateRepair(state, notifyCrew, () => residents.keep(wren, wren.favors[0]))
  const swell = createGateSwell(state, notifyCrew)
  const residents = createResidents(state, starterResidents, physics, notifyCrew, {
    talk: {
      wren: gate.talk,
      mara: (member) => {
        journal.hearMara()
        mail.fisher(member)
      },
      ines: (member) => music.market(member),
      kit: (member) => mail.builder(member),
      tove: (member) => windfish.librarian(member),
    },
    ...swell.hooks,
  }, checkpoint)
  const windfish = createWindfish(state, residents.keep, checkpoint)
  const music = createGoldfinch(state, notifyCrew, residents.keep, checkpoint)
  const mail = createMailboat(state, notifyCrew, residents.keep, checkpoint)
  const farmstead = createFarmstead(state, growth, notifyCrew, clock, random)
  const farm = createFarmOrders(state, notifyCrew, clock, checkpoint, metrics)
  const wildfire = createWildfire(state, notifyCrew, checkpoint)
  const marks = createCrewMarks(state, clock, notifyCrew, wildfire.sightMark)
  const materials = createMaterialsWork(state, notifyCrew, () => residents.keep(wren, repairSupplyFavor))
  const ferry = createFerryRepair(state, physics, notifyCrew, freight.creditCrate, checkpoint)
  const cargo = cargoInteractions(state, physics, {
    ferry: ferry.deliverCrate,
    delivery: orders.deliverCrate,
    resident: residents.stageCrate,
  })
  const play = createRecreation(state)
  const stage = lanternStage()
  const loft = createLoft(state, notifyCrew, checkpoint)
  const green = createGreenLife(state, notifyCrew, checkpoint)
  const tea = createTeaRoom(state)
  const west = createWestWalk(state, notifyCrew, checkpoint)
  const odd = createOddJobs(state, notifyCrew, checkpoint)
  const interactions = createInteractions(state, mergeDisjoint(
    walkHandlers(state, checkpoint),
    west.interactions,
    odd.interactions,
    windfish.interactions,
    music.interactions,
    mail.interactions,
    loft.interactions,
    play.interactions,
    green.interactions,
    tea.interactions,
    schoolRoomHandlers(state),
    createPost(state, notifyCrew, ferry.sponsor, checkpoint),
    gate.interactions,
    swell.interactions,
    ferry.interactions,
    residents.interactions,
    farm.interactions,
    materials.interactions,
    cargo,
    fireWatchInteractions(state, wildfire),
    practiceTourHandlers(state, notifyCrew),
    homeInteractions,
    orders.interactions,
    farmstead.interactions,
    journal.interactions,
  ), physics, checkpoint, metrics)
  return {
    interactions,
    green,
    tea,
    west,
    odd,
    loft,
    mail,
    music,
    windfish,
    lanterns: {
      tick(dt: number) {
        if (stage(state, dt)) checkpoint?.()
      },
    },
    bells: ferry.bells,
    play,
    gate,
    residents,
    farm: {
      day: { tick: farmstead.turnDay },
      tick(player: Player) {
        farm.tick(player)
        farmstead.tick(player)
      },
      recover(id: number) {
        farm.recover(id)
        farmstead.recover(id)
      },
    },
    wildfire,
    marks,
  }
}
