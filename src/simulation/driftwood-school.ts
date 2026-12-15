import { shoalWalk } from './shoal-walk.ts'
import { distance, type Point } from '../world.ts'
import { accessibleShelf, feedingGrounds, feedingRun, weighShelf, type FishingGround } from './feeding-grounds.ts'
import { placedShoals, shoalSurvey, starterOffshoreSchools } from '../worlds/starter/layout/wildlife.ts'
import { inSkiff } from '../actions.ts'
import { coastPoint, waterDepth, waterLevel } from '../terrain.ts'
import type { Player, Skiff } from '../protocol.ts'
import { createCoastalSchool, type CoastalSchoolFrame } from './coastal-school.ts'
import type { SchoolThreat } from './fish-school.ts'

const schoolBearingRad = -1.08
const schoolCoastRadiusRatio = 1.054
const waderSurfaceLeewayM = 0.08
const waderMinimumDepthM = 0.04
const swimmerDisturbanceRadiusM = 1.9
const paddlingSpeedThresholdMps = 0.12
const skiffDisturbanceRadiusM = 2.9

// Offshore from the middle Driftwood parasol, where the wading shelf meets open water.
export const driftwoodShallows = coastPoint(schoolBearingRad, schoolCoastRadiusRatio)

const offshoreWakeM = 115
const authoredSchools = starterOffshoreSchools.bearingsRad.map((angle) => coastPoint(angle, starterOffshoreSchools.coastRelativeRadius))

const fixed = placedShoals.map((p) => ({ ...weighShelf(p), roam: p.roam })).filter(accessibleShelf).slice(0, shoalSurvey.placedLimit)
const anchors = [...authoredSchools, ...fixed]
export const surveyedSchools = feedingGrounds()
export const offshoreSites = [...anchors, ...surveyedSchools]

export function createDriftwoodSchool(seed: number, preview = false, survey: FishingGround[] = surveyedSchools) {
  const school = createCoastalSchool(seed, driftwoodShallows, waterDepth)
  const sites = [...anchors, ...survey]
  const walk = shoalWalk([driftwoodShallows, ...sites])
  const offshore = sites.map((point, index) => {
    const place = fixed[index - authoredSchools.length]
    const shelf = place?.roam ? place : survey[index - anchors.length]
    return createCoastalSchool(seed + index + 1, point, waterDepth, shelf && feedingRun(shelf))
  })
  // The host sleeps distant groups. A landscape seek must instead recover the
  // same positions however the camera got there, even while time is paused.
  const ticks = new Map<typeof school, number>()
  function previewAt(target: number, camera?: Point): DriftwoodFrame {
    function advance(group: typeof school) {
      let tick = ticks.get(group) ?? 0
      while (tick < target) {
        group.step([])
        tick++
      }
      ticks.set(group, tick)
      return group.frame()
    }
    const groups = offshore.map((other, index) => !camera || distance(camera, sites[index]) < offshoreWakeM ? advance(other) : null)
    return { ...advance(school), wild: camera ? walk([camera], [], target) : undefined, offshore: groups.some(Boolean) ? groups : undefined }
  }
  const frame = (): DriftwoodFrame => ({ ...school.frame(), offshore: preview ? offshore.map((other) => other.frame()) : undefined })
  function step(players: readonly Pick<Player, 'connected' | 'sleeping' | 'seat' | 'swimming' | 'y' | 'x' | 'z'>[], skiff?: Skiff, camera?: Point) {
    const threats: SchoolThreat[] = []
    for (const p of players) {
      if (p.connected && !p.sleeping && !p.seat && (p.swimming || (p.y <= waterLevel + waderSurfaceLeewayM && waterDepth(p) > waderMinimumDepthM))) {
        threats.push({ x: p.x, z: p.z, range: swimmerDisturbanceRadiusM })
      }
    }
    // Riders disturb the water once, through the hull.
    if (skiff && (Math.abs(skiff.speed) > paddlingSpeedThresholdMps || players.some((p) => p.connected && inSkiff(p.seat)))) {
      threats.push({ x: skiff.x, z: skiff.z, range: skiffDisturbanceRadiusM })
    }
    school.step(threats)
    const near = (site: Point) => (preview && (!camera || distance(camera, site) < offshoreWakeM)) || players.some((p) => p.connected && distance(p, site) < offshoreWakeM)
    const groups = offshore.map((other, index) => {
      if (!near(sites[index])) return null
      other.step(threats)
      return other.frame()
    })
    const guests = preview && camera ? [camera] : players.filter((p) => p.connected)
    return { ...school.frame(), wild: walk(guests, threats), offshore: groups.some(Boolean) ? groups : undefined }
  }
  return { step, frame, previewAt }
}
export type DriftwoodFrame = CoastalSchoolFrame & { offshore?: (CoastalSchoolFrame | null)[], wild?: (CoastalSchoolFrame & { key: number, home?: Point })[] }
