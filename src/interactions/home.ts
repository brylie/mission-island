import { campBeds, inCamp } from '../curiosity-sites.ts'
import { fold } from '../assets/geometry/sky-fold.ts'
import { blankets, foldFloor, steppingOn } from '../sky-fold.ts'
import { berthAlmanac } from '../lantern-moon.ts'
import { berths, besideBerth } from '../boat-loft.ts'
import { clothingCounter, market } from '../farm.ts'
import { carryingBasket } from '../farmstead.ts'
import { heldItem } from './cargo.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { canWaitForEvening, isNight } from '../weather.ts'
import { cottageDoor, crewHomes, distance } from '../world.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'

const chestReach = 2
const doorReach = 1.45
const wardrobeReach = 1.45
const clothingCounterReach = 2.15
const wardrobeTargetRadius = 0.6
const clothingCounterTargetRadius = 0.7
const doorTargetHeight = 1.2
const doorTargetRadius = 0.7
const chestTargetHeight = 0.4
const chestTargetRadius = 0.55

export const homeActions = {
  'open-wardrobe': 'default',
  'open-clothing-counter': 'default',
  'sleep': 'default',
  'wait-for-dusk': 'default',
  'chest': 'default',
  'welcome-note': 'default',
} as const satisfies InteractionPolicies
export type HomeAction = keyof typeof homeActions

export function atHomeChest(player: Player) {
  const home = crewHomes[player.id]
  return !player.seat && player.grounded && !player.onBed && home && distance(home.chest, player) < chestReach
}

export function atHomeDoor(player: Player) {
  const home = crewHomes[player.id]
  if (!home || player.seat || !player.grounded || player.onBed) return false
  const gap = distance(player, cottageDoor(home))
  return gap < doorReach && gap < distance(player, home.chest)
}

function canBrowseClothing(player: Player) {
  return player.grounded && !player.seat && !player.onBed && !player.swimming && !player.sleeping && !player.truckSurface
}

function atHomeWardrobe(player: Player) {
  const home = crewHomes[player.id]
  if (!home || !canBrowseClothing(player)) return false
  const gap = distance(player, home.wardrobe)
  return gap < wardrobeReach && gap < distance(player, cottageDoor(home))
}

function atClothingCounter(player: Player) {
  return canBrowseClothing(player) && distance(player, clothingCounter) < clothingCounterReach
}

// A counter page may still be open when the player starts handling a load.
export function canBuyClothing(state: Snapshot, player: Player) {
  return atClothingCounter(player) && !heldItem(state, player) && !carryingBasket(state.basket, player.id)
    && state.farmWork.barrow?.handler !== player.id && !state.handcart?.grips.includes(player.id)
}

function clothingInteraction(player: Player) {
  if (atHomeWardrobe(player)) return 'open-wardrobe'
  if (atClothingCounter(player) && distance(player, clothingCounter) < distance(player, market)) return 'open-clothing-counter'
}

function restPlaces(state: Snapshot, player: Player) {
  const options: InteractionOption<HomeAction>[] = []
  const home = crewHomes[player.id]
  const bunk = berths[player.id]
  const dusk = canWaitForEvening(state.weather.hour)
  if (bunk && (dusk || isNight(state.weather.hour)) && canBrowseClothing(player) && besideBerth(player, bunk)) {
    options.push({ action: dusk ? 'wait-for-dusk' : 'sleep', key: 'E', label: dusk ? 'Rest until evening' : 'Bed down together in the loft', name: home.name + ' berth · ' + berthAlmanac(state.islandTime), at: aimedAt(bunk, bunk.h), radius: doorTargetRadius })
  }
  if (foldFloor(player) !== undefined && canBrowseClothing(player) && steppingOn(player) < 0) {
    const roll = blankets.find((at) => Math.abs(player.z - at.z) <= fold.bed.z && besideBerth(player, at))
    if (roll) options.push({ action: dusk ? 'wait-for-dusk' : 'sleep', key: 'E', label: dusk ? 'Camp until evening' : 'Sleep under the rock until dawn', name: 'Westfell · ' + berthAlmanac(state.islandTime), at: aimedAt(roll, roll.h), radius: doorTargetRadius })
  }
  if (inCamp(player) && canBrowseClothing(player)) {
    const roll = campBeds.find((at) => besideBerth(player, at))
    if (roll) options.push({ action: dusk ? 'wait-for-dusk' : 'sleep', key: 'E', label: dusk ? 'Watch for evening' : 'Stay for sunrise', name: 'Mountain Camp · ' + berthAlmanac(state.islandTime), at: aimedAt(roll, roll.h), radius: doorTargetRadius })
  }
  return options
}

export function homeInteractions(state: Snapshot, player: Player): InteractionOption<HomeAction>[] {
  const home = crewHomes[player.id]
  const options: InteractionOption<HomeAction>[] = []
  const clothing = clothingInteraction(player)
  if (clothing === 'open-wardrobe') {
    options.push({ action: clothing, key: 'E', label: 'Open your wardrobe', name: 'Wardrobe', at: aimedAt(home.wardrobe, 1), radius: wardrobeTargetRadius })
  }
  else if (clothing) {
    options.push({ action: clothing, key: 'E', label: 'Browse the clothing counter', name: 'Clothing counter', at: aimedAt(clothingCounter, 1), radius: clothingCounterTargetRadius })
  }
  options.push(...restPlaces(state, player))
  const ownDoor = atHomeDoor(player)
  if (ownDoor && isNight(state.weather.hour)) {
    options.push({ action: 'sleep', key: 'E', label: 'Turn in for the night', name: 'Your door', at: aimedAt(cottageDoor(home), doorTargetHeight), radius: doorTargetRadius })
  }
  if (!ownDoor && atHomeChest(player)) {
    const label = !player.starterSeedClaimed
      ? (player.inventory.length ? 'Collect starter carrot seed' : 'Take tools and a carrot seed')
      : player.inventory.length ? 'Store tools' : 'Take starter tools'
    options.push({ action: 'chest', key: 'E', label, name: 'Your tool chest', at: aimedAt(home.chest, chestTargetHeight), radius: chestTargetRadius })
  }
  return options
}

export function welcomeNote(state: Snapshot, player: Player): InteractionOption<HomeAction>[] {
  if (!atHomeDoor(player) || isNight(state.weather.hour)) return []
  return [{
    action: 'welcome-note',
    key: 'E',
    label: 'Read your welcome note',
    name: 'Your door',
    at: aimedAt(cottageDoor(crewHomes[player.id]), doorTargetHeight),
    radius: doorTargetRadius,
  }]
}
