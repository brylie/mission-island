import { bindRestInput } from './rest-input'
import { bindRecoveryOptions } from './recovery-options-ui'
import { signalFeedback, signalKey } from './road-controls'
import { createPrimaryInput } from './primary-input'
import { chargeHint } from './recreation'
import { bindToolSlots } from './tool-slots'
import { gardenDrawer } from './yard-ui'
import { createPiano } from './piano-ui'
import { createGreenShop } from './green-shop'
import { workshopReceipts } from './workshop'
import { bindCheckpointControls } from './live-checkpoint-ui'
import { careerXpLabels } from './learner-vehicles'
import './style.css'
import { drawIslandMap } from './island-map'
import { actionPrompt } from './action-prompt'
import { actionHint, interactRequest } from './actions'
import { heldItem } from './interactions/cargo'
import { atClothingCounter } from './interactions/home'
import { createRidgeHud, flightInput, ridgeActionHint } from './ridge-ui'
import { readStorage, writeStorage } from './browser-storage'
import { cleanCrewName } from './crew-appearance'
import { bindJoinName, openJoinName } from './join-name-ui'
import { bindSoundOptions } from './sound-options-ui'
import { createCrewGuide } from './crew-guide-ui'
import { createMissionHud } from './mission-ui'
import { repairMaterials } from './materials-work'
import { bindControlsToggle } from './controls-toggle-ui'
import { bindLookOptions } from './look-options-ui'
import { createReticleFocus } from './reticle-ui'
import { createJobBoard } from './job-board-ui'
import { createJournalPage } from './journal-ui'
import { atJobBoard } from './jobs'
import { starterTools, type InventoryItem } from './inventory'
import type { ClientMessage, Input, Player, ServerMessage, Snapshot } from './protocol'
import { createRenderer } from './scene'
import { bindLanInvite } from './lan-invite'
import { bindPlaytestCopy } from './playtest-link'
import { createIslandConnection } from './island-connection'
import { starterNoticeFeedback, islandNotice } from './starter-notice-feedback'
import { clockTime, isNight } from './weather'
import { createClothingCounter, createWardrobe } from './wardrobe-ui'
import { showCrewRoster } from './crew-roster-ui'
import { bindBinoculars } from './binoculars-ui'
import { bindPreviewNotice } from './mark-shortcut'
import { createPlaytestMarks } from './playtest-mark-ui'

const clientTokenBytes = 16
const tokenHexRadix = 16
const tokenHexDigitsPerByte = 2
const residentNewsDurationMs = 4200
const percentScale = 100
const hudRainThreshold = 0.3
const secondaryMouseButton = 2
const inputHeartbeatMs = 60

function element<T extends HTMLElement>(id: string) {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing #${id}`)
  return node as T
}

