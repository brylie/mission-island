import { bay } from '../../src/assets/geometry/bay-bells.ts'
import { deckTop, ferryStages } from '../../src/ferry-repair.ts'
import type { FerryLedger } from '../../src/ferry-repair.ts'
import type { Player, Snapshot } from '../../src/protocol.ts'
import { groundHeight } from '../../src/terrain.ts'
import { secondIslandGoal } from '../../src/jobs.ts'
import { crateHalfSize } from '../../src/simulation/cargo.ts'
import { ferryTerminal, harborDock, offset, skiffStart } from '../../src/world.ts'
import type { Pose } from '../../src/world.ts'
import { firstGreen } from '../../src/green-life.ts'
import { keepFavor } from '../../src/residents/trust.ts'
import { mara } from '../../src/worlds/starter/residents/mara.ts'
import { ines } from '../../src/worlds/starter/residents/ines.ts'
import { tove } from '../../src/worlds/starter/residents/tove.ts'
import { tallyBoard, yardDrop } from '../../src/worlds/starter/ferry-terminal.ts'
import { standAt, type Scenario } from './scenario.ts'

const charterTime = 87
const callingTime = 263
const padOffset = 1.15
const skiffSide = 1.43
const workshopOffset = 1.91
const availableCrewCoins = 14
const cabSideLateralM = -1.9
const tailgateForwardM = -2.2
const finishedPartnerDonationCoins = 4
const returnRoadX = 8
const returnRoadZ = 10.6
const returnRoadHeadingRad = -2.21
const yardStage = 1
const yardTimberCrates = ferryStages[yardStage].crates
const yardCrewDonationCoins = 6
const yardTruckOffsetXM = 1.5
const yardTruckOffsetZM = 3.5
const stagedCrateRightM = 0.7
const stagedCrateLeftM = -0.7
const stagedCrateRearM = -4.6
const stagedCrateClearanceM = 0.02
const restoredRampApproachZ = -16

// A crew that has finished the starter shift and the four harbor orders that open the ferry repair.
function readyCrew(state: Snapshot) {
  state.mission = 'complete'
  state.fire = 0
  state.jobs = { active: null, completed: secondIslandGoal }
  state.crewCoins = availableCrewCoins
  for (const item of state.items) if (item.kind === 'crate') item.delivered = true
}

function park(state: Snapshot, pose: Pose) {
  Object.assign(state.truck, pose)
}

// The crew waits beside the parked flatbed: one at the cab door, one at the tailgate.
function besideTruck(player: Player, state: Snapshot) {
  standAt(player, offset(state.truck, cabSideLateralM, player.id === 0 ? 1 : tailgateForwardM), state.truck.heading)
}

const finished = (i: number): FerryLedger => ({ coins: [ferryStages[i].coins - finishedPartnerDonationCoins, finishedPartnerDonationCoins], crates: [1, ferryStages[i].crates - 1] })

// The acceptance drive: the return road from Seabrook toward the harbor, before and after the repair.
const returnRoad: Pose = { x: returnRoadX, z: returnRoadZ, heading: returnRoadHeadingRad }

export const ferryScenarios: Scenario[] = [
  {
    id: 'ferry-charter',
    title: 'Ferry · A stone from home',
    island: 'Juniper Island',
    prepareWorld(state) {
      readyCrew(state)
      state.islandTime = charterTime
      state.jobs.completed = 0
      for (const neighbour of [mara, ines, tove]) keepFavor(state, neighbour, neighbour.favors[0])
      const green = state.greenLife ??= firstGreen()
      green.post = { count: 1, last: 'weather', completedDay: 0 }
    },
    placePlayer(player) {
      const spot = player.id === 0 ? yardDrop : tallyBoard
      standAt(player, { x: spot.x, z: spot.z + workshopOffset }, Math.PI)
      player.materials = { timber: 1, stone: 1 }
    },
  },
  {
    id: 'ferry-approach',
    title: 'Ferry · Find the ramp from the truck',
    island: 'Juniper Island',
    prepareWorld(state) {
      readyCrew(state)
      park(state, returnRoad)
    },
    placePlayer: besideTruck,
  },
  {
    id: 'ferry-yard',
    title: 'Ferry · Stack the timber',
    island: 'Juniper Island',
    prepareWorld(state) {
      readyCrew(state)
      state.ferryRepair = { stage: yardStage, ledger: [finished(0), { coins: [yardCrewDonationCoins, yardCrewDonationCoins], crates: [0, 0] }], haul: yardTimberCrates }
      park(state, { x: yardDrop.x + yardTruckOffsetXM, z: yardDrop.z + yardTruckOffsetZM, heading: 0 })
      for (const [i, crate] of state.items.filter(({ kind }) => kind === 'crate').slice(0, yardTimberCrates).entries()) {
        const point = offset(state.truck, i ? stagedCrateRightM : stagedCrateLeftM, stagedCrateRearM)
        Object.assign(crate, { ...point, y: groundHeight(point) + crateHalfSize + stagedCrateClearanceM, heading: 0, delivered: false, holder: null, onBed: false })
      }
    },
    placePlayer: besideTruck,
  },
  {
    id: 'ferry-bells',
    title: 'Ferry · Three bells home',
    island: 'Juniper Island',
    prepareWorld(state) {
      readyCrew(state)
      state.islandTime = callingTime
      state.ferryRepair = { stage: ferryStages.length, ledger: ferryStages.map((_, i) => finished(i)), haul: 0, restoredAt: state.islandTime }
    },
    placePlayer(player) {
      if (player.id === 0) {
        standAt(player, { x: bay.stations[0].boardX, z: bay.deckZ + padOffset }, Math.PI)
        player.y = deckTop(player)
      }
      else standAt(player, { x: harborDock.x - skiffSide, z: skiffStart.z }, Math.PI)
    },
  },
  {
    id: 'ferry-restored',
    title: 'Ferry · Drive onto the open ramp',
    island: 'Juniper Island',
    prepareWorld(state) {
      readyCrew(state)
      state.ferryRepair = { stage: ferryStages.length, ledger: ferryStages.map((_, i) => finished(i)), haul: 0, restoredAt: state.islandTime }
      park(state, { x: ferryTerminal.x, z: restoredRampApproachZ, heading: Math.PI })
    },
    placePlayer: besideTruck,
  },
]
