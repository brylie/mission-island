import { careerXpLabels } from './learner-vehicles'
import { repairMaterials } from './materials-work'
import type { Player, Snapshot } from './protocol'

export function crewWallet(state: Snapshot, player: Player) {
  const coins = state.crewCoins
  const balance = `Crew bank · ${coins} ${coins === 1 ? 'coin' : 'coins'}`
  const { fish, carrots } = player.goods
  const materials = repairMaterials.flatMap((material) => {
    const quantity = player.materials?.[material]
    return quantity ? [`${quantity} ${material}`] : []
  })
  return [balance, player.deliveryXp ? player.deliveryXp + ' driver XP' : '', ...careerXpLabels(player.drivingXp), `${player.seeds} ${player.seeds === 1 ? 'seed' : 'seeds'}`, fish ? `${fish} fish` : '', carrots ? `${carrots} ${carrots === 1 ? 'carrot' : 'carrots'}` : '', ...materials]
    .filter(Boolean).join(' · ')
}
