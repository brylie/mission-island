import { maskControls, maskReadout } from './mask-controls'
import { heldItem } from './interactions/cargo'
import { maskAvailable, swimmingStroke } from './diving'
import { fold } from './assets/geometry/sky-fold'
import { lensSubject } from './reticle-target'
import { interactions, type Interaction } from './interaction-options'
import { interactionChoice } from './interactions/definition'
import { distance } from './world'
import { kelpCove } from './worlds/starter/layout/wildlife'
import { maskReach, journalInteractions } from './journal/sightings'
import { binocularEye, binocularFieldOfView, lookDirection, type BinocularLook } from './binocular-view'
import { lookPitchSensitivity, lookYawSensitivity } from './island-camera'
import type { LookSettings } from './look-options-ui'
import type { ClientMessage, Snapshot } from './protocol'
import { bearingDegrees, binocularEyeHeightM, binocularMagnification, canUseBinoculars, markCooldownMs, rangeFind, rangefinderReachM, rangeReadout, sightPosition } from './spotting'

interface Options {
  playfield: HTMLElement
  send: (message: ClientMessage) => void
  look: () => LookSettings
  // Whether the game takes keys and clicks now: connected, following the crewmate, no dialog or shader review open.
  ready: () => boolean
  crew: () => { state: Snapshot, id: number } | undefined
  // The camera's view through the reticle, so the binoculars come up on what it points at.
  aim: () => { origin: Spot, direction: Spot } | undefined
  // Stops walking and any held action, and captures the mouse for looking.
  stroke: () => void
  raise: () => void
}

const depthResponse = 20
const shallowSight = 4
function stopAt(hit?: ReturnType<typeof rangeFind>) {
  return (hit?.metres ?? rangefinderReachM) + (hit?.surface === 'water' ? shallowSight : 1)
}
const snorkelPitch = -0.31
const kelpFocus = 2.45
function maskLook(player: Snapshot['players'][number]) {
  const close = distance(player, kelpCove) <= maskReach
  // Look across the open lane to the far bed, leaving space for passing fish.
  const goal = kelpCove.x + (player.x < kelpCove.x ? kelpFocus : -kelpFocus)
  const yaw = close ? Math.atan2(goal - player.x, kelpCove.z - player.z) : player.heading
  return { mask: true, yaw, pitch: snorkelPitch }
}
const millisecondsPerSecond = 1000
const longestFrameSeconds = 0.1
// The rangefinder updates its readout ten times a second, like a scanning laser rangefinder.
const readoutIntervalMs = 100
const fishGlanceMs = 570
const missedNote = 'No new note here'
const statusDurationMs = 2400
// The view tilts no further than this above or below the horizon.
const pitchLimit = 1.555
const downwardPitch = 1.25
// Movement keys pan the view by this share of its width each second, and Shift sweeps faster to swing round.
const keyPanFieldsPerSecond = 1
const keyPanRadPerSecond = binocularFieldOfView * keyPanFieldsPerSecond
const sweepMultiplier = 4
const panKeys: Record<string, [yaw: number, pitch: number]> = {
  KeyW: [0, 1],
  ArrowUp: [0, 1],
  KeyS: [0, -1],
  ArrowDown: [0, -1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
}

interface Spot { x: number, y: number, z: number }

// The view from the crewmate's eyes onto whatever the reticle points at: the ground, water or a
// building it meets, or a point far along the ray when it meets nothing. The reticle sits over the
// shoulder, so aiming at the spot itself (not along the camera's direction) centres it in the lenses.
function aimedView(feet: Spot & { heading: number }, ray: { origin: Spot, direction: Spot } | undefined): BinocularLook {
  if (!ray) return { yaw: feet.heading, pitch: 0 }
  const spot = rangeFind(ray.origin, ray.direction) ?? { x: ray.origin.x + ray.direction.x * rangefinderReachM, y: ray.origin.y + ray.direction.y * rangefinderReachM, z: ray.origin.z + ray.direction.z * rangefinderReachM }
  const eye = { x: feet.x, y: feet.y + binocularEyeHeightM, z: feet.z }
  const dx = spot.x - eye.x, dz = spot.z - eye.z
  return { yaw: Math.atan2(dx, dz), pitch: clampPitch(Math.atan2(spot.y - eye.y, Math.hypot(dx, dz))) }
}

function clampPitch(pitch: number) {
  return Math.max(-downwardPitch, Math.min(pitchLimit, pitch))
}

function overlayMarkup() {
  const overlay = document.createElement('section')
  overlay.className = 'binoculars'
  overlay.hidden = true
  overlay.setAttribute('aria-label', 'Binoculars')
  overlay.innerHTML = `
    <div class="binoculars-field" aria-hidden="true"></div>
    <div class="binoculars-reticle" aria-hidden="true"><i></i><i></i></div>
    <output class="binoculars-readout" aria-live="off"></output>
    <p class="binoculars-status" role="status"></p>
    <p class="binoculars-help"><kbd>Mouse</kbd><kbd>WASD</kbd><span>Look</span><kbd>Shift</kbd><span>Sweep</span><kbd>Click</kbd><kbd>Enter</kbd><span>Mark</span><kbd>X</kbd><span>Clear</span><kbd>V</kbd><kbd>Esc</kbd><span>Lower</span></p>`
  return overlay
}

// While raised, the mouse turns the binoculars and a left click marks. The game never sees either.
function bindMouse(playfield: HTMLElement, look: () => LookSettings, { view, mark, lower }: { view: () => BinocularLook | undefined, mark: () => void, lower: () => void }) {
  let wasLocked = false
  window.addEventListener('mousemove', (event) => {
    const current = view()
    if (!current) return
    event.stopImmediatePropagation()
    // The same look rates as the follow camera, slowed by the magnification so the view moves at the same speed on screen.
    const { speed, invertHorizontal, invertVertical } = look()
    const rate = current.mask ? speed : speed / binocularMagnification
    current.yaw += event.movementX * lookYawSensitivity * rate * (invertHorizontal ? -1 : 1)
    current.pitch = clampPitch(current.pitch - event.movementY * lookPitchSensitivity * rate * (invertVertical ? -1 : 1))
  }, true)

  // A left click marks the ranged point, so it cannot also spray or throw.
  const overView = (event: Event) => event.target instanceof Element && playfield.contains(event.target) && !event.target.closest('button, a, input, select, textarea, dialog')
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup'] as const) {
    window.addEventListener(type, (event) => {
      if (!view() || (!overView(event) && !document.pointerLockElement)) return
      event.preventDefault()
      event.stopImmediatePropagation()
      if (type === 'pointerdown' && event.button === 0) mark()
    }, true)
  }

  // Escape releases a locked mouse before the page sees the key, so losing the lock lowers the binoculars too.
  document.addEventListener('pointerlockchange', () => {
    const locked = Boolean(document.pointerLockElement)
    if (wasLocked && !locked && view()) lower()
    wasLocked = locked
  })
}