bindRestInput(window, () => renderer?.skipRest() ?? false)
const canvas = element<HTMLCanvasElement>('island')
const bootStatus = element('boot-status')
const bootMessage = element('boot-message')
const playfield = element('playfield')
const markers = element('markers')
const notice = element('notice')
const status = element('status')
const clock = element('island-clock')
const light = element('status-light')
const crewCount = element('crew-count')
const crewRows = [element('crew-0'), element('crew-1')]
const boardButton = element<HTMLButtonElement>('open-job-board')
const boardDialog = element<HTMLDialogElement>('job-board-dialog')
const board = createJobBoard(boardDialog, (id) => send({ type: 'take-job', id }))
const journal = createJournalPage(element('journal-dialog'), element('open-journal'), () => live && !modalOpen(), () => pauseControls())
const guideButton = element<HTMLButtonElement>('open-crew-guide')
const guideDialog = element<HTMLDialogElement>('crew-guide-dialog')
guideDialog.addEventListener('close', () => renderer?.frameSpeaker(false))
const guide = createCrewGuide(guideDialog, (dismissed) => {
  leadDismissed = dismissed
  writeStorage('localStorage', leadKey(), dismissed ? 'yes' : null)
}, (choice) => send({ type: 'interact', choice }))
bindControlsToggle(element<HTMLButtonElement>('controls-toggle'), element('game-controls'))
const spray = element('spray-control')
let listening = false
const updateMission = createMissionHud(element, boardButton, spray)
const cameraButton = element<HTMLButtonElement>('camera')
const orbitControl = element('orbit-control')
const optionsButton = element<HTMLButtonElement>('options-button')
const optionsDialog = element<HTMLDialogElement>('options-dialog')
const crewName = element<HTMLInputElement>('crew-name')
const joinNameDialog = element<HTMLDialogElement>('join-name-dialog')
const joinName = element<HTMLInputElement>('join-name')
const editCrewName = element<HTMLButtonElement>('edit-crew-name')
const lookSettings = bindLookOptions((settings) => renderer?.setLook(settings))
// Registered before the game's own key and mouse listeners, so the binoculars take input first while raised.
const binoculars = bindBinoculars({ playfield, send, stroke: sendInput, look: lookSettings, ready: () => live && follow && !modalOpen() && !renderer?.isReviewing(), crew: () => snapshot && { state: snapshot, id }, aim: () => renderer?.viewRay(), raise: () => {
  keys.clear()
  cancelMouseActions()
  sendInput()
  renderer?.captureMouse()
} })
const soundSettings = bindSoundOptions((settings) => renderer?.setSound(settings))
const reticle = createReticleFocus(playfield, document.querySelector('.reticle'))
const greenDialog = element<HTMLDialogElement>('workshop-dialog')
const drawer = gardenDrawer(element('yard-dialog'), () => renderer?.planner, send, () => id)
const piano = createPiano(element('piano-dialog'), send)
const greenShop = createGreenShop(greenDialog, send)
const openWardrobe = element<HTMLButtonElement>('open-wardrobe')
const wardrobeDialog = element<HTMLDialogElement>('wardrobe-dialog')
const counterDialog = element<HTMLDialogElement>('clothing-counter-dialog')
const wardrobe = createWardrobe(wardrobeDialog, (appearance) => send({ type: 'appearance', appearance }))
const counter = createClothingCounter(counterDialog, (item) => send({ type: 'buy-clothing', item }), (appearance) => send({ type: 'appearance', appearance }))
const fishingWallet = element('fishing-wallet')
const toolSlots = element('tool-slots')
const chargeMeter = element('charge-meter')
const chargeLabel = element('charge-label')
const chargePower = element<HTMLProgressElement>('charge-power')
const showAction = actionPrompt(element('prompt'), element('prompt-key'), element('prompt-action'), element('prompt-news'), element('spoken-news'), element('spoken-action'))
const ridgeHud = createRidgeHud(element('ridge-hud'))
const map = element<HTMLCanvasElement>('map')
// Playtest marks (M) exist only on the dev and playtest servers, which save them; a production build drops them.
const marks = import.meta.env.DEV
  ? createPlaytestMarks({ token: () => token, pause: () => pauseControls(), ready: (): boolean => !modalOpen() && !blocksGameKeys(), crew: () => live && snapshot ? { state: snapshot, id, focus: reticle.focus() } : undefined, view: () => renderer })
  : undefined

