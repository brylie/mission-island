import { carryingBasket } from './farmstead'
import { westSignalPose } from './west-walk'
import { waveExchange } from './wave-exchange'
import { finsReady } from './diving'
import { fireSite } from './wildfire'
import { roofShare } from './audio/countryside-player'
import { movingBrush } from './simulation/brush-shelter'
import { attentionTo, shoesAt } from './crew-floor'
import { cushionFor, type Cushion } from './sitting'
import { lampGuests } from './assets/room-lamp'
import { raisedCup, teaCups } from './assets/tea-cups'
import { poseRoadCrew, roadSeat, type RoadModel } from './assets/crew-riders'
import { poseListener } from './assets/crew-poses'
import { balance } from './assets/geometry/crew-balance'
import { crewHipHeight } from './assets/geometry/crew-clothing'
import { salon } from './assets/geometry/salon'
import { surface } from './assets/geometry/crew-surface'
import type { PlayGrip } from './assets/crew-play'
import { carriedPiece } from './recreation'
import { windingPart } from './goldfinch'
import { footContacts } from './foot-contact'
import { waterAt } from './lantern-water'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { carryPose, isHandGear, itemScale } from './rescue-gear'
import { oddLoadOf } from './odd-jobs'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { inSkiff } from './actions'
import { createFarmTools, poseCrew, poseSkiffCrew, poseSwimming, skiffCrewSeats, swimmingHeight, type createCrew } from './assets/crew'
import { carrierShift, countFootfalls, groundTravel } from './audio/gait'
import type { createIslandAudio } from './audio/island-audio'
import { aimFishingRod, createFishingGear, updateFishingLine } from './fishing-line-view'
import type { MeshFactory } from './island-meshes'
import { footPlant } from './assets/crew-stride'
import { moveTo, strideCycleMetres, walkingStride } from './island-render-pose'
import * as rendering from './island-render-settings'
import type { Player, Snapshot } from './protocol'
import type { createRidgeAviationView } from './ridge-aviation-view'
import { routeContactHeight } from './route-contact'
import { restPose } from './rest-pose'
import { walkingHeight } from './terrain'
import type { Point } from './world'

const attentionGain = 2

type CrewRig = ReturnType<typeof createCrew>
type Footsteps = ReturnType<typeof createIslandAudio>['footsteps']
type PosePilot = ReturnType<typeof createRidgeAviationView>['pose']

interface CrewFrame {
  time: number
  delta: number
  factor: number
  landFactor: number
  viewer: number
  truckStep: Point
  speaker?: Point
  // The Workbench holds one step of a walk in place. In play the ground covered decides.
  stride?: { cycle: number, swing: number }
  // A paused Workbench shows where the face comes to rest, because no time passes to ease it there.
  settled?: boolean
}

function loadPose(state: Snapshot, player: Player, pushing: boolean, held?: ReturnType<typeof carryPose>) {
  if (held) return held
  if (carryingBasket(state.basket, player.id)) return 'crate'
  if (pushing) return 'barrow'
  if (state.handcart?.grips.includes(player.id)) return 'line'
  if (player.equipped) return 'tool'
  // Two hands carry the tray at the same grips as a small crate.
  if (player.tea) return 'crate'
}

// Wave exchanges still read both players’ inputs independently of the signal pose.
function waving(state: Snapshot, player: Player) {
  return player.rightHandRaised || state.westSignal?.player === player.id
}

function lookingAt(frame: CrewFrame, state: Snapshot, id: number, node: TransformNode, busy: boolean) {
  const partner = state.players.find((p) => p.connected && p.id !== id && !p.seat)
  const speaker = id === frame.viewer ? frame.speaker : undefined
  const gaze = busy ? 0 : attentionTo(node, speaker ?? partner)
  return { gaze, interest: speaker ? 1 : Math.min(1, Math.abs(gaze) * attentionGain) }
}