// A second bearing, never a marker. Retain the wildlife readout and
// leave the lens clear around town. Point at the actual parked truck.
const offRoad = 425
function returnBearing(visible: boolean, person?: { state: Snapshot, player: Snapshot['players'][number] }) {
  if (!visible || !person) return ''
  const { state, player } = person
  if (state.greenLife?.fold?.joined === undefined || distance(player, fold) > offRoad) return ''
  return ' · Pickup ' + bearingDegrees(player, state.truck) + '°'
}

function swallow(event: Event) {
  event.preventDefault()
  event.stopImmediatePropagation()
}

function panView(view: BinocularLook, player: Snapshot['players'][number], settings: LookSettings, seconds: number, sweeping: boolean, panning: Set<string>) {
  if (view.mask) {
    const depth = player.under ?? 0
    const previous = view.submerged ?? depth
    view.submerged = Math.min(depth, previous + (depth - previous) * (1 - Math.exp(-depthResponse * seconds)))
  }
  const step = keyPanRadPerSecond * (view.mask ? binocularMagnification : 1) * seconds * (sweeping ? sweepMultiplier : 1)
  for (const code of panning) {
    const [yaw, pitch] = panKeys[code]
    view.yaw += yaw * step * (settings.invertHorizontal ? -1 : 1)
    view.pitch = clampPitch(view.pitch + pitch * step * (settings.invertVertical ? -1 : 1))
  }
}

function notePrompt(option: Interaction, summary: string) {
  if (option.action === 'slip-fish-line') return option.label + ' with E · ' + summary
  if (option.action === 'take-fish-line') return 'E ' + option.label + ' · ' + summary
  return `E Record · ${option.name} · ${summary}`
}

