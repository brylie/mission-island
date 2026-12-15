import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { deerSign } from './contact-shade'
import { farmFlock } from './farm-flock'
import { groundLayer } from './ground-layer'
import type { ShaderQuality } from '../shader-studies'
import { roeStance } from '../animals/roe-stance'
import { calendarRate } from '../weather'
import { groundHeight } from '../terrain'
import { createPoseBlender } from '../animals/animal-behavior'
import { animalSides } from '../animals/animal-pose'
import { articulateAnimal, createAnimal } from '../animals/animal-rig'
import { stepS } from '../habitat/habitat-state'
import type { MeshFactory } from '../island-meshes'
import type { Snapshot } from '../protocol'
import { createForestLife, type ForestFrame, type WoodAnimal } from '../simulation/forest-life'
import type { TreeBird } from '../simulation/tree-birds'
import type { WildlifeFrame } from '../wildlife'
import { distance } from '../world'
import { woodland } from '../worlds/starter/layout/wildlife'
import { jay, spottedWoodpecker } from './geometry/woodland-birds'

const { birds: b, view } = woodland
const half = 0.5
const halfPi = Math.PI * half
const wingFold = 1.43
const wingInset = 0.72
const slant = 0.32
const maxPreviewSteps = 3

function birdModel(m: MeshFactory, species: TreeBird) {
  const climbing = species === 'woodpecker'
  const { root, nodes } = articulateAnimal(m, climbing ? spottedWoodpecker : jay)
  const head = nodes.get('head')!, body = nodes.get('body')!
  const rest = head.position.z
  const bill = nodes.get('bill')
  let flight = 0
  function pose(activity: string, time: number, mix: number) {
    flight += (Number(activity === 'flying') - flight) * mix
    const action = activity === 'probing'
    const calling = activity === 'calling'
    const peck = action ? half + half * Math.cos(time * b.peck) : 1
    head.position.z = rest - (climbing ? peck * b.stroke : 0)
    head.rotation.y = action ? 0 : Math.sin(time * b.aim) * b.aim
    head.rotation.x = calling ? -b.gape : climbing ? -b.bank * peck - flight * halfPi : 0
    body.rotation.x = flight * (climbing ? halfPi : b.bank)
    if (bill) bill.rotation.x = calling ? b.gape * (half + half * Math.sin(time * b.trill)) : 0
    for (const [side, sign] of animalSides) {
      const wing = nodes.get('wing.' + side)!
      wing.rotation.x = climbing ? 0 : (1 - flight) * wingFold
      wing.rotation.z = sign * (Math.sin(time * b.beat) * b.wing * flight - (climbing ? wingFold : slant) * (1 - flight))
      wing.rotation.y = sign * (climbing ? 0 : wingFold) * (1 - flight)
      wing.scaling.x = wingInset + flight * (1 - wingInset)
      nodes.get('toes.' + side)!.setEnabled(flight < half)
    }
  }
  return { root, pose }
}

function model(m: MeshFactory, species: WoodAnimal['species']) {
  if (species === 'woodpecker' || species === 'jay') return birdModel(m, species)
  const rig = createAnimal(m, species)
  const blend = createPoseBlender(species)
  let stance = 1
  function pose(activity: string, time: number, _mix: number, speed: number) {
    const sampled = blend(activity, time, species === 'roe-deer' ? speed : undefined)
    if (species === 'tawny-owl') sampled.lift = Math.max(0, sampled.lift - b.owlLift)
    if (species === 'roe-deer') {
      const { x, z } = rig.root.position
      rig.root.position.y = groundHeight({ x, z })
      stance += (Number(speed === 0) - stance) * _mix
      roeStance(sampled, { x, z, heading: rig.root.rotation.y }, groundHeight, stance)
    }
    rig.pose(sampled)
  }
  return { root: rig.root, pose }
}

function visibility(species: WoodAnimal['species']) {
  switch (species) {
    case 'roe-deer': return view.deer
    case 'tawny-owl': return view.glide
    case 'jay':
    case 'woodpecker': return view.bird
    default: return view.near
  }
}

// Workbench landscape cameras are observers. A game client always uses
// the host frame, including when a site is asleep or the crew is elsewhere.
function preview() {
  let run: ReturnType<typeof createForestLife> | undefined, previous = -Infinity
  let frame: ForestFrame | undefined
  return ({ time, camera, weather, seek }: WildlifeFrame) => {
    if (!run || seek || time < previous) {
      run = createForestLife()
      previous = time - stepS
    }
    const observer = { x: camera.x, z: camera.z, connected: true, sleeping: false, id: 0, seat: null }
    previous = Math.max(previous, time - maxPreviewSteps * stepS)
    while (previous + stepS <= time) {
      frame = run({ players: [observer], weather, islandTime: 0 }, stepS, true)
      previous += stepS
    }
    return frame
  }
}

export function forestVisitors(m: MeshFactory, shade: ShaderMaterial) {
  const signs = deerSign(m, shade)
  const models = new Map<string, ReturnType<typeof model>>()
  const study = preview()
  const floor = groundLayer(m)
  const flock = farmFlock(m, shade)
  function underfoot(frame: WildlifeFrame, light: number, quality: ShaderQuality, world?: Snapshot, nearest?: WoodAnimal) {
    const local = world ? { ...frame, pasture: world.greenLife?.pasture, threats: world.players.filter((p) => p.connected && p.grounded && !p.seat) } : frame
    floor(local, light, quality, nearest)
    const elapsed = ((world?.islandTime ?? frame.farmTime ?? frame.time) - (local.pasture?.rang ?? -Infinity)) / calendarRate(world?.dayMinutes)
    flock(local, local.pasture, elapsed)
  }
  return (frame: WildlifeFrame, light: number, quality: ShaderQuality, world?: Snapshot, previewFrame?: ForestFrame) => {
    const { camera, time, delta } = frame
    const snapshot = world ? world.forest : previewFrame ?? study(frame)
    let nearest: WoodAnimal | undefined
    for (const animal of snapshot?.animals ?? []) {
      if (animal.species === 'roe-deer' && (!nearest || distance(camera, animal) < distance(camera, nearest))) nearest = animal
    }
    underfoot(frame, light, quality, world, nearest)
    signs(camera, snapshot, nearest)
    if (!snapshot && !models.size) return
    const keep = new Set<string>()
    for (const animal of snapshot?.animals ?? []) {
      const { id, species, x, y, z, heading } = animal
      const d = Math.hypot(distance(camera, animal), y - camera.y)
      const reach = visibility(species)
      let current = models.get(id)
      if (!current && d > reach) continue
      const first = !current || !current.root.isEnabled()
      if (!current) {
        current = model(m, species)
        models.set(id, current)
      }
      keep.add(id)
      const { root, pose } = current
      root.setEnabled(d <= reach)
      if (d > reach) continue
      const mix = first || frame.seek ? 1 : 1 - Math.exp(-delta * view.smooth)
      const pos = root.position
      pos.set(pos.x + mix * (x - pos.x), pos.y + mix * (y - pos.y), pos.z + mix * (z - pos.z))
      const turn = heading - root.rotation.y
      root.rotation.y += mix * Math.atan2(Math.sin(turn), Math.cos(turn))
      pose(animal.activity, time, mix, animal.speed)
    }
    for (const [id, { root }] of models) {
      if (keep.has(id)) continue
      root.dispose()
      models.delete(id)
    }
    return snapshot
  }
}