let renderer: ReturnType<typeof createRenderer> | undefined
let id = -1
let live = false
let message = ''
let snapshot: Snapshot | undefined
let follow = readStorage('sessionStorage', 'mission-island-follow') !== 'false'
const keys = new Set<string>()
const primary = createPrimaryInput(() => live, sendInput, send, aimHeading)
let rightButtonHeld = false
let wasPointerLocked = false
const crewKey = import.meta.env.MODE === 'playtest' ? 'mission-playtest-crew' : 'mission-island-crew'
const reloadKey = 'mission-island-reloading'
const savedToken = readStorage('localStorage', crewKey)
let token = readStorage('sessionStorage', crewKey) ?? savedToken ?? newToken()
writeStorage('sessionStorage', crewKey, token)
if (!savedToken) writeStorage('localStorage', crewKey, token)
const leadKey = () => `mission-island-fisher-lead-${token}`
let leadDismissed = readStorage('localStorage', leadKey()) === 'yes'
const connection = createIslandConnection(() => token, receive, disconnected)
const skipNameKey = () => `mission-island-skip-name-${token}`
const updateRecovery = bindRecoveryOptions(optionsDialog, send)
const checkpointControls = bindCheckpointControls(optionsDialog, () => token)
let offerJoinName = false
let editingName: { id: number, token: string, name: string } | undefined
const receiveWorkshop = workshopReceipts(guide.receipts, greenShop.receipt, drawer.receipt)
let actionFeedback: { key: string, label: string, until: number } | undefined
const updateSlots = bindToolSlots(toolSlots, equip)
function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(clientTokenBytes)), (byte) => byte.toString(tokenHexRadix).padStart(tokenHexDigitsPerByte, '0')).join('')
}

const renderFailed = 'This browser could not start WebGL. Try a browser with hardware acceleration enabled.'
function showNotice() {
  const detail = renderer ? message : renderFailed
  notice.textContent = detail
  notice.hidden = !detail
}
try {
  bootMessage.textContent = 'Building the island scenery…'
  renderer = createRenderer(canvas, markers, binoculars.view)
  renderer.setLook(lookSettings())
  renderer.setSound(soundSettings())
  bootMessage.textContent = 'Connecting to the host…'
}
catch (error) {
  renderer?.dispose()
  renderer = undefined
  console.error(error)
  bootMessage.textContent = renderFailed
}
showNotice()
drawIslandMap(map, id)

function updatePersonalDisplay(state: Snapshot, player: Player, earlier: Player | undefined) {
  const news = journal.update(state, player, earlier)
  if (news) actionFeedback = { key: '', label: news, until: performance.now() + residentNewsDurationMs }
  greenShop.update(state, player)
  piano.update(state, player)
  drawer.update(state, player)
  wardrobe.update(state, player)
  if (counterDialog.open) counter.update(state, player, atClothingCounter(player) && !heldItem(state, player))
  const coins = state.crewCoins
  const balance = `Crew bank · ${coins} ${coins === 1 ? 'coin' : 'coins'}`
  const { fish, carrots } = player.goods
  const materials = repairMaterials.flatMap((material) => {
    const quantity = player.materials?.[material]
    return quantity ? [`${quantity} ${material}`] : []
  })
  const contents = [balance, player.deliveryXp ? player.deliveryXp + ' driver XP' : '', ...careerXpLabels(player.drivingXp), `${player.seeds} ${player.seeds === 1 ? 'seed' : 'seeds'}`, fish ? `${fish} fish` : '', carrots ? `${carrots} ${carrots === 1 ? 'carrot' : 'carrots'}` : '', ...materials]
    .filter(Boolean).join(' · ')
  if (fishingWallet.textContent !== contents) fishingWallet.textContent = contents
  fishingWallet.hidden = false
  updateSlots(state, player)
  const fight = player.casting?.fight
  chargeMeter.hidden = !player.charge && !fight
  if (fight) {
    chargeMeter.dataset.kind = 'cast'
    chargeLabel.textContent = `Reeled ${Math.round(fight.progress * percentScale)}% · tension ${Math.round(fight.tension * percentScale)}%`
    chargePower.value = fight.progress
  }
  else if (player.charge) {
    chargeMeter.dataset.kind = player.charge.kind
    const label = player.charge.kind === 'throw' ? chargeHint(state, player) : 'Cast power'
    if (chargeLabel.textContent !== label) chargeLabel.textContent = label
    chargeMeter.toggleAttribute('data-guide', ['Pass', 'Toss', 'Shot', 'Bank shot', 'Dunk', 'Three', 'Jump shot'].includes(label))
    chargePower.value = player.charge.power
  }
}

