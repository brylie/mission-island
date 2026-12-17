import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Viewport } from '@babylonjs/core/Maths/math.viewport'
import type { Scene } from '@babylonjs/core/scene'
import { Plane } from '@babylonjs/core/Maths/math.plane'
import { createCrew } from '../assets/crew'
import { expressionNames } from '../assets/crew-expression'
import { personalise } from '../assets/neighbours'
import { rise } from '../assets/geometry/crew-clothing'
import { crewFace, crewHeadFit } from '../assets/geometry/crew-face'
import { portraitStage as stage } from '../assets/recipes/workbench-crew-study'
import { residentRehearsal } from '../assets/recipes/workbench-place-studies'
import { appearanceParts, skinTones, defaultAppearance, everydayPortrait } from '../crew-appearance'
import { starterResident, starterResidents } from '../worlds/starter/residents'
import { headPixels } from '../assets/face-scale'
import { distanceScales, portraitAngles, portraitFeatures, portraitLineup } from './portrait-lineup'
import { control, type Entry } from './subject'

const subjects: Record<string, string> = { crew: 'Amber crew', blue: 'Blue crew', ...Object.fromEntries(starterResidents.map(({ id, identity }) => [id, identity.name])) }
const comparison = Object.fromEntries(portraitFeatures.map((key) => [key, appearanceParts[key].label]))
const complexions = Object.fromEntries(Object.entries(skinTones).map(([key, tone]) => [key, tone.name]))
const half = 0.5
const square = Math.PI * half
const turn = { front: 0, quarter: -square * half, profile: -square }

// The observation readout remains available at every angle. These labels
// only repeat it when there is room beneath all three portraits.
type Rig = ReturnType<typeof createCrew>

function captions(scene: Scene, rigs: Rig[], distances: boolean) {
  const parent = scene.getEngine().getRenderingCanvas()?.parentElement
  if (!parent || rigs.length === 1) return
  const strip = document.createElement('div')
  strip.className = 'portrait-captions'
  strip.setAttribute('aria-hidden', 'true')
  if (distances) strip.classList.add('portrait-distances')
  parent.append(strip)
  const anchors = rigs.map(({ root, head }) => {
    const label = document.createElement('span')
    strip.append(label)
    const size = document.createElement('small')
    return { label, size, head, point: new Vector3(root.position.x, stage.crop, 0), screen: new Vector3() }
  })
  const { maxTilt, forward } = stage.captions
  const { margin, spacing, bottom } = distances ? stage.distances : stage.captions
  const viewport = new Viewport(0, 0, 0, 0)
  const identity = Matrix.Identity()
  const direction = new Vector3()
  scene.onAfterRenderObservable.add(() => {
    const camera = scene.activeCamera
    if (!camera) return
    camera.getDirectionToRef(Vector3.LeftHandedForwardReadOnly, direction)
    viewport.width = parent.clientWidth
    viewport.height = parent.clientHeight
    let previous = -Infinity
    strip.hidden = direction.z > -forward || Math.abs(direction.y) > maxTilt || !anchors.every(({ point, screen, label, size, head }) => {
      Vector3.ProjectToRef(point, identity, scene.getTransformMatrix(), viewport, screen)
      if (screen.x < margin || screen.x > viewport.width - margin || screen.x - previous < spacing
        || screen.y < margin || screen.y > viewport.height - bottom || screen.z < 0 || screen.z > 1) return false
      previous = screen.x
      if (distances) {
        const pixels = Math.round(headPixels(head.pivot)) + ' px'
        if (size.textContent !== pixels) size.textContent = pixels
      }
      label.style.transform = `translate(${Math.round(screen.x)}px, ${Math.round(screen.y)}px) translateX(-50%)`
      return true
    })
  })
  scene.onDisposeObservable.addOnce(() => strip.remove())
  return (portraits: ReturnType<typeof portraitLineup>) => {
    for (const [i, { label, size }] of anchors.entries()) {
      label.textContent = portraits[i].label
      if (distances) label.append(size)
    }
  }
}

