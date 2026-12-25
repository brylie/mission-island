import { PointLight } from '@babylonjs/core/Lights/pointLight'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { roomAt, type walkInRooms } from '../walk-in-rooms'
import { nightLighting } from '../weather'
import { distance, type Point } from '../world'
import { assembly } from './garden-room'
import { crewLamp, type LampGuest } from './room-lamp'

const cylinderSides = 14

// Named paint, place, size and an optional turn. Turned parts give their two
// diameters and height instead.
type Vec = readonly [number, number, number]
type Board = readonly [paint: string, at: Vec, size: Vec, turn?: Vec]
type Turned = readonly [paint: string, at: Vec, top: number, bottom: number, height: number, sides?: number]
interface Kit { boards: readonly Board[], turned: readonly Turned[] }

interface Lamps {
  colour: string
  view: number
  light: { at: readonly [number, number, number], range: number, power: number, day: number }
}

// Joinery for one room: named paints, and lists of boards and turned parts.
export function roomJoiner(m: MeshFactory, colours: Readonly<Record<string, string>>, wood: readonly string[], floor: number) {
  const pigment = (name: string) => wood.includes(name) ? m.paintSurface('wood', colours[name]) : m.paint(colours[name])
  function build(root: TransformNode, { boards, turned }: Kit) {
    for (const [paint, at, size, turn] of boards) {
      const board = m.box(...at, ...size, pigment(paint), root)
      if (turn) board.rotation.set(...turn)
    }
    for (const [paint, at, top, bottom, height, sides = cylinderSides] of turned) {
      m.cylinder(...at, top, bottom, height, sides, pigment(paint), root)
    }
  }
  function standing(root: TransformNode, kit: Kit, { x, z }: Point, heading = 0, y = floor) {
    const node = new TransformNode('Room fitting', m.scene)
    node.parent = root
    node.position.set(x, y, z)
    node.rotation.y = heading
    build(node, kit)
    return node
  }
  return { pigment, build, standing }
}

// One lamp lights a whole room. The furniture is drawn only close by. The floor,
// walls and ceiling always draw, or the outside paint would fill the open door
// and windows from far away. Two close rooms both draw.
export function roomView(m: MeshFactory, room: typeof walkInRooms[number], name: string, lamps: Lamps, line: (root: TransformNode) => void, draw: (root: TransformNode, bulbs: StandardMaterial) => void) {
  const { building } = room
  const bulbs = new StandardMaterial(`${name} lamps`, m.scene)
  const colour = Color3.FromHexString(lamps.colour)
  bulbs.diffuseColor = colour.clone()
  bulbs.specularColor = Color3.Black()
  const furniture = assembly(m, name, (root) => draw(root, bulbs))
  const lining = assembly(m, `${name} lining`, line)
  // The shell around it already casts the shadow.
  for (const mesh of lining.getChildMeshes()) m.shadows.removeShadowCaster(mesh, false)
  for (const root of [furniture, lining]) {
    root.position.set(building.x, 0, building.z)
    root.rotation.y = building.heading ?? 0
  }
  const { light: l } = lamps
  const [x, y, z] = l.at
  const at = room.place({ x, z })
  const light = new PointLight(`${name} lamplight`, new Vector3(at.x, y, at.z), m.scene)
  light.diffuse = colour.clone()
  light.specular = Color3.Black()
  light.range = l.range
  // Materials take the first four lights in a mesh's list. This one stays on
  // for its own room, so a torch lit earlier cannot leave the room dark.
  light.includedOnlyMeshes = [...lining.getChildMeshes(), ...furniture.getChildMeshes()]
  // Somebody on the street, or gliding over the roof, keeps the light of their own torch.
  const shareLight = crewLamp(light, (at) => at.y < room.plan.storey && roomAt(at) === room)
  return {
    furniture,
    light,
    update: (camera: Point, hour: number, figures?: LampGuest[]) => {
      const near = distance(camera, building) < lamps.view
      shareLight(near, figures)
      furniture.setEnabled(near)
      // The windows look few ways, so the lamps stay on through the day.
      const level = l.day + (1 - l.day) * nightLighting(hour)
      light.intensity = l.power * level
      colour.scaleToRef(level, bulbs.emissiveColor)
      return near
    },
  }
}