function update(state: Snapshot) {
  const earlier = snapshot?.players.find((player) => player.id === id)
  actionFeedback = signalFeedback(state, snapshot, id) ?? islandNotice(state, snapshot) ?? actionFeedback
  if (snapshot?.aviation.flight?.pilotId === id && state.aviation.flight?.pilotId !== id) keys.clear()
  snapshot = state
  checkpointControls.update(state.playtest)
  if (!marks && state.playtest) bindPreviewNotice(() => Boolean(live && snapshot?.playtest && !modalOpen() && !blocksGameKeys()))
  const hours = Math.floor(state.weather.hour)
  clock.textContent = `${clockTime(state.weather.hour)} · ${state.weather.rain > hudRainThreshold ? 'Rain' : isNight(hours) ? 'Night' : 'Daylight'}`
  const hud = updateMission(state, id, follow)
  listening = hud.listening
  renderer?.update(state, id, follow, hud.hideTour)
  drawIslandMap(map, id, state, hud.hideTour, hud.target)
  const connected = state.players.filter((player) => player.connected)
  showCrewRoster(crewRows, crewCount, connected, id, state.weather.hour)

  const player = connected.find((entry) => entry.id === id)
  ridgeHud.update(state, player)
  if (player) {
    updatePersonalDisplay(state, player, earlier)
    guide.update(state, player)
    if (!state.playtest && offerJoinName && !renderer?.isReviewing() && !document.body.hasAttribute('data-booting') && !modalOpen()) {
      offerJoinName = false
      if (!player.name) {
        pauseControls()
        openJoinName(joinNameDialog, joinName, `Crew ${player.id + 1}`)
      }
    }
  }
  updateRecovery(player)
  guideButton.disabled = !player
  openWardrobe.disabled = !player
  updateBoard(state, player)
  editCrewName.hidden = !player
  if (player) editCrewName.textContent = player.name ? 'Edit name' : 'Set name'
  // Refresh the reticle every update, even while feedback holds the prompt, so E never sends a stale target.
  const sight = canvas.hasAttribute('data-brass')
  const focus = reticle.update(state, sight ? undefined : player, renderer?.aimRay())
  renderer?.pinTip(reticle.tip, focus?.at)
  const ridgeHint = player && ridgeActionHint(state, player)
  const binding = ridgeHint ?? (player?.charge ? ['', primary.releaseHint()] : player ? actionHint(state, player, focus, listening) : ['', ''])
  showAction(sight ? ['E', 'Step back from the sight'] : binding, checkpointControls.waitingPrompt(state.playtest), actionFeedback, hud.driving)
}

function receive(incoming: ServerMessage) {
  renderer?.hearNotice(incoming)
  receiveWorkshop(incoming)
  const feedback = starterNoticeFeedback(incoming, id, snapshot, listening)
  if (feedback) actionFeedback = binoculars.echo(feedback)
  switch (incoming.type) {
    case 'welcome':
      if (incoming.scenarios) checkpointControls.setCatalog(incoming.scenarios)
      offerJoinName = readStorage('localStorage', skipNameKey()) !== 'yes'
      id = incoming.id
      live = true
      if (renderer) bootMessage.textContent = 'Restoring your crew and map…'
      status.textContent = 'LAN connected'
      light.dataset.online = 'true'
      message = ''
      showNotice()
      break
    case 'state':
      update(incoming)
      if (renderer && document.body.hasAttribute('data-booting')) {
        document.body.removeAttribute('data-booting')
        bootStatus.hidden = true
        writeStorage('sessionStorage', reloadKey, null)
      }
      break
    case 'full':
      message = 'Both crew slots are occupied. Waiting for a slot…'
      bootMessage.textContent = message
      showNotice()
      break
    case 'duplicate':
      token = newToken()
      writeStorage('sessionStorage', crewKey, token)
      leadDismissed = readStorage('localStorage', leadKey()) === 'yes'
      break
    case 'yard-result':
      drawer.result(incoming)
      break
    case 'open-piano': case 'plan-yard': case 'green-shop':
      if (live && snapshot && !modalOpen()) {
        pauseControls()
        if (incoming.type === 'open-piano') piano.open(incoming.room)
        else if (incoming.type === 'plan-yard') drawer.open(snapshot)
        else greenShop.open(snapshot, id)
      }
      break
    case 'survey-sight':
      renderer?.lookThroughBrass()
      break
    case 'crew-note':
      openGuide()
      break
    case 'resident-chat':
    case 'ferry-tally':
      openGuide('resident' in incoming ? incoming.resident : 'tally')
      break
    case 'open-wardrobe':
    case 'open-clothing-counter':
      openClothing(incoming.type === 'open-wardrobe')
      break
    case 'clothing-purchase':
      if (counterDialog.open) counter.result(incoming.item, incoming.result)
      break
    case 'flight-result': case 'aerial-sighting':
      ridgeHud.receive(incoming)
      break
    case 'order-unavailable':
      board.reject()
      if (snapshot) updateBoard(snapshot)
      break
  }
}

