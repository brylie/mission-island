import { roomAt } from './walk-in-rooms.ts'
import { winchOption } from './rescue-winch.ts'
import { oddJobActions, oddJobInteractions } from './interactions/odd-jobs.ts'
import { westActions, westInteractions } from './interactions/west.ts'
import { lessonInteractions, schoolActions, schoolInteractions } from './interactions/school.ts'
import { teaActions, teaInteractions } from './interactions/tea.ts'
import { walkActions, walkInteractions, walkQuestions } from './interactions/walks.ts'
import { fishActions, fishOption } from './windfish.ts'
import { musicActions, songOptions } from './goldfinch.ts'
import { mailOptions, postalActions } from './penny-post.ts'
import { carriedPiece, sportsActions, sportsOptions } from './recreation.ts'
import { lineInHand, onLine, rigActions, rigInteractions } from './boat-loft.ts'
import { postInteractions, posting } from './island-post.ts'
import { greenActions, greenInteractions } from './green-life.ts'
import { carryingBasket } from './farmstead.ts'
import { farmYardOptions, onFarmFoot, yardActions } from './interactions/farmstead.ts'
import { jobActions, oddJobOption } from './interactions/farm-jobs.ts'
import { stallActions, stallOptions } from './interactions/farm-stalls.ts'
import { farmActions, farmInteractions } from './farm-orders.ts'
import { ferryActions, ferryInteractions } from './ferry-repair.ts'
import { fieldActions, fieldInteractions } from './field-interactions.ts'
import { gateActions, gateInteractions } from './gate-repair.ts'
import { swellActions, swellInteractions } from './gate-swell.ts'
import { cargoActions, heldItem, floatingPickupOptions, pickupOptions, putDownOption } from './interactions/cargo.ts'
import { mergeDisjoint } from './interactions/definition.ts'
import { fireWatchActions, fireWatchInteractions } from './interactions/fire-watch.ts'
import type { InteractionChoice as Choice, InteractionOption } from './interactions/definition.ts'
import { homeActions, homeInteractions, welcomeNote } from './interactions/home.ts'
import { practiceTourActions, practiceTourInteractions } from './interactions/practice-tour.ts'
import { orderActions, orderInteractions, plotActions, plotInteractions } from './interactions/work.ts'
import { besideRange, journalInteractions, onFootOption, sightingActions } from './journal/sightings.ts'
import { materialsActions, materialsInteractions } from './materials-interactions.ts'
import type { Player, Snapshot } from './protocol.ts'
import { residentActions, residentInteractions } from './residents/interactions.ts'
import { distance } from './world.ts'
import { starterResidents } from './worlds/starter/residents.ts'

const actionPolicies = mergeDisjoint(
  fishActions,
  sportsActions,
  rigActions,
  greenActions,
  teaActions,
  schoolActions,
  westActions,
  oddJobActions,
  postalActions,
  musicActions,
  posting,
  gateActions,
  swellActions,
  ferryActions,
  residentActions,
  farmActions,
  yardActions,
  stallActions,
  jobActions,
  materialsActions,
  cargoActions,
  fireWatchActions,
  practiceTourActions,
  homeActions,
  orderActions,
  plotActions,
  fieldActions,
  sightingActions,
  walkActions,
)

export type InteractionAction = keyof typeof actionPolicies
export type InteractionChoice = Choice<InteractionAction>
export type Interaction = InteractionOption<InteractionAction>

export function isInteractionAction(action: unknown): action is InteractionAction {
  return typeof action === 'string' && Object.hasOwn(actionPolicies, action)
}

export function requiresExplicitChoice(action: InteractionAction) {
  return actionPolicies[action] !== 'default'
}

export function rechecksInHandler(action: InteractionAction) {
  return actionPolicies[action] === 'feature-recheck'
}

function swimOptions(state: Snapshot, player: Player): Interaction[] {
  if (heldItem(state, player)) return []
  const eye = fishOption(state, player)
  if (eye) return [eye]
  if (player.under !== undefined) return journalInteractions(state, player)
  return [...floatingPickupOptions(state, player), ...mailOptions(state, player), ...journalInteractions(state, player)]
}

function farmOptions(state: Snapshot, player: Player, handsFull: boolean) {
  const working = state.farmstead && !handsFull && onFarmFoot(player)
  if (carryingBasket(state.basket, player.id)) return { exclusive: working ? farmYardOptions(state, player) : [] }
  const orders = farmInteractions(state.farmWork, player, handsFull)
  if (state.farmWork.barrow?.handler === player.id) return { exclusive: orders }
  // At the bench the menu board sits directly behind a parked basket
  // or finished bottle. Let E collect it before offering the page again.
  const yard = working ? farmYardOptions(state, player) : []
  const collecting = yard.some(({ action }) => action === 'lift-basket' || action === 'fetch-basket' || action === 'pack-milk')
  const stations = working && !collecting ? [...yard, ...stallOptions(state, player)] : yard
  const plots = handsFull ? [] : plotInteractions(state, player)
  const chores = working ? oddJobOption(state, player) : []
  return { orders, stations, plots, chores }
}

