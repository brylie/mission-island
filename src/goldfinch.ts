import { goldfinch as g, organKit } from './assets/geometry/goldfinch.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './interactions/definition.ts'
import type { Player, Snapshot } from './protocol.ts'
import { goldfinchLines, goldfinchStory, searchKnown } from './storylines/scenes.ts'
import { motionTime } from './weather.ts'
import { distance, offset, type Point } from './world.ts'

export const inesLead = goldfinchLines.lead
export const nellRequest = 'Nell · ' + goldfinchLines.request
export const nellThanks = 'Nell · ' + goldfinchLines.thanks

export interface Singer { id: number, name: string }
export interface RoadSong {
  told?: number
  answered?: Singer
  driver?: Singer
  found?: Singer
  line?: Singer
  hands: Singer[]
  along: number
  across: number
  trail?: number[]
  duet?: true
  free?: number
  home?: number
}
export function songStarted(song: RoadSong | undefined): song is RoadSong {
  return !!song && searchKnown(song)
}

export function canFindNell(song: RoadSong | undefined, now: number): song is RoadSong {
  return !!song && goldfinchStory.ready('goldfinch:find', song, now)
}

export interface Handcart {
  grips: (number | null)[]
  speed: number
  reply?: number
  chorus?: number
  winding?: (number | null)[]
}

export const emptySong = (): RoadSong => ({ hands: [], along: 0, across: 0 })
export const emptyCart = (): Handcart => ({ grips: g.handles.map(() => null), speed: 0 })

export const musicActions = { 'take-trace': 'default', 'drop-trace': 'default', 'meet-nell': 'default', 'turn-handle': 'default' } as const satisfies InteractionPolicies
export type MusicAction = keyof typeof musicActions
export const nellAt = offset(g.hollow, g.nell.x, g.nell.z)

export function onTrack(point: Point) {
  const x = point.x - g.hollow.x, z = point.z - g.hollow.z
  const { margin, start, end } = organKit.ruts
  if (Math.abs(x) > end || Math.abs(z) > end) return false
  const u = Math.sin(g.hollow.heading), v = Math.cos(g.hollow.heading)
  const along = x * u + z * v, side = Math.abs(x * v - z * u - g.offset)
  if (along < -margin || along > end) return false
  return along >= start ? side < g.axle + g.rail : Math.abs(side - g.axle) < margin
}

export function cartPose(song: Pick<RoadSong, 'along' | 'across'>) {
  return { ...offset(g.hollow, g.offset + song.across, song.along), heading: g.hollow.heading }
}
export function cartHandle(song: RoadSong, end: number) {
  return offset(cartPose(song), g.handles[end], g.pad)
}

// Each flexible trace pulls along the line from its ring to the walker.
// Slack is harmless. Differential tension lets a partner guide the axle
// around the lip. The chocks catch when everyone stops pulling.
function strain(anchor: Point, walker: Point, doubled: boolean) {
  const d = distance(anchor, walker)
  if (d <= g.slack || d > g.letGo) return { forward: 0, side: 0 }
  const pull = Math.min(g.maxPull, (d - g.slack) * g.spring) * (doubled ? g.pulley : 1)
  const angle = Math.atan2(walker.x - anchor.x, walker.z - anchor.z) - g.hollow.heading
  return { forward: Math.max(0, pull * Math.cos(angle)), side: pull * Math.sin(angle) }
}

export function snag(song: RoadSong) {
  const lip = g.ruts.find(({ at }) => Math.abs(song.along - at) < g.bog)
  if (!lip) return
  const room = Math.max(0, Math.min(1, -song.across * lip.side / g.bite))
  return { ...lip, room }
}
function cartAdvice(song: RoadSong) {
  const lip = snag(song)
  if (!lip) return 'Pull toward the boards'
  if (lip.room > g.lip) return 'Wheel clear · keep pulling'
  return lip.side < 0 ? 'Left wheel sticks · steer right' : 'Right wheel sticks · steer left'
}