function bindRange(depth: ReturnType<typeof maskControls>, overlay: HTMLElement, readout: HTMLOutputElement, status: HTMLElement, crewmate: () => { state: Snapshot, player: Snapshot['players'][number] } | undefined, setTarget: (target?: { x: number, z: number }) => void) {
  // Keep the moment of recognition briefly as a shoal passes. Only an
  // option still offered by the host can be recorded. Never latch a mark.
  let school: { lens: BinocularLook, subject?: number, expires: number } | undefined
  function glimpse(current: BinocularLook, notes: Interaction[], note?: Interaction, known?: Interaction) {
    const now = performance.now()
    if (note?.members) school = { lens: current, subject: note.subject, expires: now + fishGlanceMs }
    else if (note || known) school = undefined
    if (note || school?.lens !== current || now >= school.expires) return note
    return notes.find((item) => item.members && item.subject === school?.subject)
  }
  return (feet: { x: number, y: number, z: number }, current: BinocularLook) => {
    const eye = binocularEye(feet, current)
    const ahead = lookDirection(current)
    const person = crewmate()
    const hit = current.mask ? undefined : rangeFind(eye, ahead)
    const notes = person ? interactions(person.state, person.player).filter(({ action }) => action === 'record' || action === 'inspect-field' || action === 'take-fish-line' || action === 'slip-fish-line') : []
    const ray = { origin: eye, direction: ahead, reach: stopAt(hit) }
    const { note, known } = current.mask || !person
      ? { note: notes[0], known: undefined }
      : lensSubject(notes, journalInteractions(person.state, person.player, 'recorded'), ray)
    const page = glimpse(current, notes, note, known)
    if ((page || known) && status.textContent === missedNote) status.textContent = ''
    const point = current.mask ? undefined : sightPosition(eye, hit, note?.at ?? known?.at)
    setTarget(point && { x: point.x, z: point.z })
    // The compass reads the bearing of the ranged point, or of the line of sight when nothing is in range.
    const degrees = bearingDegrees(feet, point ?? { x: feet.x + ahead.x, z: feet.z + ahead.z })
    // Written only when it changes; the readout is not a live region, so a screen reader reads it on request.
    const summary = current.mask && person ? maskReadout(person.state, depth.surfacing, page?.action === 'record') : rangeReadout(point?.metres, degrees)
    const away = returnBearing(!current.mask, person)
    const text = page ? notePrompt(page, summary) : known ? `${known.name} · ${summary}` : summary + away
    if (readout.textContent !== text) readout.textContent = text
    overlay.dataset.ranged = String(Boolean(point || page))
    return { note: page, known }
  }
}

function lensWearer(current: ReturnType<Options['crew']>, view: BinocularLook | undefined, ready: boolean) {
  const player = current?.state.players.find((entry) => entry.id === current.id)
  if (!current || !player || !ready) return
  const mask = player.swimming && maskAvailable(current.state, Boolean(heldItem(current.state, player))) && player.connected && !player.seat && !player.sleeping
  if (view && Boolean(view.mask) !== mask) return
  if (mask || canUseBinoculars(current.state, player)) return { state: current.state, player }
}

function releaseKeys(depth: ReturnType<typeof maskControls>, strokes: Set<string>, panning: Set<string>, stroke: () => void, shift: (value: boolean) => void, reset: () => void) {
  // A key released outside the page sends no keyup, so leaving the page stops any pan.
  window.addEventListener('blur', reset)
  window.addEventListener('keyup', (event) => {
    shift(event.shiftKey)
    if (depth.release(event.code) || strokes.delete(event.code)) {
      event.stopImmediatePropagation()
      stroke()
    }
    else if (panning.delete(event.code)) event.stopImmediatePropagation()
  }, true)
}

