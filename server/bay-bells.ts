import { bay } from '../src/assets/geometry/bay-bells.ts'
import { bellPlayer, settleBuoy, song, type BellNote, type HomeTune } from '../src/bay-bells.ts'
import { inSkiff } from '../src/actions.ts'
import { ferryServiceRestored } from '../src/ferry-repair.ts'
import { distance } from '../src/world.ts'
import type { Snapshot } from '../src/protocol.ts'
import type { CrewBroadcast, CrewMember } from './crew.ts'

// Only crossings of a bell's threshold count. A paddler remaining inside
// the last circle must not supply a surprise first note on the next trip.
export function createBayBells(state: Snapshot, broadcast: CrewBroadcast, checkpoint?: () => void) {
  let previous = new Map<number, number>()
  const tune = (): HomeTune => state.ferryRepair.tune ??= { notes: [] }
  const news = (text: string) => broadcast({ type: 'green-news', text })

  function call({ player }: CrewMember, bell: number) {
    // The host chose a still available pad in reach, at the end of the ramp.
    tune().signal = { bell, by: player.id, at: state.islandTime }
    news(bellPlayer(state, player.id) + ' lit ' + bay.stations[bell].name + '. Swim or paddle by to ring it together.')
    checkpoint?.()
  }

  function play(note: BellNote) {
    const score = tune()
    if (score.notes.some(({ bell }) => bell === note.bell)) return
    if (score.signal?.bell === note.bell) {
      note.guided = score.signal.by
      delete score.signal
    }
    score.notes.push(note)
    const melody = song(score.notes)
    if (score.notes.length === bay.stations.length) {
      score.refrain = score.notes
      score.first ??= score.notes
      score.notes = []
      news(melody + '. Look out to sea! Kestrel is answering your tune.')
    }
    else {
      const voices = [note.by, note.tandem, note.guided].filter((id) => id !== undefined)
      const names = [...new Set(voices)].map((slot) => bellPlayer(state, slot)).join(' and ')
      news(names + ' · ' + melody + (note.guided === undefined ? '' : ' in harmony'))
    }
    checkpoint?.()
  }

  // Each swimmer and the occupied skiff must have been present outside
  // the circle. Joining or loading inside it has no musical side effect.
  function tick() {
    if (!ferryServiceRestored(state)) return
    state.bellFloats = bay.stations.map((site, i) => settleBuoy(site, state, state.bellFloats?.[i]))
    const crew = state.players.filter((p) => p.connected && !p.sleeping)
    const rowers = crew.filter((p) => inSkiff(p.seat)).sort((a, b) => Number(b.rowing) - Number(a.rowing))
    const current = new Map<number, number>()
    const priorRefrain = state.ferryRepair.tune?.refrain
    const at = state.islandTime
    const boat = -1
    const outside = -1
    function cross(source: number, target: typeof state.skiff | typeof crew[number], radius: number) {
      const bell = bay.stations.findIndex((site) => distance(site, target) < radius)
      current.set(source, bell)
      return previous.has(source) && previous.get(source) !== bell ? bell : outside
    }
    if (rowers.length) {
      const bell = cross(boat, state.skiff, bay.wake)
      if (bell !== outside) play({ bell, by: rowers[0].id, tandem: rowers[1]?.id, paddle: true, at })
    }
    for (const player of crew) {
      if (inSkiff(player.seat)) continue
      const bell = cross(player.id, player, bay.swimming)
      if (player.swimming && bell !== outside && priorRefrain === state.ferryRepair.tune?.refrain) play({ bell, by: player.id, paddle: false, at })
    }
    previous = current
  }
  return { tick, call }
}
