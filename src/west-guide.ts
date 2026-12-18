import { printAtShelter } from './west-arrival.ts'
import { signals } from './assets/geometry/west-signals.ts'
import { bearingWord } from './soaring-guide.ts'
import { bearingDegrees, compassName } from './spotting.ts'
import { westPrint } from './storylines/west-print.ts'
import { westLineLabels, westTrack, type WestTrackStep } from './storylines/west-track.ts'
import type { InteractionChoice } from './interaction-options.ts'
import type { Player, Snapshot } from './protocol.ts'
import { besideWalker, midTrail, westPine, westKit, westHandsFree, westChoices, westBends, westStep, westTarget, westVisitor, westWait, westReachM, earshotM } from './west-walk.ts'
import { distance, type Point } from './world.ts'

const nearPostM = 3

// These four posts descend in x along Headwaters, then leave the road.
// Keep the bend itself in sight until the player reaches it.
function towardBundle(player: Player, at: Point) {
  return signals.approach.find((post) => player.x > post.x && distance(player, post) > nearPostM) ?? at
}

const ringRangeM = 2
const hands = 'Stand with free hands.'
const advice: Partial<Record<WestTrackStep, string>> = {
  road: 'Take Fire Road north. Turn west for Alder Creek, then uphill before the ford. E at the branch and grate.',
  lead: 'From the grate follow the white loops west along the road, then south-west through the trees. E at the two orange rolls.',
  first: 'Walk west past the split pine. Try either white loop at Pine Elbow with E.',
  second: 'Move the first strip if you like. Then go north-west to Rock Turn. E at either loop.',
  call: 'Answer on foot with free hands. Patrol takes Jo to shelter for your crew.',
  meet: 'Follow the trail to the split pine. Press E beside Jo’s lantern.',
  practice: 'Stand with free hands to invite Jo for another walk.',
  patrol: 'Jo is safe. You can walk together in daylight.',
}

function direction(player: Player, at: Point, waypoint: boolean) {
  const metres = Math.round(distance(player, at))
  return !waypoint && metres < ringRangeM ? 'Here' : `${metres} m ${compassName(bearingDegrees(player, at))} · ${bearingWord(player, at)}`
}

type Visitor = NonNullable<ReturnType<typeof westVisitor>>

function scoutTurn(state: Snapshot, player: Player, jo: Visitor) {
  if (!jo.scout || jo.bend === undefined || jo.relay !== undefined || state.westCompanion === player.id) return
  if (jo.waiting || distance(player, jo) > earshotM) return westBends[jo.bend].name
}

function walkHint(state: Snapshot, player: Player, jo: Visitor, turn?: string) {
  if (jo.relay !== undefined) {
    if (state.westSignal?.player === player.id) return jo.moving
      ? 'Stay by the sail until Jo reaches you.'
      : 'Stay by the sail while your partner catches up to Jo.'
    return jo.moving ? `Walk beside Jo. Stay within ${earshotM} m.` : 'Return to the lantern to resume the signal.'
  }

  const wait = westWait(state, player, jo)
  if (wait === 'west-release') return 'Stay here until your partner waves. Press E to walk on instead.'
  if (jo.waiting && state.westCompanion === player.id) return 'Stay by Jo’s lantern until your partner waves.'
  if (turn) return `Press E by the sail at ${turn}. Stay there.`
  if (!besideWalker(player, jo)) return 'Return to the lantern on foot.'
  const walk = `Walk ahead within ${earshotM} m of Jo.`
  if (wait === 'west-hold') return walk + ' Or press E to wait with Jo while your partner scouts ahead.'
  if (jo.bend !== undefined && state.players.some((p) => p.connected && p.id !== player.id)) {
    return walk + ' Or stay beside Jo while your partner presses E at the next sail.'
  }
  return walk
}

function guidance(state: Snapshot, player: Player) {
  const { step, line, reason } = westStep(state)
  const title = westLineLabels[step]
  const jo = westVisitor(state)
  if (jo && (step === 'guide' || step === 'signal')) {
    const waiting = !jo.moving
    const detail = jo.waiting ? 'One of you waits by the lantern. The other goes ahead to the sail.' : line
    const turn = scoutTurn(state, player, jo)
    const blocked = Boolean(turn) && !westHandsFree(state, player)
    const tip = blocked ? `Stand with free hands by the sail at ${turn}.` : walkHint(state, player, jo, turn)
    return { step, jo, turn, line: detail, reason, title: waiting ? 'Jo is waiting' : title, tip, waiting, blocked }
  }
  const atLoop = (step === 'first' || step === 'second')
    && westBends[step === 'first' ? 0 : 1].spots.some((spot) => distance(player, spot) <= westReachM)
  const near = atLoop || (step === 'lead' && distance(player, westKit) <= westReachM)
    || (step === 'meet' && distance(player, westPine) <= westReachM)
  const blocked = (near || step === 'call' || step === 'practice') && !westHandsFree(state, player)
  const tip = blocked ? hands : atLoop ? 'Tie here with E' : reason || advice[step] || ''
  return { step, line, reason, title, tip, waiting: false, atLoop, blocked }
}

