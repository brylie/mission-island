import { ferryYardModel } from './assets/geometry/ferry-terminal-model.ts'
import { waitingRoom } from './assets/geometry/packet-office.ts'
import { quay } from './assets/geometry/quay.ts'
import { ferryTerminal } from './worlds/starter/layout/places.ts'
import { ferryYard, inFerryYard, rampDeck } from './worlds/starter/ferry-terminal.ts'
import type { Point } from './world.ts'
import { deckTop } from './ferry-repair.ts'

const half = 0.5
const step = 0.05

export function quayHeight({ x, z }: Point) {
  const room = waitingRoom.site
  const sill = z <= ferryYard.minZ && z >= room.z + room.d * half && Math.abs(x - room.x) < room.w * half
  if (sill || inFerryYard({ x, z })) return ferryYardModel.pad.height
  if (z >= rampDeck.near && z <= ferryTerminal.z && Math.abs(x - ferryTerminal.x) < ferryTerminal.width * half) return quay.paving.rise
  return -Infinity
}

// Use the host’s support height to distinguish swimmers, walkers on
// the boards and people below the last plank, including at step seams.
export function onFerryBoards(foot: Point, height: number, open: boolean) {
  return open && Math.abs(height - deckTop(foot)) < step
}