function disconnected() {
  renderer?.clearRates()
  live = false
  offerJoinName = false
  for (const panel of [joinNameDialog, piano.dialog, greenDialog, drawer.dialog, wardrobeDialog, counterDialog]) if (panel.open) panel.close()
  updateRecovery()
  writeStorage('sessionStorage', reloadKey, 'yes')
  actionFeedback = undefined
  chargeMeter.hidden = true
  openWardrobe.disabled = true
  keys.clear()
  primary.cancel()
  rightButtonHeld = false
  light.dataset.online = 'false'
  status.textContent = 'Reconnecting'
  message ||= 'Reconnecting to the host. The island may reload when it is ready.'
  bootMessage.textContent = message
  showNotice()
  board.reject()
  if (snapshot) updateBoard(snapshot)
}

function send(message: ClientMessage) {
  connection.send(message)
}

const keyBindings = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'KeyB', 'KeyG', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyF', 'KeyC', 'KeyR', 'Space', 'Digit1', 'Digit2', 'Digit3'])

// The heading the reticle faces, from the camera's view ray.
function aimHeading() {
  const ray = follow ? renderer?.viewRay() : undefined
  return ray && Math.atan2(ray.direction.x, ray.direction.z)
}

function equip(item: InventoryItem) {
  if (live && !modalOpen()) send({ type: 'equip', item })
}

function sendInput() {
  if (!live) return
  const pressed = (key: string, alias: string) => Number(keys.has(key) || keys.has(alias))
  const x = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft')
  const z = pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown')
  const special = snapshot?.aviation.flight?.pilotId === id ? flightInput(x, z) : binoculars.swim()
  if (special) return send({ type: 'input', input: special })
  const seat = snapshot?.players.find((player) => player.id === id)?.seat
  const direction = follow && !seat ? renderer?.walkInput(x, z) : undefined
  const shift = keys.has('ShiftLeft') || keys.has('ShiftRight')
  const input: Input = {
    ...(direction ?? { x, z }),
    spray: keys.has('KeyR'),
    aim: aimHeading(),
    careful: shift,
    sprint: shift,
    brake: seat === 'driver' && keys.has('Space'),
    raiseRightHand: rightButtonHeld,
  }
  send({ type: 'input', input })
}

function applyCamera() {
  cameraButton.setAttribute('aria-pressed', String(follow))
  orbitControl.hidden = !follow
  const label = cameraButton.querySelector('span')
  if (label) label.textContent = follow ? 'Island view' : 'Follow crew'
  if (snapshot) renderer?.update(snapshot, id, follow)
}

function toggleCamera() {
  cancelMouseActions()
  follow = !follow
  writeStorage('sessionStorage', 'mission-island-follow', String(follow))
  applyCamera()
  if (follow) renderer?.captureMouse()
  else renderer?.releaseMouse()
}

function pauseControls() {
  renderer?.releaseMouse()
  keys.clear()
  cancelMouseActions()
  sendInput()
}

