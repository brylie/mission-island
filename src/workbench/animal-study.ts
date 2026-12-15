import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { animalModels, type AnimalId } from '../animals/animal-catalog'
import { animalReferences } from '../assets/geometry/animal-references'
import { animalKitReview } from '../assets/recipes/workbench-wildlife-studies'
import type { AnimalClip } from '../assets/recipes/animal-motion'
import { animalBehavior, createAnimalRun, isDaylight, snapshotPose, type AnimalSnapshot, type AnimalStimuli } from '../animals/animal-behavior'
import { clipPose } from '../animals/animal-pose'
import { roeStance } from '../animals/roe-stance'
import { createAnimal } from '../animals/animal-rig'
import type { MeshFactory } from '../island-meshes'
import { groundHeight } from '../terrain'
import { fitCrop } from './reference-crop'
import { withReference } from './reference-link'
import { control, range, type Entry, type Values } from './subject'

// One Workbench subject per animal in the kit: scrub a single behaviour, or let the animal decide
// while a walker, the hour and the rain change around it (docs/workbench.md#model-and-animate-animals).

const { durationS, angle, cameraBodyLengths, cameraFlightHeights, subjectIds, habitatSites, walker, hours, rainPercent, maxSeed, marks, joint } = animalKitReview
const half = 0.5
const percent = 100
const live = 'live'
const animalIds = Object.keys(animalModels) as AnimalId[]

const stimuliFrom = (values: Values): AnimalStimuli => ({
  threat: Number(values.walker) < walker.max ? { x: Number(values.walker), z: 0 } : undefined,
  hour: hours[String(values.hour) as keyof typeof hours],
  rain: Number(values.rain) / percent,
})

function describe(id: AnimalId, state: string, snapshot: AnimalSnapshot | undefined, speed: number) {
  const { states, reactions } = animalBehavior(id)
  const { label, next } = states[state]
  const cues = reactions.filter(({ from }) => !from || from.includes(state)).map(({ to, cue }) => `${states[to].label.toLowerCase()} on ${cue}`)
  const lines = [
    snapshot ? `${label} for ${snapshot.sinceS.toFixed(1)} s (${snapshot.cue ? 'on ' + snapshot.cue : 'its own choice'})` : label,
    `${speed.toFixed(1)} m/s`,
    'then ' + Object.keys(next).map((name) => states[name].label.toLowerCase()).join(' or '),
    ...cues,
  ]
  return lines.join(' · ')
}

// A square of flat marks that wraps as the ground slides past, so it never runs out.
function createGroundMarks(meshes: MeshFactory, parent: TransformNode, bodyLength: number) {
  const spacing = bodyLength * marks.spacingBodyLengths
  const size = bodyLength * marks.sizeBodyLengths
  const span = spacing * marks.perSide
  const stones = Array.from({ length: marks.perSide * marks.perSide }, (_, i) => {
    const mesh = meshes.box(0, 0, 0, size, marks.thicknessM, size, marks.color, parent, false)
    return { mesh, x: (i % marks.perSide) * spacing, z: Math.floor(i / marks.perSide) * spacing }
  })
  const wrap = (value: number) => value - Math.floor(value / span) * span - span * half
  return (x: number, z: number) => {
    for (const stone of stones) stone.mesh.position.set(wrap(stone.x - x), marks.thicknessM * half, wrap(stone.z - z))
  }
}

// A repeatable pass through both transitions, with the same clips,
// stance and blend times as the glade. Live still follows the animal.
const browsePeriod = 6
const lowerAt = 1
const riseAt = 4
function browsing(time: number): AnimalSnapshot {
  const t = time % browsePeriod
  const down = t >= lowerAt && t < riseAt
  return {
    x: 0,
    z: 0,
    heading: 0,
    state: down ? 'grazing' : 'watching',
    previous: down ? 'watching' : 'grazing',
    sinceS: down ? t - lowerAt : t < lowerAt ? t + browsePeriod - riseAt : t - riseAt,
  }
}

function readout(id: AnimalId, chosen: string, snapshot: AnimalSnapshot | undefined, speed: number, hour: number, rain: number) {
  if (chosen === 'browse' && snapshot) {
    const down = snapshot.state === 'grazing'
    const moving = snapshot.sinceS < (animalBehavior(id).browseBlendS ?? 0)
    const phase = down ? (moving ? 'Lowering' : 'Grazing') : (moving ? 'Lifting' : 'Watching')
    return `Scripted browse · ${phase}`
  }
  const daylight = isDaylight(hour) ? 'day' : 'night'
  return describe(id, snapshot?.state ?? chosen, snapshot, speed) + (snapshot ? ` · ${daylight}, rain ${rain}%` : '')
}

