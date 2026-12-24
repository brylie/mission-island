import { createPropertyPanel } from './property-panel'
import { mapPins, makePin, placePin } from './landscape-map-pins'
import type { Point } from '../world'
import type { DraftMapObject } from './landscape-layout'
import { bindMapGestures } from './landscape-map-gestures'
import { createLandscapeMapCanvas } from './landscape-map-canvas'
import {
  clampMapPoint,
  fullMapView,
  mapPointInView,
  maxMapZoom,
  onMap,
  panMap,
  pointInWorld,
  pointOnMap,
  roundedPoint,
  viewPointOnMap,
  zoomMap,
} from './landscape-map-projection'
import type { MapView } from './landscape-map-projection'
import type { LandscapeShot } from './landscape-shot'

const directions: Readonly<Record<string, Point>> = {
  ArrowLeft: { x: -1, z: 0 },
  ArrowRight: { x: 1, z: 0 },
  ArrowDown: { x: 0, z: -1 },
  ArrowUp: { x: 0, z: 1 },
}
const mapMidpoint = 0.5
const viewCenter = { u: mapMidpoint, v: mapMidpoint }
const fineKeyboardStep = 0.1
const fastKeyboardPan = 10
const zoomInScale = 2
const zoomOutScale = 0.5

interface MapControls {
  focus(): Point | undefined
  placements(): readonly DraftMapObject[]
  shots(): readonly LandscapeShot[]
  jump(point: Point): void
  place(point: Point): boolean
  move(id: number, point: Point): boolean
  select(id: number): void
  openShot(shot: LandscapeShot): void
}

function nudge(from: Point, direction: Point, step: number) {
  const { u, v } = clampMapPoint(pointOnMap({ x: from.x + direction.x * step, z: from.z + direction.z * step }))
  return pointInWorld(u, v)
}

