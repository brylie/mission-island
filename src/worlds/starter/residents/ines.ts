import { authoredOffer } from '../../../storylines/source.ts'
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
const requestedFishCount = 2

const { porch, squareCorner, stall } = starterResidentSites.ines

// Ines keeps the Seabrook Market stall, setting out produce at its west end, and lives in the coral house across the square.
export const ines: ResidentDefinition = {
  id: 'ines',
  identity: { name: 'Ines', role: 'Shopkeeper' },
  appearance: { look: { face: 'round', eyes: 'soft', brows: 'full', nose: 'broad', mouth: 'bow', iris: 'dark', uniform: 'default', skin: 'medium', shirt: 'amber', shoes: 'dark', hair: 'coils', hairColor: 'black', hat: 'none', trousers: 'slate' } },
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
        return [`“Morning, you two! The fish display sold out before noon. People asked who caught it.” ${produce}`, '“I keep carrot seed out front. Round the back, the farm crew are cooking lunch. Bring a basket!”']
      }
      return [`${tier === 'stranger' ? '“Welcome to Seabrook Market.”' : '“Good to see the harbor crew again.”'} ${produce}`, '“Carrot seeds, fish and crew orders here. The farmers market is round the back. Take a basket there and see what’s cooking!”']
    },
  },
  favors: [{
    ...authoredOffer('ines-display'),
    kind: { goods: 'fish', quantity: requestedFishCount },
  }, firstConcert],
}