// Handheld 8× binoculars with a laser rangefinder and compass. V raises them on foot; while raised they take the
// mouse and keyboard first, so the game's walking, clicking and interaction keys stay quiet.
export function bindBinoculars({ playfield, send, look, ready, crew, aim, stroke, raise: prepare }: Options) {
  const overlay = overlayMarkup()
  playfield.append(overlay)
  const readout = overlay.querySelector('output') as HTMLOutputElement
  const status = overlay.querySelector('.binoculars-status') as HTMLElement
  let statusUntil = 0, lastMarkSent = -markCooldownMs, lastFrame = 0, lastReading = -readoutIntervalMs
  let feet: { x: number, y: number, z: number } | undefined
  const panning = new Set<string>()
  let view: BinocularLook | undefined
  let target: { x: number, z: number } | undefined
  let sweeping = false
  const depth = maskControls()
  const strokes = new Set<string>()

  function crewmate() {
    return lensWearer(crew(), view, ready())
  }

  function raise() {
    const current = crewmate()
    if (!current) return
    view = current.player.swimming ? maskLook(current.player) : aimedView(current.player, aim())
    overlay.classList.toggle('snorkel', Boolean(view.mask))
    overlay.setAttribute('aria-label', view.mask ? 'Snorkel mask' : 'Binoculars')
    panning.clear()
    target = undefined
    lastFrame = performance.now()
    lastReading = -readoutIntervalMs
    readout.textContent = ''
    statusUntil = 0
    status.textContent = ''
    overlay.hidden = false
    document.body.dataset.binoculars = 'raised'
    prepare()
  }

  function lower() {
    if (view?.mask) send({ type: 'input', input: { x: 0, z: 0, spray: false, careful: false, sprint: false } })
    depth.reset()
    strokes.clear()
    view = undefined
    target = undefined
    panning.clear()
    overlay.hidden = true
    delete document.body.dataset.binoculars
  }

  const range = bindRange(depth, overlay, readout, status, crewmate, (point) => {
    target = point
  })

  // Notices and refusals show under the readout while the binoculars are up, where the game's prompt is hidden.
  // The status stays in the accessibility tree and is cleared before each line, so a screen reader announces every one.
  function say(text: string) {
    status.textContent = ''
    status.textContent = text
    statusUntil = performance.now() + statusDurationMs
  }

  // Ranges again at the click, so the mark is always where the reticle is now, not at the last readout.
  function mark() {
    const now = performance.now()
    const current = crewmate()
    if (current && view) range(feet ?? current.player, view)
    if (view?.mask) return
    if (!target) say('Nothing in range to mark')
    else if (now - lastMarkSent < markCooldownMs) say('Hold steady, then mark again')
    else {
      lastMarkSent = now
      send({ type: 'mark', ...target })
    }
  }

  // Called once per rendered frame. Pans by the held keys and lowers the binoculars when the crewmate can no longer use them.
  // The renderer passes the crewmate's drawn position, so the rangefinder traces the same ray as the camera.
  function frame(drawn?: { x: number, y: number, z: number }) {
    feet = drawn && { x: drawn.x, y: drawn.y, z: drawn.z }
    if (!view) return undefined
    const current = crewmate()
    if (!current || (depth.surfacing && !current.player.under)) {
      lower()
      return undefined
    }
    const now = performance.now()
    const seconds = Math.min(longestFrameSeconds, (now - lastFrame) / millisecondsPerSecond)
    lastFrame = now
    panView(view, current.player, look(), seconds, sweeping && !view.mask, panning)
    if (now > statusUntil && status.textContent) status.textContent = ''
    if (now - lastReading >= readoutIntervalMs) {
      lastReading = now
      range(feet ?? current.player, view)
    }
    return view
  }

  function activate(view: BinocularLook, code: string) {
    const wearer = view.mask && crewmate()
    if (wearer && depth.press(code, wearer.state, say)) stroke()
    else if (code === 'KeyV' && wearer && depth.surface(wearer.player.under)) stroke()
    else if (code === 'KeyV' || code === 'Escape') lower()
    else if (code === 'Enter' || code === 'NumpadEnter') mark()
    else if (code === 'KeyE') {
      const person = crewmate()
      const sight = person && range(feet ?? person.player, view)
      if (sight?.note) send({ type: 'interact', choice: interactionChoice(sight.note) })
      else if (!sight?.known) say(missedNote)
    }
    else if (code === 'KeyX' && !view.mask) send({ type: 'clear-mark' })
  }

  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    if (depth.blockRepeat(event.code, event.repeat)) return swallow(event)
    if (!view) {
      if (event.code === 'KeyV' && !event.repeat && crewmate()) {
        swallow(event)
        raise()
      }
      return
    }
    // Let the dialog take the very next keystroke. A mark keeps the last rendered lens for its JPEG.
    if (event.code === 'KeyO' || (event.code === 'KeyM' && !event.repeat)) {
      if (event.code === 'KeyO' || import.meta.env.DEV) lower()
      return
    }
    swallow(event)
    sweeping = event.shiftKey
    if (view.mask && event.code.startsWith('Key') && event.code in panKeys) {
      strokes.add(event.code)
      if (!event.repeat) stroke()
    }
    else if (event.code in panKeys) panning.add(event.code)
    if (event.repeat) return
    activate(view, event.code)
  }, true)
  releaseKeys(depth, strokes, panning, stroke, (value) => {
    sweeping = value
  }, () => {
    if (view?.mask) lower()
    panning.clear()
    sweeping = false
  })

  bindMouse(playfield, look, { view: () => view, mark, lower })

  return {
    view: frame,
    swim() {
      const current = view?.mask && crewmate()
      return current && view ? swimmingStroke(strokes, view.yaw, depth.command(current.state)) : undefined
    },
    // Shows a game notice in the binoculars while they are up, and hands it on for the prompt.
    echo<T extends { label: string }>(feedback: T) {
      if (view && feedback.label) say(feedback.label)
      return feedback
    },
  }
}
