import { clothingCounter } from '../../src/farm.ts'
import { standAt, type Scenario } from './scenario.ts'

const pocketMoney = 24
const rainyMorning = 106
const standOff = 1.07
const spacing = 0.53

export const fittingRoom: Scenario = {
  id: 'fitting-room',
  title: 'Market · Try on work clothes',
  island: 'Juniper Island',
  prepareWorld(state) {
    state.islandTime = rainyMorning
    state.crewCoins = pocketMoney
  },
  placePlayer(player) {
    standAt(player, { x: clothingCounter.x + (player.id ? spacing : -spacing), z: clothingCounter.z + standOff }, Math.PI)
  },
}
