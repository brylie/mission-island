import { goldfinch as g } from '../src/assets/geometry/goldfinch.ts'
import { cleanCrewName } from '../src/crew-appearance.ts'
import { canFindNell, cartHandle, cartPose, echoAge, emptyCart, emptySong, inMarket, inReach, nellRequest, nellThanks, rollCart } from '../src/goldfinch.ts'
import { firstGreen } from '../src/green-life.ts'
import { heldItem } from '../src/interactions/cargo.ts'
import { practiceStopSpeedMps, practiceStopXp } from '../src/learner-vehicles.ts'
import type { Player, Snapshot } from '../src/protocol.ts'
import { canWalkAt } from '../src/simulation/movement.ts'
import { goldfinchStory } from '../src/storylines/scenes.ts'
import { walkingHeight } from '../src/terrain.ts'
import { motionTime } from '../src/weather.ts'
import { distance, type Point } from '../src/world.ts'
import { firstConcert, ines } from '../src/worlds/starter/residents/ines.ts'
import { stowTool, type CrewBroadcast, type CrewMember } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'
import type { MusicAction } from '../src/goldfinch.ts'
import type { createResidents } from './residents.ts'

function signed(player: Player) {
  return { id: player.id, name: cleanCrewName(player.name) || 'Crew ' + (player.id + 1) }
}

export function signalNell(state: Snapshot, player: Player, gear: string, notify: CrewBroadcast) {
  const song = state.greenLife?.song
  if (!canFindNell(song, state.islandTime) || song.free !== undefined || !state.handcart) return
  const here = cartPose(song)
  if (gear === 'radio' && song.told !== undefined && !song.found) {
    notify({ type: 'green-news', text: 'Ines · Try the first culvert on the Highwood road. Nell said something about a yellow scarf.' })
  }
  if (gear !== 'whistle' || distance(player, here) > g.reply || echoAge(state) < g.call) return
  state.handcart.reply = motionTime(state)
  song.answered ??= signed(player)
  const north = here.z > player.z ? 'north' : 'south'
  const east = here.x > player.x ? 'east' : 'west'
  const side = Math.abs(here.z - player.z) < g.sight ? east : Math.abs(here.x - player.x) < g.sight ? north : north + east
  notify({ type: 'green-news', text: 'Three notes answer ' + signed(player).name + ' from the ' + side + ' · a yellow scarf in the pines' })
}

// A throw that reaches the wheel lets Nell reeve a second line. The bag
// remains a normal recoverable piece of gear, including after a missed throw.
export function drawLine(state: Snapshot, player: Player, landing: Point, notify: CrewBroadcast) {
  const song = state.greenLife?.song
  if (!canFindNell(song, state.islandTime) || song.free !== undefined || song.line || distance(player, landing) < g.slack || distance(landing, cartPose(song)) > g.touch) return
  const first = !song.found
  song.found ??= signed(player)
  song.line = signed(player)
  notify({ type: 'green-news', text: first ? nellRequest : 'Nell · Got it! I’ve doubled the ropes. Pull toward the planks.' })
}

function available(player: Player, state: Snapshot, anchor: Point) {
  return player.connected && !player.seat && !player.sleeping && !player.swimming && !player.truckSurface
    && !player.onBed && !player.casting && !heldItem(state, player) && distance(player, anchor) <= g.letGo
    && state.farmWork.barrow?.handler !== player.id
}

// When a partner pauses on the path, the moving case gently nudges
// them along its rim. Resolve at the axle, before the next player step.
function keepClear(state: Snapshot, at: Point, slack: Map<number, Point>) {
  for (const p of state.players) {
    if (!p.connected || p.seat || !p.grounded || p.swimming || p.truckSurface || p.sleeping) continue
    const d = distance(p, at)
    if (d >= g.space || !d) continue
    const scale = g.space / d
    const edge = { x: at.x + (p.x - at.x) * scale, z: at.z + (p.z - at.z) * scale }
    if (!canWalkAt(edge, g.room, 0)) continue
    // A nudge from the case is not the waiting player's own first step.
    const end = state.handcart?.grips.indexOf(p.id)
    if (end !== undefined && slack.has(end)) slack.set(end, edge)
    Object.assign(p, edge, { y: walkingHeight(edge) })
  }
}

