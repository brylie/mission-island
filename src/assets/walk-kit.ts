import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { atWalk, type Walk } from '../curiosity-sites'
import type { MeshFactory } from '../island-meshes'
import { seededRandom } from '../seeded-random'
import type { WalkJournal } from '../walks'
import { groundHeight } from '../terrain'
import { fieldMesh } from './field-mesh'
import { walks, platforms } from './geometry/curiosity'
import { add, normalize, scale, type Rgb, type Vec3 } from './trees/tree-mesh'

export type { Vec3 }
export type Move = (frame: { seconds: number, time: number, hour: number, rain: number, rate: number, notes?: WalkJournal }) => void
export const half = 0.5
export const turn = Math.PI + Math.PI
export const both = [-1, 1] as const
const up: Vec3 = [0, 1, 0]
const towards: Vec3 = [0, 0, 1]
const edge = 0.995
const rim = 20
const side = 0.88
const shade = 0.7
const channel = 255
const colours = new Map<string, Rgb>()
type Rod = readonly [number, number, number, number]

const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - b[1] * a[2], a[2] * b[0] - b[2] * a[0], a[0] * b[1] - b[0] * a[1]]

function ink(hex: string) {
  let tint = colours.get(hex)
  if (!tint) {
    const step = 2
    const radix = 16
    const unit = (c: number) => Number.parseInt(hex.slice(1 + step * c, 1 + step * (c + 1)), radix) / channel
    tint = [unit(0), unit(1), unit(step)]
    colours.set(hex, tint)
  }
  return tint
}

// Everything in a batch shares one transform. Keep moving parts separate.
function batch(m: MeshFactory, root: TransformNode, random: () => number) {
  const mesh = fieldMesh(random)
  function rod(points: readonly Rod[], tint: string, light = tint, split = 0) {
    mesh.tube(points, ink(tint), ink(light), split)
  }
  function line(a: Vec3, b: Vec3, radius: number, colour: string, end = radius) {
    rod([[...a, radius], [...b, end]], colour)
  }
  function pad(at: Vec3, size: Vec3, tint: string, angle = 0) {
    mesh.pad(at, size, ink(tint), angle)
  }
  function ring([x, y, z]: Vec3, radius: number, width: number, tint: string, flat = false, aspect = 1) {
    const hoop: Rod[] = []
    for (let i = 0; i <= rim; i++) {
      const t = i * turn / rim
      const dy = Math.sin(t) * radius * aspect
      hoop.push([x + Math.cos(t) * radius, flat ? y : y + dy, flat ? z + dy : z, width])
    }
    rod(hoop, tint)
  }
  function beam(a: Vec3, b: Vec3, w: number, h: number, tint: string) {
    const run = normalize(add(b, scale(a, -1)))
    const across = normalize(cross(Math.abs(run[1]) > edge ? towards : up, run))
    const row = scale(across, w * half)
    const rise = scale(cross(run, across), h * half)
    const corner = (p: Vec3, x: number, y: number) => add(add(p, scale(row, x)), scale(rise, y))
    const nw = corner(a, -1, 1), ne = corner(a, 1, 1), sw = corner(a, -1, -1), se = corner(a, 1, -1)
    const nw2 = corner(b, -1, 1), ne2 = corner(b, 1, 1), sw2 = corner(b, -1, -1), se2 = corner(b, 1, -1)
    const rgb = ink(tint), end = scale(rgb, side)
    mesh.quad(nw, ne, ne2, nw2, rgb)
    mesh.quad(sw, sw2, se2, se, scale(rgb, shade))
    mesh.quad(nw, nw2, sw2, sw, end)
    mesh.quad(ne, se, se2, ne2, end)
    mesh.quad(sw, se, ne, nw, end)
    mesh.quad(nw2, ne2, se2, sw2, end)
  }
  function box([x, y, z]: Vec3, [width, height, depth]: Vec3, tint: string) {
    beam([x, y, z - depth * half], [x, y, z + depth * half], width, height, tint)
  }
  function face(a: Vec3, b: Vec3, c: Vec3, d: Vec3, tint: string) {
    mesh.quad(a, b, c, d, ink(tint))
  }
  function build(name: string, casts = true, glow = false) {
    const part = mesh.draw(m, root, name)
    if (casts) m.shadows.addShadowCaster(part, false)
    if (glow) part.material = m.paint('#ffffff', true)
    return part
  }
  return { rod, line, ring, box, beam, pad, face, build }
}

export function walkKit(m: MeshFactory, id: Walk) {
  const place = walks[id]
  const y = id === 'arch' ? 0 : id === 'house' || id === 'camp' || id === 'landing' ? platforms[id].level : groundHeight(place)
  const root = new TransformNode(place.name, m.scene)
  root.position.set(place.x, y, place.z)
  const random = seededRandom(Math.trunc(place.x * place.z))
  const ground = (x: number, z: number) => groundHeight(atWalk(id, [x, z])) - y
  const group = () => batch(m, root, random)
  const ink = group()
  return { m, root, random, group, y, ground, ink }
}

export type Kit = ReturnType<typeof walkKit>
export type Props = ReturnType<Kit['group']>
