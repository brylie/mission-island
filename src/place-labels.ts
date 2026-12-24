import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Viewport } from '@babylonjs/core/Maths/math.viewport'
import type { Scene } from '@babylonjs/core/scene'
import { restPlace } from './rest'
import { inSkiff, sharingRide } from './actions'
import type { roadFleet } from './road-fleet'
import { playerColors, type createCrew } from './assets/crew'
import * as rendering from './island-render-settings'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { behindBuilding } from './spotting'
import { nameOffset } from './map-labels'
import { atHomeChest } from './interactions/home'
import { rooms } from './garden-sites'
import { hideLandmark, landmarks } from './island-landmarks'
import { activeJob, deliveryDrop } from './jobs'
import { repairQuantity, sourceOpen } from './materials-work'
import type { Player, Snapshot } from './protocol'
import { northernRegions, starterDiscoveries } from './scenery'
import { groundHeight } from './terrain'
import { distance } from './world'
import { highwoodLabels } from './worlds/starter/layout/island-generation'

const discoveryLabelHeight = 2.8
const biomeLabelHeight = 5
const objectiveLabelReach = 6
const labelFadeDistance = 80
const labelFadeSpan = 38
const closeAvatarLabelReach = 18
const avatarLabelHeight = 2.1
const gardenQuietM = 3.8
const regionalLabels = ['town', 'biome', 'harbor', 'farm', 'discovery']

type Eye = { x: number, y: number, z: number }
type Locate = (element: HTMLElement, x: number, y: number, z: number) => void

const half = 0.5
const markerRadius = 3
const panels = '.mission, .crew, .controls-toggle, .mark-button, #prompt'

function layoutKey(label: HTMLElement) {
  return label.textContent + label.style.left + label.style.top
}

function indicator(tag: HTMLElement, screen: DOMRect) {
  const x = screen.left + Number.parseFloat(tag.style.left) * screen.width / rendering.percentScale
  const y = screen.top + Number.parseFloat(tag.style.top) * screen.height / rendering.percentScale
  const { width, height } = tag.getBoundingClientRect()
  return { x, y, width, height }
}

function arrangeNames(markers: HTMLElement, labels: HTMLElement[]) {
  const hud = [...markers.ownerDocument.querySelectorAll<HTMLElement>(panels)]
  let last = ''
  return (tags: HTMLElement[], close: boolean) => {
    if (close) {
      last = ''
      return
    }
    const names = tags.filter((t) => !t.hidden)
    const shown = labels.filter((t) => !t.hidden)
    // The map stays still until a resize. Reuse its layout while the
    // crew stands still, especially while someone reads a counter.
    const key = [
      window.innerWidth,
      window.innerHeight,
      ...names.map(layoutKey),
      ...shown.map(layoutKey),
      ...hud.map((panel) => panel.hidden ? '' : panel.textContent),
    ].join('|')
    if (key === last) return
    last = key
    const screen = markers.getBoundingClientRect()
    const controls = hud.map((element) => element.getBoundingClientRect()).filter((r) => r.width)
    const places = shown.map((label) => label.getBoundingClientRect())
    const pins = names.map((tag) => indicator(tag, screen))
    const taken = [...controls]
    for (const [i, label] of shown.entries()) {
      const area = places[i]
      if (!area.width) continue
      const covered = label.dataset.area && taken.some((p) => p.left < area.right && p.right > area.left && p.bottom > area.top && p.top < area.bottom)
      label.toggleAttribute('data-obscured', Boolean(covered))
      if (!covered) taken.push(area)
    }
    for (const { x, y } of pins) taken.push(new DOMRect(x - markerRadius, y - markerRadius, markerRadius + markerRadius, markerRadius + markerRadius))
    names.forEach((tag, i) => {
      const { x, y, height, width } = pins[i]
      const box = { top: y - height, bottom: y, left: x - width * half, right: x + width * half }
      const { dx, dy } = nameOffset(box, screen, taken)
      const rise = dy - height * half
      tag.style.setProperty('--shift-x', dx - width * half + 'px')
      tag.style.setProperty('--shift-y', dy - height + 'px')
      tag.style.setProperty('--reach', Math.hypot(dx, rise) + 'px')
      tag.style.setProperty('--bearing', Math.atan2(rise, dx) + 'rad')
      taken.push(new DOMRect(box.left + dx, box.top + dy, width, height))
    })
  }
}