export function createLandscapeMap(controls: MapControls) {
  const panel = document.getElementById('landscape-map')!
  const toggle = document.querySelector<HTMLButtonElement>('#landscape-map-toggle')!
  const closeButton = document.querySelector<HTMLButtonElement>('#landscape-map-close')!
  const zoomIn = document.querySelector<HTMLButtonElement>('#landscape-map-zoom-in')!
  const zoomOut = document.querySelector<HTMLButtonElement>('#landscape-map-zoom-out')!
  const resetZoom = document.querySelector<HTMLButtonElement>('#landscape-map-reset')!
  const zoomLabel = document.getElementById('landscape-map-zoom')!
  const surface = document.getElementById('landscape-map-surface')!
  const canvas = document.querySelector<HTMLCanvasElement>('#landscape-map-canvas')!
  const overlay = document.querySelector<HTMLCanvasElement>('#landscape-map-overlay')!
  const draftPins = document.getElementById('landscape-map-draft-pins')!
  const jumpMode = document.querySelector<HTMLInputElement>('#landscape-map-jump')!
  const placeMode = document.querySelector<HTMLInputElement>('#landscape-map-place')!
  const propertyMode = document.querySelector<HTMLInputElement>('#landscape-map-properties')!
  const propertyControls = document.getElementById('property-controls')!
  const propertyReadout = document.getElementById('property-readout')!
  const help = document.getElementById('landscape-map-help')!
  const usualHelp = help.textContent
  const placementRow = document.getElementById('landscape-map-placement-row')!
  const placementKind = document.querySelector<HTMLSelectElement>('#landscape-map-kind')!
  const layoutKind = document.querySelector<HTMLSelectElement>('#landscape-kind')!
  const status = document.getElementById('landscape-map-status')!
  const abort = new AbortController()
  const events = { signal: abort.signal }
  const art = createLandscapeMapCanvas(canvas, overlay)
  const draftButtons = new Map<number, { button: HTMLButtonElement, object: DraftMapObject }>()
  let ready = false
  let view = fullMapView
  let paintedView: MapView | undefined
  let cursor = pointInWorld(viewCenter.u, viewCenter.v)

  let previousView: MapView | undefined
  const properties = createPropertyPanel(events, (point, next) => {
    cursor = point
    controls.jump(point)
    status.textContent = coordinates(point)
    setView(next)
    update()
  })

  const project = (point: Point) => mapPointInView(pointOnMap(point), view)
  const coordinates = ({ x, z }: Point) => `X ${x.toFixed(1)} m · Z ${z.toFixed(1)} m`
  placementKind.replaceChildren(...Array.from(layoutKind.options, ({ text, value }) => new Option(text, value)))

  function activate(position: Point, placeName?: string) {
    if (!ready) return
    const point = roundedPoint(position)
    cursor = point
    if (propertyMode.checked && properties.inspect(point)) return
    const destination = placeName ?? coordinates(point)
    if (placeMode.checked) {
      if (!controls.place(point)) {
        status.textContent = 'The draft is full. Remove an object to make room.'
        return
      }
      status.textContent = `Placed ${placementKind.selectedOptions[0].text} at ${destination}.`
    }
    else status.textContent = `Focused on ${destination}.`
    controls.jump(point)
    update()
  }

  const pins = mapPins(events, activate, openShot)

  function openShot(shot: LandscapeShot) {
    if (!ready) return
    controls.openShot(shot)
    status.textContent = `Opened ${shot.name}.`
  }

  function moveDraft(object: DraftMapObject, point: Point) {
    if (!controls.move(object.id, point)) return
    status.textContent = `Moved ${object.name} to ${coordinates(point)}.`
  }

  function addDraftPin(object: DraftMapObject) {
    const button = makePin(object.name, 'draft')
    button.dataset.draftId = String(object.id)
    button.draggable = false
    button.setAttribute('aria-describedby', 'landscape-map-draft-help')
    button.addEventListener('click', (event) => {
      if (event.detail === 0) controls.select(object.id)
    })
    button.addEventListener('keydown', (event) => {
      const direction = directions[event.key]
      const current = draftButtons.get(object.id)?.object
      if (!direction || !current) return
      event.preventDefault()
      const step = event.shiftKey ? 1 : fineKeyboardStep
      const { u, v } = clampMapPoint(pointOnMap({ x: current.x + direction.x * step, z: current.z + direction.z * step }))
      const point = roundedPoint(pointInWorld(u, v))
      moveDraft(current, point)
      revealOnMap(point)
      update()
    })
    draftPins.append(button)
    return button
  }

  let lastDrafts = ''
  function refreshDrafts(viewChanged: boolean) {
    const objects = controls.placements()
    if (gestures.cancelIfDraftChanged(objects)) return
    const drag = gestures.drag
    const draftKey = JSON.stringify([objects, drag?.object.id, drag?.destination])
    if (!viewChanged && lastDrafts === draftKey) return
    lastDrafts = draftKey

    const ids = new Set(objects.map(({ id }) => id))
    for (const [id, { button }] of draftButtons) {
      if (ids.has(id)) continue
      if (document.activeElement === button) canvas.focus({ preventScroll: true })
      button.remove()
      draftButtons.delete(id)
    }
    for (const object of objects) {
      const pin = draftButtons.get(object.id) ?? { button: addDraftPin(object), object }
      if (pin.object.name !== object.name) {
        pin.button.title = object.name
        pin.button.setAttribute('aria-label', object.name)
      }
      pin.object = object
      draftButtons.set(object.id, pin)
      const destination = drag?.object.id === object.id ? drag.destination : undefined
      pin.button.classList.toggle('is-dragging', Boolean(destination))
      placePin(pin.button, project(destination ?? object))
    }
  }

  function paintView() {
    if (!art.paintView(view, propertyMode.checked ? properties.paint : undefined)) return
    zoomLabel.textContent = `${Number(view.zoom.toFixed(1))}×`
    zoomOut.disabled = resetZoom.disabled = view.zoom === 1
    zoomIn.disabled = view.zoom === maxMapZoom
    pins.position(view)
  }

  function update() {
    if (panel.hidden || !art.hasOverlay) return
    pins.refreshShots(controls.shots(), view)
    const viewChanged = paintedView !== view
    if (viewChanged || (propertyMode.checked && properties.dirty)) {
      paintView()
      paintedView = view
    }
    refreshDrafts(viewChanged)
    const focus = controls.focus()
    const cursorVisible = document.activeElement === canvas && !gestures.moved
    art.track(view, viewChanged, focus, cursor, cursorVisible)
  }

  function setView(next: MapView) {
    if (next.u === view.u && next.v === view.v && next.zoom === view.zoom) return
    view = next
    keepCursorVisible()
    update()
  }

  function changeZoom(factor: number, anchor = project(cursor)) {
    if (gestures.active) return
    setView(zoomMap(view, view.zoom * factor, onMap(anchor) ? anchor : viewCenter))
  }

  function revealOnMap(point: Point) {
    const position = project(point)
    if (!onMap(position)) setView(panMap(view, { u: viewCenter.u - position.u, v: viewCenter.v - position.v }))
  }

  function keepCursorVisible() {
    if (onMap(project(cursor))) return
    const { u, v } = viewPointOnMap(viewCenter, view)
    cursor = pointInWorld(u, v)
  }

  function show(open: boolean) {
    panel.hidden = !open
    toggle.setAttribute('aria-expanded', String(open))
    if (!open) {
      gestures.cancel()
      return
    }
    properties.forget()
    const focus = controls.focus()
    if (focus && onMap(project(focus))) cursor = focus
    else keepCursorVisible()
    placementKind.value = layoutKind.value
    canvas.focus({ preventScroll: true })
    update()
  }

  function close() {
    show(false)
    toggle.focus()
  }

  const gestures = bindMapGestures(surface, canvas, events, {
    ready: () => ready,
    view: () => view,
    getDraft: (id) => draftButtons.get(id)?.object,
    setView,
    changeZoom,
    preview: update,
    selectDraft: (id) => controls.select(id),
    moveDraft,
    activate,
  })
  zoomIn.addEventListener('click', () => changeZoom(zoomInScale), events)
  zoomOut.addEventListener('click', () => changeZoom(zoomOutScale), events)
  resetZoom.addEventListener('click', () => setView(fullMapView), events)

  toggle.addEventListener('click', () => {
    if (panel.hidden) show(true)
    else close()
  }, events)
  closeButton.addEventListener('click', close, events)
  panel.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    if (gestures.active) gestures.cancel()
    else close()
  }, events)
  for (const mode of [jumpMode, placeMode, propertyMode]) {
    mode.addEventListener('change', () => {
      const surveying = propertyMode.checked
      propertyControls.hidden = propertyReadout.hidden = !surveying
      panel.classList.toggle('is-surveying', surveying)
      if (!surveying) {
        help.textContent = usualHelp
        properties.hide()
      }
      paintedView = undefined
      if (surveying) {
        previousView = view
        properties.show()
      }
      else if (previousView) {
        setView(previousView)
        previousView = undefined
      }
      placementRow.hidden = !placeMode.checked
      canvas.classList.toggle('is-placing', placeMode.checked)
    }, events)
  }
  placementKind.addEventListener('change', () => {
    layoutKind.value = placementKind.value
  }, events)
  layoutKind.addEventListener('change', () => {
    placementKind.value = layoutKind.value
  }, events)
  canvas.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.repeat) {
      event.preventDefault()
      activate(properties.picked ?? cursor)
      return
    }
    if (!event.ctrlKey && !event.metaKey && ['+', '=', '-'].includes(event.key)) {
      event.preventDefault()
      changeZoom(event.key === '-' ? zoomOutScale : zoomInScale)
      return
    }
    const direction = directions[event.key]
    if (!direction) return
    event.preventDefault()
    cursor = nudge(cursor, direction, event.shiftKey ? fastKeyboardPan : 1)
    properties.forget()
    revealOnMap(cursor)
    status.textContent = coordinates(cursor)
  }, events)
  return {
    update,
    openLinkedProperty(url: URL) {
      const id = url.searchParams.get('property')
      if (!ready || !id || !properties.preset(id)) return
      url.searchParams.delete('property')
      history.replaceState(history.state, '', url)
      show(true)
      propertyMode.click()
    },
    setScene(landscape: boolean, sceneReady: boolean) {
      ready = landscape && sceneReady && art.ready
      toggle.hidden = !landscape
      toggle.disabled = !ready
      if (!ready) show(false)
    },
    dispose() {
      properties.dispose()
      abort.abort()
    },
  }
}
