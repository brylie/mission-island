import type { Material } from '@babylonjs/core/Materials/material'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js'
import { groundHeight } from '../terrain.ts'
import type { MeshFactory } from '../island-meshes'
import { fireWatch, fireWatchFloor, fireWatchPoint } from '../fire-watch.ts'
import { compassPlates as plate } from './geometry/compass-plates.ts'
import { fireWatchGeometry } from './geometry/fire-watch.ts'

const half = 0.5
const double = 2
const quarterTurn = Math.PI * half
const roofSides = 4
const finderSides = 16
const signs = [-1, 1] as const

type Box = MeshFactory['box']

// Height of the walking surface at a tower-local point, or 0 on open ground.
function floorAt(x: number, z: number) {
  const point = fireWatchPoint(x, z)
  return fireWatchFloor(point) ?? 0
}

// A box stretched between two points, used for braces, stringers and sloped rails.
function strut(box: Box, root: TransformNode, from: readonly [number, number, number], to: readonly [number, number, number], size: number, color: string | Material, depth = size) {
  const [x1, y1, z1] = from, [x2, y2, z2] = to
  const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1
  const length = Math.hypot(dx, dy, dz)
  const mesh = box((x1 + x2) * half, (y1 + y2) * half, (z1 + z2) * half, size, depth, length, color, root)
  mesh.rotation.y = Math.atan2(dx, dz)
  mesh.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz))
  return mesh
}

function buildFrame(box: Box, root: TransformNode) {
  const { deck, legs, braceLevels, brace, colors } = fireWatchGeometry
  const corner = deck.area[1] - legs.inset
  for (const sx of signs) {
    for (const sz of signs) {
      strut(box, root, [sx * (corner + legs.splay), 0, sz * (corner + legs.splay)], [sx * corner, deck.top - deck.thickness, sz * corner], legs.size, colors.timber)
    }
  }
  const levels = [0, ...braceLevels, deck.top - deck.thickness]
  const spread = (y: number) => corner + legs.splay * (1 - y / deck.top)
  for (const [index, y] of levels.entries()) {
    if (index) {
      for (const s of signs) {
        box(0, y, s * spread(y), spread(y) * double, brace.size, brace.size, colors.timberShade, root)
        box(s * spread(y), y, 0, brace.size, brace.size, spread(y) * double, colors.timberShade, root)
      }
    }
    const next = levels[index + 1]
    if (next === undefined) continue
    // X bracing on every face of each bay.
    for (const s of signs) {
      for (const flip of signs) {
        strut(box, root, [flip * spread(y), y, s * spread(y)], [-flip * spread(next), next, s * spread(next)], brace.size, colors.timberShade)
        strut(box, root, [s * spread(y), y, flip * spread(y)], [s * spread(next), next, -flip * spread(next)], brace.size, colors.timberShade)
      }
    }
  }
  const [minX, maxX, minZ, maxZ] = deck.area
  box(0, deck.top - deck.thickness * half, 0, maxX - minX, deck.thickness, maxZ - minZ, colors.tread, root)
}

function buildStairs(box: Box, root: TransformNode, footAt: (x: number, z: number) => number) {
  const { flights, landings, treadRise, deck, stringer, stairPosts, colors } = fireWatchGeometry
  for (const { area: [minX, maxX, minZ, maxZ], rise: [low, high] } of flights) {
    const steps = Math.round(Math.abs(high - low) / treadRise)
    const run = (maxZ - minZ) / steps
    const rise = Math.abs(high - low) / steps
    const width = maxX - minX - stringer.width * double
    const centreX = (minX + maxX) * half
    for (let step = 0; step < steps; step++) {
      const z = minZ + run * (step + half)
      const y = low + (high - low) * (z - minZ) / (maxZ - minZ)
      box(centreX, y - rise * half, z, width, rise, run, colors.tread, root)
    }
    for (const side of [minX + stringer.width * half, maxX - stringer.width * half]) {
      strut(box, root, [side, low - stringer.depth * half, minZ], [side, high - stringer.depth * half, maxZ], stringer.width, colors.timber, stringer.depth)
    }
  }
  for (const { area: [minX, maxX, minZ, maxZ], top } of landings) {
    box((minX + maxX) * half, top - deck.thickness * half, (minZ + maxZ) * half, maxX - minX, deck.thickness, maxZ - minZ, colors.tread, root)
    for (const x of [minX, maxX]) {
      for (const z of [minZ, maxZ]) {
        const foot = footAt(x, z)
        box(x, (top + foot) * half, z, stairPosts.size, top - foot, stairPosts.size, colors.timber, root)
      }
    }
  }
  buildSkirt(box, root)
}