// A pin on a bend can be an approach to a different sail or the lantern.
function via(player: Player, at: Point, { step, jo, turn: scout }: ReturnType<typeof guidance>) {
  const turn = westBends.find((bend) => bend.spots.some((spot) => spot === at))
  const pin = at === westPine ? 'the split pine' : at === midTrail ? 'the fork' : turn?.name
  if (!pin) return
  let destination = scout
  if (step === 'first' || step === 'second') destination = westLineLabels[step]
  if (step === 'meet') destination = 'Jo’s lantern'
  if (jo && !scout && !besideWalker(player, jo) && at !== jo.scout) destination = 'Jo’s lantern'
  if (destination && pin !== destination) return `Pass ${pin} on the way to ${destination}.`
}

function completion(state: Snapshot, step: WestTrackStep, blocked: boolean, reason: string) {
  if (!state.greenLife?.west?.print || !['thanks', 'patrol', 'practice'].includes(step)) return
  const done = 'Walk complete! You’re free to explore.'
  if (step === 'practice') return done + (blocked ? ' Stand with free hands for another walk.' : ' Another walk is optional.')
  return reason ? done + ' You can walk again in daylight.' : done
}

export function followWest(state: Snapshot, player: Player) {
  const guide = guidance(state, player)
  const { step, line, reason, title, tip, atLoop, blocked } = guide
  const goal = westTarget(state, player)
  const at = step === 'lead' && goal ? towardBundle(player, goal) : goal
  const waypoint = at && via(player, at, guide)
  const hint = step === 'call' && !blocked ? 'Open Crew guide to answer' : tip || line
  if (completion(state, step, blocked, reason)) {
    const instruction = 'See Jo’s print in Crew guide or keep exploring.'
    return { target: undefined, card: { label: 'WEST TRACK', title: 'Walk complete', detail: line, instruction } }
  }
  const instruction = at && !reason && !atLoop ? direction(player, at, Boolean(waypoint)) + ' · ' + (waypoint || hint) : hint
  return { target: reason ? undefined : at, card: { label: 'WEST TRACK', title, detail: line, instruction } }
}

function guideMessage(state: Snapshot, guide: ReturnType<typeof guidance>, choices: ReturnType<typeof westChoices>) {
  const { step, title, waiting, blocked, reason, tip } = guide
  let message = completion(state, step, blocked, reason) ?? (waiting ? title + '. ' + tip : tip)
  if (choices.some(({ action }) => action === 'west-handover')) message += ' Patrol can finish the walk for your crew.'
  if (!choices.length && state.greenLife?.west?.outing && !blocked) message += ' Stand with free hands for more options.'
  return message
}

export function westGuide(dialog: HTMLDialogElement, act: (choice: InteractionChoice) => void) {
  const text = dialog.querySelector<HTMLElement>('#west-line')!
  const tip = dialog.querySelector<HTMLElement>('#west-tip')!
  const buttons = dialog.querySelector<HTMLElement>('#west-replies')!
  const section = dialog.querySelector<HTMLElement>('#west-guide')!
  const note = dialog.querySelector<HTMLElement>('#guide-note')!
  const print = dialog.querySelector<HTMLDetailsElement>('#west-print')!
  const caption = print.querySelector('figcaption')!
  caption.textContent = westTrack.thanks
  let priorPrint = ''
  let prior = ''
  let priorChoices = ''
  return (state: Snapshot, player: Player, opening = false) => {
    const west = state.greenLife?.west
    // Keep an undiscovered trail below the starter instructions on the first shift.
    if ((west || state.mission === 'complete') && note.firstElementChild !== section) note.prepend(section)
    const guide = guidance(state, player)
    const { step, line, title, tip: hint } = guide
    const edition = west?.print ? [west.print, ...west.strips].join() : ''
    if (edition !== priorPrint) {
      priorPrint = edition
      const art = west && westPrint(west)
      print.hidden = !art
      print.open = false
      if (art) Object.assign(print.querySelector('img')!, art)
    }
    if (opening && printAtShelter(state, player)) print.open = true
    const choices = westChoices(state, player)
    const replies = JSON.stringify(choices)
    const key = JSON.stringify([step, line, title, hint, replies, edition])
    if (key === prior) return
    prior = key
    text.textContent = line
    // Keep the caption with the print even during later practice invitations.
    text.hidden = step === 'thanks' && Boolean(west?.print)
    const message = guideMessage(state, guide, choices)
    if (tip.textContent !== message) tip.textContent = message
    // A pause changes the hint while a player may have a reply focused.
    if (replies === priorChoices) return
    priorChoices = replies
    buttons.replaceChildren(...choices.map(({ action, subject, label }) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      button.onclick = () => {
        act({ action, subject })
        dialog.close()
      }
      return button
    }))
  }
}
