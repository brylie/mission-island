import { maximumExitSpeedMps, skiffExit } from './simulation/skiff-exit.ts'
import { daylight } from './weather.ts'
import { readyForPass } from './recreation.ts'
import { winchHint, winchOption } from './rescue-winch.ts'
import { aviationInteraction } from './aviation.ts'
import { printAtShelter } from './west-arrival.ts'
import { finsReady } from './diving.ts'
import { fishOption } from './windfish.ts'
import { teaHint } from './interactions/tea.ts'
import { musicCaption, songStarted } from './goldfinch.ts'
import { hasMask } from './journal/sightings.ts'
import type { Item, Player, Snapshot } from './protocol'
import { extinguisherCharge } from './wildfire.ts'
import { carryingBasket, cropNames, rotates } from './farmstead.ts'
import { farmHint } from './interactions/farmstead.ts'
import { market, marketTradeReach, nearbyPlot, seedPrice } from './farm.ts'
import { distance, localPoint, truckSeatSpeed } from './world.ts'
import { heldItem, pickupOptions } from './interactions/cargo.ts'
import { interactionChoice } from './interactions/definition.ts'
import { besideSubject, defaultInteraction } from './interaction-options.ts'
import type { Interaction, InteractionChoice } from './interaction-options.ts'
import { learnerVehicles, practiceStatus, practiceStop, roadSeat } from './learner-vehicles.ts'

const skiffBoardSpeed = 0.65
const skiffBoardReach = 3.3
const skiffSeatCount = 2
const skiffCastSpeed = 0.35
const pickupCabReachM = 1.3

// An extinguisher sprays anywhere until it runs dry.
export function canSpray(player: Player, item?: Item) {
  return !player.seat && item?.kind === 'extinguisher' && extinguisherCharge(item) > 0
}

export function inSkiff(seat: Player['seat']) {
  return seat === 'port' || seat === 'starboard'
}

export function sharingRide(a?: Player, b?: Player) {
  return Boolean(a?.seat && b?.seat && inSkiff(a.seat) === inSkiff(b.seat) && a.vehicle === b.vehicle)
}

export function canBoardSkiff(state: Snapshot, player: Player) {
  return !player.seat && player.under === undefined && player.grounded && !player.onBed && !heldItem(state, player)
    && Math.abs(state.skiff.speed) < skiffBoardSpeed && distance(state.skiff, player) < skiffBoardReach
    && state.players.filter((crew) => inSkiff(crew.seat)).length < skiffSeatCount
}

export function canCast(state: Snapshot, player: Player) {
  if (player.equipped !== 'fishing-rod') return false
  if (inSkiff(player.seat)) return Math.abs(state.skiff.speed) < skiffCastSpeed
  return !player.seat && player.grounded && !player.onBed && !player.swimming
}

function skiffBoarding(state: Snapshot, player: Player) {
  if (!player.sleeping && !player.casting && !player.charge && canBoardSkiff(state, player)) {
    return { action: 'seat' as const, key: 'E', label: player.swimming ? 'Climb into skiff' : 'Board skiff' }
  }
}

function skiffAtRest(state: Snapshot, player: Player) {
  return !player.casting && !player.charge && !player.rowing && Math.abs(state.skiff.speed) <= maximumExitSpeedMps
}

function canLeaveSkiff(state: Snapshot, player: Player) {
  return skiffAtRest(state, player) && skiffExit(state.skiff, player.seat, finsReady(state), state.players)
}

function boardingOption(state: Snapshot, player: Player) {
  if (!player.grounded || player.onBed || player.truckSurface || player.casting || player.charge || player.sleeping
    || player.sitting !== undefined || canBoardSkiff(state, player) || aviationInteraction(state, player)
    || heldItem(state, player)?.kind === 'crate' || carryingBasket(state.basket, player.id) || state.farmWork.barrow?.handler === player.id) return
  const boarding = roadSeat(state, player)
  if (!boarding) return
  const noun = boarding.vehicle ? learnerVehicles[boarding.vehicle].noun : 'truck'
  const label = boarding.seat === 'driver' ? `Drive ${noun}` : `Ride in ${noun} · passenger seat`
  return { action: 'seat' as const, key: 'E', label, vehicle: boarding.vehicle }
}

// Hints for keys other than E, shown when nothing is in reach for E.
function fallbackHint(state: Snapshot, player: Player): [string, string] {
  if (player.tea) return ['', teaHint(player)]
  if (player.grounded && !player.onBed && distance(player, market) < marketTradeReach) {
    return state.crewCoins >= seedPrice ? ['B', `Buy a carrot seed for ${seedPrice} coin`] : ['', 'Sell fish or carrots to buy seeds']
  }
  const yard = farmHint(state, player)
  if (yard) return ['', yard]
  const plot = plotHint(state, player)
  if (plot) return plot
  if (readyForPass(state, player)) return ['Space', 'Jump as your friend passes for an alley-oop']
  if (canCast(state, player)) return ['Left click', 'Hold and release to cast']
  return ['', '']
}

