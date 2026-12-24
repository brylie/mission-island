import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { createPoseBlender } from '../animals/animal-behavior'
import { articulateAnimal } from '../animals/animal-rig'
import { roeStance } from '../animals/roe-stance'
import type { MeshFactory } from '../island-meshes'
import type { Pasture } from '../simulation/pasture'
import { croftSong } from './audio/croft'
import { groundHeight } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { distance, type Pose } from '../world'
import { patches } from './contact-shade'
import { meadow } from './geometry/pasture'
import { roeDeerModel as gait } from './geometry/roe-deer'
import { sheepModel } from './geometry/sheep'

const dark = '#251f24'
const half = 0.5
const jitter = 1.516
const soften = 18
const turnFeet = 0.205
const blinkRate = 1.37
const blink = 0.997
const stillNeck = 0.651
const stillHead = 0.182
const fly = 0.045
const buzz = 2.393
const switchTail = 0.116
const low = 0.53
const spread = 0.132
const reach = 0.254
const haze = 0.246
const dim = 0.418
const lift = 0.032
const turnTo = 0.47
const answerUp = 0.31
const shortNote = 0.62
const glance = 0.27
const gaze = 0.68
const separation = 1.9
const lamb = meadow.flock.length - 1
function watch(a: Pasture['sheep'][number], neighbour: Pasture['sheep'][number]) {
  const bearing = Math.atan2(neighbour.x - a.x, neighbour.z - a.z) - a.heading
  return Math.sin(bearing) * Math.min(1, distance(a, neighbour) / separation)
}

interface Fleece { name: string, scale: number, fleece: string, bib: string, face: string, nose: string }

function ewe(m: MeshFactory, shade: ShaderMaterial, individual: Fleece) {
  const { name, scale, fleece, bib, face, nose } = individual
  const paint = { coat: fleece, bib, face, nose, dark, shell: '#c68464', glint: '#fff7df', hoof: '#35282b' }
  const base = Object.fromEntries(Object.entries(gait.joints).filter(([name]) => name !== 'antler'))
  const head = { ...sheepModel.joints.head, pivot: gait.joints.head.pivot }
  const joints = { ...base, ...sheepModel.joints, head }
  const model = { ...sheepModel, name, paint, joints, legs: gait.legs, coat: { ...sheepModel.coat } }
  const rig = articulateAnimal(m, model)
  const { root } = rig
  root.scaling.setAll(scale)
  const contact = patches()
  contact.add(0, lift, 0, spread, reach, { edge: haze, dark: dim })
  const patch = contact.draw(m, shade, name + ' shade')
  patch.parent = root
  let blend = createPoseBlender('roe-deer')
  let settled = 0
  let look = 0
  function pose(group: Pasture, i: number, clock: number, mix: number, elapsed: number) {
    if (mix === 1) blend = createPoseBlender('roe-deer')
    const a = group.sheep[i]
    const facing = i === lamb ? group.sheep[0] : group.sheep[lamb]
    const answer = i === lamb ? croftSong.answer : croftSong.reply
    const age = elapsed - answer
    const reply = i !== 1 && age > 0 && age < shortNote ? Math.sin(Math.PI * age / shortNote) : 0
    look += (watch(a, facing) - look) * mix
    const pos = root.position
    pos.x += (a.x - pos.x) * mix
    pos.z += (a.z - pos.z) * mix
    pos.y = groundHeight(pos)
    const turn = a.heading - root.rotation.y
    root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * mix
    const stride = a.speed / scale
    const pivot = Math.abs(Math.sin(a.target - a.heading)) > turnFeet && a.left > 0
    const activity = a.chew > 0 ? 'grazing' : (stride || pivot) ? 'walking' : 'watching'
    const sample = blend(activity, clock, pivot && !stride ? turnFeet : stride)
    settled += ((activity === 'walking' ? 0 : 1) - settled) * mix
    const { neck, head, tail } = sample.joints
    const up = Math.min(1, Math.max(0, (Math.PI * half - neck.x) / low))
    neck.x = neck.x * (1 - up * half) + up * stillNeck
    const interest = Math.max(reply, (1 + Math.cos(clock * glance)) * half)
    const attention = i === lamb ? gaze : glance
    neck.y += turnTo * look * interest * up * attention
    head.y += turnTo * look * interest * up
    head.x += (stillHead - answerUp * reply) * up
    neck.x -= answerUp * reply * up
    tail.z = switchTail * Math.sin(clock * buzz)
    head.y += fly * Math.sin(clock * buzz)
    sample.lid = Math.max(0, (Math.sin(clock * blinkRate) - blink) / (1 - blink))
    roeStance(sample, { x: pos.x, z: pos.z, heading: root.rotation.y }, () => 0, settled)
    rig.pose(sample)
  }
  return { root, pose }
}

// One sheep away from the flock. She has the same body and gait, and nobody to watch but her leader.
export function strayEwe(m: MeshFactory, shade: ShaderMaterial, individual: Fleece) {
  const { root, pose } = ewe(m, shade, individual)
  root.setEnabled(false)
  return {
    root,
    pose(at: Pose, watching: Pose, speed: number, time: number, mix: number) {
      const still = { target: at.heading, left: 0, speed, chew: 0 }
      const self = { ...still, ...at, chew: speed ? 0 : 1 }
      const flock = [self, self, self]
      flock[lamb] = { ...still, ...watching }
      pose({ sheep: flock } as Pasture, 1, time, mix, Infinity)
    },
  }
}

export function farmFlock(m: MeshFactory, shade: ShaderMaterial) {
  let flock: ReturnType<typeof ewe>[] | undefined
  let shown = false
  return ({ time, farmTime, camera, delta, seek }: WildlifeFrame, field?: Pasture, elapsed = Infinity) => {
    if (!field || distance(camera, meadow.flock[0]) > meadow.draw || camera.y > meadow.draw) {
      if (shown) flock?.forEach(({ root }) => void root.setEnabled(false))
      shown = false
      return
    }
    flock ??= meadow.flock.map((person) => ewe(m, shade, person))
    const mix = !shown || seek ? 1 : 1 - Math.exp(-delta * soften)
    flock.forEach(({ root, pose }, i) => {
      if (!shown) root.setEnabled(true)
      pose(field, i, (farmTime ?? time) + i * jitter, mix, field.side === undefined ? Infinity : elapsed)
    })
    shown = true
  }
}
