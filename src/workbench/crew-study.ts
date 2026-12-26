import { crewFraming } from './crew-framing'
import { expressionNames, readExpression } from '../assets/crew-expression'
import { poseListener } from '../assets/crew-poses'
import { crateMount, extinguisherMount } from '../assets/geometry/supply-props'
import { crewHipHeight } from '../assets/geometry/crew-clothing'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { haulingLine } from '../assets/trace'
import { crewToolGrip } from '../assets/geometry/crew-equipment'
import { goldfinch, organKit } from '../assets/geometry/goldfinch'
import { crewSwing, strideCycleMetres } from '../island-render-pose'
import { createCrew, createSkiffGear, poseCrew, poseSkiffCrew, poseSwimming, skiffCrewSeats } from '../assets/crew'
import { crewStudyStage } from '../assets/recipes/workbench-crew-study'
import { crewGroundClearance } from '../island-render-settings'
import { createSupply } from '../assets/props'
import { createHarborBoat } from '../assets/waterfront'
import { chargePower } from '../charged-actions'
import { clothingCatalog, shopItemFor } from '../clothing-catalog'
import { appearancePartKeys, appearanceParts, isEveryday, readAppearance, skinTones, uniforms, type CrewAppearance } from '../crew-appearance'
import { walkingHeight, waterLevel } from '../terrain'
import { crewCarrySpeed, crewSprintMultiplier, crewWalkSpeed, jumpGravity, jumpSpeed, skiffStart } from '../world'
import { control, range, type Entry } from './subject'
import { handLoad, handLoads } from './crew-loads'
import { crewClothingSlots, relatedCrewOptions, shownCrewChoice } from './crew-outfit'

const { duration, skiff, seabrook, extinguisher, jump, paddle } = crewStudyStage
const halves = 2
const thinkingStart = 3.12
const studyTime = (time: number, state: unknown, expression: string) => expression === 'auto' && state === 'thinking' ? time + thinkingStart : time
const rainStep = 0.05

function describeOutfit(appearance: CrewAppearance) {
  const everyday = isEveryday(appearance.uniform)
  const item = (everyday && shopItemFor('shirt', appearance.shirt))
    || shopItemFor('uniform', appearance.uniform)
  if (item) {
    const { name, price } = clothingCatalog[item]
    const bottoms = everyday && appearance.shirt !== 'lagoon' && appearance.trousers
      ? ' · ' + appearanceParts.trousers.choices[appearance.trousers]
      : ''
    return `${name} · ${price} ${price === 1 ? 'coin' : 'coins'}${bottoms}`
  }
  const uniform = uniforms[appearance.uniform === 'default' ? 'amber' : appearance.uniform]
  if (!everyday) return uniform.name + ' · ' + uniform.unlock
  const shirt = appearance.shirt ? appearanceParts.shirt.choices[appearance.shirt] : uniform.name
  return shirt + ' · ' + appearanceParts.trousers.choices[appearance.trousers ?? 'slate']
}