function plotHint(state: Snapshot, player: Player): [string, string] | undefined {
  const index = player.grounded && !player.onBed ? nearbyPlot(player) : -1
  const plot = state.farm[index]
  const bed = state.farmstead?.beds[index]
  const crop = cropNames[bed?.crop ?? 'carrot']
  if (plot === 'grass' && !player.inventory.includes('hoe')) return ['', 'Borrow a hoe at your cottage tool chest']
  if (plot === 'planted' && !player.inventory.includes('watering-can')) return ['', 'Borrow a watering can at your cottage tool chest']
  if (plot === 'grass') return player.equipped === 'hoe' ? ['Left click', 'Till soil'] : ['2', 'Equip hoe']
  if (plot === 'tilled') return ['', player.starterSeedClaimed ? 'Buy carrot seeds at Seabrook Market' : 'Pick up a starter seed at home']
  if (plot === 'planted') return player.equipped === 'watering-can' ? ['Left click', 'Water ' + crop.toLowerCase()] : ['3', 'Equip watering can']
  if (plot === 'watered') return ['', daylight(state.weather.hour) > 0
    ? crop + (crop === 'Squash' ? ' is' : ' are') + ' growing' + (bed && rotates(bed) ? ' · Faster after rotation' : '')
    : 'Watered · growth resumes at sunrise']
}

function learnerHint(state: Snapshot, player: Player): [string, string] {
  const id = player.vehicle!
  const { noun } = learnerVehicles[id]
  const stopped = Math.abs(state.vehicles[id].speed) <= truckSeatSpeed
  const stop = practiceStop(id, state.practice[id])
  if (!stop) {
    if (stopped) return ['E', `Exit ${noun} · tour complete · then E at the driver’s door to go again`]
    return player.seat === 'driver' ? ['Space', 'Tour complete · brake to step out'] : ['', 'Tour complete']
  }
  if (player.seat !== 'driver') return stopped ? ['E', `Exit ${noun}`] : ['', '']
  const status = practiceStatus(state.vehicles[id], stop)
  if (status === 'rolling' || (status === 'close' && !stopped)) return ['Space', 'Stop in the ring']
  if (status === 'close') return ['WASD', 'Enter the ring']
  return stopped ? ['E', `Exit ${noun}`] : ['', '']
}

function ridingHint(state: Snapshot, player: Player, freeDrive: boolean): [string, string] {
  const winch = winchHint(state, player)
  if (winch) return winch
  if (player.vehicle && freeDrive) {
    if (Math.abs(state.vehicles[player.vehicle].speed) <= truckSeatSpeed) return ['E', 'Step out']
    return player.seat === 'driver' ? ['Space', 'Brake'] : ['C', 'Scout for a yellow scarf']
  }
  if (player.vehicle) return learnerHint(state, player)
  if (inSkiff(player.seat)) {
    if (canLeaveSkiff(state, player)) return ['E', canCast(state, player) ? 'Leave skiff · Left click to cast' : 'Leave skiff · WASD to paddle']
    if (skiffAtRest(state, player)) {
      const paddle = finsReady(state) ? 'Paddle to a clear spot' : 'Paddle ashore to leave'
      return ['WASD', canCast(state, player) ? paddle + ' · Left click to cast' : paddle]
    }
    if (canCast(state, player)) return ['Left click', 'Hold and release to cast']
    if (finsReady(state)) return state.greenLife?.windfish?.told !== undefined
      ? ['Shift', 'Sail while paddling · E leave when stopped']
      : ['WASD', 'Paddle and steer · E leave when stopped']
    return player.inventory.includes('fishing-rod') && !player.equipped
      ? ['1', 'Equip fishing rod']
      : ['WASD', 'Paddle and steer']
  }
  if (Math.abs(state.truck.speed) <= truckSeatSpeed) return ['E', 'Exit truck']
  return player.seat === 'driver' ? ['Space', 'Brake'] : ['C', 'Scout the road · island view']
}

// What E acts on: the interaction under the reticle, else the best one in reach. With nothing else to
// prompt for, a journal subject within arm's reach counts, so recording does not depend on mouse aim.
// A shelf full of tiny tools is hard to aim at. Only while following
// Nell's lead, offer the whistle from the driver's side and the bag from
// the passenger's. A deliberate aim can still take any other tool.
function searchGear(state: Snapshot, player: Player, first: Interaction) {
  const t = state.vehicles.pickup
  const side = localPoint(t, player).x
  const kind = side > 0 ? 'throw-bag' : 'whistle'
  return pickupOptions(state, player).find((o) => state.items.some((i) => i.id === o.subject && i.kind === kind && i.stowed)) ?? first
}

