import { lanternWater } from './assets/geometry/lantern-site.ts'
import { penny as p } from './assets/geometry/penny-post.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './interactions/definition.ts'
import { carriedMaterial } from './materials-work.ts'
import type { Player, Snapshot } from './protocol.ts'
import { nextDawn } from './weather.ts'
import { distance, type Point } from './world.ts'

const banks = 2
export const pennyRepairs = [
  {
    kind: 'wood',
    action: 'carve-keel',
    site: p.cradle,
    place: 'Cradle',
    title: 'Carve a keel',
    condition: 'Carry one timber.',
    label: 'Use one timber · mend the wooden keel',
    ready: (player: Player) => carriedMaterial(player, 'timber') > 0,
  },
  {
    kind: 'sail',
    action: 'sew-sail',
    site: p.loom,
    place: 'Loom',
    title: 'Sew a storm sail',
    condition: 'Kit has lent cloth.',
    label: 'Use Kit’s sailcloth · stitch a storm sail',
    ready: (_: Player, story: PennyPost) => story.loan !== undefined,
  },
] as const
export type Craft = typeof pennyRepairs[number]['kind']
export interface Passage {
  launcher?: string
  receiver?: string
  swimmer?: string
  launched: number
  met: number
  helper?: number
  afloat: boolean
  arrived: number
}
export interface PennyPost {
  asked?: number
  loan?: number
  found?: number
  repair?: { by: number, maker?: string, kind: Craft, at: number }
  runs: number
  first?: Passage
  reply?: number
  print?: number
}

// A travelling letter shares the same position for everyone. Only finished
// crossings are permanent. After closing the host a loose craft returns to its slip.
export interface Mailboat extends Point {
  by: number
  launcher?: string
  swimmer?: string
  vx: number
  course: number
  elapsed: number
  helper?: number
  heading: number
  moored: boolean
}
export const postalActions = {
  'lift-mailboat': 'default',
  'sew-sail': 'default',
  'carve-keel': 'default',
  'send-mailboat': 'default',
  'catch-mailboat': 'default',
} as const satisfies InteractionPolicies
export type PostalAction = keyof typeof postalActions
export function workSurface(at: Point) {
  if (Math.abs(at.x - lanternWater.x) > p.inspection || Math.abs(at.z - lanternWater.z) > p.inspection) return false
  return distance(at, p.loom) < p.workingRadius || distance(at, p.cradle) < p.workingRadius
    || distance(at, lanternWater.grate) < p.screenRadius || distance(at, p.broken) < p.screenRadius
}

const nearSlip = (at: Point) => distance(at, p.start) <= p.landing

export function postLaunch(by: number, x: number): Mailboat {
  return { ...p.start, by, vx: 0, course: x < p.start.x ? -1 : 1, elapsed: 0, heading: Math.PI, moored: false }
}

// The channel widens below the inlet. Wind across the cloth or the weight of
// the timber pulls to a different side. A swimmer's bow wave can steer either.
export function driftLetter(boat: Mailboat, kind: Craft, dt: number, rain: number, people: readonly Player[]) {
  if (boat.moored) return
  const length = p.start.z - p.finish.z
  const u = Math.min(1, (p.start.z - boat.z) / length)
  const sail = kind === 'sail'
  const speed = (sail ? p.running : p.stream) + rain * p.swell
  const wave = Math.sin(Math.PI * u)
  const breeze = Math.sin(boat.elapsed * p.gust) * (sail ? p.windage : p.sway)
  const center = p.start.x * (1 - u) + p.finish.x * u
  const desired = wave * ((boat.course * p.lee) + breeze + (sail ? p.drift : -p.drift))
  let cross = 0
  for (const person of people) {
    if (!person.connected || !person.swimming) continue
    const away = distance(person, boat)
    if (away >= p.lee) continue
    cross += Math.sign(boat.x - person.x) * (p.lee - away) * p.steer
    if (person.id !== boat.by && away < p.intercept && boat.helper === undefined) {
      boat.helper = person.id
      boat.swimmer = person.name || undefined
    }
  }
  const pull = (center + desired - boat.x) * p.turn
  boat.vx += (pull + cross - boat.vx) * dt * p.steer
  const room = p.spread + p.bend * wave
  // The posts turn the current east of the jetty. Ease towards that
  // channel over the last few metres, including in a strong swimmer wake.
  const west = lanternWater.deck.x + lanternWater.deck.w / banks + p.push
  const shoulder = Math.max(0, boat.z - lanternWater.deck.z - lanternWater.deck.d / banks - p.push)
  boat.x = Math.min(center + room, Math.max(west - shoulder, center - room, boat.x + boat.vx * dt))
  boat.heading = Math.atan2(boat.vx, -speed)
  boat.elapsed += dt
  boat.z = Math.max(p.finish.z, boat.z - speed * dt)
  boat.moored = boat.z === p.finish.z
}

function receivesLetter(player: Player, boat: Mailboat) {
  return distance(player, boat) < (boat.moored ? p.landing : p.intercept) && (boat.moored || !nearSlip(boat))
}

export const hasReply = (story: PennyPost, now: number) => story.reply !== undefined && now >= nextDawn(story.reply)

export function mailOptions(state: Snapshot, player: Player): InteractionOption<PostalAction>[] {
  if (player.sleeping || player.onBed || player.seat || player.truckSurface || player.casting) return []
  const story = state.greenLife?.penny
  const { mailboat } = state
  const subject = story?.runs ?? 0
  function at(action: PostalAction, point: Point, label: string): InteractionOption<PostalAction>[] {
    return [{ action, subject, name: 'Penny Post', label, at: aimedAt(point, p.lift), radius: p.push, key: 'E' }]
  }
  if (mailboat && receivesLetter(player, mailboat)) {
    const [option] = at('catch-mailboat', mailboat, mailboat.moored ? 'Open the mailboat' : 'Catch the little boat')
    return [{ ...option, at: { x: mailboat.x, y: lanternWater.level + p.push, z: mailboat.z } }]
  }
  if (player.swimming || !player.grounded) return []
  if (story?.found === undefined) return distance(player, p.broken) <= p.reach ? at('lift-mailboat', p.broken, 'Lift the little blue hull from the grate') : []
  if (!story.repair) {
    for (const repair of pennyRepairs) {
      if (distance(player, repair.site) <= p.reach && repair.ready(player, story)) return at(repair.action, repair.site, repair.label)
    }
  }
  else if (nearSlip(player) && !mailboat) {
    const [option] = at('send-mailboat', p.start, 'Send Penny down the pool · aim from either bank')
    return [{ ...option, at: { ...p.start, y: lanternWater.level + p.lift } }]
  }
  return []
}
