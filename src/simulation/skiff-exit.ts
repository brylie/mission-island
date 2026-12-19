import { windfish } from '../assets/geometry/windfish.ts'
import type { Player, Skiff } from '../protocol.ts'
import { maxWadeDepth, waterDepth, waterLevel, withinSkiffBoundary } from '../terrain.ts'
import { dockEndZ, harborDock, offset, type Point } from '../world.ts'
import { canWalkAt } from './movement.ts'

const half = 0.5
const halfDockWidthM = harborDock.width * half
const dockSideClearanceM = 0.275
const dockEndClearanceM = 0.67
const dockStartClearanceM = 0.5
export const minimumNavigableDepthM = 0.24
const skiffSides = 2
export const maximumExitSpeedMps = 0.65
const sideExitLateralM = 2.1
const sideExitForwardM = 0.36
const bowExitM = 2.95
const sternExitM = -2.6
const exitClearanceRadiusM = 0.43
const maximumExitDepthM = 0.55

export function navigable(point: Point) {
  const byDock = Math.abs(point.x - harborDock.x) < halfDockWidthM + dockSideClearanceM
    && point.z > dockEndZ - dockEndClearanceM && point.z < harborDock.firstZ + dockStartClearanceM
  return !byDock && withinSkiffBoundary(point) && waterDepth(point) >= minimumNavigableDepthM
}

export const keelRoom = 0.94
const swimmerRoom = 1.16
export function clearWater(point: Point, swimmers: readonly Player[], diver?: Player) {
  if (Math.hypot(point.x - windfish.site.x, point.z - windfish.site.z) < windfish.mooring.clearance) return false
  if (swimmers.some((p) => p !== diver && p.connected && p.swimming && (p.under ?? 0) < keelRoom && Math.hypot(p.x - point.x, p.z - point.z) < swimmerRoom)) return false
  return navigable(point) && waterDepth(point) > maxWadeDepth && canWalkAt(point, exitClearanceRadiusM, -Infinity)
}

export function skiffExit(skiff: Skiff, seat: Player['seat'], canSwim = false, swimmers: readonly Player[] = []) {
  if (Math.abs(skiff.speed) > maximumExitSpeedMps) return
  const side = seat === 'port' ? -1 : 1
  const locations = [offset(skiff, side * sideExitLateralM, sideExitForwardM), offset(skiff, -side * sideExitLateralM, sideExitForwardM), offset(skiff, 0, bowExitM), offset(skiff, 0, sternExitM)]
  const land = locations.find((point) => canWalkAt(point, exitClearanceRadiusM, waterLevel - maximumExitDepthM))
  if (land || !canSwim) return land
  return locations.slice(0, skiffSides).find((point) => clearWater(point, swimmers))
}
