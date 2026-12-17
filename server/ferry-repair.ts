import type { CreditCrate } from '../src/ore-contracts.ts'
import { createBayBells } from './bay-bells.ts'
import { timberDriverXp, donationAmount, emptyLedger, fitting, ferryProjectOpen, ferryStages, stageNeeds } from '../src/ferry-repair.ts'
import type { FerryAction } from '../src/ferry-repair.ts'
import type { Item, Snapshot } from '../src/protocol.ts'
import type { createCargoPhysics } from '../src/simulation/cargo.ts'
import { crateStarts } from '../src/world.ts'
import { timberPickups } from '../src/worlds/starter/ferry-terminal.ts'
import type { CrewMember, CrewNotice } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

// Host transitions for the ferry terminal repair. The interaction layer has already checked that the chosen
// action is still offered to this player, so each effect is recomputed from the current state and never overshoots.
export function createFerryRepair(
  state: Snapshot,
  physics: Pick<ReturnType<typeof createCargoPhysics>, 'remove' | 'relocate'>,
  notifyCrew: (message: CrewNotice) => void,
  creditCrate: CreditCrate,
  checkpoint?: () => void,
) {
  const repair = () => state.ferryRepair

  // A stage finishes the moment its last coin or crate arrives, once, and the next stage opens with a fresh ledger.
  function advanceIfComplete() {
    const needs = stageNeeds(state)
    if (!needs || needs.coinsLeft > 0 || needs.cratesLeft > 0) return
    const current = repair()
    current.stage++
    if (current.stage < ferryStages.length) current.ledger.push(emptyLedger())
    else current.restoredAt = state.islandTime
    notifyCrew({ type: 'ferry-stage', stage: current.stage })
  }

  function donate(member: CrewMember) {
    const coins = donationAmount(state)
    if (!coins) return
    state.crewCoins -= coins
    repair().ledger[repair().stage].coins[member.player.id] += coins
    notifyCrew({ type: 'ferry-progress', kind: 'coins', player: member.player.id, amount: coins })
    advanceIfComplete()
  }

  // The order puts the idle depot crates on the Seabrook timber stack, ready for the flatbed.
  function orderTimber() {
    const needs = stageNeeds(state)
    if (!needs) return
    const crates = Math.min(needs.cratesLeft, timberPickups.length, crateStarts.length)
    for (const [i, point] of timberPickups.slice(0, crates).entries()) {
      const crate = state.items[i]
      physics.remove(crate)
      Object.assign(crate, { holder: null, heading: 0, delivered: false, onBed: false })
      physics.relocate(crate, point)
    }
    repair().haul = crates
    notifyCrew({ type: 'ferry-order', crates })
  }

  function fit(member: CrewMember, subject: number) {
    const { player } = member
    const part = fitting(state, player)
    if (!part || part.subject !== subject || !player.materials) return
    const current = repair()
    const ledger = current.ledger[current.stage]
    player.materials[part.material]--
    const fitted = ledger.fitted ??= []
    fitted.push({ slot: player.id, material: part.material })
    ledger.crates[player.id]++
    notifyCrew({ type: 'ferry-progress', kind: part.material === 'stone' ? 'stone' : 'board', player: player.id, amount: 1 })
    advanceIfComplete()
  }

  const bells = createBayBells(state, notifyCrew, checkpoint)
  const interactions = {
    'ferry-call': bells.call,
    'ferry-fit': fit,
    'ferry-donate': donate,
    'ferry-order': orderTimber,
    'ferry-tally': (member) => member.notify?.({ type: 'ferry-tally' }),
  } satisfies InteractionHandlers<FerryAction>

  // The crewmate who sets a timber crate down on the yard stack is credited with it, once.
  function deliverCrate(item: Item, playerId: number) {
    const current = repair()
    if (item.delivered || current.haul <= 0) return
    creditCrate(item.id, timberDriverXp)
    item.delivered = true
    current.haul--
    current.ledger[current.stage].crates[playerId]++
    notifyCrew({ type: 'ferry-progress', kind: 'timber', player: playerId, amount: 1 })
    advanceIfComplete()
  }

  // A postal round funds the current stage only. Excess returns to the crew
  // so a surprise sponsor cannot consume tomorrow's credit or overfill the ledger.
  function sponsor(slot: number, coins: number) {
    const needs = ferryProjectOpen(state) && stageNeeds(state)
    if (!needs || !needs.coinsLeft) return 0
    const amount = Math.min(coins, needs.coinsLeft)
    const ledger = repair().ledger[repair().stage]
    ledger.coins[slot] += amount
    ledger.post = (ledger.post ?? 0) + amount
    advanceIfComplete()
    return amount
  }

  return { interactions, deliverCrate, sponsor, bells }
}
