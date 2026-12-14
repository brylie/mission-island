import { storyFavor } from '../../../residents/penny-favors.ts'
import { quarterTurnRadians } from '../../../math/angles.ts'
import { farmOrderStatus, farmOffer } from '../../../farm-orders.ts'
import type { ResidentDefinition } from '../../../residents/definition.ts'
import { inesHome } from '../layout/places.ts'
import { starterHouseholdHours, starterResidentSites } from '../layout/sites.ts'
import { inesRemarks } from './remarks.ts'

const concertPay = 7
export const firstConcert = storyFavor('ines-goldfinch', 'Music for market day', concertPay, 'Nell and Goldfinch are out of the mud.', 'Listen for them at the market.')
const marketOpensHour = 7.5
const marketClosesHour = 18
const marketWalkMetresPerHour = 40
const fishDeliveryRewardCoins = 5
const requestedFishCount = 2

const { porch, squareCorner, stall } = starterResidentSites.ines

// Ines keeps the Seabrook Market stall, setting out produce at its west end, and lives in the coral house across the square.
export const ines: ResidentDefinition = {
  id: 'ines',
  identity: { name: 'Ines', role: 'Shopkeeper' },
  appearance: { look: { uniform: 'default', skin: 'medium', shirt: 'amber', shoes: 'dark', hair: 'coils', hairColor: 'black', hat: 'none', trousers: 'slate' } },
  schedule: {
    home: { ...porch, heading: Math.PI, name: 'coral house across Seabrook square' },
    work: { ...stall, heading: quarterTurnRadians, name: 'Seabrook Market' },
    household: { building: inesHome, ...starterHouseholdHours.ines },
    departs: marketOpensHour,
    returns: marketClosesHour,
    pace: marketWalkMetresPerHour,
    route: () => [porch, squareCorner, stall].map((point) => ({ point })),
  },
  remarks: inesRemarks,
  conversation: {
    lines({ state, tier, kept }) {
      const stage = state.farmWork.progress.stage
      const produce = stage === 'offer' || stage === 'qualified'
        ? `“See the produce counter beside my stall. ${farmOffer(stage === 'offer' ? 'starter' : 'harvest')}.”`
        : farmOrderStatus(state.farmWork)
      if (kept.includes('ines-display')) {
        return [`“Morning, you two! The fish display sold out before noon. People asked who caught it.” ${produce}`, '“Carrot seed is always in stock.”']
      }
      return [`${tier === 'stranger' ? '“Welcome to Seabrook Market.”' : '“Good to see the harbor crew again.”'} ${produce}`, '“I buy what the crew catches and grows, and carrot seed is always in stock. Crew orders from the job board come through here too.”']
    },
  },
  favors: [{
    id: 'ines-display',
    title: 'Fresh fish for the market display',
    coins: fishDeliveryRewardCoins,
    trust: 1,
    kind: { goods: 'fish', quantity: requestedFishCount },
    offer: '“My morning display looks bare without fresh fish. Could your crew bring me two from the harbor?”',
    reminder: '“Two fresh fish for the display, when you have a catch. Mara can show you the best spot on the dock.”',
    detail: 'Ines needs two fresh fish for the morning display.',
    next: 'Catch two fish, then give them to Ines at the Seabrook Market stall or her coral house across the square.',
  }, firstConcert],
}
