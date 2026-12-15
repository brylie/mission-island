import { quarterTurnRadians } from '../../../math/angles.ts'
import type { ResidentDefinition } from '../../../residents/definition.ts'
import { bramRemarks } from './remarks.ts'
import { song } from '../../../bay-bells.ts'
import { ferrySignatures } from '../../../ferry-charter.ts'
import { ferryProjectOpen, ferryServiceRestored } from '../../../ferry-repair.ts'
import { jobBoard } from '../../../jobs.ts'
import { bramHome } from '../layout/places.ts'
import { starterHouseholdHours, starterResidentSites } from '../layout/sites.ts'

const tallyShiftStartHour = 6.5
const tallyShiftEndHour = 16.5
const depotWalkMetresPerHour = 30
const stagingRewardCoins = 5
const stagingBayReachM = 1.4

const { officeDoor, depotLaneCorner, tallyOffset } = starterResidentSites.bram
// Far enough from the board that the reticle can tell the two apart.
const tally = { x: jobBoard.x + tallyOffset.x, z: jobBoard.z + tallyOffset.z }
// A marked bay beside the depot, clear of Harbor Depot road and the crate yard.
export const stagingBay = starterResidentSites.bram.stagingBay

// Bram keeps the freight tally at Harbor Depot and lives above the depot office.
export const bram: ResidentDefinition = {
  id: 'bram',
  identity: { name: 'Bram', role: 'Harbor steward' },
  appearance: { look: { uniform: 'courier', skin: 'light', eyes: 'narrow', hair: 'short', hairColor: 'chestnut', hat: 'none' } },
  schedule: {
    home: { ...officeDoor, heading: 0, name: 'rear door of the depot office' },
    work: { ...tally, heading: -quarterTurnRadians, name: 'the Harbor Depot tally spot' },
    household: { building: bramHome, rearEntrance: true, ...starterHouseholdHours.bram },
    departs: tallyShiftStartHour,
    returns: tallyShiftEndHour,
    pace: depotWalkMetresPerHour,
    route: () => [officeDoor, depotLaneCorner, tally].map((point) => ({ point })),
  },
  remarks: bramRemarks,
  conversation: {
    lines({ state, kept }) {
      const welcome = state.ferryRepair?.tune
      if (welcome?.first && welcome.refrain) {
        const first = song(welcome.first)
        const latest = song(welcome.refrain)
        return [
          '“' + first + '. I caught myself whistling your tune over breakfast.”',
          latest === first
            ? '“Did you see the flags? Kestrel’s crew hoisted them in that order.”'
            : '“Now it’s ' + latest + '. But I can still hear the first one from your loft.”',
        ]
      }
      if (ferryServiceRestored(state)) return [
        '“I took my lunch out to the very last plank today. Had to share it with a gull.”',
        '“Try the shapes on that plank. I wonder if Kestrel still answers the three bells.”',
      ]
      if (ferryProjectOpen(state)) return [
        '“I’ve put your names up at the end of the depot road. Will you take on the landing?”',
        '“Order timber there, or bring local pieces to the pallet. We can use stone for the feet and the counterweights.”',
      ]
      const names = ferrySignatures(state)
      if (names.length && state.mission === 'complete') return [
        '“Signatures for the landing? Let me see. ' + names.join(', ') + '. I keep this paper in my hat when it rains.”',
        '“Every order puts another mark on it. Or visit someone new. Four marks and we can get started.”',
      ]
      if (kept.includes('bram-staging')) {
        return ['“That staged load went out on time, and the road stayed clear. That’s how a yard should run.”', '“The ferry terminal needs new planks for the landing before any ferry can tie up. When the crew is ready, I’ll tally what it takes.”']
      }
      return [state.mission === 'complete'
        ? '“Morning. Bram, harbor steward. I keep the freight tally for the depot.”'
        : '“Bram, harbor steward. Your first delivery’s in the yard, three crates for Seabrook.”', '“The job board beside me lists the crew orders. I mark every load that leaves the yard.”']
    },
  },
  favors: [{
    id: 'bram-staging',
    title: 'Stage a load for Bram',
    coins: stagingRewardCoins,
    trust: 1,
    kind: { cargo: 'crate', drop: stagingBay, radius: stagingBayReachM, place: 'the marked staging bay beside the depot' },
    available: (state) => state.mission === 'complete',
    offer: '“Tomorrow’s outgoing load needs staging. Could your crew set a crate in the marked bay beside the depot, off the road?”',
    reminder: '“One crate in the marked bay beside the depot. Keep the road clear while you work.”',
    detail: 'Bram needs one crate staged in the marked bay beside the depot.',
    next: 'Carry a crate from the freight yard and set it down in the yellow staging bay beside Harbor Depot. Keep Harbor Depot road clear.',
  }],
}
