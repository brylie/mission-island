import { farm } from '../farm'
import { northernRegions } from '../scenery'
import { beach, forest, harbor, lookout, town } from '../world'
import type { Point } from '../world'
import type { LandscapeShot } from './landscape-shot'
import { mapPointInView, onMap, pointOnMap, shotCameraPoint, type MapPoint, type MapView } from './landscape-map-projection'

const percentScale = 100
const landmarks: { name: string, point: Point, labelOnLeft?: boolean }[] = [
  ...northernRegions.map(({ id, name, at }) => ({ name, point: at, labelOnLeft: id === 'pool' })),
  { name: 'Pinewoods', point: forest, labelOnLeft: true },
  { name: 'Lookout', point: lookout },
  { name: 'Harbor', point: harbor },
  { name: 'Seabrook', point: town },
  { name: 'Farm', point: farm },
  { name: 'Beach', point: beach },
]

interface Pin {
  button: HTMLButtonElement
  point: MapPoint
}

export function makePin(title: string, kind: 'landmark' | 'shot' | 'draft') {
  const pin = document.createElement('button')
  pin.type = 'button'
  pin.className = `map-pin map-pin--${kind}`
  pin.title = title
  pin.setAttribute('aria-label', kind === 'shot' ? `Open saved shot ${title}` : title)
  return pin
}

export function placePin(button: HTMLButtonElement, { u, v }: MapPoint) {
  button.hidden = !onMap({ u, v })
  if (button.hidden) return
  button.style.left = `${u * percentScale}%`
  button.style.top = `${v * percentScale}%`
}

export function mapPins(events: AddEventListenerOptions, activate: (point: Point, name: string) => void, openShot: (shot: LandscapeShot) => void) {
  const landmarkPins = document.getElementById('landscape-map-landmarks')!
  const shotPins = document.getElementById('landscape-map-shot-pins')!
  const shotRow = document.getElementById('landscape-map-shot-row')!
  const shotSelect = document.querySelector<HTMLSelectElement>('#landscape-map-shots')!
  let listedShots: readonly LandscapeShot[] | undefined
  let savedPins: Pin[] = []
  const fixedPins = landmarks.map(({ name, point, labelOnLeft }) => {
    const button = makePin(name, 'landmark')
    if (labelOnLeft) button.classList.add('map-pin--label-left')
    const label = document.createElement('span')
    label.textContent = name
    button.append(label)
    button.addEventListener('click', () => activate(point, name), events)
    return { button, point: pointOnMap(point) }
  })
  landmarkPins.replaceChildren(...fixedPins.map(({ button }) => button))

  function refreshShots(shots: readonly LandscapeShot[], view: MapView) {
    if (listedShots === shots) return
    listedShots = shots
    shotRow.hidden = shots.length === 0
    shotSelect.replaceChildren(new Option('Open a shot…', ''))
    savedPins = []
    for (const [index, shot] of shots.entries()) {
      shotSelect.add(new Option(shot.name, String(index)))
      const point = pointOnMap(shotCameraPoint(shot.camera))
      if (!onMap(point)) continue
      const button = makePin(shot.name, 'shot')
      button.addEventListener('click', () => openShot(shot))
      savedPins.push({ point, button })
    }
    shotPins.replaceChildren(...savedPins.map(({ button }) => button))
    positionPins(savedPins, view)
  }

  function positionPins(pins: Pin[], view: MapView) {
    for (const { button, point } of pins) placePin(button, mapPointInView(point, view))
  }

  shotSelect.addEventListener('change', () => {
    if (shotSelect.value && listedShots) openShot(listedShots[Number(shotSelect.value)])
    shotSelect.value = ''
  }, events)

  return {
    refreshShots,
    position(view: MapView) {
      positionPins(fixedPins, view)
      positionPins(savedPins, view)
    },
  }
}
