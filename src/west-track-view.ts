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
import { moveTo, walkingStride } from './island-render-pose'
import { smoothstep } from './math/smoothstep'
import { nightLighting } from './weather'
import type { Snapshot, Player } from './protocol'
import { walkingHeight } from './terrain'
import { westBends, westKit, westShelter, westVisitor } from './west-walk'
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

// Only finish a walk observed in progress. A saved arrival or a handover
// has no matching transition, even if it happened beside the shelter.
function trackVisitor() {
  let expected: number | undefined
  let arrived = 0
  return (state: Snapshot | undefined, time: number): Visit | undefined => {
    const walk = state?.greenLife?.west
    const spot = state && westVisitor(state)
    if (state && spot && walk) {
      expected = walk.outing?.guiding ? walk.revision + 1 : undefined
      arrived = 0
      const guiding = walk.outing?.guiding
      if (!guiding) spot.heading = greeting(spot, state.players)
      return { ...spot, opacity: 1, caption: walkingCaption(spot.moving, guiding) }
    }
    if (!state || !walk || walk.arrivedRevision !== walk.revision) {
      expected = undefined
      arrived = 0
      return
    }
    if (expected === walk.revision) arrived = time
    expected = undefined
    if (!arrived) return
    const opacity = 1 - smoothstep((time - arrived - s.settle) / s.fade)
    if (opacity > 0) return { ...westShelter, heading: greeting(westShelter, state.players), moving: false, opacity, caption: 'Jo · At the shelter' }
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
  const gait = walkingStride()
  let cycle = 0, opacity = 1
  return {
    root,
    walk(spot: Visit | undefined, camera: Point, factor: number, delta: number, time: number, weather?: Snapshot['weather']) {
      const shown = root.isEnabled()
      root.setEnabled(Boolean(spot))
      if (!spot || !weather) {
        pool(root.position, 0)
        return feet(camera)
      }
      if (spot.opacity !== opacity) {
        opacity = spot.opacity
        for (const mesh of parts) mesh.visibility = opacity
      }
      const { x, z } = root.position
      moveTo(root, spot, walkingHeight(spot), shown ? factor : 1)
      const metres = shown && spot.moving ? distance({ x, z }, root.position) / root.scaling.z : 0
      const step = gait(metres, delta, false)
      cycle += step.cycles
      poseCrew(rig, cycle, step.stride, false, 'gear', 0, shown ? factor : 1, 0, false, false, { ...shoesAt(root), gaze: attentionTo(root, camera) })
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
  const spare = marker(m, { ...westShelter, z: westShelter.z + s.spareOffset }, 'spare')
  const bends = westBends.map(({ spots }) => spots.map((at) => ({ at, show: marker(m, at, 'tie') })))
  return (state: Snapshot | undefined, camera: Point, time: number, relay?: number) => {
    pine.setEnabled(distance(camera, pine.position) < s.reach)
    const walk = state?.greenLife?.west
    const night = state ? nightLighting(state.weather.hour) : 0
    for (const { at, show } of approach) show(distance(at, camera) < s.reach, false, time)
    parcel(distance(camera, westKit) < s.reach, !!walk?.kit, time, night)
    spare(Boolean(walk?.outcome && distance(camera, westShelter) < s.reach), true, time, night)
    for (const [i, bend] of bends.entries()) {
      for (const [k, { at, show }] of bend.entries()) {
        const chosen = walk?.strips[i]
        show((walk?.markedAt === undefined || chosen === k) && distance(camera, at) < s.reach, chosen === k, time, night, relay === i)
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
      const spot = visit(state, time)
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