// Slats along the outside of the stair block, so the closed space under the flights reads as solid.
function buildSkirt(box: Box, root: TransformNode) {
  const [minX, maxX, minZ, maxZ] = fireWatchGeometry.stairOuter
  const { rail, colors, treadRise } = fireWatchGeometry
  const spacing = rail.postSpacing * half
  const runs: [number, number, number, number][] = [[minX, minZ, minX, maxZ], [minX, minZ, maxX, minZ], [maxX, minZ, maxX, maxZ]]
  for (const [x1, z1, x2, z2] of runs) {
    const length = Math.hypot(x2 - x1, z2 - z1)
    const count = Math.floor(length / spacing)
    for (let slat = 1; slat < count; slat++) {
      const x = x1 + (x2 - x1) * slat / count, z = z1 + (z2 - z1) * slat / count
      const height = Math.min(floorAt(x, z), fireWatchGeometry.braceLevels[0]) - treadRise
      if (height > 0) box(x, height * half, z, rail.thickness, height, rail.thickness, colors.timberShade, root)
    }
  }
}

// Each side of a switchback needs its own handrail, even where one collision
// wall guards two flights at different heights. Keep the posts on their own stringer.
function buildRails(box: Box, root: TransformNode) {
  const { rail, rails, colors, flights, landings, deck, stringer } = fireWatchGeometry
  const placed = new Set<string>()
  function run(x1: number, z1: number, x2: number, z2: number, start: number, end = start) {
    const length = Math.hypot(x2 - x1, z2 - z1)
    const count = Math.max(1, Math.round(length / rail.postSpacing))
    const posts = Array.from({ length: count + 1 }, (_, index) => {
      const t = index / count
      const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t
      const floor = start + (end - start) * t
      const key = [x, floor, z].join()
      if (!placed.has(key)) {
        box(x, floor + rail.height * half, z, rail.post, rail.height, rail.post, colors.rail, root)
        placed.add(key)
      }
      return [x, floor + rail.height, z] as const
    })
    for (const [index, post] of posts.entries()) {
      const next = posts[index + 1]
      if (!next) continue
      strut(box, root, post, next, rail.thickness, colors.rail)
      strut(box, root, [post[0], post[1] - rail.height * half, post[2]], [next[0], next[1] - rail.height * half, next[2]], rail.thickness * half, colors.rail)
    }
  }
  const inset = stringer.width * half
  for (const { area: [left, right, south, north], rise: [start, end] } of flights) {
    for (const x of [left + inset, right - inset]) run(x, south, x, north, start, end)
  }
  // Clip each guard to the flat floor it borders. The openings onto the flights stay clear.
  for (const { area: [left, right, south, north], top } of [...landings, deck]) {
    for (const [x1, z1, x2, z2] of rails) {
      if (x1 === x2 && (x1 === left || x1 === right)) {
        const from = Math.max(z1, south), to = Math.min(z2, north)
        const x = x1 === left ? left + inset : right - inset
        if (from < to) run(x, from, x, to, top)
      }
      if (z1 === z2 && (z1 === south || z1 === north)) {
        const from = Math.max(x1, left), to = Math.min(x2, right)
        if (from < to) run(from + inset, z1, to - inset, z1, top)
      }
    }
  }
}

function compass({ paint, box }: MeshFactory, root: TransformNode) {
  const pearl = paint(plate.ivory, true)
  pearl.emissiveColor.setAll(plate.glimmer)
  const centre = fireWatchGeometry.deck.top + plate.y
  const face = plate.reach - (plate.frame[2] + plate.face[2]) * half
  const ink = face - plate.face[2]
  for (const { x, z, lines } of plate.marks) {
    const yaw = Math.atan2(x, z)
    box(plate.reach * x, centre, plate.reach * z, ...plate.frame, plate.brass, root).rotation.y = yaw
    box(face * x, centre, face * z, ...plate.face, plate.enamel, root).rotation.y = yaw
    const at = (u: number, v: number) => [ink * x + u * z * plate.unit, centre + v * plate.unit, ink * z - u * x * plate.unit] as const
    for (const [a, b, c, d] of lines) strut(box, root, at(a, b), at(c, d), plate.stroke, pearl)
  }
}