// Landmark, discovery and resident name labels that float over the island.
export function createPlaceLabels(markers: HTMLElement, residentRoots: { root: TransformNode, title: string }[]) {
  const places = [
    ...landmarks.map((place) => ({ ...place, discovery: '', mapOnly: false })),
    ...starterDiscoveries.map((region) => ({ point: region.site, title: region.name, kind: 'discovery', height: discoveryLabelHeight, discovery: region.id, mapOnly: false })),
    ...northernRegions.map((region) => ({ point: region.at, title: region.biome, kind: 'biome', area: region.id, height: biomeLabelHeight, discovery: '', mapOnly: true })),
    ...highwoodLabels.map((region) => ({ point: region.at, title: region.name, kind: 'biome', area: region.name, height: biomeLabelHeight, discovery: '', mapOnly: true })),
  ].map((place) => {
    const label = document.createElement('span')
    label.className = `place place--${place.kind}`
    if ('area' in place) label.dataset.area = place.area
    label.textContent = place.title
    markers.append(label)
    return { ...place, label }
  })
  const residents = residentRoots.map(({ root, title }) => {
    const tag = document.createElement('span')
    Object.assign(tag, { className: 'place place--resident', textContent: title })
    markers.append(tag)
    return { root, tag }
  })

  type Place = typeof places[number]
  function hidden(place: Place, last: Snapshot | undefined, local: Player | undefined, close: boolean, range: number) {
    if (place.kind === 'wardrobe' && local && atHomeChest(local)) return true
    return (place.mapOnly && close) || hideLandmark(place, local?.id, close, range)
      || Boolean(place.discovery && !local?.discoveries?.includes(place.discovery))
      || (place.kind === 'equipment' && last?.mission !== 'fire') || (place.kind === 'board' && last?.mission !== 'complete')
      || materialsLabelHidden(place.kind, last)
  }
  function active(place: Place, last: Snapshot | undefined) {
    const job = last && activeJob(last)
    const drop = last && deliveryDrop(last)
    return Boolean(drop && (place.kind === 'harbor' || distance(place.point, drop) < objectiveLabelReach))
      || (job?.kind === 'market' && place.kind === 'market')
      || (last?.mission === 'complete' && !job && place.kind === 'board')
      || (last?.mission === 'fire' && (place.kind === 'lookout' || place.kind === 'equipment'))
  }

  function showResidents(local: Player | undefined, close: boolean, eye: Eye, locate: Locate) {
    for (const { root, root: { position }, tag } of residents) {
      tag.hidden = !local || !root.isEnabled() || !close || distance(position, local) > closeAvatarLabelReach
      if (tag.hidden) continue
      const { x, z } = position, y = position.y + avatarLabelHeight
      tag.hidden = behindBuilding(eye, { x, y, z })
      if (!tag.hidden) locate(tag, x, y, z)
    }
  }
  return {
    arrangeCrew: arrangeNames(markers, places.map(({ label }) => label)),
    update(last: Snapshot | undefined, local: Player | undefined, close: boolean, eye: Eye, locate: Locate) {
      const behindHouse = local && close && rooms.some(({ floor }) => local.z > floor.z - floor.d && distance(floor, local) < gardenQuietM)
      markers.toggleAttribute('data-overview', !close)
      for (const place of places) {
        const range = close && local ? distance(place.point, local) : 0
        const opacity = Math.min(1, Math.max(0, (labelFadeDistance - range) / labelFadeSpan))
        const focus = active(place, last)
        const quiet = behindHouse || (!close && !focus && !regionalLabels.includes(place.kind))
        place.label.hidden = Boolean(quiet) || opacity === 0 || hidden(place, last, local, close, range)
        if (place.label.hidden) continue
        const height = groundHeight(place.point) + place.height
        if (close && !focus && behindBuilding(eye, { ...place.point, y: height })) {
          place.label.hidden = true
          continue
        }
        if (place.kind === 'materials-repair') {
          const request = last?.materialsWork.request
          const remaining = request ? repairQuantity - request.delivered : 0
          const title = request ? `${place.title} · ${remaining ? `${remaining} ${request.material} needed` : 'Repaired'}` : place.title
          if (place.label.textContent !== title) place.label.textContent = title
        }
        place.label.style.opacity = String(opacity)
        place.label.classList.toggle('place--active', focus)
        if (place.kind === 'farm') place.label.classList.toggle('place--pin', !close)
        locate(place.label, place.point.x, height, place.point.z)
      }
      showResidents(local, close, eye, locate)
    },
  }
}

