import { starterGullPerches } from './gull-sites.ts'
import { juniperCenter } from './juniper-habitat.ts'
import type { Snapshot } from './protocol.ts'
import type { CoastalSchoolFrame } from './simulation/coastal-school.ts'
import { offshoreSites, surveyedSchools } from './simulation/driftwood-school.ts'
import { shorebirds } from './simulation/oystercatchers.ts'
import { restingFlock } from './simulation/pasture.ts'
import { pierGull } from './simulation/pier-gulls.ts'
import { motionTime } from './weather.ts'
import type { Point } from './world.ts'
import { listeningPlaces } from './worlds/starter/layout/wildlife.ts'

export interface Track extends Point {
  id: string
  species: string
  state: string
  origin: string
  fish?: Point[]
  home?: Point
}
type Sample = Pick<Snapshot, 'weather' | 'dayMinutes' | 'islandTime' | 'juniper' | 'forest' | 'pier' | 'frogs' | 'driftwood' | 'greenLife'>
export interface Census {
  time: number
  hour: number
  rain: number
  tracks: Track[]
  walkers: Point[]
}

function woodOrigin(id: string) {
  if (id.startsWith('post/')) return 'Hall & Post'
  if (id.startsWith('canopy-')) return 'Generated canopy'
  const site = id.split('/')[0]
  if (site.startsWith('wild-')) return 'Generated woodland'
  return listeningPlaces.some((p) => p.id === site) ? 'Planned woodland · ' + site : 'Mill spring'
}

const point = ({ x, z }: Point) => ({ x, z })

// Project only wildlife and anonymous map locations. Never serialize a player or snapshot.
export function census(s: Sample, visitors: readonly Point[]): Census {
  const tracks: Track[] = []
  const time = motionTime(s)
  const reported = new Set<string>()
  for (const guest of visitors) {
    for (const bird of shorebirds(guest, time, s.weather.hour, visitors)) {
      if (reported.has(bird.id)) continue
      reported.add(bird.id)
      tracks.push({ ...point(bird), id: bird.id, species: 'oystercatcher', home: bird.home, state: bird.activity, origin: 'Generated strand' })
    }
  }
  function put(id: string, species: string, p: Point, state: string, origin: string) {
    tracks.push({ id, species, ...point(p), state, origin })
  }
  for (const a of s.forest?.animals ?? []) put(a.id, a.species, a, a.activity, woodOrigin(a.id))
  for (const [species, animals] of [['hare', s.juniper.hares], ['fox', s.juniper.foxes]] as const) {
    animals.forEach((a, i) => void put(species + i, species, { x: a.x + juniperCenter.x, z: a.z + juniperCenter.z }, a.behavior, 'Juniper Hollow'))
  }
  s.frogs?.forEach((a, i) => void put('frog' + i, 'common-frog', a, a.state, 'Alder banks'))
  s.greenLife?.pasture?.sheep.forEach((a, i) => void put('ewe' + i, 'sheep', a, restingFlock(s.weather) ? 'resting' : a.speed ? 'walking' : a.chew ? 'chewing' : 'standing', 'Pasture'))
  s.pier?.forEach((visit, i) => {
    const a = pierGull(motionTime(s), i, starterGullPerches[i], s.weather, undefined, visit)
    put('pier' + i, 'gull', a, a.grounded ? 'perched' : 'flying', 'Harbour piles')
  })
  function school(group: CoastalSchoolFrame, id: string, origin: string, home?: Point) {
    const fish = group.fish.map(point)
    const sum = fish.reduce((a, p) => ({ x: a.x + p.x, z: a.z + p.z }), { x: 0, z: 0 })
    const state = group.fish.some((p) => p.startled) ? 'scattering' : group.regrouping ? 'regrouping' : 'schooling'
    if (fish.length) tracks.push({ id, species: 'shoal', origin, state, fish, home, x: sum.x / fish.length, z: sum.z / fish.length })
  }
  school(s.driftwood, 'driftwood', 'Driftwood')
  s.driftwood.offshore?.forEach((group, i) => {
    if (group) school(group, 'shelf' + i, surveyedSchools.includes(offshoreSites[i] as typeof surveyedSchools[number]) ? 'Surveyed shelf' : 'Planned shelf')
  })
  for (const group of s.driftwood.wild ?? []) school(group, 'tide' + group.key, 'Generated sea', group.home)
  return { tracks, walkers: visitors.map(point), time, hour: s.weather.hour, rain: s.weather.rain }
}
