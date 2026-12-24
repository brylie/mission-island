import { millRill } from './mill-rill'
import { vergeBells } from './pasture-bells'
import { bayBells } from './bay-bells'
import { headwatersBend } from './headwaters'
import { vergePosts } from './wayfinding'
import { playFields } from './recreation'
import { duskFlight } from './twilight'
import { schoolRoomView } from './school-room'
import { teaRoomView } from './tea-room'
import { oldMill } from './old-mill'
import { millPond } from './lantern-water'
import { calendarRate } from '../weather'
import { loft } from './geometry/boat-loft'
import { boatLoft } from './boat-loft'
import { createRig, newLantern } from '../boat-loft'
import { villagePost } from './brass-pockets'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { ferryServiceRestored } from '../ferry-repair'
import { repairQuantity } from '../materials-work'
import { rooms } from '../garden-sites'
import { firstGreen } from '../green-life'
import type { MeshFactory } from '../island-meshes'
import type { Snapshot } from '../protocol'
import { groundHeight } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { poolPost } from './penny-post'
import { createFerryGreen } from './ferry-green'
import { gardenRoomModel } from './garden-room'
import { songFrame, type MusicFrame } from '../goldfinch'
import { roadMusic } from './road-music'
import { gathering } from './geometry/green-life'
import { westCamp } from './west-camp'
import { stormGrove, westStone } from './storm-grove'

const close = 78
const valleyReach = 123

function cottages(m: MeshFactory) {
  return rooms.map((site, index) => {
    let model: TransformNode | undefined, previous = ''
    return (life: ReturnType<typeof firstGreen>, visible: boolean, silver: boolean) => {
      if (!visible) {
        model?.setEnabled(false)
        return
      }
      const room = life.rooms[index]
      const key = [room.floor, room.wall, room.owned.length, silver, life.answered].join('/')
      if (!model || key !== previous) {
        model?.dispose()
        model = gardenRoomModel(m, room, silver, life.answered !== undefined)
        model.position.set(site.x, groundHeight(site), site.z)
        previous = key
      }
      model.setEnabled(true)
    }
  })
}

export interface LetterPreview {
  story: import('../penny-post').PennyPost
  boat?: import('../penny-post').Mailboat
  cloth: number
}

function musicView(state?: Snapshot, sample?: MusicFrame) {
  return sample ?? songFrame(state)
}

function crossing(state?: Snapshot, study?: LetterPreview) {
  return study ? study.boat : state?.mailboat
}

function showLetters(show: ReturnType<typeof poolPost>, { camera, time }: WildlifeFrame, state?: Snapshot, preview?: LetterPreview) {
  if (preview) show(camera, time, preview.story, preview.boat, preview.cloth)
  else show(camera, time, state?.greenLife?.penny, state?.mailboat, state?.greenLife?.lantern?.flags[0])
}

export function createJuniperLife(m: MeshFactory, contact: import('@babylonjs/core/Materials/shaderMaterial').ShaderMaterial) {
  const { blowdown, archive, bell } = gathering
  vergePosts(m)
  const farm = vergeBells(m, contact)
  const bells = bayBells(m)
  const play = playFields(m, contact)
  const spring = millRill(m)
  const roost = duskFlight(m)
  const pond = millPond(m)
  const letters = poolPost(m)
  const concert = roadMusic(m, contact)
  const theatre = boatLoft(m)
  theatre.root.position.set(loft.x, groundHeight(loft), loft.z)
  const mill = oldMill(m, theatre.root)
  const tea = teaRoomView(m)
  const school = schoolRoomView(m)
  const resting = createRig(0), plain = newLantern()
  const post = villagePost(m)
  const homes = cottages(m)
  const green = createFerryGreen(m)
  const trunk = stormGrove(m)
  const bend = headwatersBend(m)
  const camp = westCamp(m)
  const stone = westStone(m)
  const fallback = firstGreen()
  trunk.place(blowdown.x, groundHeight(blowdown), blowdown.z)
  return (frame: WildlifeFrame, light: number, state?: Snapshot, grips?: readonly TransformNode[], playersAtMill?: import('@babylonjs/core/Meshes/abstractMesh').AbstractMesh[], preview?: Snapshot['play'], letter?: LetterPreview, welcome?: import('../bay-bells').BayState, song?: MusicFrame) => {
    const { camera, time, weather } = frame
    camp(frame, state)
    spring(frame, light, state)
    farm(frame, state)
    bells(camera, light, welcome ?? state)
    play(camera, state?.play ?? preview)
    roost(frame, state)
    mill(camera, weather.hour, time, state?.players, playersAtMill)
    tea(camera, weather.hour, playersAtMill)
    school(camera, weather.hour, playersAtMill, state)
    pond(camera, time, light, weather.rain, weather.rain, crossing(state, letter))
    post(state)
    const life = state?.greenLife ?? fallback
    showLetters(letters, frame, state, letter)
    concert(frame, musicView(state, song), grips)
    const nearby = distance(camera, loft) < close
    theatre.root.setEnabled(nearby)
    if (nearby) theatre.update(state?.rig ?? resting, life.lantern ?? plain, time, state?.islandTime ?? time, grips)
    const clock = state?.islandTime ?? time
    const silver = Boolean(state?.residents.tove?.kept.includes('tove-silver'))
    const sail = Boolean(state?.residents.kit?.kept.includes('kit-sail'))
    homes.forEach((show, i) => {
      show(life, distance(camera, rooms[i]) < close, silver)
    })
    green(distance(camera, bell) < valleyReach, life, sail, state?.bellAt === undefined ? -1 : (clock - state.bellAt) / calendarRate(state.dayMinutes), Boolean(state && life.verse !== undefined && life.repairs.length === repairQuantity && ferryServiceRestored(state)))
    bend(camera, time, clock, state)
    trunk.update(distance(camera, blowdown) < valleyReach, clock, life.gathered)
    stone.setEnabled(distance(camera, archive) < valleyReach)
  }
}