// A recessed dial with a two-tone rose. Each point has a light and a
// shaded facet. The long rust-red needle matches the north window.
function finderDial(meshes: MeshFactory, root: TransformNode, y: number) {
  const { cylinder, box } = meshes
  const p = plate.dial
  const fullTurn = Math.PI * double
  const top = y + p.base
  const inner = p.width * half - p.lip
  cylinder(0, y + p.base * half, 0, p.width, p.width, p.base, finderSides * double, p.trim, root)
  cylinder(0, top, 0, inner * double, inner * double, p.lip, finderSides * double, p.inset, root)
  for (let i = 0; i < p.ticks; i++) {
    const a = i * fullTurn / p.ticks
    const [width, height, length] = i % (p.ticks / p.divisions) ? p.minor : p.major
    const r = inner - p.lip - length * half
    box(Math.sin(a) * r, top + p.raised, Math.cos(a) * r, width, height, length, p.enamel, root).rotation.y = a
  }
  for (let i = 0; i < p.fasteners; i++) {
    const a = i * fullTurn / p.fasteners
    const dx = Math.sin(a), dz = Math.cos(a)
    const reach = i % double ? p.short : p.long
    cylinder(dx * p.edge, y, dz * p.edge, p.stud, p.stud, p.lip, roofSides * double, p.rim, root)
    for (const sign of signs) {
      const across = p.waist * sign
      const color = sign < 0 ? p.trim : i === 0 ? p.needle : p.enamel
      const points = [0, top + p.base, 0, dx * reach, top + p.raised, dz * reach, dz * across, top + p.raised, -dx * across]
      meshes.surface('Wind rose', points, [...p.facets[Number(sign > 0)]], meshes.paint(color), root, [...p.uv])
    }
  }
  cylinder(0, top + p.base, 0, ...p.hub, finderSides, p.trim, root)
}

function buildCab(meshes: MeshFactory, root: TransformNode) {
  const { box, cylinder } = meshes
  const { deck, cab, colors, finder, flag } = fireWatchGeometry
  const [minX, maxX, minZ, maxZ] = deck.area
  const inset = cab.postSize * half
  const roofBase = deck.top + cab.roofHeight
  for (const x of [minX + inset, maxX - inset]) {
    for (const z of [minZ + inset, maxZ - inset]) box(x, deck.top + cab.roofHeight * half, z, cab.postSize, cab.roofHeight, cab.postSize, colors.cabTrim, root)
  }
  // A lintel band below the eaves frames the open windows.
  for (const s of signs) {
    box(0, roofBase - cab.lintel * half, s * (maxZ - inset), maxX - minX, cab.lintel, cab.wallThickness, colors.cabWall, root)
    box(s * (maxX - inset), roofBase - cab.lintel * half, 0, cab.wallThickness, cab.lintel, maxZ - minZ, colors.cabWall, root)
  }
  const span = (maxX - minX) * half + cab.roofOverhang
  const soffit = box(0, roofBase, 0, span * double, cab.lintel * half, span * double, colors.cabTrim, root)
  soffit.receiveShadows = true
  const roof = cylinder(0, roofBase + cab.roofRise * half, 0, 0, span * double * Math.SQRT2, cab.roofRise, roofSides, colors.roof, root)
  roof.rotation.y = quarterTurn * half
  const [pedestalWidth, pedestalHeight, pedestalDepth] = finder.pedestal
  box(0, deck.top + pedestalHeight * half, 0, pedestalWidth, pedestalHeight, pedestalDepth, colors.finder, root)
  const [topWidth, topHeight] = finder.top
  cylinder(0, deck.top + pedestalHeight + topHeight * half, 0, topWidth, topWidth, topHeight, finderSides, colors.finderTop, root)
  const face = deck.top + pedestalHeight + topHeight
  finderDial(meshes, root, face)
  const [sightWidth, sightHeight] = finder.sight
  for (const s of signs) {
    const z = s * finder.ring * half
    box(0, face + sightHeight * half, z, sightWidth, sightHeight, sightWidth, plate.dial.glass, root)
    box(0, face + sightHeight, z, ...plate.dial.tab, colors.finder, root)
  }
  const poleTop = roofBase + cab.roofRise + flag.height
  box(0, (roofBase + cab.roofRise * half + poleTop) * half, 0, flag.pole, poleTop - roofBase - cab.roofRise * half, flag.pole, colors.cabTrim, root)
  const [clothWidth, clothHeight] = flag.cloth
  box(clothWidth * half, poleTop - clothHeight * half, 0, clothWidth, clothHeight, flag.pole * half, colors.flag, root)
}

export function createFireWatch(meshes: MeshFactory, base: number, site = fireWatch) {
  const root = new TransformNode(site.name + ' Fire Watch tower', meshes.scene)
  root.position.set(site.x, base, site.z)
  root.rotation.y = site.heading
  const { deck, legs } = fireWatchGeometry
  const corner = deck.area[1] - legs.inset + legs.splay
  const footing = legs.size * double
  // The stair stands on the same sloping ground as the four stone pads.
  const footAt = (x: number, z: number) => Math.min(0, groundHeight(fireWatchPoint(x, z, site)) - base) - footing
  for (const x of signs) for (const z of signs) {
    const bottom = footAt(x * corner, z * corner)
    meshes.box(x * corner, bottom * half, z * corner, footing, -bottom + footing, footing, '#756f60', root)
  }
  buildFrame(meshes.box, root)
  buildStairs(meshes.box, root, footAt)
  buildRails(meshes.box, root)
  buildCab(meshes, root)
  compass(meshes, root)
  meshes.batchModel(root)
  return root
}