function chosenInteraction(state: Snapshot, player: Player, focus?: Interaction, freeDrive = false) {
  if (player.swimming || inSkiff(player.seat)) return defaultInteraction(state, player) ?? skiffBoarding(state, player)
  if (player.seat) return
  if (focus) return focus
  const first = defaultInteraction(state, player)
  // The rescue shelf reaches both doors. Aimed gear always wins, and
  // Nell's search keeps its keyboard shortcuts on either side of the bed.
  if (first) {
    if (first.action !== 'pick-up' || !state.items.some((i) => i.id === first.subject && i.stowed)) return first
    const song = state.greenLife?.song
    if (freeDrive && songStarted(song) && !song.found) return searchGear(state, player, first)
    const cab = localPoint(state.vehicles.pickup, player)
    const door = learnerVehicles.pickup.exits[cab.x > 0 ? 1 : 0]
    if (cab.z >= 0 && distance(cab, door) < pickupCabReachM) {
      const boarding = boardingOption(state, player)
      if (boarding?.vehicle === 'pickup') return boarding
    }
    return first
  }
  if (printAtShelter(state, player)) return
  return skiffBoarding(state, player) ?? boardingOption(state, player) ?? (fallbackHint(state, player)[1] ? undefined : besideSubject(state, player))
}

// The prompt names the interaction under the reticle, or the best one in reach.
export function actionHint(state: Snapshot, player: Player, focus?: Interaction, freeDrive = false): [string, string] {
  if (player.sleeping) return ['E', 'Waiting for your crewmate · Cancel']
  if (player.swimming && state.mailboat) {
    const letter = defaultInteraction(state, player)
    if (letter?.action === 'catch-mailboat') return [letter.key, letter.label]
  }
  if (player.swimming && heldItem(state, player)) return ['WASD', 'Swim ashore to set it down']
  const eye = fishOption(state, player)
  if (eye) return eye.action === 'slip-fish-line' ? ['WASD', eye.label + ' with E'] : [eye.key, eye.label]
  if (player.swimming) {
    if (canBoardSkiff(state, player)) {
      const option = chosenInteraction(state, player)
      if (option) return [option.key, option.label]
    }
    if (!hasMask(state)) return ['WASD', 'Swim to shore']
    return ['V', finsReady(state) ? 'Mask and fins · hold Shift to dive' : 'Snorkel mask · swim at the surface']
  }
  const fight = player.casting?.fight
  if (fight) return ['Left click', fight.pulling ? 'Fish pulling · release to ease tension' : 'Fish hooked · hold to reel']
  if (player.casting) return ['', 'Watching the bobber']
  if (player.seat) return ridingHint(state, player, freeDrive)
  const option = chosenInteraction(state, player, focus, freeDrive)
  if (!option) {
    if (printAtShelter(state, player)) return ['E', 'See Jo’s print']
    const part = musicCaption(state, player)
    return part ? ['', part] : fallbackHint(state, player)
  }
  return itemAndDoor(state, player, option)
}

// Both vehicle doors are within reach of the rescue kit. Keep E and F
// discoverable together, even if an item is directly under the reticle.
function itemAndDoor(state: Snapshot, player: Player, option: NonNullable<ReturnType<typeof chosenInteraction>>): [string, string] {
  if (option.action === 'pick-up') {
    const board = boardingOption(state, player)
    if (board) return [option.key, option.label + ' · F ' + board.label]
  }
  return [option.key, option.action === 'record' ? `${option.label} · ${option.name}` : option.label]
}

// What E sends: the interaction the player chose, so the host can refuse one that is no longer open.
export function interactRequest(state: Snapshot, player: Player, focus?: Interaction, freeDrive = false, setDown = false):
  { type: 'interact', choice?: InteractionChoice } | { type: 'seat' } | 'throw-piece' | 'open-job-board' | 'open-west-print' {
  const option = chosenInteraction(state, player, focus, freeDrive)
  if (!option && inSkiff(player.seat) && canLeaveSkiff(state, player)) return { type: 'seat' }
  if (player.seat && !inSkiff(player.seat)) {
    const winch = setDown && winchOption(state, player)
    if (winch) return { type: 'interact', choice: interactionChoice(winch) }
    const ride = player.vehicle ? state.vehicles[player.vehicle] : state.truck
    if (Math.abs(ride.speed) <= truckSeatSpeed) return { type: 'seat' }
  }
  if (option?.action === 'seat') return { type: 'seat' }
  if (option?.action === 'drop-piece' && !setDown) return 'throw-piece'
  if (!option && !player.casting && printAtShelter(state, player)) return 'open-west-print'
  if (!option) return { type: 'interact' }
  if (option.action === 'job-board') return 'open-job-board'
  return { type: 'interact', choice: interactionChoice(option) }
}