function materialsLabelHidden(kind: string, state?: Snapshot) {
  switch (kind) {
    case 'materials-timber': return !state || !sourceOpen(state, 'timber')
    case 'materials-stone': return !state || !sourceOpen(state, 'stone')
    case 'materials-repair': return state?.materialsWork.checkout !== 'qualified'
    default: return false
  }
}

// Pin an HTML tag over a world point.
function placeTag(scene: Scene, element: HTMLElement, viewport: Viewport, x: number, y: number, z: number) {
  const point = Vector3.Project(new Vector3(x, y, z), Matrix.IdentityReadOnly, scene.getTransformMatrix(), viewport)
  element.style.left = `${point.x / viewport.width * rendering.percentScale}%`
  element.style.top = `${point.y / viewport.height * rendering.percentScale}%`
  element.style.visibility = point.z >= 0 && point.z <= 1 ? '' : 'hidden'
}

function personLabel(actor: Player) {
  if (!actor.swimming) return rendering.standingLabelHeight
  return actor.under === undefined ? rendering.floatingLabelHeight : rendering.maskLabelHeight
}

const sleepingTagRise = 0.36

export function crewTagPosition(actor: Player, rig: ReturnType<typeof createCrew>, { learnerFleet, truck }: ReturnType<typeof roadFleet>, state: Snapshot | undefined, close: boolean): [number, number, number] {
  if (actor.sleeping && state && restPlace(state, actor)) {
    const head = rig.head.pivot.getAbsolutePosition()
    return [head.x, head.y + sleepingTagRise, head.z]
  }
  const boating = inSkiff(actor.seat)
  const position = boating || !actor.seat ? rig.root.position : (actor.vehicle ? learnerFleet.node(actor.vehicle) : truck).position
  const seatedHeight = actor.vehicle ? learnerFleet.labelHeight(actor.vehicle) : rendering.truckLabelHeight
  const spread = !close && state?.players.some((player) => player.id !== actor.id && sharingRide(player, actor))
    ? (actor.id - rendering.skiffSeatMidpoint) * rendering.skiffLabelSpread
    : 0
  const tagHeight = boating ? rendering.skiffLabelHeight : actor.seat ? seatedHeight : personLabel(actor)
  return [position.x + spread, position.y + tagHeight, position.z]
}

function createTags(markers: HTMLElement) {
  return playerColors.map((_, id) => {
    const tag = document.createElement('span')
    tag.className = `crew-tag crew-tag--${id}`
    markers.append(tag)
    return tag
  })
}

export function createIslandLabels(scene: Scene, markers: HTMLElement, residents: Parameters<typeof createPlaceLabels>[1]) {
  const tags = createTags(markers)
  const labels = createPlaceLabels(markers, residents)
  const locate = (element: HTMLElement, viewport: Viewport, x: number, y: number, z: number) => placeTag(scene, element, viewport, x, y, z)
  return { tags, labels, locate }
}
