import { FresnelParameters } from '@babylonjs/core/Materials/fresnelParameters'
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { MeshFactory } from '../island-meshes'
import { cupHeldUp, sipSeconds } from '../interactions/tea'
import type { Player, Snapshot } from '../protocol'
import { cushionFor } from '../sitting'
import { walkInRooms } from '../walk-in-rooms'
import { motionTime } from '../weather'
import type { createCrew } from './crew'
import { sipPoint, trayPoint } from './crew-reach'
import { cupBand, cupHandle, cupWall, teaLevel, turned } from './cup-shape'
import { teaService } from './geometry/tea-room'

const half = 0.5
const { cup: c, tray, sip, steam, blends, latte, toast } = teaService

type Sitter = Pick<ReturnType<typeof createCrew>, 'root' | 'body'>

interface Seat { x: number, z: number, heading: number, id: number }

// Rises, rests at the lips and comes back within one sip. Both screens read the
// same host time, so a shared toast lifts together.
function lift(state: Snapshot, player: Player) {
  const { sippedAt, raisedAt } = player.tea ?? {}
  const now = motionTime(state)
  if (raisedAt !== undefined && cupHeldUp(player.tea)) return toast.height * Math.max(0, Math.min(1, (now - raisedAt) / toast.rise))
  if (sippedAt === undefined) return 0
  const age = (now - sippedAt) / sipSeconds
  if (age < 0 || age > 1) return 0
  // A cup that was held up goes on to the lips from where it was.
  const held = raisedAt === undefined || age > half ? 0 : toast.height
  return Math.max(held, Math.min(1, Math.sin(age * Math.PI) / Math.SQRT1_2))
}

function tablePlace(place: Seat) {
  for (const { plan, seats, fittings } of walkInRooms) {
    const index = seats.findIndex(({ id }) => id === place.id)
    if (index < 0) continue
    const table = fittings[plan.seats[index].table]
    const x = Math.sin(place.heading), z = Math.cos(place.heading)
    return new Vector3(table.x - x * c.place + z * c.side, plan.floor + c.table, table.z - z * c.place - x * c.side)
  }
}

function cupPoint(state: Snapshot, player: Player, place: Seat, { root, body }: Sitter) {
  const rest = tablePlace(place)
  if (!rest) return
  const lips = Vector3.TransformCoordinates(sipPoint(body.scaling.y), root.computeWorldMatrix(true))
  return Vector3.Lerp(rest, lips, lift(state, player))
}

function raisedCup(state: Snapshot, player: Player, place: Seat, sitter: Sitter) {
  return player.tea && lift(state, player) > 0 ? cupPoint(state, player, place, sitter) : undefined
}

// The middle of a raised cup, where the hand closes round it. It leans with the cup.
export function raisedCupMiddle(state: Snapshot, player: Player, place: Seat, sitter: Sitter) {
  const tilt = sip.tilt * lift(state, player)
  const middle = c.rim + c.height * half
  const ahead = middle * Math.sin(tilt)
  return raisedCup(state, player, place, sitter)?.addInPlaceFromFloats(ahead * Math.sin(place.heading), middle * Math.cos(tilt), ahead * Math.cos(place.heading))
}

// Milk foam and the pinch of powder on it. They sit inside the brew's own disc and shrink with it.
function topping(m: MeshFactory, brew: TransformNode, name: string, width: number, layer: number, paint: StandardMaterial) {
  const disc = m.cylinder(layer * latte.aside, c.bore * half + (layer + half) * latte.thick, 0, width + width, width + width, latte.thick, c.sides, paint, brew, false)
  disc.name = name
  return disc
}