// The prompt, reticle and host use this order. When targets tie, the earlier option wins.
export function interactions(state: Snapshot, player: Player): Interaction[] {
  if (player.sleeping) return []
  if (player.seat) {
    const option = winchOption(state, player) ?? fishOption(state, player)
    return option ? [option] : []
  }
  if (player.sitting !== undefined) return [...teaInteractions(state, player), ...greenInteractions(state, player), ...lessonInteractions(player)]
  if (player.swimming) return swimOptions(state, player)
  const held = heldItem(state, player)
  const farm = farmOptions(state, player, Boolean(held))
  if (farm.exclusive) return farm.exclusive
  const rig = held ? [] : rigInteractions(state, player)
  if (lineInHand(state.rig, player.id) >= 0) return rig
  // One short step can put a crew member beside both a mattress and a
  // free rope. Give a waiting partner the first offer along that rope,
  // while keeping the footboard and a deliberate bunk aim available.
  const joining = rig.some((o) => o.action === 'take-line' && o.at && onLine(player, o.at))
    && state.rig?.lines.some((end) => end.owner !== undefined)
  const play = held ? [] : sportsOptions(state, player)
  if (carriedPiece(state, player)) return play
  const music = held ? [] : songOptions(state, player)
  if (state.handcart?.grips.includes(player.id)) return music
  const gate = gateInteractions(state, player)
  const residents = residentInteractions(starterResidents, state, player)
  const field = fieldInteractions(state, player)
  const tour = practiceTourInteractions(state, player)
  const sightings = journalInteractions(state, player).filter(({ at }) =>
    !field.some((inspection) => inspection.at.x === at?.x && inspection.at.z === at?.z))
  return [
    ...swellInteractions(state, player),
    ...gate.primary,
    ...fireWatchInteractions(state, player),
    ...(held ? [putDownOption(state, player, held)] : []),
    ...(joining ? rig : []),
    // Today's marked spots come before the furniture that is always there.
    ...oddJobInteractions(state, player, Boolean(held)),
    ...homeInteractions(state, player),
    ...farm.orders,
    ...orderInteractions(state, player),
    ...farm.stations,
    ...farm.plots,
    ...farm.chores,
    ...tour.first,
    ...music,
    ...(held ? [] : pickupOptions(state, player)),
    ...ferryInteractions(state, player),
    ...welcomeNote(state, player),
    ...materialsInteractions(state, player),
    ...gate.secondary,
    ...residents.talk,
    ...(joining ? [] : rig),
    ...teaInteractions(state, player),
    ...schoolInteractions(state, player),
    ...greenInteractions(state, player),
    ...lessonInteractions(player),
    ...westInteractions(state, player),
    ...(held ? [] : mailOptions(state, player)),
    ...postInteractions(state, player),
    ...residents.accept,
    ...play,
    ...(held ? [] : walkInteractions(state, player)),
    ...field,
    ...sightings,
    ...tour.last,
    ...walkQuestions(residents.talk, state.journal.walks),
  ]
}

// What E does with nothing under the reticle. A journal record needs an aim, so it is never the default.
export function defaultInteraction(state: Snapshot, player: Player) {
  const options = interactions(state, player)
  // A host-side explicit choice can still be the best visible prompt
  // (speaking or offering a hand). Catalogue transactions never are.
  const first = options.find(({ action, key }) => key && action !== 'record')
  // Adjacent doors and a fire stand share a pavement. A deliberate aim always wins.
  // For a bare press keep services and cargo handling in charge, then use the nearest
  // person, letter pocket or extinguisher. Preserve hand-in before talk on a tie.
  if (!first?.at || (first.action !== 'talk' && first.action !== 'hand-over'
    && !(first.action === 'pick-up' && state.items.some((item) => item.id === first.subject && item.kind === 'extinguisher')))) return first
  let nearest = first
  let reach = distance(player, first.at)
  for (const option of options) {
    if (!option.at || ![
      'talk',
      'hand-over',
      'start-round',
      'carry-letter',
      'sit-down',
    ].includes(option.action)) continue
    // A letter pocket is on the wall behind the librarian. Compare their
    // positions along the pavement so a pair standing at the pocket can
    // both use it. Actual targeting and reach stay on the brass plate.
    const pocket = option.action === 'start-round' || option.action === 'carry-letter'
    const at = pocket && first.action !== 'pick-up' && first.subject !== undefined && starterResidents[first.subject]?.id === 'tove' ? { x: option.at.x, z: first.at.z } : option.at
    const range = distance(player, at)
    if (range < reach) {
      nearest = option
      reach = range
    }
  }
  return nearest
}

// A journal subject the player is standing beside. It can be recorded without an aim when no other key has a use here.
export function besideSubject(state: Snapshot, player: Player) {
  // A gull on the ridge is close to someone indoors, but nobody can see it through the roof.
  if (roomAt(player)) return
  return journalInteractions(state, player).find((option) => option.at && onFootOption(player, option) && distance(player, option.at) <= besideRange)
}

export function sameChoice(a: InteractionChoice, b: InteractionChoice) {
  return a.action === b.action && a.subject === b.subject && a.favor === b.favor
}
