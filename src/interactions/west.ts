import { signals } from '../assets/geometry/west-signals.ts'
import type { Player, Snapshot } from '../protocol.ts'
import { bendMarker, bundleWaiting, besideWalker, westBends, westChoices, westHandsFree, westKit, westPine, westReachM as reachM, westVisitor, westWait } from '../west-walk.ts'
import { distance } from '../world.ts'
import { aimedAt, type InteractionOption, type InteractionPolicies } from './definition.ts'

export const westActions = {
  'west-stop': 'explicit',
  'west-handover': 'explicit',
  'west-move': 'default',
  'west-kit': 'default',
  'west-tie': 'default',
  'west-hold': 'default',
  'west-release': 'default',
  'west-signal': 'default',
  'west-meet': 'default',
  'west-help': 'explicit',
  'west-patrol': 'explicit',
  'west-practice': 'explicit',
} as const satisfies InteractionPolicies
export type WestAction = keyof typeof westActions

const radius = 0.8
const eyeM = 1.3
export function westInteractions(state: Snapshot, player: Player): InteractionOption<WestAction>[] {
  const west = state.greenLife?.west
  if (!west || !westHandsFree(state, player)) return []
  if (bundleWaiting(west)) return distance(player, westKit) > reachM
    ? []
    : [{
        action: 'west-kit',
        name: 'Kit’s bundle',
        key: 'E',
        label: 'Take two strips of sailcloth',
        at: aimedAt(westKit, signals.roll.y),
        radius,
      }]
  const options: InteractionOption<WestAction>[] = []
  if (west.outing && !west.outing.guiding && distance(player, westPine) <= reachM) options.push({
    action: 'west-meet',
    subject: west.revision,
    name: 'Jo',
    key: 'E',
    label: 'Show Jo the way',
    at: aimedAt(westPine, eyeM),
    radius,
  })
  const jo = westVisitor(state)
  if (player.id !== state.westCompanion && jo?.scout && jo.bend !== undefined && jo.relay === undefined && distance(player, jo.scout) <= reachM
    && state.players.some((p) => p.id !== player.id && besideWalker(p, jo))) options.push({
    action: 'west-signal',
    subject: west.revision * westBends.length + jo.bend,
    name: westBends[jo.bend].name,
    key: 'E',
    label: 'Wave Jo over to this sail',
    at: aimedAt(jo.scout, signals.ring.y),
    radius,
  })
  const wait = westWait(state, player, jo)
  if (wait && jo && jo.bend !== undefined && !options.length) options.push({
    action: wait,
    subject: west.revision * westBends.length + jo.bend,
    name: 'Jo',
    key: 'E',
    label: wait === 'west-hold' ? 'Wait with Jo' : 'Walk on',
    at: aimedAt(jo, eyeM),
    radius,
  })
  for (const reply of westChoices(state, player)) options.push({ ...reply, name: 'West track', key: '' })
  for (let bend = 0; bend < westBends.length; bend++) {
    const move = west.strips[bend] !== null
    const { spots, name } = westBends[bend]
    spots.forEach((point, index) => {
      if (bendMarker(west, bend, index) === 'loop' && distance(player, point) <= reachM) options.push({
        action: move ? 'west-move' : 'west-tie',
        name,
        key: 'E',
        label: (move ? 'Move strip ' : 'Tie a strip ') + (index ? 'after the turn' : 'before the turn'),
        at: aimedAt(point, signals.ring.y),
        radius,
        subject: west.revision * spots.length + index,
      })
    })
  }
  return options
}
