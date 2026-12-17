import { crewWalkSpeed } from '../src/world.ts'
import type { WestAction } from '../src/interactions/west.ts'
import type { Snapshot } from '../src/protocol.ts'
import { westTrack } from '../src/storylines/west-track.ts'
import { besideWalker, pairedPrint, westBends, westLength, westShelter, westStep, westVisitor, type WestWalk } from '../src/west-walk.ts'
import type { CrewBroadcast } from './crew.ts'
import type { InteractionHandlers } from './interactions.ts'

export function clearedWest(clearedAt: number): WestWalk {
  return { clearedAt, revision: 0, strips: westBends.map(() => null) }
}

export function validWest(value: unknown, now: number) {
  if (value === undefined) return true
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const west = value as WestWalk
  const { clearedAt, revision, kit, strips } = west
  if (!Number.isSafeInteger(revision) || revision < 0 || revision >= Number.MAX_SAFE_INTEGER - now) return false
  if (typeof clearedAt !== 'number' || !(clearedAt >= 0 && clearedAt <= now) || (kit !== undefined && kit !== true)) return false
  if (!Array.isArray(strips) || strips.length !== westBends.length || !westBends.every(({ spots }, index) => {
    const spot = strips[index]
    return spot === null || (kit && (index === 0 || strips[index - 1] !== null) && Number.isInteger(spot) && Boolean(spots[spot]))
  })) return false
  return validArrival(west) && validOuting(west, now)
}

function validArrival(west: WestWalk) {
  const arrival = west.arrivedRevision
  if (arrival !== undefined && (!west.outcome || !Number.isSafeInteger(arrival) || arrival < 1 || arrival > west.revision)) return false
  if (west.print !== undefined && (arrival === undefined || (west.print !== 1 && west.print !== pairedPrint))) return false
  return true
}

function validOuting({ strips, clearedAt, markedAt, outcome, outing }: WestWalk, now: number) {
  if (strips.includes(null)) return markedAt === undefined && outcome === undefined && outing === undefined
  if (typeof markedAt !== 'number' || !(markedAt >= clearedAt && markedAt <= now)) return false
  if (outcome !== undefined && outcome !== 'crew' && outcome !== 'patrol') return false
  return outing === undefined || Boolean(outing && outing.practice === Boolean(outcome) && typeof outing.guiding === 'boolean'
    && typeof outing.along === 'number' && outing.along >= 0 && outing.along < westLength(strips) && (outing.guiding || outing.along === 0))
}

export function createWestWalk(state: Snapshot, notify: CrewBroadcast, checkpoint?: () => void) {
  const life = state.greenLife!
  // A pre-story save may have cleared an earlier storm. No repeat work.
  if (life.verge?.branch !== undefined && life.verge.grate !== undefined) life.west ??= clearedWest(state.islandTime)
  function news(text: string) {
    life.west!.revision++
    notify({ type: 'green-news', text })
    checkpoint?.()
  }
  function begin(practice: boolean) {
    life.west!.outing = { practice, guiding: false, along: 0 }
    news('Jo · ' + westTrack.meet)
  }
  function release() {
    delete state.westSignal
    delete state.westCompanion
  }
  function end() {
    delete life.west!.outing
    release()
  }
  function patrol() {
    end()
    life.west!.outcome = 'patrol'
    news('Jo · ' + westTrack.patrol)
  }
  function tie(bend: number, subject: number) {
    const west = life.west!
    const { name, spots } = westBends[bend]
    west.strips[bend] = subject % spots.length
    if (!west.strips.includes(null)) west.markedAt = state.islandTime
    news('Strip tied · ' + name + ' · ' + westStep(state).line)
  }
  const interactions: InteractionHandlers<WestAction> = {
    'west-kit'() {
      life.west!.kit = true
      news('Kit · ' + westTrack.first)
    },
    'west-tie': (_, subject) => tie(life.west!.strips.indexOf(null), subject),
    'west-move': (_, subject) => tie(0, subject),
    'west-hold'({ player }) {
      state.westCompanion = player.id
      news('Waiting with Jo · A partner can wave from the next sail.')
    },
    'west-release'() {
      delete state.westCompanion
      news('Walk ahead of Jo to lead the way.')
    },
    'west-signal'({ player }, subject) {
      delete state.westCompanion
      state.westSignal = { player: player.id, bend: subject % westBends.length }
      news('Jo · ' + westTrack.signal)
    },
    'west-meet'() {
      life.west!.outing!.guiding = true
      news('Jo · ' + westTrack.guide)
    },
    'west-help': () => begin(false),
    'west-practice': () => begin(true),
    'west-patrol': patrol,
    'west-handover': patrol,
    'west-stop'() {
      end()
      news('Practice walk ended. The sails are still in place.')
    },
  }
  function tick(seconds: number) {
    const west = life.west
    const jo = westVisitor(state)
    if (state.westCompanion !== undefined && !jo?.waiting) delete state.westCompanion
    if (state.westSignal && jo?.relay === undefined) delete state.westSignal
    if (!west?.outing || !jo?.moving) return
    west.outing.along += crewWalkSpeed * seconds
    if (jo.relay !== undefined && west.outing.along >= jo.stopAt) {
      west.outing.along = jo.stopAt
      delete state.westSignal
    }
    if (west.outing.along < westLength(west.strips)) return
    west.outcome ??= 'crew'
    west.print ??= state.players.filter((p) => besideWalker(p, westShelter)).length > 1 ? pairedPrint : 1
    end()
    west.arrivedRevision = west.revision + 1
    news('Jo · ' + westTrack.thanks)
  }
  return { interactions, tick, release }
}
