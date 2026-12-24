import { farmPlots } from '../../src/farm.ts'
import { firstDishes } from '../../src/farmstead.ts'
import { daySeconds } from '../../src/weather.ts'
import { penFronts } from '../../src/farm-solids.ts'
import { farmyard } from '../../src/worlds/starter/layout/sites.ts'
import { quarterTurnRadians } from '../../src/math/angles.ts'
import { standAt, type Scenario } from './scenario.ts'

const pocketMoney = 3
const midmorning = 70
const standoff = 1.45
const stallStep = 1.12
const besideFeeder = 0.61
const bedStep = 1.12
const secondWeek = 8
const savings = 150
const careRounds = 7
const jobs = 5
const pair = 2
const slateStep = 1.4

export const farmScenarios: Scenario[] = [
  {
    id: 'farm-hands',
    title: 'Island Farm · A basket for Seabrook',
    island: 'Juniper Island',
    prepareWorld(state) {
      state.islandTime = midmorning
      state.crewCoins = pocketMoney
      state.farm[0] = 'tilled'
      state.farm[1] = 'watered'
      state.farmstead.beds[1].crop = 'peas'
      state.farm[2] = 'ripe'
      state.farmstead.beds[2].crop = 'squash'
      state.farm[4] = 'ripe'
      state.farmstead.beds[4].crop = 'carrot'
    },
    placePlayer(player) {
      player.inventory = ['hoe', 'watering-can']
      if (player.id) standAt(player, { x: penFronts[0].x - stallStep, z: penFronts[0].z - besideFeeder }, quarterTurnRadians)
      else standAt(player, { x: farmPlots[0].x, z: farmPlots[0].z - bedStep })
    },
  },
  {
    id: 'farm-week',
    title: 'Island Farm · The second week',
    island: 'Juniper Island',
    prepareWorld(state) {
      const { farmstead: farm } = state
      const { week } = farm
      state.islandTime = secondWeek * daySeconds + midmorning
      state.crewCoins = savings
      Object.assign(farm, { finish: 'marigold', swept: true, served: farm.served.map((_, dish) => Number(dish < firstDishes)) })
      Object.assign(farm.pantry, { peas: pair, squash: pair, carrot: pair, eggs: pair, milk: pair, goatMilk: 1 })
      week.day = secondWeek - 1
      week.posted = 1
      week.practice = { mend: jobs, clean: jobs, paint: 1 }
      week.works = ['mulch']
      week.coats = { gate: 1 }
      week.bond = week.bond.map(() => ({ rounds: careRounds, last: week.day, today: 1 }))
      week.filled = 1
    },
    placePlayer(player) {
      const { slate, stall } = farmyard
      standAt(player, player.id ? { x: stall.x, z: stall.z - standoff } : { x: slate.x, z: slate.z - slateStep })
    },
  },
  {
    id: 'farm-delivery',
    title: 'Island Farm · Down the lane',
    island: 'Juniper Island',
    prepareWorld(state) {
      state.islandTime = midmorning
      Object.assign(state.farmstead.rack, { milk: 1, peas: 1 })
    },
    placePlayer(player) {
      const { bench, stall } = farmyard
      standAt(player, player.id ? { x: stall.x, z: stall.z - standoff } : { x: bench.x, z: bench.z - standoff })
    },
  },
  {
    id: 'market-lunch',
    title: 'Seabrook · At the long table',
    island: 'Juniper Island',
    prepareWorld(state) {
      state.islandTime = midmorning
      Object.assign(state.farmstead.pantry, { milk: 1, peas: 1, goatMilk: 1, squash: 1, eggs: 1, carrot: 1 })
    },
    placePlayer(player) {
      const counter = player.id ? farmyard.stall : farmyard.kitchen
      standAt(player, { x: counter.x, z: counter.z - standoff })
    },
  },
]