export function rollCart(song: RoadSong, cart: Handcart, walkers: readonly (Point | undefined)[], dt: number) {
  const efforts = walkers.map((walker, end) => walker && strain(cartHandle(song, end), walker, Boolean(song.line)))
  let forward = 0, side = 0
  for (const effort of efforts) {
    if (!effort) continue
    forward += effort.forward
    side += effort.side
  }
  // The left and right hub meet different roots. A good line lifts
  // a wheel clear. Straight ahead works, but the wheel will climb slowly.
  const stuck = snag(song)
  const drag = stuck ? g.friction * (1 - stuck.room) : 0
  const working = Math.max(0, forward - g.slip)
  const speed = Math.min(g.maxSpeed, working * g.pace * (1 - drag))
  cart.speed += (speed - cart.speed) * dt * g.drag
  if (cart.speed < g.nudge && !speed) cart.speed = 0
  song.along = Math.min(g.stage, song.along + cart.speed * dt)
  const before = song.across
  const drift = side * g.steer - song.across * cart.speed * g.stop
  song.across = Math.max(-g.spread, Math.min(g.spread, song.across + drift * dt))
  // Keep the wheel path in centimetres, one sample per short stretch.
  // The host, a crew joining later and a replay all see the same tracks.
  const trail = song.trail ??= []
  while (trail.length * g.mark.gap <= song.along && trail.length * g.mark.gap <= organKit.ruts.start) {
    trail.push(Math.round(song.across * g.mark.precision))
  }
  const shifted = song.across - before
  return efforts.map((effort) => Boolean(effort && (
    (working > 0 && effort.forward > 0)
    || (Math.abs(side) > g.slip && effort.side * shifted > 0)
  )))
}

export function inMarket(song: RoadSong | undefined, now: number) {
  return !!song && goldfinchStory.ready('goldfinch:duet', song, now)
}

export function playingAt(state: Snapshot) {
  const song = state.greenLife?.song
  if (!canFindNell(song, state.islandTime)) return
  return inMarket(song, state.islandTime) ? g.market : cartPose(song)
}

export function echoAge(state: Snapshot) {
  return motionTime(state) - (state.handcart?.reply ?? -Infinity)
}

export function musicCaption(state: Snapshot, player: Player) {
  if (distance(player, g.market) > g.touch) return
  const frame = songFrame(state)
  if (!frame) return
  const { atMarket, bass, treble } = musicPhase(frame)
  if (!atMarket) return
  if (bass < g.call && treble < g.call) return 'Goldfinch · Low and high together'
  if (bass < g.call) return 'Goldfinch · Low part'
  if (treble < g.call) return 'Goldfinch · High part'
}

function canAskNell(song: RoadSong, player: Player) {
  return !song.found && distance(nellAt, player) <= g.touch
}

function standing(player: Player) {
  return player.grounded && !player.onBed && !player.truckSurface && !player.casting
}

export function songOptions(state: Snapshot, player: Player): InteractionOption<MusicAction>[] {
  const song = state.greenLife?.song
  const cart = state.handcart
  if (!cart || !canFindNell(song, state.islandTime) || !standing(player)) return []
  const at = cartPose(song)
  function action(kind: MusicAction, label: string, point: Point, subject = 0): InteractionOption<MusicAction> {
    return { action: kind, subject, label, name: 'Goldfinch', key: 'E', at: aimedAt(point, g.towHeight), radius: g.pad }
  }
  if (inMarket(song, state.islandTime)) {
    if (distance(player, g.market) > g.touch) return []
    const descant = player.x > g.market.x
    const age = motionTime(state) - ((descant ? cart.chorus : cart.reply) ?? -Infinity)
    if (age < g.call) return []
    const label = descant ? 'Play high · blue crank' : 'Play low · red crank'
    return [action('turn-handle', label, g.market, descant ? 1 : 0)]
  }
  if (song.free !== undefined) {
    return distance(at, player) < g.touch && echoAge(state) > g.call
      ? [action('turn-handle', song.home === undefined ? 'Crank a tune · then tell Ines at the market' : 'One last tune before market day', at)]
      : []
  }
  const grip = cart.grips.indexOf(player.id)
  if (grip >= 0) {
    const advice = cartAdvice(song)
    return [{ ...action('drop-trace', 'Let go · ' + advice, cartHandle(song, grip), grip), at: undefined }]
  }
  const options: InteractionOption<MusicAction>[] = []
  if (canAskNell(song, player)) options.push(action('meet-nell', 'Ask Nell what happened', nellAt))
  for (const [end, holder] of cart.grips.entries()) {
    const point = cartHandle(song, end)
    if (holder === null && distance(player, point) <= g.touch) options.push(action('take-trace', 'Take the ' + (end ? 'blue' : 'red') + ' rope · pull to the planks', point, end))
  }
  return options.sort((a, b) => distance(a.at!, player) - distance(b.at!, player))
}

