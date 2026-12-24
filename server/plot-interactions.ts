import { has } from '../src/farm-week.ts'
import { bedSeedCost, cropYield, foodNames, harvestPay, turnCompost, type Vegetable } from '../src/farmstead.ts'
import type { PlotAction } from '../src/interactions/work.ts'
import type { Snapshot } from '../src/protocol.ts'
import type { CrewMember } from './crew.ts'
import { recordCultivation } from './cultivation-cues.ts'
import type { InteractionHandlers } from './interactions.ts'
import type { Receipt } from './farmstead.ts'

export function plotInteractions(state: Snapshot, growth: number[], receipt: Receipt) {
  const farm = state.farmstead
  function plant(member: CrewMember, plot: number, crop: Vegetable) {
    const bed = farm.beds[plot]
    bed.crop = crop
    growth[plot] = 0
    const damp = has(farm, 'mulch')
    state.farm[plot] = damp ? 'watered' : 'planted'
    if (crop === 'carrot') member.player.seeds--
    else receipt(member, foodNames[crop] + (damp ? ' sown · The straw keeps this bed damp' : ' sown · Water the bed or let the rain do it'), -bedSeedCost)
  }
  return {
    'plant': (m, i) => plant(m, i, 'carrot'),
    'sow-peas': (m, i) => plant(m, i, 'peas'),
    'sow-squash': (m, i) => plant(m, i, 'squash'),
    'spread-compost'(member, plot) {
      turnCompost(farm, state)
      farm.compost--
      farm.beds[plot].dressed = true
      receipt(member, 'Compost spread · This bed yields an extra portion')
    },
    harvest(member, plot) {
      const bed = farm.beds[plot]
      const count = cropYield(bed)
      const { crop } = bed
      state.farm[plot] = 'grass'
      farm.beds[plot] = { crop: 'carrot', last: crop }
      recordCultivation(state, 'harvest', plot, member.player.id)
      if (crop === 'carrot') member.player.goods.carrots += count
      else {
        farm.rack[crop] += count
        receipt(member, foodNames[crop] + ' × ' + count + ' on the packing bench', harvestPay)
      }
    },
  } satisfies InteractionHandlers<PlotAction | 'sow-peas' | 'sow-squash' | 'spread-compost'>
}
