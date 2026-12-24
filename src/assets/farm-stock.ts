import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { firstFarmstead, penStep, type Farmstead } from '../farmstead'
import type { MeshFactory } from '../island-meshes'
import { followStockStride } from '../animals/farm-stance'
import { smoothstep } from '../math/smoothstep'
import type { Snapshot } from '../protocol'
import { stepRange, stockStep } from '../simulation/farm-range'
import { groundHeight } from '../terrain'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { stockField, stockPaths } from '../worlds/starter/layout/sites'
import { patches } from './contact-shade'
import { createFarmAnimal, type Animal } from './farm-animals'
import { dairy } from './geometry/farm-shelter'
import { stableMotion } from './recipes/farm-motion'

const half = 0.5
const ramp = 0.34
const jump = 4
const facing = (delta: number) => Math.atan2(Math.sin(delta), Math.cos(delta))

function resident(m: MeshFactory, shade: ShaderMaterial, parent: TransformNode, id: Animal, i: number) {
  const { root, pose } = createFarmAnimal(m, id)
  const { phase } = stockPaths.shelter[i]
  const { pen } = stockPaths.routes[i]
  root.parent = parent
  const shadow = patches()
  const [w, d] = dairy.contact.sizes[i]
  shadow.add(0, dairy.contact.y, 0, w, d, dairy.contact)
  shadow.draw(m, shade, root.name + ' · Hoof shade').parent = root
  const phaseAt = followStockStride(stockPaths.routes[i].pace)
  return (frame: WildlifeFrame, farm: Farmstead, now: number) => {
    const body = farm.range[i]
    const far = distance(frame.camera, body) > dairy.motion
    const snap = frame.seek || far || distance(body, root.position) > jump
    const mix = snap ? 1 : 1 - Math.exp(-stableMotion.walk.ease * frame.delta)
    const { position: at, rotation } = root
    at.x += (body.x - at.x) * mix
    at.z += (body.z - at.z) * mix
    rotation.y += facing(body.heading - rotation.y) * mix
    const entry = smoothstep((stockField.west - at.x) / ramp)
    at.y = groundHeight(at) + dairy.pen.top * entry
    const stride = phaseAt(body, mix)
    const step = penStep(farm.herd[pen], now)
    const inside = entry > half
    const graze = !inside && body.pause > 0
    const feeding = graze || (inside && (step === 'settle' || step === 'water'))
    const rest = inside && !feeding && !farm.herd[pen].called
    const visitor = !far && frame.threats.some((player) => distance(player, at) < dairy.greet)
    pose(frame.time + phase, feeding, rest, visitor, snap ? undefined : frame.delta, stride, Boolean(body.speed), graze)
  }
}

// Workbench landscapes have no host. Replay the same decisions at the
// same fixed step, including when a study is scrubbed backwards.
function preview() {
  let farm = firstFarmstead()
  let last = 0, sky = ''
  return (frame: WildlifeFrame) => {
    const key = frame.weather.hour + '/' + frame.weather.rain
    const target = Math.floor((frame.farmTime ?? frame.time) / stockStep)
    if (target < last || key !== sky) {
      farm = firstFarmstead()
      last = 0
      sky = key
    }
    while (last < target) {
      stepRange(farm, frame.weather, [])
      last++
    }
    return farm
  }
}

export function fieldAnimals(m: MeshFactory, shade: ShaderMaterial, root: TransformNode) {
  const ids = ['clover', 'bramble', 'poppy', 'dot'] as const
  const animals = ids.map((id, i) => resident(m, shade, root, id, i))
  const study = preview()
  return (frame: WildlifeFrame, state?: Snapshot) => {
    const farm = state?.farmstead ?? study(frame)
    for (const move of animals) move(frame, farm, state?.islandTime ?? 0)
  }
}
