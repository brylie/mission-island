import { PointLight } from '@babylonjs/core/Lights/pointLight'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { groundWalkers } from './assets/contact-shade'
import { createCrew, poseCrew } from './assets/crew'
import { signals as s } from './assets/geometry/west-signals'
import { brokenPine, fieldKit, lanternPool, marker } from './assets/west-signals'
import { attentionTo, shoesAt } from './crew-floor'
import type { MeshFactory } from './island-meshes'
import { shelterVisit } from './west-arrival'
import { nightLighting } from './weather'
import type { Snapshot, Player } from './protocol'
import { westStride } from './west-stride'
import { bendMarker, bundleWaiting, westBends, westKit, westShelter, westVisitor } from './west-walk'
import { distance, type Point, type Pose } from './world'

// The walker watches the closest approach until someone takes the lead.
// Face the bundle when both players are still a long way off.
function greeting(spot: Point, players: Player[]) {
  let visitor: Point = westKit
  for (const p of players) {
    if (p.connected && distance(spot, p) < distance(spot, visitor)) visitor = p
  }
  return Math.atan2(visitor.x - spot.x, visitor.z - spot.z)
}

type Visit = Pose & { moving: boolean, opacity: number, caption: string, relay?: number }

function trackVisitor() {
  const visit = shelterVisit()
  return (state: Snapshot | undefined): Visit | undefined => {
    const opacity = visit(state)
    if (!state) return
    if (opacity) return { ...westShelter, heading: greeting(westShelter, state.players), moving: false, opacity, caption: 'Jo · Safe at the shelter' }
    const spot = westVisitor(state)
    if (!spot) return
    const guiding = state.greenLife?.west?.outing?.guiding
    if (!guiding) spot.heading = greeting(spot, state.players)
    return { ...spot, opacity: 1, caption: walkingCaption(spot.moving, guiding) }
  }
}

function photographer(m: MeshFactory, contact: ShaderMaterial) {
  const rig = createCrew(m, s.guest)
  rig.setAppearance({ uniform: 'default', shirt: 'oilskin', skin: 'sienna', hair: 'waves', hairColor: 'black', hat: 'none', shoes: 'brown', eyes: 'almond', trousers: 'slate' })
  const { root } = rig
  root.setEnabled(false)
  const { bulb, glass } = fieldKit(m, rig.body, rig.hands[1])
  const pool = lanternPool(m)
  const parts = root.getChildMeshes()
  // Bounce from the lantern side, above eye level to avoid underlighting.
  const light = new PointLight('Jo’s lantern', new Vector3(...s.lamp.bounce), m.scene)
  light.parent = root
  light.range = s.lamp.range
  light.diffuse = Color3.FromHexString(s.lamp.beam)
  light.includedOnlyMeshes = parts.filter((mesh) => mesh !== bulb)
  const feet = groundWalkers(m, contact, [rig])
  const gait = westStride(root)
  let opacity = 1
  return {
    root,
    walk(spot: Visit | undefined, camera: Point, factor: number, delta: number, time: number, weather?: Snapshot['weather']) {
      const shown = root.isEnabled()
      if (!spot) root.setEnabled(false)
      if (!spot || !weather) {
        pool(root.position, 0)
        return feet(camera)
      }
      if (spot.opacity !== opacity) {
        opacity = spot.opacity
        for (const mesh of parts) mesh.visibility = opacity
      }
      const { cycle, stride } = gait(spot, shown ? factor : 1, delta)
      poseCrew(rig, cycle, stride, false, 'gear', 0, shown ? factor : 1, 0, false, false, { ...shoesAt(root), gaze: attentionTo(root, camera) })
      feet(camera)
      rig.blink(time, weather.rain, 1)
      const night = nightLighting(weather.hour)
      const pulse = s.lamp.low + s.lamp.strength * (1 + Math.sin(time * s.lamp.pulse))
      light.intensity = night * (s.lamp.fill + pulse * s.lamp.flicker)
      pool(bulb.getAbsolutePosition(), light.intensity * spot.opacity * s.pool.strength)
      light.diffuse.scaleToRef(pulse, glass.emissiveColor)
    },
  }
}

function waymarks(m: MeshFactory) {
  const pine = brokenPine(m)
  const approach = s.approach.map((at) => ({ at, show: marker(m, at, 'approach') }))
  const parcel = marker(m, westKit, 'bundle')
  const bends = westBends.map(({ spots }) => spots.map((at) => ({ at, show: marker(m, at, 'tie') })))
  return (state: Snapshot | undefined, camera: Point, time: number, relay?: number) => {
    pine.setEnabled(distance(camera, pine.position) < s.reach)
    const walk = state?.greenLife?.west
    const night = state ? nightLighting(state.weather.hour) : 0
    const waiting = bundleWaiting(walk)
    for (const { at, show } of approach) show(waiting && distance(at, camera) < s.reach, false, time)
    parcel(waiting && distance(camera, westKit) < s.reach, false, time)
    for (const [i, bend] of bends.entries()) {
      for (const [k, { at, show }] of bend.entries()) {
        const mark = bendMarker(walk, i, k)
        show(mark !== undefined && distance(camera, at) < s.reach, mark === 'sail', time, night, relay === i)
      }
    }
  }
}

function byTrack(camera: Point) {
  return distance(camera, westKit) < s.reach || distance(camera, westShelter) < s.reach
    || s.approach.some((at) => distance(camera, at) < s.reach)
}

function walkingCaption(moving: boolean, guiding?: boolean) {
  if (moving) return 'Jo · Walking'
  return guiding ? 'Jo · Waiting' : 'Jo · Lantern pulsing'
}

export function createWestView(m: MeshFactory, contact: ShaderMaterial, markers: HTMLElement) {
  const tag = document.createElement('span')
  tag.className = 'place place--resident'
  tag.hidden = true
  markers.append(tag)
  const visit = trackVisitor()
  let show: ReturnType<typeof waymarks> | undefined
  let jo: ReturnType<typeof photographer> | undefined
  return {
    update(state: Snapshot | undefined, camera: Point, factor: number, delta: number, time: number) {
      if (!show && byTrack(camera)) show = waymarks(m)
      const spot = visit(state)
      show?.(state, camera, time, spot?.relay)
      const near = spot && distance(camera, spot) < s.reach
      if (near) jo ??= photographer(m, contact)
      jo?.walk(near ? spot : undefined, camera, factor, delta, time, state?.weather)
      tag.hidden = !spot || distance(camera, spot) > s.tagRange
      if (!spot || tag.hidden) return
      tag.style.opacity = String(spot.opacity)
      if (tag.textContent !== spot.caption) tag.textContent = spot.caption
    },
    caption(locate: (tag: HTMLElement, at: Point, y: number) => void) {
      if (!tag.hidden && jo) locate(tag, jo.root.position, jo.root.position.y + s.tagHeight)
    },
  }
}
