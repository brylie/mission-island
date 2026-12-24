import { loft as stage } from './assets/geometry/boat-loft.ts'
import { crewHomes, distance } from './world.ts'
import type { Snapshot } from './protocol.ts'
import { pennyGuide } from './penny-story.ts'
import { urgentCallout } from './odd-jobs.ts'

const stoop = 8
const unloading = 3.8
const loftReach = 12
const invitation = 'A NOTE FROM MARA'
const route = 'Between the cottages, then left to the boat loft. I’m at the fishing dock across the road. — Mara'

function busy(state: Snapshot, local: Snapshot['players'][number]) {
  return local.seat || local.sleeping || state.jobs.active || urgentCallout(state) || state.mission !== 'delivery'
    || state.items.some((item) => item.onBed || item.delivered || item.holder !== null)
}

const nearFreight = (state: Snapshot, local: Snapshot['players'][number]) =>
  state.items.some((item) => item.kind === 'crate' && distance(item, local) < unloading)

export function homeLetter(state: Snapshot, id: number) {
  const local = state.players.find((player) => player.id === id)
  const home = crewHomes[id]
  if (!local || !home || busy(state, local)) return
  const story = state.greenLife?.penny
  const loft = state.greenLife?.lantern
  const gap = distance(home.chest, local)
  if (gap > stoop && distance(stage, local) > loftReach) return
  const guide = pennyGuide(state)
  if (story ? !guide || gap > stoop : nearFreight(state, local)) return
  const led = Boolean(loft?.voyages)
  const isHere = gap < stoop
  const greeting = led ? 'I saw your lights!' : isHere ? 'Can you light our boat?' : 'Take a line each'
  const note = led
    ? 'I have a story for you. Come south past the depot to the little fishing dock. — Mara'
    : isHere ? route : 'Match each brass bead to its diamond. E ties a line so you can swap ends.'
  return {
    label: guide ? 'FROM THE DOCK' : invitation,
    title: guide?.title ?? greeting,
    instruction: guide?.detail ?? note,
    detail: guide?.next ?? 'The depot can wait. Take crates east to Seabrook whenever you like.',
  }
}

// A player may carry a lead on screen without changing the crew’s job.
// Both the current position and the crew's progress shape the short reminder.
const westSlope = -238
const lastTurn = -277
const ford = -399
const upperPool = 255
const inland = 17

function outbound({ x, z, seat }: Snapshot['players'][number]) {
  if (seat && x < ford) return 'Park at Alder Ford. Follow the creek uphill on foot.'
  if (x < ford) return z > upperPool ? 'Look beside the outlet at the south end of Lantern Water.' : 'Follow the creek uphill. Look by the swimming dock.'
  if (x < lastTurn) return 'Follow West Track to Alder Ford. Go upstream on foot.'
  if (x < westSlope) return 'Stay left at the Cairn fork. Turn left again onto West Track.'
  if (z > inland) return 'Take Fire Road past the Cairn fork. Watch for West Track on the left.'
  return 'East from the depot. Slow for a sharp left onto Fire Road.'
}

export function followLetter(state: Snapshot, id: number, label: string) {
  const local = state.players.find((player) => player.id === id)
  const story = state.greenLife?.penny
  if (!local || !story || local.vehicle || local.sleeping || state.jobs.active || urgentCallout(state) || state.mission === 'fire' || state.events.fire) return
  if (label === 'LEARNER DRIVING' || state.items.some((item) => item.onBed || item.holder === id)) return
  const guide = pennyGuide(state)
  if (!guide) return
  if (story.found === undefined) return { label: 'CREW GUIDE', title: guide.title, detail: guide.detail, instruction: outbound(local) }
  const direction = story.first || (story.repair && !state.mailboat)
  return {
    label: 'CREW GUIDE',
    title: guide.title,
    instruction: direction ? guide.next : guide.detail,
    detail: direction ? guide.detail : guide.next,
  }
}