function updateBoard(state: Snapshot, player = state.players.find((entry) => entry.id === id)) {
  board.update(state, Boolean(player && atJobBoard(player) && !player.sleeping && !heldItem(state, player)), live)
}

function openJobBoard() {
  if (!snapshot || snapshot.mission !== 'complete' || modalOpen()) return
  pauseControls()
  boardDialog.showModal()
  updateBoard(snapshot)
}

function modalOpen() {
  return optionsDialog.open || boardDialog.open || guideDialog.open || joinNameDialog.open
    || piano.dialog.open || drawer.dialog.open || greenDialog.open || wardrobeDialog.open || counterDialog.open || journal.dialog.open || Boolean(marks?.dialog.open)
}

function openClothing(fromWardrobe: boolean) {
  if (!live || !snapshot || modalOpen()) return
  const player = snapshot.players.find((entry) => entry.id === id)
  if (!player) return
  pauseControls()
  if (fromWardrobe) wardrobe.open(snapshot, player)
  else counter.open(snapshot, player, atClothingCounter(player) && !heldItem(snapshot, player))
}

function openGuide(talking: string | false = false) {
  if (!snapshot || modalOpen()) return
  const player = snapshot.players.find((entry) => entry.id === id)
  if (!player) return
  pauseControls()
  renderer?.frameSpeaker(talking)
  guide.open(snapshot, player, talking, leadDismissed)
}

function toggleOptions() {
  if (optionsDialog.open) {
    optionsDialog.close()
    return
  }
  if (modalOpen()) return
  pauseControls()
  const player = live ? snapshot?.players.find((entry) => entry.id === id) : undefined
  editingName = player && { id: player.id, token, name: player.name }
  crewName.value = editingName?.name ?? ''
  element('playtest-tools').hidden = !renderer?.playtestLink()
  optionsDialog.showModal()
  void refreshLanInvite()
}

function blocksGameKeys() {
  return optionsDialog.open || renderer?.isReviewing()
}

function buttonKey(event: KeyboardEvent) {
  if (event.target instanceof HTMLButtonElement) {
    // Let Space activate a tabbed button. Once play resumes, put focus
    // back in the world so braking cannot reopen a dismissed panel.
    if (event.code === 'Space') return true
    if (!event.code.startsWith('Shift')) canvas.focus({ preventScroll: true })
  }
  return false
}

applyCamera()
window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  if (modalOpen() && (!optionsDialog.open || event.target === crewName)) return
  if (event.code === 'KeyO' && !event.repeat) {
    event.preventDefault()
    toggleOptions()
    return
  }
  if (blocksGameKeys()) return
  if (event.code === 'Escape') {
    renderer?.releaseMouse()
    cancelMouseActions()
  }
  if (live) signalKey(event, canvas, snapshot, id, send)
  if (!keyBindings.has(event.code)) return
  if (buttonKey(event)) return
  event.preventDefault()
  if (event.repeat) return
  keys.add(event.code)
  sendInput()
  if (event.code === 'KeyC') toggleCamera()
  else if (follow && live && event.key !== 'Shift') renderer?.captureMouse()
  if (event.code === 'KeyG') primary.start('KeyG')
  if (event.code === 'KeyB' && live) send({ type: 'buy-seed' })
  if (live && event.code === 'KeyE') useContextAction(event.shiftKey)
  if (live && event.code === 'KeyF') send({ type: 'seat' })
  if (live && event.code === 'Space' && !snapshot?.players.find((player) => player.id === id)?.seat) send({ type: 'jump' })
  if (event.code.startsWith('Digit')) {
    const slot = starterTools[Number(event.code.slice(-1)) - 1]
    if (slot) equip(slot)
  }
})
window.addEventListener('keyup', (event) => {
  primary.release(event.code)
  if (keys.delete(event.code)) sendInput()
})
function setRightButton(held: boolean) {
  if (rightButtonHeld === held) return
  rightButtonHeld = held
  sendInput()
}

