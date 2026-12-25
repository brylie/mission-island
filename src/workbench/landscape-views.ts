import { juniperViews } from '../assets/recipes/juniper-views'
import { nightWatch } from '../assets/recipes/night-watch'
import { orbitFromEye } from '../capture-plan'
import { walks } from '../assets/geometry/curiosity'
import { walkDatum, walkIds, type Walk } from '../curiosity-sites'
import { landscapeShotPresets, shellglassShots, shellglassView, walkOrbits } from '../assets/recipes/workbench-landscape-views'
import { lookoutRecoverySubject } from '../lookout-recovery'
import { brinewickMarketSubject } from '../second-island/brinewick-market'
import { longAcreSubject } from '../second-island/long-acre'
import { shellglassCycle } from '../shellglass-tide'
import { driftwoodShallows } from '../simulation/driftwood-school'
import { falls, groundHeight, waterLevel } from '../terrain'
import type { Point } from '../world'
import { readFigureAddress } from './placed-figure'
import type { Values } from './subject'
import { liftSites } from '../worlds/starter/lift'

interface LandscapeView {
  label: string
  focus: Point & { height: number }
  alpha: number
  beta: number
  radius: number
  hour: number
  time: number
  // Settings for a figure that belongs to the view.
  figure?: Values
}

const half = 0.5
const farmThermal = liftSites.find(({ id }) => id === 'farm-fields') ?? liftSites[0]

const { focusHeight: driftwoodHeight, ...driftwood } = landscapeShotPresets['driftwood-fish']
const { focusHeight: farmHeight, ...farm } = landscapeShotPresets['farm-thermal-gulls']
const { focusHeight: fernfallHeight, ...fernfall } = landscapeShotPresets['fernfall-overlook']

function shellglassShot({ label, hour, phase }: { label: string, hour?: number, phase: number }): LandscapeView {
  return { ...shellglassView, label, hour: hour ?? shellglassView.hour, time: shellglassCycle * phase }
}

function walkShot(id: Walk): LandscapeView {
  const { x, z, name } = walks[id]
  const { height, ...orbit } = walkOrbits[id]
  const ground = groundHeight({ x, z })
  const rise = walkDatum(id, ground) - Math.max(waterLevel, ground)
  return { ...orbit, label: 'Walk · ' + name, focus: { x, z, height: rise + height } }
}

function roadShot(id: 'headwaters-verge' | 'westfell-stars' | 'alder-verge' | 'westfell-slot' | 'tea-room-seated' | 'tea-room-cup', time = 0): LandscapeView {
  const { label, eye, look, fov, hour, ...rest } = juniperViews[id]
  const { target, alpha, beta, radius } = orbitFromEye(eye, look, fov)
  return { label, focus: { x: look.x, z: look.z, height: target[1] }, alpha, beta, radius, hour, time, ...('placed' in rest && { figure: readFigureAddress(new URLSearchParams(rest.placed))?.values }) }
}

export const landscapeViews: Readonly<Record<string, LandscapeView>> = {
  'westfell-stars': roadShot('westfell-stars', nightWatch.first + nightWatch.flight * half),
  'headwaters-verge': roadShot('headwaters-verge'),
  'westfell-slot': roadShot('westfell-slot'),
  'alder-verge': roadShot('alder-verge'),
  'tea-room-seated': roadShot('tea-room-seated'),
  'tea-room-cup': roadShot('tea-room-cup'),
  'pinewoods-sunrise': landscapeShotPresets['pinewoods-sunrise'],
  'harbor-gulls': landscapeShotPresets['harbor-gulls'],
  'ferry-approach': landscapeShotPresets['ferry-approach'],
  'ferry-yard': landscapeShotPresets['ferry-yard'],
  'harbor-sunset': landscapeShotPresets['harbor-sunset'],
  'driftwood-fish': { ...driftwood, focus: { ...driftwoodShallows, height: driftwoodHeight } },
  'ferry-green': landscapeShotPresets['ferry-green'],
  'seabrook-hall': landscapeShotPresets['seabrook-hall'],
  'sailmakers-walk': landscapeShotPresets['sailmakers-walk'],
  'alder-marsh': landscapeShotPresets['alder-marsh'],
  'wind-fish': landscapeShotPresets['wind-fish'],
  'kelp-sun': landscapeShotPresets['kelp-sun'],
  'kelp-cove': landscapeShotPresets['kelp-cove'],
  'seabrook-market-runoff': landscapeShotPresets['seabrook-market-runoff'],
  'shellglass-rising': shellglassShot(shellglassShots.rising),
  'shellglass-retreating': shellglassShot(shellglassShots.retreating),
  'shellglass-low': shellglassShot(shellglassShots.low),
  'shellglass-night': shellglassShot(shellglassShots.night),
  'farm-thermal-gulls': { ...farm, focus: { x: farmThermal.x, z: farmThermal.z, height: groundHeight(farmThermal) + farmHeight } },
  'fernfall-overlook': { ...fernfall, focus: { ...falls, height: fernfallHeight } },
  ...Object.fromEntries(walkIds.map((id) => ['walk-' + id, walkShot(id)])),
  'tide-window-high': { ...walkShot('arch'), label: 'Tide Window · High water', time: shellglassCycle * half },
}

export const scenicChoices = [...Object.entries(landscapeViews).map(([id, view]) => [id, view.label]), [longAcreSubject, 'Long Acre Fields pollinators'], [brinewickMarketSubject, 'Brinewick Fish Market routine'], [lookoutRecoverySubject, 'Forest Lookout recovery']]

export function openFieldView(id: string) {
  if (id !== longAcreSubject && id !== brinewickMarketSubject && id !== lookoutRecoverySubject) return false
  location.hash = id + '?stage=island'
  return true
}
