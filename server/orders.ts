import type { CreditCrate } from '../src/ore-contracts.ts'
import { starterShift } from '../src/storylines/starter.ts'
import { heldItem } from '../src/interactions/cargo.ts'
import { atClothingCounter } from '../src/interactions/home.ts'
import type { OrderAction } from '../src/interactions/work.ts'
import { clothingCatalog, onRail, ownsClothing, type ClothingId } from '../src/clothing-catalog.ts'
import { market, marketTradeReach, saleValue, seedPrice } from '../src/farm.ts'
import { jobs, orderContribution } from '../src/jobs.ts'
import type { JobId } from '../src/jobs.ts'
import type { Item, Player, Snapshot } from '../src/protocol.ts'
import { crateStarts, distance, starterPay } from '../src/world.ts'
import type { createCargoPhysics } from '../src/simulation/cargo.ts'
import type { CrewMember, CrewNotice } from './crew.ts'
import type { GameplayPlaytestMetrics } from './gameplay-playtest-metrics.ts'
import { jobBlocked } from './job-choice.ts'
import type { InteractionHandlers } from './interactions.ts'

export function createOrders(
  state: Snapshot,
  physics: Pick<ReturnType<typeof createCargoPhysics>, 'remove' | 'relocate'>,
  notifyCrew: (message: CrewNotice) => void,
  creditCrate: CreditCrate,
  checkpoint?: () => void,
  metrics?: Pick<GameplayPlaytestMetrics, 'choice' | 'emit'>,
) {
  function payCrew(message: Extract<CrewNotice, { type: 'job-pay' | 'order-pay' | 'market-sale' }>) {
    state.crewCoins += message.coins
    if (message.type === 'job-pay') state.lastStarterPay = message.job
    notifyCrew(message)
  }

  function startJob(member: CrewMember, id: JobId | undefined) {
    const blocked = id === undefined ? undefined : jobBlocked(state, member.player, id)
    if (id !== undefined) metrics?.choice(state, member.player, id, blocked)
    if (id === undefined || blocked) {
      member.notify?.({ type: 'order-unavailable' })
      return
    }
    const job = jobs[id]
    state.jobs.active = { id, progress: 0, agreedCoins: job.coins }
    if (job.kind === 'delivery') {
      for (const [i, point] of crateStarts.entries()) {
        const crate = state.items[i]
        physics.remove(crate)
        Object.assign(crate, { holder: null, heading: 0, delivered: i >= job.quantity })
        if (!crate.delivered) physics.relocate(crate, point)
      }
    }
    checkpoint?.()
  }

  function advanceOrder(quantity: number, slot: number) {
    const order = state.jobs.active
    if (!order) return
    order.progress += quantity
    const job = jobs[order.id]
    const complete = order.progress >= job.quantity
    metrics?.emit(state, { event: 'job-progress', slot, job: order.id, progress: order.progress, target: job.quantity, complete })
    if (!complete) return
    state.jobs.active = null
    state.jobs.completed++
    payCrew({ type: 'order-pay', id: order.id, coins: order.agreedCoins ?? job.coins })
  }

  function deliverCrate(item: Item, slot: number) {
    if (item.delivered) return
    const delivery = state.jobs.active ? jobs[state.jobs.active.id] : starterShift.delivery
    if ('driverXp' in delivery) creditCrate(item.id, delivery.driverXp)
    item.delivered = true
    if (state.jobs.active) {
      advanceOrder(1, slot)
    }
    else if (state.items.filter((entry) => entry.kind === 'crate').every((crate) => crate.delivered)) {
      state.mission = starterShift.delivery.next
      delete state.lookoutFireClearedAt
      payCrew({ type: 'job-pay', job: 'delivery', coins: starterPay.delivery.coins })
    }
    else {
      payCrew({ type: 'job-pay', job: 'crate', coins: starterPay.crate.coins })
    }
  }

  function visitMarket(player: Player) {
    const contribution = orderContribution(state, player.goods)
    if (contribution) {
      player.goods[contribution.goods] -= contribution.quantity
      advanceOrder(contribution.quantity, player.id)
      return
    }
    const proceeds = saleValue(player.goods)
    if (!proceeds) return
    player.goods = { fish: 0, carrots: 0 }
    payCrew({ type: 'market-sale', coins: proceeds })
  }

  function completeFire() {
    state.mission = starterShift.fire.next
    state.lookoutFireClearedAt = state.islandTime
    payCrew({ type: 'job-pay', job: 'fire', coins: starterPay.fire.coins })
    for (const tool of state.items.filter(({ kind }) => kind === 'extinguisher')) tool.spraying = false
    checkpoint?.()
  }

  function buySeed(player: Player) {
    if (player.seat || !player.grounded || player.onBed || heldItem(state, player)
      || distance(player, market) >= marketTradeReach || state.crewCoins < seedPrice) return
    state.crewCoins -= seedPrice
    player.seeds++
    checkpoint?.()
  }

  function buyClothing(player: Player, id: ClothingId) {
    if (!atClothingCounter(player) || heldItem(state, player)) return 'away'
    if (ownsClothing(player, id)) return 'already-owned'
    if (!onRail(id, state.islandTime)) return 'rotated'
    const { price } = clothingCatalog[id]
    if (state.crewCoins < price) return 'insufficient-funds'
    state.crewCoins -= price
    if (id === 'angler') player.ownsAngler = true
    else player.ownedClothes = [...(player.ownedClothes ?? []), id]
    checkpoint?.()
    return 'bought'
  }

  const interactions = {
    // The client opens this panel locally. Choosing a job sends the separate take-job command.
    'job-board': () => {},
    'market': ({ player }) => visitMarket(player),
  } satisfies InteractionHandlers<OrderAction>
  return { startJob, deliverCrate, interactions, completeFire, buySeed, buyClothing }
}
