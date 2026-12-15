import { landscapeControls as sky } from '../assets/recipes/workbench-landscape-views'
import { stepS } from '../habitat/habitat-state'
import { currentRoadLayouts } from '../roads'
import { woodlandPatch, type ForestFrame } from '../simulation/forest-life'
import { listeningSites, weighWood, type ListeningPlace } from '../woodland-sites'
import { onHighwood } from '../worlds/starter/highwood-habitat-source'
import { listeningPlaces, woodland } from '../worlds/starter/layout/wildlife'
import { exportDraftJson } from './file-download'
import { control, range, type Control, type Values } from './subject'

const initial = listeningPlaces[0]
const percent = 100
const sweepSpeed = 4
const half = 0.5
const seedLimit = 99999
const heightM = 1.2
const maxInspectS = 90
const key = (n: number) => Math.round(n * percent) + '%'
const natural = (values: Values) => listeningSites(Number(values.surveySeed), Number(values.density))
const subject = (values: Values): ListeningPlace => ({
  x: Number(values.x),
  z: Number(values.z),
  seed: Math.round(Number(values.treeSeed)),
  deer: Boolean(values.browse),
  id: 'listening-place',
})

export const woodlandControls: Control[] = [
  control('location', 'Listening place', initial.id, { westfell: 'Westfell', alder: 'Alder above ford', custom: 'Custom' }),
  control('watchBird', 'Follow', 'clearing', { clearing: 'Whole glade', woodpecker: 'Woodpecker', jay: 'Jay' }),
  control('policy', 'Placement', 'authored', { authored: 'Plant a site here', natural: 'Survey island' }),
  { type: 'number', key: 'x', label: 'Centre X (m)', value: initial.x, ...sky.coordinateLimits },
  { type: 'number', key: 'z', label: 'Centre Z (m)', value: initial.z, ...sky.coordinateLimits },
  { type: 'number', key: 'focusHeight', label: 'Camera height (m)', value: heightM, ...sky.focusLimits },
  { type: 'number', key: 'treeSeed', label: 'Site seed', value: initial.seed, min: 0, max: seedLimit, step: 1 },
  { type: 'checkbox', key: 'browse', label: 'Roe deer', value: true },
  { type: 'number', key: 'surveySeed', label: 'Survey seed', value: woodland.ground.seed, min: 0, max: seedLimit, step: 1 },
  range('density', 'Wild site density', woodland.ground.density, 0, 1, 1 / percent),
  range('hour', 'Island hour', ...sky.hour),
  range('rain', 'Rain intensity', ...sky.rain),
  { type: 'checkbox', key: 'approach', label: 'Simulate one walker', value: false },
  { type: 'checkbox', key: 'cover', label: 'Regrown log shelter', value: true },
]
export function woodlandRelated(changed: string, values: Values): Values | undefined {
  if (changed === 'location') {
    const site = listeningPlaces.find((p) => p.id === values.location)
    if (site) return { x: site.x, z: site.z, treeSeed: site.seed, browse: site.deer, policy: 'authored' }
  }
  if (['x', 'z', 'treeSeed', 'browse'].includes(changed)) return { location: 'custom', policy: 'authored' }
  if (['density', 'surveySeed'].includes(changed)) return { policy: 'natural' }
}

export function visitWild(values: Values) {
  const wild = natural(values).slice(listeningPlaces.length)
  if (!wild.length) return
  const previous = wild.findIndex(({ x, z }) => x === values.x && z === values.z)
  const site = wild[(previous + 1) % wild.length]
  if (site) Object.assign(values, { x: site.x, z: site.z, treeSeed: site.seed, browse: site.deer, location: 'custom', policy: 'natural' })
}
export const hasWild = (values: Values) => natural(values).length > listeningPlaces.length

export function exportWood(values: Values) {
  const recipe = values.policy === 'natural'
    ? { seed: Number(values.surveySeed), density: Number(values.density) }
    : subject(values)
  exportDraftJson('juniper-woodland.json', { version: 1, units: 'metres', source: 'src/worlds/starter/layout/wildlife.ts', policy: values.policy, recipe })
}

export function previewWoodland() {
  let previous = '', roads = currentRoadLayouts(), reason = ''
  let patch: ReturnType<typeof woodlandPatch> | undefined
  let next = 0, last = 0
  let site = initial as ListeningPlace
  let frame: ForestFrame = { animals: [], tracks: [] }
  return (time: number, values: Values) => {
    const requested = Math.min(maxInspectS, time)
    const weather = { hour: Number(values.hour), rain: Number(values.rain) }
    const identity = JSON.stringify(values)
    if (identity !== previous || roads !== currentRoadLayouts() || requested < last) {
      previous = identity
      roads = currentRoadLayouts()
      next = 0
      const isSurvey = values.policy === 'natural'
      const sites = isSurvey ? natural(values) : [subject(values)]
      const selected = sites.find((p) => p.x === values.x && p.z === values.z)
      site = selected ?? subject(values)
      const sample = weighWood(site)
      const land = onHighwood(site)
      patch = selected && land ? woodlandPatch(site, 0) : undefined
      frame = { animals: [], tracks: [] }
      const why = !land ? 'Outside Highwood' : !selected ? 'No selected site here. Try Next wild site.' : patch?.trees.length + ' trees'
      const tally = isSurvey ? (sites.length - listeningPlaces.length) + ' wild sites · ' : 'Authored · '
      reason = tally + why + ' · ' + sample.habitat + ' · wood ' + key(sample.wood) + ' · slope ' + key(sample.slope) + ' · wetness ' + key(sample.wetness) + ' · suitability ' + key(sample.score)
    }
    last = requested
    while (next <= requested) {
      if (!patch) break
      const along = next * sweepSpeed % woodland.ground.side
      const visitor = { x: site.x - woodland.ground.side * half + along, z: site.z, noise: sweepSpeed * woodland.roe.hearing }
      frame = patch.step(stepS, values.approach ? [visitor] : [], weather, Boolean(values.cover))
      next += stepS
    }
    return { frame, reason: reason + ' · ' + frame.animals.length + ' animals' }
  }
}