function animalStudy(id: AnimalId): Entry {
  const model = animalModels[id]
  const { states, clips } = animalBehavior(id)
  const clipList: readonly AnimalClip[] = Object.values(clips)
  // Room above the standing animal for its highest clip, so a bird in flight stays in the frame.
  const flightM = Math.max(0, ...clipList.map((clip) => (clip.root?.lift?.[0] ?? 0) + Math.abs(clip.root?.lift?.[1] ?? 0)))
  const stateNames: Record<string, string> = Object.fromEntries(Object.entries(states).map(([key, { label }]) => [key, label]))
  if (id === 'roe-deer') stateNames.browse = 'Watch, browse and look up'
  return {
    id: subjectIds[id] ?? id,
    name: model.name,
    group: 'Animals',
    source: `src/assets/geometry/${id}.ts`,
    description: `${model.size}. Most active: ${animalBehavior(id).active.toLowerCase()}. Scrub one behaviour to check the model and its footfalls, or choose Live and move the walker, the hour and the rain to watch it change its mind.`,
    readout: 'Behaviour',
    duration: durationS,
    headroom: flightM,
    fieldSite: () => {
      const { name, ...at } = habitatSites[animalBehavior(id).habitats[0]]
      return { name, offset: { ...at, y: groundHeight(at) } }
    },
    angle,
    cameraRadius: Math.max(model.lengthM * cameraBodyLengths, flightM * cameraFlightHeights),
    actions: (['profile', 'behaviour'] as const).map((pose) => ({
      label: pose === 'profile' ? 'Show side-profile photo' : 'Show behaviour photo',
      enabled: () => animalReferences[id].some((photo) => photo.pose === pose),
      // The reference pane reloads from the address, so adding the photo there opens it.
      run: () => {
        const photo = animalReferences[id].find((candidate) => candidate.pose === pose)
        if (photo) location.hash = new URL(withReference(location.href, photo.photo, fitCrop, photo.shows)).hash
      },
    })),
    controls: [
      control('behavior', 'Behaviour', live, { [live]: 'Live: let it decide', ...stateNames }),
      range('walker', 'Walker distance (m, 60 is nobody)', walker.value, walker.min, walker.max, walker.step),
      control('hour', 'Time of day', 'noon', { dawn: 'Dawn', noon: 'Noon', dusk: 'Dusk', night: 'Night' }),
      range('rain', 'Rain (%)', rainPercent.value, rainPercent.min, rainPercent.max, rainPercent.step),
      { type: 'number', key: 'seed', label: 'Behaviour seed', value: 1, min: 0, max: maxSeed, step: 1 },
      { type: 'checkbox', key: 'follow', label: 'Keep the animal centred', value: true },
      { type: 'checkbox', key: 'joints', label: 'Show joints', value: false },
    ],
    create(meshes, initial, _reportError, observe) {
      const stage = new TransformNode(model.name + ' study', meshes.scene)
      const animal = createAnimal(meshes, id)
      animal.root.parent = stage
      animal.pose(clipPose(id, states[animalBehavior(id).start].clip, 0))
      const bodyLength = model.lengthM
      const slide = createGroundMarks(meshes, stage, bodyLength)
      // Built when a walker first comes near, so the camera frames the animal rather than the figure.
      let figure: ReturnType<MeshFactory['box']> | undefined
      const pivots = [...animal.nodes.values()].map((node) => {
        const size = bodyLength * joint.sizeBodyLengths
        const marker = meshes.sphere(0, 0, 0, size, size, size, meshes.paint(joint.color, true), node, false)
        // Drawn over the body, so a pivot buried in a thigh still shows.
        marker.renderingGroupId = 1
        return marker
      })
      let run = createAnimalRun(id, Number(initial.seed))
      let seed = Number(initial.seed)

      return ({ time }, values) => {
        if (Number(values.seed) !== seed) {
          seed = Number(values.seed)
          run = createAnimalRun(id, seed)
        }
        const stimuli = stimuliFrom(values)
        const chosen = String(values.behavior)
        const snapshot = chosen === live ? run.at(time, stimuli) : chosen === 'browse' ? browsing(time) : undefined
        const pose = snapshot ? snapshotPose(id, snapshot, time) : clipPose(id, states[chosen].clip, time)
        const at = snapshot ?? { x: 0, z: pose.speed * time, heading: 0 }
        const centred = Boolean(values.follow)
        if (id === 'roe-deer') roeStance(pose, at, () => 0, Number(!pose.speed))
        animal.pose(pose)
        animal.root.rotation.y = at.heading
        animal.root.position.set(centred ? 0 : at.x, 0, centred ? 0 : at.z)
        slide(centred ? at.x : 0, centred ? at.z : 0)
        const near = chosen === live ? stimuli.threat : undefined
        if (near) figure ??= meshes.box(0, 0, 0, walker.widthM, walker.heightM, walker.widthM, walker.color, stage, false)
        figure?.setEnabled(Boolean(near))
        if (near) figure?.position.set(near.x - (centred ? at.x : 0), walker.heightM * half, near.z - (centred ? at.z : 0))
        for (const pivot of pivots) pivot.setEnabled(Boolean(values.joints))
        observe(readout(id, chosen, snapshot, pose.speed, stimuli.hour, Number(values.rain)))
      }
    },
  }
}

export const animalStudies: Entry[] = animalIds.map(animalStudy)
