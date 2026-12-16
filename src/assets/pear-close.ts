import { walkingTags } from './keepsakes'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { smoothstep } from '../math/smoothstep'
import type { Weather } from '../protocol'
import { seededRandom } from '../seeded-random'
import { groundHeight } from '../terrain'
import { distance, type Point } from '../world'
import { pearClose as site } from '../worlds/starter/layout/wildlife'
import { fieldMesh } from './field-mesh'
import { orchard as f } from './geometry/old-close'
import { buildTreeTemplate } from './trees/tree-template'
import type { Vec3 } from './trees/tree-mesh'

const half = 0.5
const turn = Math.PI + Math.PI
type Detail = ReturnType<typeof fieldMesh>
function pear(mesh: Detail, [x, y, z]: Vec3, green: boolean, fallen = false) {
  const angle = fallen ? Math.PI * half + Math.cos(x * f.pips) * f.hang : 0
  const dx = Math.sin(angle), dy = Math.cos(angle)
  const shape = f.pear.map(([h, radius]) => [x + dx * h, y + dy * h, z + h * f.hang, radius] as const)
  mesh.tube(shape, green ? f.green : f.skin, fallen ? f.cheek : f.skin)
  mesh.tube([[x + dx * f.rim, y + dy * f.rim, z, f.stem], [x + dx * f.hang, y + dy * f.hang, z, f.stem * half]], f.branch)
  if (fallen) mesh.pad([x, y + f.rim * half, z - f.rim * half], f.rot, f.bruise)
}

function planted(m: MeshFactory, root: TransformNode, mesh: Detail) {
  for (const tree of site.trees) {
    const y = groundHeight(tree)
    const { root: trunk } = buildTreeTemplate(m, { species: 'rowan', pruned: true, exposure: 'sheltered', age: 'mature', tier: 'near', seed: tree.seed }, undefined, ({ limbs }) => {
      for (const arm of limbs.slice(-f.pips)) {
        const [x, h, z] = arm[Math.floor(arm.length * half)].point
        pear(mesh, [tree.x + x * f.crown, y + h * f.height - f.hang, tree.z + z * f.crown], x < 0)
      }
    })
    trunk.parent = root
    trunk.position.set(tree.x, y, tree.z)
    trunk.scaling.set(f.crown, f.height, f.crown)
  }
  for (const p of site.pears) pear(mesh, [p.x, groundHeight(p) + f.fallen, p.z], false, true)
}

function post(m: MeshFactory, root: TransformNode, random: () => number) {
  const mesh = fieldMesh(random)
  mesh.tube(f.post, f.silver, f.light, f.split)
  for (let i = 0; i < f.grain; i++) {
    const t = turn * i / f.grain
    const a = random() * half, b = a + half * random()
    const grain = (y: number, width: number) => {
      const r = f.post[1][3] - f.taper * (y - half)
      return [Math.sin(t) * r - y * f.lean, y, Math.cos(t) * r + y * f.drift, width] as const
    }
    mesh.tube([grain(a, f.line * half), grain((a + b) * half, f.line), grain(b, f.line * half)], i % f.pips ? f.grey : f.greyTip)
  }
  mesh.pad(f.socket, f.knotSize, f.light)
  const [a, b, c] = f.socket
  mesh.pad([a, b, c + f.line], f.hollow, f.knot)
  mesh.tube(f.strap, f.iron, f.rust)
  mesh.tube(f.pin, f.iron, f.rust)
  for (const xyz of f.studs) mesh.pad(xyz, f.rivet, f.glint)
  const part = mesh.draw(m, root, 'The hanging hinge')
  const { x, z } = site.gate
  part.position.set(x, groundHeight(site.gate), z)
  return walkingTags(m, part)
}

function herbs(mesh: Detail, random: () => number) {
  for (let i = 0; i < f.herbs; i++) {
    const angle = random() * turn
    const radius = f.scatter * random()
    const { x: a, z: b } = i % f.pips ? site.gate : site.trees[1]
    const x = a + radius * Math.cos(angle), z = b + radius * Math.sin(angle)
    const y = groundHeight({ x, z }), h = f.heightMin * (1 + random())
    mesh.tube([[x, y, z, f.stem], [x, y + h, z, f.stem * half]], f.greenStalk)
    for (const side of [-1, 1]) {
      mesh.pad([x + side * f.rim * half, y + h * half, z], f.leaf, f.greenStalk, side * angle)
      mesh.pad([x + side * f.rim * half, y + h, z], f.petal, i % f.pips ? f.flower : f.ivory, side)
    }
  }
}

function insects(m: MeshFactory, root: TransformNode, random: () => number) {
  const { x, z } = site.pears[0]
  const y = groundHeight(site.pears[0]) + f.fallen
  const flies = f.flies.map((phase) => {
    const body = fieldMesh(random)
    body.pad([0, 0, 0], f.back, f.stripe)
    body.pad([f.back[0], 0, 0], f.wing, f.shell)
    for (const side of [-1, 1]) body.pad([0, f.wing[1], side * f.back[0]], f.wing, f.gauze, side)
    return { bug: body.draw(m, root, 'Orchard hoverfly'), phase }
  })
  return (time: number, weather: Weather) => {
    const light = smoothstep(Math.min(weather.hour - f.first, f.last - weather.hour, f.rain - weather.rain) / f.rain)
    for (const { bug, phase } of flies) {
      bug.setEnabled(light > 0)
      if (!light) continue
      const t = time * f.hum + phase
      const glide = smoothstep(half + Math.sin(t) - f.rest)
      const reach = f.rim + f.flight * glide
      bug.position.set(x + Math.cos(t) * reach, y + f.rim + f.hop * glide, z + Math.sin(t) * reach)
      bug.rotation.y = -t
      bug.scaling.set(light, light, light * (1 + half * Math.sin(t * f.flutter)))
    }
  }
}

function draw(m: MeshFactory) {
  const root = new TransformNode('Old pear close', m.scene)
  const random = seededRandom(f.seed)
  const mesh = fieldMesh(random)
  planted(m, root, mesh)
  const tags = post(m, root, random)
  herbs(mesh, random)
  mesh.draw(m, root, 'Pears and old herbs')
  return { root, tags, buzz: insects(m, root, random) }
}

export function oldOrchard(m: MeshFactory) {
  let close: ReturnType<typeof draw> | undefined
  return (eye: Point, time: number, weather: Weather) => {
    const d = distance(eye, site.centre)
    if (d > f.unload && close) {
      close.root.dispose()
      close = undefined
    }
    if (d >= f.reach) return
    close ??= draw(m)
    close.buzz(time, weather)
    close.tags(time)
  }
}
