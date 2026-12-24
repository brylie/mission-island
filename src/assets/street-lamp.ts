import type { Material } from '@babylonjs/core/Materials/material'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { streetLampGeometry } from './geometry/site-props.ts'

type Site = { x: number, y: number, z: number }
type Support = { postBase: number, extension: number } | { pendantTop: number }
export type MountLamp = (root: TransformNode, site: Site, support: Support) => void

const half = 0.5

export function createStreetLamp(
  { box, cylinder, sphere }: MeshFactory,
  { x, y, z }: Site,
  globe: Material,
  bulbs?: TransformNode,
  support?: Support,
) {
  const { arm, bulb, hood, pole } = streetLampGeometry
  const iron = '#4c584b'
  // Street posts batch with the fixed scenery. Work lamps belong to their building.
  const parent = support && bulbs
  const pendant = support && 'pendantTop' in support
  let centre = z
  if (pendant) {
    const stem = pole.topDiameter * half
    cylinder(x, y + (support.pendantTop + hood.y) * half, z, stem, stem, support.pendantTop - hood.y, pole.segments, iron, parent)
  }
  else {
    const base = support?.postBase ?? 0
    const extension = support?.extension ?? 0
    const [width, height, length] = arm.size
    cylinder(x, y + pole.centreY + base * half, z, pole.topDiameter, pole.baseDiameter, pole.height - base, pole.segments, iron, parent)
    box(x, y + arm.y, z + arm.z - extension * half, width, height, length + extension, iron, parent)
    centre += bulb.z - extension
  }
  cylinder(x, y + hood.y, centre, hood.topDiameter, hood.baseDiameter, hood.height, hood.segments, iron, parent)
  return sphere(x, y + bulb.y, centre, ...bulb.size, globe, bulbs, false)
}
