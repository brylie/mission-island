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
import { cupBand, cupHandle, cupWall, teaLevel, turned } from './cup-shape'
import { teaService } from './geometry/tea-room'

const half = 0.5
const { cup: c, tray, sip, steam, blends, toast } = teaService
const spoutSides = 8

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

function cupPoint(state: Snapshot, player: Player, place: Seat, root: TransformNode) {
  const rest = tablePlace(place)
  if (!rest) return
  const lips = Vector3.TransformCoordinates(new Vector3(sip.x, sip.y, sip.z), root.computeWorldMatrix(true))
  return Vector3.Lerp(rest, lips, lift(state, player))
}

export function raisedCup(state: Snapshot, player: Player, place: Seat, root: TransformNode) {
  return player.tea && lift(state, player) > 0 ? cupPoint(state, player, place, root) : undefined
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
  const wisps = Array.from({ length: steam.wisps }, () => {
    const wisp = m.cylinder(0, 0, 0, steam.width * half, steam.width, steam.rise, spoutSides, vapour, cup, false)
    m.shadows.removeShadowCaster(wisp)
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
  const saucer = m.cylinder(0, c.rim * half, 0, c.saucer + c.saucer, c.saucer, c.rim, c.sides, glaze, root)
  return { cup, brew, wisps, board, saucer }
}

export function teaCups(m: MeshFactory, crew: { root: TransformNode }[]) {
  const liquids = blends.map(({ name, brew }) => {
    const liquid = new StandardMaterial(name, m.scene)
    liquid.diffuseColor = Color3.FromHexString(brew)
    return liquid
  })
  const vapour = new StandardMaterial('Tea steam', m.scene)
  vapour.diffuseColor = vapour.emissiveColor = Color3.White()
  vapour.alpha = steam.opacity * half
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
    const { root, cup, brew, wisps, board, saucer } = made[id]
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
      const raised = raisedCup(state, player, place, crew[id].root)
      if (raised) {
        Vector3.TransformCoordinatesToRef(raised, root.computeWorldMatrix(true).clone().invert(), cup.position)
        cup.rotation.x = sip.tilt * lift(state, player)
      }
    }
    else {
      root.parent = crew[id].root
      root.position.set(0, tray.up, tray.ahead)
      root.rotation.y = 0
    }
    saucer.position.y = seat ? c.rim * half : tray.board
    brew.setEnabled(tea.sips > 0)
    const level = teaLevel(tea.sips)
    brew.position.y = level.y - c.bore * half
    brew.scaling.x = brew.scaling.z = level.radius
    brew.material = liquids[tea.blend]
    for (const [i, wisp] of wisps.entries()) {
      const phase = (time * steam.pace * half + i / wisps.length) % 1
      wisp.setEnabled(tea.sips > 0)
      wisp.position.set(Math.sin(time * steam.pace + i * Math.PI) * steam.sway, c.height + steam.rise * (half + phase), 0)
      wisp.scaling.set(1 - phase, phase, 1 - phase)
    }
  }
}
