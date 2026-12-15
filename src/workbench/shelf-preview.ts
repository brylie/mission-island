import { shoalSurvey as s } from '../worlds/starter/layout/wildlife.ts'
import { accessibleShelf, feedingGrounds, feedingRun, weighShelf } from '../simulation/feeding-grounds.ts'
import { createCoastalSchool } from '../simulation/coastal-school.ts'
import { schoolStep } from '../simulation/fish-school.ts'
import { waterDepth } from '../terrain.ts'
import { distance } from '../world.ts'
import type { Values } from './subject.ts'

const durationS = 90
const decimals = 2
const percent = 100
const disturbanceAt = 4
const swimmingRange = 1.9
const approachSeconds = 1.05
const share = (v: number) => Math.round(v * percent) + '%'
const subject = (values: Values) => ({ x: Number(values.x), z: Number(values.z) })
const survey = (v: Values) => feedingGrounds(Number(v.surveySeed), Number(v.abundance))

export function nextShelf(v: Values) {
  const wild = survey(v)
  const previous = wild.findIndex((site) => distance(subject(v), site) < s.limits.step)
  const next = wild[(previous + 1) % wild.length]
  if (next) Object.assign(v, { x: next.x, z: next.z, shelf: 'survey' })
}

const sitesLabel = (count: number) => count + (count === 1 ? ' wild site' : ' wild sites')
const surveyHint = (count: number) => count ? 'Try Next shelf' : 'Increase density or change seed'

export function previewShelf() {
  let key = '', reason = '', tick = 0
  let school: ReturnType<typeof createCoastalSchool> | undefined
  return (time: number, values: Values) => {
    const target = Math.floor(Math.max(0, Math.min(durationS, time)) / schoolStep)
    const signature = JSON.stringify(values)
    const probe = subject(values)
    if (signature !== key || target < tick) {
      key = signature
      tick = 0
      const natural = values.shelf === 'survey'
      const sites = natural ? survey(values) : []
      const site = sites.find((place) => distance(place, probe) < s.limits.step)
      const water = site ?? weighShelf(probe)
      const accepted = natural ? Boolean(site) : accessibleShelf(water)
      const mode = natural ? sitesLabel(sites.length) : 'Authored'
      const description = accepted ? (values.roam ? 'Travelling' : 'Resident') : natural ? surveyHint(sites.length) : 'Needs open water'
      reason = mode + ' · ' + description + ' · depth ' + water.depth.toFixed(decimals) + ' m · turning room ' + share(water.shelf)
        + ' · shelter ' + share(water.shelter) + ' · fit ' + share(water.score)
      school = accepted ? createCoastalSchool(Number(values.motionSeed), water, waterDepth, values.roam ? feedingRun(water) : undefined) : undefined
    }
    if (school) while (tick < target) {
      const t = tick * schoolStep - disturbanceAt
      school.step(values.disturb && t >= 0 && t < approachSeconds ? [{ ...probe, range: swimmingRange }] : [])
      tick++
    }
    const group = school?.frame()
    const centre = group?.fish.reduce((mean, p, _, fish) => ({
      x: mean.x + p.x / fish.length,
      z: mean.z + p.z / fish.length,
    }), { x: 0, z: 0 })
    const pose = group?.fish.some((fish) => fish.startled) ? ' · Scattering' : group?.regrouping ? ' · Regrouping' : ''
    return { group, centre, label: reason + pose }
  }
}
