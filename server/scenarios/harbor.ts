import { crateStarts, dockEndZ, harborDock, town } from '../../src/world.ts'
import { gathering } from '../../src/assets/geometry/green-life.ts'
import { crateHalfSize } from '../../src/simulation/cargo.ts'
import { groundHeight } from '../../src/terrain.ts'
import { standAt, type Scenario } from './scenario.ts'

const firstCrewCrateLateralM = -0.8
const secondCrewCrateLateralM = 0.8
const crewCrateSetbackM = 1.5
const firstCrewDockLateralM = -0.65
const secondCrewDockLateralM = 0.65
const crewDockEndOffsetM = 0.2
const crateSpacingM = 1.48
const shopSetbackM = 1.48

export const harborScenarios: Scenario[] = [
  // No setup or relocation. Keep the two real home starts, tools and
  // jobs so families can restart the ordinary adventure in a trial.
  { id: 'summer', title: 'Juniper · First morning at home', island: 'Juniper Island' },
  {
    id: 'home-shop',
    title: 'Home · From a crate to Kit’s workshop',
    island: 'Juniper Island',
    prepareWorld(state) {
      state.crewCoins = 0
      // The last few metres of the regular delivery. Each crate still needs
      // to be picked up and handed in through the ordinary job.
      for (const [i, crate] of state.items.filter((item) => item.kind === 'crate').entries()) {
        Object.assign(crate, { x: town.x + (i - 1) * crateSpacingM, z: town.z })
        crate.y = groundHeight(crate) + crateHalfSize
      }
    },
    placePlayer(player) {
      const { stall } = gathering
      if (player.id === 0) standAt(player, { x: town.x, z: town.z - crewCrateSetbackM })
      else standAt(player, { x: stall.x, z: stall.z - shopSetbackM })
    },
  },
  {
    id: 'harbor-delivery',
    title: 'Harbor · Load the flatbed',
    island: 'Juniper Island',
    placePlayer(player) {
      const crate = crateStarts[0]
      standAt(player, { x: crate.x + (player.id === 0 ? firstCrewCrateLateralM : secondCrewCrateLateralM), z: crate.z - crewCrateSetbackM })
    },
  },
  {
    id: 'dock-fishing',
    title: 'Fishing · Cast from the dock',
    island: 'Juniper Island',
    placePlayer(player) {
      standAt(player, { x: harborDock.x + (player.id === 0 ? firstCrewDockLateralM : secondCrewDockLateralM), z: dockEndZ + crewDockEndOffsetM }, Math.PI)
      player.inventory = ['fishing-rod']
      player.equipped = 'fishing-rod'
    },
  },
]
