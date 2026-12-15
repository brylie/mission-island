import { gullReview } from '../assets/recipes/workbench-wildlife-studies'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { createGull } from '../assets/gull'
import { pierGull, approachPier } from '../simulation/pier-gulls'
import { gullAt, gullCycle, gullsSeekShelter } from '../gull-flight'
import type { Weather } from '../protocol'
import { control, type Entry, type Values } from './subject'

const halves = 2
const visitAt = 2
const naturalTakeoff = 18
const { perch, piling } = gullReview
const conditions: Record<string, Weather> = gullReview.conditions

const sky = (_time: number, values: Values) => conditions[String(values.sky)] ?? conditions.clear

export const gullStudy: Entry = {
  id: 'harbor-gull',
  name: 'Harbor gull landing',
  group: 'Animals',
  source: 'src/assets/gull.ts',
  description: 'Scrub the harbor gull’s circuit to see it bank, glide, flare, plant its feet, and fold its wings.',
  readout: 'Gull motion',
  duration: gullCycle(0).period,
  angle: gullReview.angle,
  ground: { height: 0, color: '#77999a' },
  weather: sky,
  controls: [
    control('scene', 'Circuit', 'study', { study: 'Landing study', pier: 'Juniper · quiet', visitor: 'Juniper · approach at 2 s' }),
    control('age', 'Bird', '0', { 0: 'Pearl', 1: 'Mottled' }, true),
    control('sky', 'Conditions', 'clear', { clear: 'Clear noon', wet: 'Wet noon', dusk: 'Dusk' }),
    { type: 'checkbox', key: 'follow', label: 'Follow gull', value: true },
  ],
  create(meshes, setup, _reportError, observe) {
    const stage = new TransformNode('Gull study framing', meshes.scene)
    meshes.cylinder(0, perch.y / halves, 0, piling.diameter, piling.diameter, perch.y, piling.sides, meshes.paintSurface('wood'), stage)
    const index = Number(setup.age ?? 0)
    const gull = createGull(meshes, index)
    gull.root.parent = stage
    gull.pose(gullAt(0, 0, perch, conditions.clear))
    return ({ time }, values) => {
      const weather = sky(time, values)
      const base = { depart: naturalTakeoff, wet: gullsSeekShelter(weather) }
      const close = values.scene === 'visitor' && time >= visitAt
      const visit = close ? approachPier(base, visitAt, index, 'visitor') : base
      const sample = values.scene === 'study' ? gullAt(time, 0, perch, weather) : pierGull(time, index, perch, weather, undefined, visit)
      gull.pose(sample, time)
      if (values.follow) stage.position.set(-sample.x, perch.y - sample.y, -sample.z)
      else stage.position.setAll(0)
      observe(sample.phase + (sample.grounded ? ' · feet on piling' : ' · airborne'))
    }
  },
}