function cancelMouseActions() {
  primary.cancel()
  setRightButton(false)
}

function overGameplay(target: EventTarget | null) {
  return document.pointerLockElement === canvas || (target instanceof Element && playfield.contains(target)
    && !target.closest('button, a, input, select, textarea, dialog'))
}

function beginMouseAction(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || !live || renderer?.isReviewing() || modalOpen() || !overGameplay(event.target)) return
  if (event.button === secondaryMouseButton) {
    setRightButton(true)
    return
  }
  if (event.button === 0) primary.start('mouse')
}
function useContextAction(setDown: boolean) {
  const player = snapshot?.players.find((entry) => entry.id === id)
  const request = snapshot && player ? interactRequest(snapshot, player, reticle.focus(), listening, setDown) : { type: 'interact' as const }
  if (request === 'open-job-board') openJobBoard()
  else if (request === 'open-west-print') openGuide()
  else if (request === 'throw-piece') primary.start('KeyE')
  else send(request)
}

function endMouseAction(event: MouseEvent) {
  if (event.button === 0) primary.release('mouse')
  if (event.button === secondaryMouseButton) setRightButton(false)
}
window.addEventListener('pointerdown', beginMouseAction, true)
window.addEventListener('mousedown', beginMouseAction, true)
window.addEventListener('pointerup', endMouseAction, true)
window.addEventListener('mouseup', endMouseAction, true)
window.addEventListener('pointercancel', cancelMouseActions)
window.addEventListener('contextmenu', (event) => {
  if (overGameplay(event.target)) event.preventDefault()
})
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === canvas
  if (!locked && wasPointerLocked) cancelMouseActions()
  wasPointerLocked = locked
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return
  keys.clear()
  cancelMouseActions()
  sendInput()
})
window.addEventListener('blur', () => {
  pauseControls()
})
window.addEventListener('pagehide', () => connection.close())
cameraButton.addEventListener('click', () => {
  toggleCamera()
  cameraButton.blur()
})
const refreshLanInvite = bindLanInvite(optionsDialog)
bindPlaytestCopy(() => renderer?.playtestLink())
optionsButton.addEventListener('click', toggleOptions)
editCrewName.addEventListener('click', () => {
  if (!optionsDialog.open) toggleOptions()
  crewName.focus()
  crewName.select()
})
bindJoinName(joinNameDialog, joinName, (name) => live && send({ type: 'crew-name', name }), () => writeStorage('localStorage', skipNameKey(), 'yes'))
function saveCrewName() {
  const original = editingName
  editingName = undefined
  const name = cleanCrewName(crewName.value)
  if (live && original?.token === token && original.id === id && name !== original.name) send({ type: 'crew-name', name })
}
optionsDialog.addEventListener('submit', saveCrewName)
optionsDialog.addEventListener('close', saveCrewName)
openWardrobe.addEventListener('click', () => {
  optionsDialog.close()
  openClothing(true)
})
boardButton.addEventListener('click', openJobBoard)
guideButton.addEventListener('click', () => openGuide())
if (renderer) connection.connect()
setInterval(sendInput, inputHeartbeatMs)

if (import.meta.hot) {
  import.meta.hot.on('vite:beforeFullReload', () => {
    writeStorage('sessionStorage', reloadKey, 'yes')
    message = 'Reloading the island…'
    showNotice()
  })
  import.meta.hot.accept('./scene', (changed) => {
    const module = changed as typeof import('./scene') | undefined
    if (!module) return
    renderer?.dispose()
    renderer = undefined
    try {
      renderer = module.createRenderer(canvas, markers, binoculars.view)
      renderer.setLook(lookSettings())
      renderer.setSound(soundSettings())
      if (modalOpen()) renderer.releaseMouse()
      if (snapshot) renderer.update(snapshot, id, follow)
      if (!connection.started) {
        bootMessage.textContent = 'Connecting to the host…'
        connection.connect()
      }
    }
    catch (error) {
      console.error(error)
    }
    showNotice()
  })
}