// Catch a step at the front board, even with a long running pace.
// Coming from beside or inside an old footprint must still allow exit.
export function footboardStep(start: Point, target: Point) {
  const c = organKit.keysAtMarket
  const lip = g.market.z + c.threshold
  if (start.z >= lip && target.z < lip && Math.abs(start.x - g.market.x) <= c.clearance) return { x: target.x, z: lip }
  return target
}

export function blockedByOrgan(centre: Point, start: Point, p: Point) {
  if (distance(p, centre) < g.space && distance(p, centre) < distance(start, centre)) return true
  if (centre !== g.market) return false
  const c = organKit.keysAtMarket
  function inside(at: Point) {
    return Math.min(c.clearance - Math.abs(at.x - g.market.x), c.threshold - (at.z - g.market.z), at.z - g.market.z)
  }
  return inside(p) > 0 && inside(p) > inside(start)
}

export function inReach(player: Point) {
  const c = organKit.keysAtMarket
  const side = Math.abs(player.x - g.market.x)
  return Math.abs(side - c.reachX) <= c.width && Math.abs(player.z - g.market.z - c.reachZ) <= c.depth
}

// The two starter cords work on the same pins as the hauling ropes.
// The tune can finish by itself if a performer turns away or walks off.
export function windingPart(state: Snapshot, player: Player) {
  const song = state.greenLife?.song, cart = state.handcart
  if (!cart?.winding || !song || !inMarket(song, state.islandTime)) return
  const part = cart.winding.indexOf(player.id)
  if (part < 0 || !player.connected || player.seat || !standing(player) || player.equipped || player.swimming || player.sleeping) return
  const age = motionTime(state) - ((part ? cart.chorus : cart.reply) ?? -Infinity)
  if (age < 0 || age >= g.call || distance(player, g.market) > g.touch || (player.x > g.market.x) !== Boolean(part)) return
  const pin = offset(g.market, g.handles[part], g.pad)
  const facing = Math.sin(player.heading) * (pin.x - player.x) + Math.cos(player.heading) * (pin.z - player.z)
  if (facing <= 0 || state.items.some((item) => item.holder === player.id)) return
  const c = organKit.keysAtMarket
  const direct = inReach(player) && Math.cos(player.heading) < -Math.cos(c.yaw)
  return { part, age, hand: direct ? part : 0, direct }
}

export interface MusicFrame {
  watching?: Point
  rehearsal?: boolean
  pulls?: (number | undefined)[]
  whistle?: number
  song: RoadSong
  cart: Handcart
  now: number
  time: number
  hour: number
}

export function songFrame(state?: Snapshot): MusicFrame | undefined {
  const song = state?.greenLife?.song, cart = state?.handcart
  if (!state || !canFindNell(song, state.islandTime) || !cart) return
  const pulls = cart.winding?.map((id) => {
    const actor = state.players.find((p) => p.id === id)
    return actor && windingPart(state, actor)?.direct === false ? actor.id : undefined
  })
  const at = inMarket(song, state.islandTime) ? g.musician : nellAt
  const nearby = state.players.filter((p) => p.connected && !p.seat && distance(p, at) < g.sight)
  const players = nearby.filter((p) => windingPart(state, p) || cart.grips.includes(p.id))
  const listeners = players.length ? players : nearby
  const watching = listeners.length
    ? {
        x: listeners.reduce((sum, p) => sum + p.x, 0) / listeners.length,
        z: listeners.reduce((sum, p) => sum + p.z, 0) / listeners.length,
      }
    : undefined
  return { song, cart, pulls, watching, now: state.islandTime, time: motionTime(state), hour: state.weather.hour }
}

// The organ's two separate cranks play complementary parts. Without visitors
// Nell tries a few notes in the woods and occasionally plays at the market.
export function musicPhase({ song, cart, now, time, hour }: MusicFrame) {
  const atMarket = inMarket(song, now)
  const open = !atMarket || (hour >= g.open && hour < g.closes)
  const bass = time - (cart.reply ?? -Infinity)
  const treble = time - (cart.chorus ?? -Infinity)
  const quiet = Math.min(bass, treble) > g.call
  const gap = atMarket ? g.encorePeriod : g.idlePeriod
  const idle = time % gap
  const calling = open && quiet && (atMarket || song.free === undefined) ? idle : Infinity
  return { atMarket, open, bass, treble, calling }
}