function blinkPlayer(character: CrewRig, player: Player, { time, settled }: CrewFrame, rain: number, road: boolean) {
  character.beat.lids = player.sleeping ? 0 : 1
  const outside = road && player.vehicle !== 'tractor' ? 0 : 1 - roofShare(player)
  character.blink(time, rain * outside, player.under === undefined && !player.sleeping ? outside : 0, settled)
}

const heldStep = (held: CrewFrame['stride'], cycle: number) => held && { cycles: held.cycle - cycle, stride: held.swing }

function walkingOnLand(player: Player, pushing: boolean) {
  return player.grounded && !player.truckSurface && !player.onBed && !pushing
}

function pullBranch(state: Snapshot, player: Player, node: TransformNode, busy: boolean) {
  if (busy || !player.grounded) return 0
  const pull = movingBrush(state.events, state.islandTime, player.id, state.dayMinutes)
  if (!pull?.amount) return 0
  const at = fireSite(pull.site)
  const yaw = Math.atan2(at.x - node.position.x, at.z - node.position.z) + balance.stoop.face - player.heading
  node.rotation.y = player.heading + Math.atan2(Math.sin(yaw), Math.cos(yaw)) * Math.min(1, pull.amount * balance.stoop.to)
  return pull.amount
}

function sit(state: Snapshot, player: Player, rig: CrewRig, place: Cushion, blend: number) {
  const other = state.players.find((p) => p.connected && p !== player)
  const partner = other && (cushionFor(state, other.sitting) ?? other)
  const gaze = partner ? (partner.x - place.x) * Math.cos(place.heading) - (partner.z - place.z) * Math.sin(place.heading) : 0
  const close = partner && Math.hypot(partner.x - place.x, partner.z - place.z) < attentionGain
  moveTo(rig.root, place, place.top + balance.bench.hip - crewHipHeight, blend)
  rig.root.setEnabled(true)
  poseListener(rig, blend, close ? Math.sign(gaze) : 0, false, raisedCup(state, player, place, rig))
}

function playing(state: Snapshot, player: Player, last: PlayGrip | undefined, game: ReturnType<typeof carriedPiece>, power: number): PlayGrip | undefined {
  if (game) return { id: game.id, power: game.shot ? 1 : power }
  if (player.throwing && last && state.play?.pieces[last.id]?.thrownBy === player.id) return { ...last, released: true }
}

function stroke(character: CrewRig, last: number, time: number, step: number, { factor, delta }: CrewFrame, state: Snapshot, player: Player) {
  const mode = player.under === undefined ? undefined : finsReady(state) ? 'fins' : 'snorkel'
  const speed = Math.min(1, step / Math.max(rendering.minimumSpeedSampleSeconds, delta * rendering.swimStrokeSpeed * surface.pace))
  const pace = last + (speed - last) * (1 - Math.exp(-delta * surface.follow))
  poseSwimming(character, time, pace, factor, mode, state.sheets?.some((grip) => grip?.by === player.id))
  return pace
}

function moveWalker(state: Snapshot, player: Player, character: CrewRig, { time, factor, landFactor }: CrewFrame, pushing: boolean) {
  const { id } = player, node = character.root
  node.rotation.x = 0
  node.rotation.z = 0
  const onLand = player.onBed || player.truckSurface || (walkingOnLand(player, pushing) && !player.swimming && !state.handcart?.grips.includes(id))
  moveTo(node, westSignalPose(state.westSignal, player, node.position), player.swimming ? swimmingHeight(time + id, waterAt(player) + (player.under === undefined ? (1 - character.body.scaling.y) * salon.wetLift : 0), player.under, walkingHeight(player)) : player.y + rendering.crewGroundClearance, onLand ? landFactor : factor)
  if (player.grounded && !player.onBed && !player.swimming) {
    const floor = pushing ? routeContactHeight(node.position) : walkingHeight(node.position)
    node.position.y = Math.max(node.position.y, floor + rendering.crewGroundClearance)
  }
}