export const crewStudy: Entry = {
  id: 'crew',
  name: 'Crew character',
  group: 'Wardrobe',
  source: 'src/assets/crew.ts',
  duration,
  headroom: crewStudyStage.headroom,
  framing: crewFraming,
  fieldSite: ({ state }) => state === 'paddle'
    ? { name: 'Harbor', offset: { x: skiffStart.x + skiff.harborOffsetX, z: skiffStart.z, y: waterLevel - skiff.y } }
    : { name: 'Seabrook', offset: { ...seabrook, y: walkingHeight(seabrook) } },
  readout: 'Wardrobe',
  description: 'Preview a full work uniform or select individual items to switch to everyday clothes.',
  relatedOptions: relatedCrewOptions,
  controls: [
    control('state', 'Animation', 'walk', { idle: 'Idle', thinking: 'Considering', sitting: 'Sitting', chat: 'In conversation', walk: 'Walk', line: 'Haul Goldfinch', sprint: 'Sprint', jump: 'Jump', paddle: 'Paddle skiff', swim: 'Swim', snorkel: 'Mask', fins: 'Dive with fins', pull: 'Pull the blue loop', tread: 'Tread water', reach: 'Left reach', raise: 'Raise right hand', carry: 'Carry crate', ...handLoads, throw: 'Throw crate', spray: 'Use extinguisher' }, true),
    control('expression', 'Expression', 'auto', expressionNames),
    control('uniform', 'Outfit preset', 'amber', Object.fromEntries(Object.entries(uniforms).map(([id, uniform]) => [id, uniform.name])), true),
    control('skin', 'Skin tone', 'light', Object.fromEntries(Object.entries(skinTones).map(([id, tone]) => [id, tone.name]))),
    ...appearancePartKeys.map((key) => {
      const { label, choices } = appearanceParts[key]
      const select = control(key, label, 'default', { default: 'Default', ...choices }, crewClothingSlots.has(key))
      if (crewClothingSlots.has(key)) select.displayValue = (values) => shownCrewChoice(key, values)
      return select
    }),
    { type: 'checkbox', key: 'cap', label: 'Show cap', value: true },
    { type: 'checkbox', key: 'dyed', label: 'Use custom shirt and cap dye', value: false },
    { type: 'color', key: 'dye', label: 'Fabric dye', value: '#488a73' },
    { type: 'checkbox', key: 'wave', label: 'Wave with a free hand', value: false },
    range('damp', 'Rain on clothes', 0, 0, 1, rainStep),
    range('glance', 'Look to one side (rad)', ...crewStudyStage.glance),
    range('stride', 'Stride length', ...crewStudyStage.stride),
  ],
  create(meshes, initial, _error, observe) {
    const crew = createCrew(meshes, 0)
    crew.setAppearance(readAppearance(initial), { dye: initial.dyed ? String(initial.dye) : undefined })
    crew.setCap(Boolean(initial.cap))
    let alignPaddle: (() => void) | undefined
    if (initial.state === 'paddle') {
      const boat = createHarborBoat(meshes)
      boat.position.set(0, skiff.y, 0)
      boat.rotation.y = 0
      crew.root.parent = boat
      crew.root.position.copyFrom(skiffCrewSeats[0])
      const [portGear] = createSkiffGear(meshes, crew)
      alignPaddle = portGear.alignPaddle
      portGear.grip.setEnabled(true)
      portGear.rod.setEnabled(false)
    }
    const draw = haulingLine(meshes, organKit.cords[0])
    const anchor = new Vector3(goldfinch.handles[0], goldfinch.towHeight, -goldfinch.tether)
    const hand = new Vector3(-crewToolGrip.offsetX, crewToolGrip.y, crewToolGrip.z)
    const knot = new Vector3(), grip = new Vector3()
    const crate = createSupply(meshes, 'crate')
    crate.parent = crew.root
    crate.position.set(crateMount.x, crateMount.y - crewGroundClearance, crateMount.z)
    const tool = createSupply(meshes, 'extinguisher')
    tool.parent = crew.root
    tool.position.set(extinguisherMount.x, extinguisherMount.y - crewGroundClearance, extinguisherMount.z)
    const load = handLoad(meshes, crew, initial.state)
    return ({ time }, values) => {
      const hauling = values.state === 'line'
      const jumping = values.state === 'jump'
      const windup = values.state === 'throw' && time < crewStudyStage.throw.release
      const throwing = values.state === 'throw' && time >= crewStudyStage.throw.release && time < crewStudyStage.throw.followThrough
      const carrying = values.state === 'carry' || windup
      const spraying = values.state === 'spray'
      const reach = values.state === 'reach' ? 1 : spraying ? extinguisher.reach + extinguisher.reachChange * Math.sin(time * extinguisher.reachRate) : 0
      const jumpTime = Math.max(0, time - jump.launch)
      const elevation = jumping ? Math.max(0, jumpSpeed * jumpTime - jumpGravity / halves * jumpTime * jumpTime) : 0
      const paddling = values.state === 'paddle'
      if (!paddling) crew.root.position.y = elevation
      const pace = travelSpeed(values.state, Boolean(load))
      const stride = Number(values.stride) * crewSwing(pace)
      const appearance = readAppearance(values)
      const wet = ['snorkel', 'fins', 'swim', 'tread', 'pull'].includes(String(values.state))
      crew.setAppearance(appearance, { swimming: wet, dye: values.dyed ? String(values.dye) : undefined })
      crew.setCap(Boolean(values.cap))
      observe(describeOutfit(appearance))
      crew.beat.expression = readExpression(values.expression)
      crew.blink(studyTime(time, values.state, crew.beat.expression), Number(values.damp))
      const power = windup ? chargePower('throw', time) : 0
      crew.root.rotation.x = 0
      if (values.state === 'sitting') poseListener(crew, 1, 1)
      else if (paddling) poseSkiffCrew(crew, Math.sin(time * paddle.beatsPerLoop * Math.PI / duration), -1, false, 1)
      else if (wet) swimming(crew, time, String(values.state))
      else poseCrew(crew, time * pace / strideCycleMetres(stride), stride, elevation > jump.airborneHeight, carrying ? 'crate' : spraying ? 'extinguisher' : hauling ? 'line' : load?.pose, reach, 1, power, throwing, values.state === 'raise' || Boolean(values.wave), { talking: values.state === 'chat', interest: Number(values.state === 'chat'), gaze: Number(values.glance), oddLoad: load?.oddLoad, gear: load?.gear })
      alignPaddle?.()
      if (hauling) {
        Vector3.TransformCoordinatesToRef(anchor, crew.root.computeWorldMatrix(true), knot)
        Vector3.TransformCoordinatesToRef(hand, crew.hands[0].computeWorldMatrix(true), grip)
        draw(knot, grip)
      }
      else draw(knot)
      crate.setEnabled(carrying)
      crate.position.y = crateMount.y - crewGroundClearance + power * crateMount.windupLift
      tool.setEnabled(spraying)
      load?.follow()
    }
  },
}

// Travel speeds from the game, so the preview steps as the crew do.
function travelSpeed(state: unknown, loaded: boolean) {
  if (state === 'sprint') return crewWalkSpeed * crewSprintMultiplier
  if (state === 'carry') return crewCarrySpeed
  if (state === 'line') return goldfinch.walking
  return state === 'walk' || loaded ? crewWalkSpeed : 0
}

function swimming(crew: ReturnType<typeof createCrew>, time: number, state: string) {
  if (state === 'snorkel' || state === 'fins' || state === 'pull') {
    crew.root.position.y = crewHipHeight
    poseSwimming(crew, time, 1, 1, state === 'pull' ? 'fins' : state, state === 'pull')
  }
  else poseSwimming(crew, time, Number(state === 'swim'))
}
