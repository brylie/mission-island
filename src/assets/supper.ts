import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { MeshFactory } from '../island-meshes'
import { strideCycleMetres } from '../island-render-pose'
import { atTheTable, supperScore } from '../mill-song'
import { createCrew, poseCrew } from './crew'
import { pick } from './mill-reach'
import { countryside } from './audio/countryside'
import { crewToolGrip as grip } from './geometry/crew-equipment'
import { millStrings } from './geometry/mill-strings'
import { mill } from './geometry/old-mill'
import { lanternWater } from './geometry/lantern-site'

const { table: t, play: p } = millStrings
const { hall } = lanternWater
const tune = countryside.string
const half = 0.5
type Score = NonNullable<ReturnType<typeof supperScore>>
type Player = ReturnType<typeof musician>

function play(artist: Player, score: Score, time: number, target: Vector3, weight: number) {
  const tilt = Math.sin(time * p.phase)
  const torso = artist.body
  const focus = Math.min(1, Math.max(0, p.listen - score.pulse * tune.tempo))
  torso.rotation.set(weight * (p.lean + p.sway * tilt), 0, weight * p.sway * tilt)
  const left = pick(artist, score, 0, target, weight)
  const right = pick(artist, score, 1, target, weight)
  const shift = p.turn * (right - left)
  artist.look(p.look * focus + tilt * p.nod, shift, -tilt * p.sway, weight)
  // Keep the tip below its pivot at the grip as the wrist turns.
  for (const [i, handle] of artist.picks.entries()) {
    const rotation = handle.rotationQuaternion!
    artist.hands[i].computeWorldMatrix(true).decompose(undefined, rotation)
    rotation.conjugateInPlace()
    Quaternion.SlerpToRef(Quaternion.Identity(), rotation, weight, rotation)
  }
  artist.beat.interest = 1 - focus
  artist.fitSwimwear()
  artist.blink(time)
}

function musician(m: MeshFactory) {
  const artist = createCrew(m, p.rig)
  artist.root.name = 'Sol at the mill'
  artist.setAppearance({ uniform: 'default', skin: 'medium', hair: 'bun', hairColor: 'black', hat: 'none', face: 'long', nose: 'small', mouth: 'wide', eyes: 'narrow', brows: 'full', ears: 'swept', iris: 'dark', trousers: 'sand', shoes: 'dark' }, { dye: { color: p.shirt, trim: p.braid } })
  const picks = artist.hands.map((wrist, i) => {
    const { crest, fat, tip, sides, horn } = p.picks
    const handle = m.cylinder(0, 0, 0, fat, tip, crest + p.palm, sides, horn, wrist)
    handle.setPivotPoint(new Vector3(0, (p.palm - crest) * half, 0))
    handle.position.set((i ? 1 : -1) * grip.offsetX, grip.y - (p.palm - crest) * half, grip.z)
    handle.rotationQuaternion = Quaternion.Identity()
    return handle
  })
  return { ...artist, picks }
}

export function supper(m: MeshFactory, illuminate: (artist: Player) => void) {
  let artist: Player | undefined
  const target = new Vector3()
  return (time: number, hour: number, nearby: boolean) => {
    const where = nearby ? atTheTable(hour) : undefined
    if (!where) {
      artist?.root.setEnabled(false)
      return
    }
    if (!artist) {
      artist = musician(m)
      illuminate(artist)
    }
    const { x, turn, blend, leaving } = where
    const facing = leaving ? -1 : 1
    artist.root.setEnabled(true)
    artist.root.position.set(hall.x + x, hall.y + mill.heights.threshold, hall.z + p.stand)
    artist.root.rotation.y = Math.PI * (1 + half * facing * turn)
    const stride = p.stride * Math.min(1, blend / p.ease)
    const cycle = (x - t.x) / strideCycleMetres(p.stride)
    for (const arm of artist.arms) arm.rotation.y = 0
    poseCrew(artist, cycle * -facing, stride, false)
    const score = supperScore(time, Math.max(tune.start, Math.min(tune.end - p.pause, hour)))
    const weight = Math.max(0, 1 - turn / half)
    if (score && weight) play(artist, score, time, target, weight)
    else {
      for (const handle of artist.picks) handle.rotationQuaternion!.set(0, 0, 0, 1)
      artist.blink(time)
    }
  }
}
