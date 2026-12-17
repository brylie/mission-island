import { signals } from './assets/geometry/west-signals.ts'
import { bearingWord } from './soaring-guide.ts'
import { bearingDegrees, compassName } from './spotting.ts'
import { westPrint } from './storylines/west-print.ts'
import { westLineLabels, westTrack, type WestTrackStep } from './storylines/west-track.ts'
import type { InteractionChoice } from './interaction-options.ts'
import type { Player, Snapshot } from './protocol.ts'
import { westChoices, westBends, westStep, westTarget, westVisitor, westWait, westReachM, earshotM } from './west-walk.ts'
import { distance, type Point } from './world.ts'

const nearPostM = 3

// These four posts descend in x along Headwaters, then leave the road.
// Keep the bend itself in sight until the player reaches it.
function towardBundle(player: Player, at: Point) {
  return signals.approach.find((post) => player.x > post.x && distance(player, post) > nearPostM) ?? at
}

const ringRangeM = 2
const advice: Partial<Record<WestTrackStep, string>> = {
  road: 'Take Fire Road north. Turn west for Alder Creek, then uphill before the ford. E at the branch and grate.',
  lead: 'From the grate follow the white loops west along the road, then south-west through the trees. E at the two orange rolls.',
  first: 'Walk west past the old triangles. Try either white loop at Pine Elbow with E.',
  second: 'Move the first strip if you like. Then go north-west to Rock Turn. E at either loop.',
  call: 'Answer on foot with free hands. Patrol takes Jo to shelter for your crew.',
  meet: 'Follow the sails west from the bundle. Press E beside Jo’s lantern.',
  practice: 'Stand with free hands to invite Jo for another walk.',
  thanks: 'Look for the spare strip at the shelter.',
  patrol: 'Look for the spare strip at the shelter.',
}

function direction(player: Player, at: Point) {
  const metres = Math.round(distance(player, at))
  return metres < ringRangeM ? 'Here' : `${metres} m ${compassName(bearingDegrees(player, at))} · ${bearingWord(player, at)}`
}

function walkHint(state: Snapshot, player: Player, jo: NonNullable<ReturnType<typeof westVisitor>>) {
  if (jo.relay !== undefined) {
    if (state.westSignal?.player === player.id) return jo.moving
      ? 'Stay by the sail until Jo reaches you.'
      : 'Stay by the sail while your partner catches up to Jo.'
    return jo.moving ? `Walk beside Jo. Stay within ${earshotM} m.` : 'Return to the lantern to resume the signal.'
  }

  const wait = westWait(state, player, jo)
  if (wait === 'west-release') return 'Stay here until your partner waves. Press E to walk on instead.'
  if (jo.waiting && state.westCompanion === player.id) return 'Stay by Jo’s lantern until your partner waves.'
  if (jo.scout && jo.bend !== undefined && (jo.waiting || distance(player, jo) > earshotM)) {
    return `Press E with free hands by the sail at ${westBends[jo.bend].name}. Stay there.`
  }
  const walk = `Walk ahead within ${earshotM} m of Jo.`
  if (!jo.accompanied) return 'Return to the lantern on foot. ' + walk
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
    return { step, line: detail, reason, title: waiting ? 'Jo is waiting' : title, tip: walkHint(state, player, jo), waiting }
  }
  const atLoop = (step === 'first' || step === 'second')
    && westBends[step === 'first' ? 0 : 1].spots.some((spot) => distance(player, spot) <= westReachM)
  const tip = atLoop ? 'Tie here with E' : reason || advice[step] || ''
  return { step, line, reason, title, tip, waiting: false, atLoop }
}

export function followWest(state: Snapshot, player: Player) {
  const { step, line, reason, title, tip, atLoop } = guidance(state, player)
  const goal = westTarget(state, player)
  const at = step === 'lead' && goal ? towardBundle(player, goal) : goal
  const hint = step === 'call' ? 'Open Crew guide to answer' : tip || line
  const instruction = at && !reason && !atLoop ? direction(player, at) + ' · ' + hint : hint
  return { target: reason ? undefined : at, card: { label: 'WEST TRACK', title, detail: line, instruction } }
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
  return (state: Snapshot, player: Player) => {
    const west = state.greenLife?.west
    // Keep an undiscovered trail below the starter instructions on the first shift.
    if ((west || state.mission === 'complete') && note.firstElementChild !== section) note.prepend(section)
    const { step, line, title, waiting, tip: hint } = guidance(state, player)
    const edition = west?.print ? [west.print, ...west.strips].join() : ''
    if (edition !== priorPrint) {
      priorPrint = edition
      const art = west && westPrint(west)
      print.hidden = !art
      print.open = false
      if (art) Object.assign(print.querySelector('img')!, art)
    }
    const choices = westChoices(state, player)
    const replies = JSON.stringify(choices)
    const key = JSON.stringify([step, line, title, hint, replies, edition])
    if (key === prior) return
    prior = key
    text.textContent = line
    // Keep the caption with the print even during later practice invitations.
    text.hidden = step === 'thanks' && Boolean(west?.print)
    tip.textContent = waiting ? title + '. ' + hint : hint
    if (choices.some(({ action }) => action === 'west-handover')) tip.textContent += ' Patrol can finish the walk for your crew.'
    if (!choices.length && state.greenLife?.west?.outing) tip.textContent += ' Stand with free hands for more options.'
    tip.hidden = !tip.textContent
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