function fitDistances(scene: Scene, rigs: Rig[]) {
  const engine = scene.getEngine()
  const original = rigs.map(({ root }) => root.scaling.clone())
  const fit = () => {
    const scales = distanceScales(engine.getRenderWidth(), engine.getRenderHeight())
    for (const [i, { root, head }] of rigs.entries()) {
      original[i].scaleToRef(scales[i], root.scaling)
      const eye = crewFace.eye.position.y * head.pivot.scaling.y
      const lift = stage.height + stage.lift - (rise + crewHeadFit.position[1] + eye) * root.scaling.y
      // Keep the entire walking figure above the common cut line.
      root.position.y = i === rigs.length - 1 ? Math.max(stage.crop, lift) : lift
    }
  }
  fit()
  const observer = engine.onResizeObservable.add(fit)
  scene.onDisposeObservable.addOnce(() => engine.onResizeObservable.remove(observer))
}

export const portraitStudy: Entry = {
  id: 'portraits',
  name: 'Crew portraits',
  group: 'Wardrobe',
  source: 'src/assets/face-features.ts',
  description: 'Compare game distances or pick one feature. The middle portrait shows your choice with the previous and next options beside it. Choose Talking and drag the timeline to study the lips.',
  readout: 'Portraits',
  duration: stage.duration,
  angle: square,
  cameraBeta: square,
  cameraRadius: stage.radius,
  cameraFocus: [0, stage.height, 0],
  composition: { fov: stage.fov, fill: stage.fill, aspect: (values) => values.compare === 'single' ? stage.single : values.compare === 'distances' ? stage.distances.aspect : stage.lineup },
  controls: [
    control('compare', 'Compare', 'expression', { single: 'Single portrait', angles: 'Three angles', distances: 'Game distances', expression: 'Expressions', ...comparison }, true),
    control('subject', 'Subject', 'crew', subjects, true),
    control('expression', 'Expression', 'curious', expressionNames),
    control('view', 'View', 'front', portraitAngles),
    ...portraitFeatures.map((key) => {
      const { label, choices } = appearanceParts[key]
      return control(key, label, 'original', { original: 'Original', ...choices }, key === 'face' || key === 'nose')
    }),
    control('skin', 'Skin tone', 'original', { original: 'Original', ...complexions }),
    { key: 'cap', type: 'checkbox', label: 'Show headwear', value: true },
  ],
  create(meshes, initial, _error, observe) {
    // Crop the lineup below the collar. The single model stays intact for orbiting.
    if (initial.compare !== 'single') meshes.scene.clipPlane = new Plane(0, -1, 0, stage.crop)
    const distances = initial.compare === 'distances'
    const subject = starterResident(String(initial.subject))
    const base = subject ? residentRehearsal.avatarId : Number(initial.subject === 'blue')
    const source = subject?.appearance.look ?? everydayPortrait(defaultAppearance, base)
    const dye = subject?.appearance.dye
    let portraits = portraitLineup(source, initial)
    const rigs = portraits.map(({ appearance }, index, all) => {
      const rig = createCrew(meshes, base)
      rig.setAppearance(appearance, { dye })
      if (subject) personalise(meshes, rig, subject.id)
      // Match the eye line even when two residents have different heights.
      const eye = crewFace.eye.position.y * rig.head.pivot.scaling.y
      const lift = all.length === 1 ? stage.soloLift : stage.lift
      rig.root.position.y = stage.height + lift - (rise + crewHeadFit.position[1] + eye) * rig.root.scaling.y
      rig.root.position.x = distances ? stage.distances.positions[index] : ((all.length - 1) * half - index) * stage.spacing
      return rig
    })
    if (distances) fitDistances(meshes.scene, rigs)
    const writeCaptions = captions(meshes.scene, rigs, distances)
    writeCaptions?.(portraits)
    return ({ time, camera, seek }, values) => {
      if (seek) {
        portraits = portraitLineup(source, values)
        writeCaptions?.(portraits)
      }
      for (const [index, { appearance, expression, view }] of portraits.entries()) {
        const rig = rigs[index]
        rig.setAppearance(appearance, { dye })
        rig.setCap(Boolean(values.cap))
        rig.root.rotation.y = turn[view] - Math.atan2(rig.root.position.x, Math.hypot(camera.x, camera.z))
        rig.beat.expression = expression
        rig.blink(time)
      }
      const labels = portraits.map(({ label }) => label).join('   ·   ')
      observe(subjects[String(initial.subject)] + '   /   ' + labels)
    }
  },
}
