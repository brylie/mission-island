import { penny } from '../src/assets/geometry/penny-post.ts'
import { cleanCrewName } from '../src/crew-appearance.ts'
import { firstGreen } from '../src/green-life.ts'
import { driftLetter, hasReply, postLaunch, type Craft, type PennyPost, type PostalAction } from '../src/penny-post.ts'
import { pennyHint } from '../src/penny-story.ts'
import { firstPassage, firstPrint, printReady, voyageReady } from '../src/residents/penny-favors.ts'
import type { Snapshot } from '../src/protocol.ts'
import { kit } from '../src/worlds/starter/residents/kit.ts'
import { mara } from '../src/worlds/starter/residents/mara.ts'
import { crewHomes } from '../src/world.ts'
import type { CrewBroadcast, CrewMember } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'
import type { createResidents } from './residents.ts'

function slot(id: number) {
  return Number.isInteger(id) && Boolean(crewHomes[id])
}

const crew = (id?: number) => id === undefined || slot(id)
const stamp = (value: number, now: number) => Number.isFinite(value) && value >= 0 && value <= now

function signed(story: PennyPost) {
  const { repair, first } = story
  return [repair?.maker, first?.launcher, first?.receiver, first?.swimmer]
    .every((name) => name === undefined || (name !== '' && name === cleanCrewName(name)))
    && (first?.swimmer === undefined || first.helper !== undefined)
}

function sequence(story: PennyPost, now: number) {
  const { repair, first, reply, print } = story
  if (repair && (!slot(repair.by) || !stamp(repair.at, now) || story.found === undefined)) return false
  if (repair && !(repair.kind === 'wood' || (repair.kind === 'sail' && story.loan !== undefined))) return false
  if (first && (!repair || !slot(first.launched) || !slot(first.met) || !crew(first.helper) || typeof first.afloat !== 'boolean'
    || !stamp(first.arrived, now) || first.arrived < repair.at)) return false
  if (reply !== undefined && (!first || !stamp(reply, now) || reply < first.arrived)) return false
  return print === undefined || (stamp(print, now) && hasReply(story, print) && story.loan !== undefined)
}

export function validPenny(value: unknown, now: number) {
  if (value === undefined) return true
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const story = value as PennyPost
  return crew(story.asked) && crew(story.loan) && crew(story.found)
    && Number.isSafeInteger(story.runs) && story.runs >= 0 && (story.runs > 0) === Boolean(story.first)
    && (story.repair === undefined || Boolean(story.repair)) && (story.first === undefined || Boolean(story.first))
    && signed(story) && sequence(story, now)
}

export function postagePaid(residents: Snapshot['residents'], record?: PennyPost) {
  function agrees(id: string, favor: string, stamp?: number) {
    const ledger = residents[id]
    return ledger?.active !== favor && Boolean(ledger?.kept.includes(favor)) === (stamp !== undefined)
  }
  return agrees(mara.id, firstPassage.id, record?.reply) && agrees(kit.id, firstPrint.id, record?.print)
}

export function createMailboat(state: Snapshot, notify: CrewBroadcast, keep: ReturnType<typeof createResidents>['keep'], checkpoint?: () => void) {
  const life = state.greenLife ??= firstGreen()
  const record = (): PennyPost => life.penny ??= { runs: 0 }
  function news(text: string) {
    notify({ type: 'green-news', text })
    checkpoint?.()
  }
  function fisher(member: CrewMember) {
    const post = record()
    post.asked ??= member.player.id
    if (voyageReady.test(state) && post.reply === undefined) {
      post.reply = state.islandTime
      keep(mara, firstPassage, member.player.id)
    }
    checkpoint?.()
  }
  function builder(member: CrewMember) {
    const post = record()
    post.loan ??= member.player.id
    if (printReady.test(state) && post.print === undefined) {
      post.print = state.islandTime
      keep(kit, firstPrint, member.player.id)
    }
    checkpoint?.()
  }
  function mend(player: CrewMember['player'], kind: Craft) {
    record().repair = { by: player.id, maker: player.name || undefined, kind, at: state.islandTime }
    news('Penny can float! Launch from either side. A swimmer can catch her or wait at the dock.')
  }
  const interactions: InteractionHandlers<PostalAction> = {
    'lift-mailboat'({ player }) {
      record().found = player.id
      news('A letter inside! Take the hull to the head of the pool. ' + pennyHint(state))
    },
    'sew-sail'({ player }) {
      mend(player, 'sail')
    },
    'carve-keel'({ player }) {
      player.materials!.timber--
      mend(player, 'wood')
    },
    'send-mailboat'({ player }) {
      player.heading = Math.atan2(penny.finish.x - player.x, penny.finish.z - player.z)
      state.mailboat = postLaunch(player.id, player.x)
      state.mailboat.launcher = player.name || undefined
      news('Penny’s away! Swim close and press E, or meet her beside the dock.')
    },
    'catch-mailboat'({ player }) {
      const boat = state.mailboat!
      const story = record()
      story.runs++
      story.first ??= {
        launched: boat.by,
        launcher: boat.launcher,
        met: player.id,
        receiver: player.name || undefined,
        helper: boat.helper,
        swimmer: boat.swimmer,
        afloat: !boat.moored,
        arrived: state.islandTime,
      }
      delete state.mailboat
      if (story.runs === 1) news('“Dear Mara, when we grow up, shall we build a real one? — Kit” Take the letter to the fishing dock.')
      else news(boat.moored ? 'A letter at the dock. Penny’s back at the slip.' : 'Caught under way! Penny’s back at the slip.')
    },
  }
  function tick(dt: number) {
    if (state.mailboat && life.penny?.repair) driftLetter(state.mailboat, life.penny.repair.kind, dt, state.weather.rain, state.players)
  }
  return { fisher, builder, interactions, tick }
}