function service(m: MeshFactory, root: TransformNode, liquids: StandardMaterial[], vapour: StandardMaterial) {
  const cup = new TransformNode('Tea cup', m.scene)
  cup.parent = root
  const glaze = m.paint(c.glaze), band = m.paint(c.band)
  // Hollow, so the tea shows as its level falls.
  for (const [name, profile, paint] of [['Cup', cupWall, glaze], ['Cup band', cupBand, band]] as const) {
    const { positions, indices } = turned(profile, c.sides)
    m.shadows.addShadowCaster(m.surface(name, positions, indices, paint, cup))
  }
  for (const { x, y, w, h } of cupHandle) m.box(x, y, 0, w, h, c.bore + c.bore, glaze, cup)
  const brew = m.cylinder(0, 0, 0, 1 + 1, 1 + 1, c.bore, c.sides, liquids[0], cup, false)
  const foam = topping(m, brew, 'Milk foam', latte.foam, 0, liquids[0])
  const dust = topping(m, brew, 'Latte dusting', latte.dust, 1, liquids[0])
  const wisps = Array.from({ length: steam.wisps }, () => {
    const wisp = m.sphere(0, 0, 0, steam.width, steam.width, steam.width, vapour, cup)
    m.shadows.removeShadowCaster(wisp)
    wisp.receiveShadows = false
    return wisp
  })
  const board = new TransformNode('Tea tray', m.scene)
  board.parent = root
  const wood = m.paintSurface('wood', tray.wood)
  m.box(0, 0, 0, tray.w, tray.board, tray.d, wood, board)
  for (const side of [-1, 1]) {
    m.box(side * tray.w * half, tray.lip * half, 0, tray.board, tray.lip, tray.d, wood, board)
    m.box(0, tray.lip * half, side * tray.d * half, tray.w, tray.lip, tray.board, wood, board)
  }
  // The painted edge keeps a pale saucer apart from a pale table after dark.
  const saucer = new TransformNode('Saucer', m.scene)
  saucer.parent = root
  m.cylinder(0, -c.edge * half * half, 0, c.saucer + c.saucer, c.saucer, c.rim - c.edge * half, c.sides, band, saucer)
  const dish = c.saucer - c.edge
  m.cylinder(0, 0, 0, dish + dish, c.saucer, c.rim, c.sides, glaze, saucer)
  return { cup, brew, foam, dust, wisps, board, saucer }
}

export function teaCups(m: MeshFactory, crew: Sitter[]) {
  const liquid = (name: string, colour: string) => {
    const material = new StandardMaterial(name, m.scene)
    material.diffuseColor = Color3.FromHexString(colour)
    return material
  }
  const liquids = blends.map(({ name, brew }) => liquid(name, brew))
  const toppings = blends.map((blend) => 'foam' in blend ? { foam: liquid(blend.name + ' foam', blend.foam), dust: liquid(blend.name + ' dusting', blend.dust) } : undefined)
  const vapour = new StandardMaterial('Tea steam', m.scene)
  vapour.diffuseColor = vapour.emissiveColor = Color3.White()
  vapour.specularColor = Color3.Black()
  // Seen through the middle a puff is white, and it thins to nothing at its edge.
  vapour.alpha = 0
  const soft = vapour.opacityFresnelParameters = new FresnelParameters()
  soft.leftColor = Color3.Black()
  soft.rightColor = Color3.White()
  soft.power = steam.soft
  soft.bias = 0
  // Made with the crew, not at the first pour. The lamp in a room lights the meshes
  // that each crewmate has when the island is built, and a later cup would stay dark.
  const made = crew.map((mate) => {
    const root = new TransformNode('Tea service', m.scene)
    const parts = service(m, root, liquids, vapour)
    root.parent = mate.root
    root.setEnabled(false)
    return { root, ...parts }
  })

  return (id: number, state: Snapshot, player: Player | undefined, time: number) => {
    const tea = player?.connected ? player.tea : undefined
    if (!tea || !player) {
      made[id].root.setEnabled(false)
      return
    }
    const { root, cup, brew, foam, dust, wisps, board, saucer } = made[id]
    root.setEnabled(true)
    const place = cushionFor(state, player.sitting)
    const seat = place && tablePlace(place)
    board.setEnabled(!seat)
    cup.position.setAll(0)
    cup.rotation.setAll(0)
    if (seat && place) {
      root.parent = null
      root.position.copyFrom(seat)
      root.rotation.y = place.heading
      const raised = raisedCup(state, player, place, crew[id])
      if (raised) {
        Vector3.TransformCoordinatesToRef(raised, root.computeWorldMatrix(true).clone().invert(), cup.position)
        cup.rotation.x = sip.tilt * lift(state, player)
      }
    }
    else {
      root.parent = crew[id].root
      root.position.copyFrom(trayPoint(crew[id].body.scaling.y))
      root.rotation.y = 0
    }
    saucer.position.y = seat ? c.rim * half : tray.board
    brew.setEnabled(tea.sips > 0)
    const level = teaLevel(tea.sips)
    brew.position.y = level.y - c.bore * half
    brew.scaling.x = brew.scaling.z = level.radius
    brew.material = liquids[tea.blend]
    const topped = toppings[tea.blend]
    for (const disc of [foam, dust]) disc.setEnabled(Boolean(topped))
    if (topped) {
      foam.material = topped.foam
      dust.material = topped.dust
    }
    for (const [i, wisp] of wisps.entries()) {
      const phase = (time * steam.pace * half + i / wisps.length) % 1
      wisp.setEnabled(tea.sips > 0)
      // Off the tea, wider as it climbs, and gone before the top.
      wisp.position.set(Math.sin(time + i * Math.PI) * steam.sway * phase, level.y + steam.rise * phase, 0)
      wisp.scaling.setAll(steam.width * (steam.start + (1 - steam.start) * phase))
      wisp.visibility = steam.opacity * Math.sin(phase * Math.PI)
    }
  }
}
