import { cropNames } from '../farmstead.ts'
import { starterFinished } from '../storylines/starter.ts'
import { farmPlots, market, marketTradeReach, nearbyPlot, saleValue, seedPrice } from '../farm.ts'
import { atJobBoard, jobBoard, orderContribution } from '../jobs.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { distance } from '../world.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'

const jobBoardTargetHeight = 1.4
const jobBoardTargetRadius = 0.9
const marketTargetRadius = 1.2
const plotTargetHeight = 0.1
const plotTargetRadius = 0.8

export const orderActions = {
  'job-board': 'default',
  'market': 'default',
} as const satisfies InteractionPolicies
export type OrderAction = keyof typeof orderActions

export const plotActions = {
  plant: 'default',
  harvest: 'default',
} as const satisfies InteractionPolicies
export type PlotAction = keyof typeof plotActions

export function orderInteractions(state: Snapshot, player: Player): InteractionOption<OrderAction>[] {
  const options: InteractionOption<OrderAction>[] = []
  if (starterFinished(state) && !state.jobs.active && atJobBoard(player)) {
    options.push({ action: 'job-board', key: 'E', label: 'Open the harbor job board', name: 'Harbor job board', at: aimedAt(jobBoard, jobBoardTargetHeight), radius: jobBoardTargetRadius })
  }
  if (player.grounded && !player.onBed && distance(player, market) < marketTradeReach) {
    const contribution = orderContribution(state, player.goods)
    const value = saleValue(player.goods)
    const label = contribution
      ? `Contribute ${contribution.quantity} ${contribution.goods === 'carrots' && contribution.quantity === 1 ? 'carrot' : contribution.goods} to crew order`
      : `Sell for ${value} coins · buy a carrot seed for ${seedPrice}`
    if (contribution || value) {
      options.push({ action: 'market', key: contribution ? 'E' : 'E / B', label, name: 'Seabrook Market', at: aimedAt(market, 1), radius: marketTargetRadius })
    }
  }
  return options
}

export function plotInteractions(state: Snapshot, player: Player): InteractionOption<PlotAction>[] {
  const options: InteractionOption<PlotAction>[] = []
  const plot = player.grounded && !player.onBed ? nearbyPlot(player) : -1
  const stage = state.farm[plot]
  if ((stage === 'tilled' && player.seeds) || stage === 'ripe') {
    const crop = state.farmstead?.beds[plot].crop ?? 'carrot'
    const label = stage === 'ripe' ? 'Harvest ' + cropNames[crop].toLowerCase() : 'Plant a carrot · B choose seeds or compost'
    options.push({ action: stage === 'ripe' ? 'harvest' : 'plant', subject: plot, key: 'E', label, name: 'Farm plot', at: aimedAt(farmPlots[plot], plotTargetHeight), radius: plotTargetRadius })
  }
  return options
}