export function createCrewPresentation(meshes: MeshFactory, crew: CrewRig[], boat: TransformNode, ride: (model: RoadModel) => TransformNode, posePilot: PosePilot, footsteps: Footsteps) {
  const exchanged = waveExchange(crew)
  const contacts = footContacts()
  const grips: (PlayGrip | undefined)[] = []
  const strokes: number[] = crew.map(() => 0)
  const strides = crew.map(walkingStride)
  const riding = crew.map(() => false), seated = crew.map(() => false)
  const recline = crew.map(restPose)
  const cycles = crew.map(() => 0)
  const showCup = teaCups(meshes, crew)
  const farmTools = crew.map((character) => createFarmTools(meshes, character))
  const skiffGear = createFishingGear(meshes.scene, meshes, crew)

  function updateOnFoot(state: Snapshot, player: Player, character: CrewRig, wasVisible: boolean, frame: CrewFrame) {
    const { time, delta, truckStep, viewer } = frame
    const { id } = player, node = character.root
    const pushing = state.farmWork.barrow?.handler === id
    const { x, z } = node.position
    moveWalker(state, player, character, frame, pushing)
    // Riding the truck bed moves the crew without walking.
    const step = wasVisible ? groundTravel({ x, z }, node.position, carrierShift(player, truckStep)) : 0
    const held = state.items.find((item) => item.holder === id)
    const gait = heldStep(frame.stride, cycles[id]) ?? strides[id](step, delta, pushing)
    const footfalls = countFootfalls(cycles[id], cycles[id] += gait.cycles)
    const pace = step / Math.max(delta, rendering.minimumSpeedSampleSeconds)
    const plant = footfalls && !pushing ? { ...footPlant(cycles[id], gait.stride, strideCycleMetres(gait.stride)), heading: node.rotation.y } : undefined
    const ferryOpen = state.ferryRepair.restoredAt !== undefined
    contacts.step(footfalls, player, node.position, pace, plant, ferryOpen)
    footsteps(footfalls, player, node.position, pace, id === viewer, ferryOpen)
    const game = carriedPiece(state, player)
    const winding = player.charge?.kind === 'throw' ? player.charge.power : 0
    if (player.swimming) strokes[id] = stroke(character, strokes[id], time + id, step, frame, state, player)
    else {
      strokes[id] = 0
      const load = loadPose(state, player, pushing, held && carryPose(held.kind))
      const reaching = Number(Boolean(player.reaching || held?.spraying || player.casting))
      const response = wasVisible ? 1 - Math.exp(-delta * rendering.crewPoseResponse) : 1
      const ground = walkingOnLand(player, pushing) ? shoesAt(node, { y: player.y, ferryOpen, state }) : undefined
      const crank = load || game ? undefined : windingPart(state, player)
      const focus = lookingAt(frame, state, id, node, Boolean(load || game))
      grips[id] = playing(state, player, grips[id], game, winding)
      const stoop = pullBranch(state, player, node, [load, game, crank].some(Boolean))
      poseCrew(character, cycles[id], gait.stride, !player.grounded, load, reaching, response, winding, player.throwing, waving(state, player), { ...ground, ...focus, crank, game: grips[id], stoop, oddLoad: oddLoadOf(state, id), gear: held && isHandGear(held.kind) ? held.kind : undefined, extinguisherScale: held && itemScale(held) })
    }
  }

  function onLand(state: Snapshot, player: Player, character: CrewRig, visible: boolean, frame: CrewFrame) {
    const { id } = player
    const place = cushionFor(state, player.sitting)
    const blend = visible ? frame.factor : 1
    const resting = recline[id](state, player, character, frame.delta, blend)
    if (!resting) {
      if (place) sit(state, player, character, place, blend)
      else updateOnFoot(state, player, character, visible && !seated[id], frame)
    }
    seated[id] = resting || !!place
  }

  function onRoad(state: Snapshot, player: Player, character: CrewRig) {
    const node = character.root
    const driver = player.seat === 'driver'
    const model = player.vehicle ?? 'flatbed'
    const vehicle = ride(model)
    const pose = player.vehicle ? state.vehicles[player.vehicle] : state.truck
    const pair = state.players.some((p) => p.connected && p !== player && p.vehicle === player.vehicle && (p.seat === 'driver' || p.seat === 'passenger'))
    Vector3.TransformCoordinatesToRef(roadSeat(model, driver), vehicle.computeWorldMatrix(true), node.position)
    node.rotation.copyFrom(vehicle.rotation)
    node.setEnabled(true)
    poseRoadCrew(character, model, driver, pose.steering, player.rightHandRaised, pair)
  }

  function showGear(character: CrewRig, player: Player, road: boolean, boating: boolean, seatIndex: number) {
    const { id } = player
    const node = character.root
    const { gear } = skiffGear[id]
    if (road !== riding[id]) {
      node.setEnabled(false)
      riding[id] = road
    }
    const enclosed = road && player.vehicle !== 'tractor'
    for (const leg of character.legs) leg.setEnabled(!enclosed)
    const equipped = player.sleeping || player.swimming || road ? undefined : player.equipped
    const rod = equipped === 'fishing-rod' && !player.rowing
    const gripIndex = boating ? seatIndex : rod ? 0 : -1
    gear.forEach((tool, index) => {
      tool.grip.setEnabled(gripIndex === index)
      tool.rod.setEnabled(rod)
      tool.paddle.setEnabled(!rod)
    })
    const { hoe, can } = farmTools[id]
    hoe.setEnabled(!boating && equipped === 'hoe')
    can.setEnabled(!boating && equipped === 'watering-can')
    return { rod, gripIndex }
  }

  function update(state: Snapshot, frame: CrewFrame) {
    const { time, factor } = frame
    for (const [id, character] of crew.entries()) {
      Object.assign(character.beat, { canWave: false, hanging: undefined })
      const node = character.root
      const player = state.players.find((entry) => entry.id === id)
      showCup(id, state, player, time)
      const { gear, bobber, line } = skiffGear[id]
      bobber.isVisible = line.isVisible = Boolean(player?.connected && player.casting)
      if (!player?.connected || player.seat || player.swimming || player.sitting !== undefined) grips[id] = undefined
      if (!player?.connected) {
        node.setEnabled(false)
        continue
      }
      const boating = inSkiff(player.seat)
      const seatIndex = player.seat === 'port' ? 0 : 1
      const road = !!player.seat && !boating
      const { rod, gripIndex } = showGear(character, player, road, boating, seatIndex)
      const wasVisible = node.isEnabled()
      character.setAppearance(player.appearance, { base: player.appearanceBase, swimming: player.swimming })
      blinkPlayer(character, player, frame, state.weather.rain, road)
      if (posePilot(state, player, character, factor)) continue
      if (road) {
        onRoad(state, player, character)
        continue
      }
      if (boating) {
        const side = seatIndex === 0 ? -1 : 1
        Vector3.TransformCoordinatesToRef(skiffCrewSeats[seatIndex], boat.computeWorldMatrix(true), node.position)
        node.rotation.copyFrom(boat.rotation)
        node.setEnabled(true)
        const stroke = player.rowing ? Math.sin(time * rendering.rowingCadence + id * rendering.crewStrokePhase) : 0
        poseSkiffCrew(character, stroke, side, rod, wasVisible ? factor : 1)
        if (!rod) gear[seatIndex].alignPaddle()
      }
      else onLand(state, player, character, wasVisible, frame)
      if (rod) aimFishingRod(player, skiffGear[id], gripIndex)
      updateFishingLine(player, skiffGear[id], gripIndex, time)
    }
    exchanged(state.players, time)
  }

  // Only the other swimmer can break this camera's surface. Follow the
  // animated shoulders and palms, including the last part of each stroke.
  function waterline(last?: Snapshot, viewer?: Player) {
    if (viewer?.under === undefined) return
    const friend = last?.players.find((p) => p.connected && p.id !== viewer.id && p.swimming && !p.seat)
    if (!friend) return
    const { head, arms } = crew[friend.id]
    const { gear } = skiffGear[friend.id]
    return { face: head.nose, arms, hands: gear.map((hand) => hand.grip) }
  }

  // Listed last, when everybody has a cup.
  return { contacts, farmTools, figures: lampGuests(meshes.scene, crew), skiffGear, waterline, update }
}
