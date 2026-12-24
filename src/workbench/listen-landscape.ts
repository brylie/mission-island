import { hearDrum } from '../audio/drum'
import { waterAt } from '../lantern-water'
import { treeCalls } from '../audio/island-audio'
import { auditionPiece } from '../audio/garden'
import { hearRidge } from '../audio/ridge-song'
import { hearSail } from '../audio/westfell'
import { hearSpring } from '../audio/spring'
import { hearPasture } from '../audio/pasture'
import type { Pasture } from '../simulation/pasture'
import { roadSong, musicSpace } from '../audio/road-song'
import { baySounds, harbourMix } from '../audio/bay-bells'
import { ferryCue } from '../audio/ferry-tune'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { createAudioEngine } from '../audio/engine'
import { countrysidePlayer, roofShare } from '../audio/countryside-player'
import { createWindPlayer } from '../audio/wind-player'
import { createBirdCalls } from '../audio/bird-calls'
import { createSurfPlayer } from '../audio/surf-player'
import { countryside } from '../assets/audio/countryside'
import { afterDark } from '../audio/night-voices'
import type { Weather, Snapshot } from '../protocol'
import type { LetterPreview } from '../assets/juniper-life'
import type { Entry } from './subject'

let live: ReturnType<typeof setup> | undefined
const { preview } = countryside

// No context until an explicit audition. Panning is relative to this
// Workbench camera. Closing the scene always disconnects its own graph.
function setup(scene: Scene) {
  const engine = createAudioEngine()
  let bells = baySounds(engine, ferryCue)
  let organ = roadSong(engine)
  let voices = afterDark(engine)
  const wind = createWindPlayer(engine)
  let drum = hearDrum(engine)
  let ridge = hearRidge(engine)
  let sail = hearSail(engine)
  let spring = hearSpring(engine)
  let shelf = auditionPiece(engine)
  let farm = hearPasture(engine)
  let trees = treeCalls(engine)
  let birds = createBirdCalls(engine)
  const surf = createSurfPlayer(engine)
  const country = countrysidePlayer(engine)
  const visibility = () => engine.setHidden(document.hidden)
  let playing = false
  let clock = 0
  document.addEventListener('visibilitychange', visibility)
  scene.onDisposeObservable.addOnce(() => {
    document.removeEventListener('visibilitychange', visibility)
    country.dispose()
    surf.dispose()
    wind.dispose()
    engine.dispose()
    live = undefined
  })
  return {
    start() {
      playing = true
      void engine.resumeFromGesture()
    },
    stop() {
      playing = false
      engine.stopAll()
      country.reset()
      birds = createBirdCalls(engine)
      drum = hearDrum(engine)
      ridge = hearRidge(engine)
      sail = hearSail(engine)
      spring = hearSpring(engine)
      shelf = auditionPiece(engine)
      farm = hearPasture(engine)
      trees = treeCalls(engine)
      bells = baySounds(engine, ferryCue)
      organ = roadSong(engine)
      voices = afterDark(engine)
    },
    frame(this: void, delta: number, weather: Weather, animals: Pick<Snapshot, 'forest' | 'frogs' | 'pier'> & { flightTime: number, survey?: import('../wildlife').WildlifeFrame['survey'], windStudy?: import('../walks').WalkJournal, schoolSail?: boolean, windfish?: import('../windfish').Windfish, seek?: boolean, pasture?: Pasture, garden?: import('../yard').Garden, home?: number, painted?: boolean, farmTime: number, camp?: import('../wildlife').WildlifeFrame['camp'], mill?: { clock: number, rill: import('../moss-rill').Rill } }, play?: Snapshot['play'], letter?: LetterPreview, welcome?: import('../bay-bells').BayState, song?: import('../goldfinch').MusicFrame) {
      const cam = scene.activeCamera
      if (!cam || !playing || engine.state() !== 'running') return
      const listener = cam.globalPosition
      const forward = cam.getDirection(Vector3.Forward())
      clock += delta
      engine.setListener(listener, forward)
      engine.muffle(waterAt(listener) - listener.y)
      if (animals.seek) {
        birds = createBirdCalls(engine)
        drum = hearDrum(engine)
        ridge = hearRidge(engine)
      }
      ridge(listener, { islandTime: animals.flightTime, weather }, animals.windStudy?.wheels)
      const atSea = drum(listener, animals.windfish, animals.flightTime, animals.schoolSail)
      if (animals.camp) sail(listener, clock, animals.camp.show)
      if (animals.mill) spring(listener, animals.mill.clock, animals.mill.rill, animals.forest)
      shelf(listener, animals.garden, animals.home, animals.painted)
      farm(listener, animals.farmTime, animals.pasture, animals.pasture?.rang)
      if (animals.seek) {
        trees = treeCalls(engine)
        country.reset()
      }
      trees(listener, { islandTime: animals.farmTime, forest: animals.forest })
      voices(listener, { islandTime: clock, weather, ...animals })
      country.frame(listener, animals.flightTime, delta, weather)
      country.court(play, listener, delta)
      if (welcome) bells(listener, welcome)
      if (song) organ(listener, song)
      if (letter) country.letter(listener, letter.story, letter.boat)
      wind.frame(listener, clock, weather.rain, delta, { shelter: roofShare(listener) })
      const mix = harbourMix(listener, welcome, roofShare(listener))
      birds.frame(listener, animals.flightTime, weather, undefined, mix.birds * musicSpace(listener, song), animals.pier, animals.survey)
      surf.frame(listener, { strength: preview.clear + weather.rain * preview.gain, spacing: 1, cover: Math.max(mix.lee, atSea) }, delta)
    },
  }
}

export const listeningActions: Entry['actions'] = [
  { label: 'Listen here', enabled: () => true, run: () => live?.start() },
  { label: 'Stop listening', enabled: () => true, run: () => live?.stop() },
]
export function landscapeSound(scene: Scene) {
  live = setup(scene)
  return live.frame
}