function parked(state: Snapshot) {
  const truck = state.vehicles.pickup
  if (Math.abs(truck.speed) > practiceStopSpeedMps || distance(truck, g.verge) > g.parking) return
  return state.players.find((p) => p.connected && p.seat === 'driver' && p.vehicle === 'pickup')
}

export function createGoldfinch(state: Snapshot, notify: CrewBroadcast, keep: ReturnType<typeof createResidents>['keep'], checkpoint?: () => void) {
  const life = state.greenLife ??= firstGreen()
  const song = life.song ??= emptySong()
  const cart = state.handcart = emptyCart()
  const slack = new Map<number, Point>()
  function news(text: string) {
    notify({ type: 'green-news', text })
    checkpoint?.()
  }
  // A report can move the cart while the rescue tune is still sounding.
  // Leave the woods tune and crank cooldowns behind on either arrival path.
  let arrived = inMarket(song, state.islandTime)
  function arrive() {
    if (arrived || !inMarket(song, state.islandTime)) return
    arrived = true
    delete cart.reply
    delete cart.chorus
    delete cart.winding
  }
  function market(member: CrewMember) {
    song.told ??= member.player.id
    if (goldfinchStory.ready('ines-goldfinch', song, state.islandTime) && song.home === undefined) {
      song.home = state.islandTime
      arrive()
      keep(ines, firstConcert, member.player.id)
    }
    checkpoint?.()
  }

  const interactions: InteractionHandlers<MusicAction> = {
    'meet-nell'({ player }) {
      song.found ??= signed(player)
      cart.reply = motionTime(state)
      news(nellRequest)
    },
    'take-trace'(member, end) {
      const { player } = member
      const first = !song.found
      song.found ??= signed(player)
      stowTool(member)
      cart.grips[end] = player.id
      slack.set(end, { x: player.x, z: player.z })
      if (first) news(nellRequest)
      else member.notify?.({ type: 'green-news', text: 'Nell · W toward the planks. A and D steer around the roots.' })
    },
    'drop-trace'(_, end) {
      cart.grips[end] = null
      checkpoint?.()
    },
    'turn-handle'(member, part) {
      const { player } = member
      if (inMarket(song, state.islandTime)) {
        stowTool(member)
        if (inReach(player)) player.heading = Math.PI
      }
      const winders = cart.winding ??= g.handles.map(() => null)
      const other = winders.indexOf(player.id)
      if (other >= 0) winders[other] = null
      winders[part] = player.id
      if (part) cart.chorus = motionTime(state)
      else cart.reply = motionTime(state)
    },
  }

  function tick(dt: number) {
    if (song.home !== undefined) arrive()
    if (!canFindNell(song, state.islandTime) || song.free !== undefined) return
    if (!song.driver && goldfinchStory.ready('goldfinch:pickup', song, state.islandTime)) {
      const driver = parked(state)
      if (driver) {
        song.driver = signed(driver)
        driver.drivingXp = { ...driver.drivingXp, rescue: (driver.drivingXp?.rescue ?? 0) + practiceStopXp }
        news(song.driver.name + ' · +' + practiceStopXp + ' emergency XP · Listen on the southwest bank')
      }
    }
    if (!goldfinchStory.ready('goldfinch:pull', song, state.islandTime)) return
    if (!cart.speed && cart.grips.every((id) => id === null)) return
    const walkers = cart.grips.map((id, end) => {
      const player = state.players.find((p) => p.id === id)
      if (player && available(player, state, cartHandle(song, end))) {
        const start = slack.get(end)
        if (start && distance(player, start) < g.takeUp) return undefined
        slack.delete(end)
        return player
      }
      cart.grips[end] = null
      return undefined
    })
    const pushing = rollCart(song, cart, walkers, dt)
    walkers.forEach((p, index) => {
      if (p && pushing[index] && !song.hands.some((hand) => hand.id === p.id)) song.hands.push(signed(p))
    })
    if (pushing.every(Boolean)) song.duet = true
    if (cart.speed || walkers.some(Boolean)) keepClear(state, cartPose(song), slack)
    if (song.along < g.stage) return
    song.free = state.islandTime
    cart.grips.fill(null)
    cart.speed = 0
    cart.reply = motionTime(state)
    news(nellThanks)
  }
  return { interactions, market, tick }
}
