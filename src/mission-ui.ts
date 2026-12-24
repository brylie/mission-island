import { carryDirections, followJobs, followLunch } from './farm-guide'
import type { Interaction } from './interaction-options'
import { followWest } from './west-guide'
import { fold as camp } from './assets/geometry/sky-fold'
import { readStorage, writeStorage } from './browser-storage'
import { distance } from './world'
import { welcoming } from './bay-bells'
import { updateFarmHud } from './farm-order-ui'
import { followLetter, homeLetter } from './home-letter'
import { followMusic, songGuide } from './road-music'
import { missionCard, withCallout } from './mission-card'
import { practiceStopSpeedMps } from './learner-vehicles'
import type { Player, Snapshot } from './protocol'

const percentProgressMax = 100
const percentProgressSegments = 3

const tuckedKey = 'mission-island-job-in-journal'
type Job = ReturnType<typeof missionCard>

// The page and the corner use the very same job decision, including the
// local vehicle or post route. Only this browser tab chooses to put it away.
function journalJob(element: (id: string) => HTMLElement) {
  const corner = element('mission-card')
  const show = element('show-job') as HTMLInputElement
  show.checked = readStorage('sessionStorage', tuckedKey) !== 'yes'
  corner.hidden = !show.checked
  show.addEventListener('change', () => {
    corner.hidden = !show.checked
    writeStorage('sessionStorage', tuckedKey, corner.hidden ? 'yes' : null)
  })
  const title = element('job-heading'), detail = element('job-description')
  const progress = element('job-progress'), next = element('job-next'), aside = element('job-aside')
  const set = (node: HTMLElement, text: string) => {
    if (node.textContent !== text) node.textContent = text
  }
  return (job: Job, note?: Pick<Job, 'title' | 'detail' | 'instruction'>) => {
    set(title, job.title)
    set(detail, job.detail)
    set(progress, job.text)
    set(next, job.instruction)
    aside.hidden = !note
    set(aside, note ? [note.title, note.detail, note.instruction].join(' · ') : '')
  }
}

function createPins(element: (id: string) => HTMLElement) {
  const lead = element('follow-penny')
  const help = element('letter-help')
  const post = element('follow-post')
  const tune = element('follow-song')
  const track = element('follow-west')
  const pins = [
    { id: 'lunch', button: element('follow-farm'), directions: followLunch },
    { id: 'job', button: element('follow-jobs'), directions: followJobs },
  ]
  let farming: typeof pins[number] | undefined
  function cook(pin?: typeof pins[number]) {
    farming = pin
    for (const { id, button } of pins) {
      button.setAttribute('aria-pressed', String(id === pin?.id))
      button.textContent = (id === pin?.id ? 'Unpin ' : 'Pin ') + id + ' directions'
    }
    if (pin) {
      trail(false)
      follow(false)
      sing(false)
      showPost(false)
    }
  }
  for (const pin of pins) pin.button.addEventListener('click', () => cook(farming === pin ? undefined : pin))
  let west = false
  function trail(active: boolean) {
    if (active && farming) cook()
    west = active
    track.setAttribute('aria-pressed', String(active))
    track.textContent = active ? 'Unpin West track' : 'Pin West track directions'
    if (active) {
      follow(false)
      sing(false)
      showPost(false)
    }
  }
  track.addEventListener('click', () => trail(!west))
  let music = false
  function sing(active: boolean) {
    if (active && west) trail(false)
    if (active && farming) cook()
    music = active
    tune.setAttribute('aria-pressed', String(music))
    tune.textContent = music ? 'Put away the music' : 'Follow the music'
    if (active) {
      follow(false)
      showPost(false)
    }
  }
  tune.addEventListener('click', () => sing(!music))
  let following = false
  let carryPost = true
  function showPost(carry: boolean) {
    if (carry && farming) cook()
    carryPost = carry
    post.setAttribute('aria-pressed', String(carry))
    post.textContent = carry ? 'Put away the village post' : 'Follow the village post'
  }
  function follow(active: boolean) {
    if (active && west) trail(false)
    if (active && farming) cook()
    following = active
    if (active) sing(false)
    if (active && !post.hidden) showPost(false)
    lead.setAttribute('aria-pressed', String(active))
    lead.textContent = active ? 'Put away Penny Post' : 'Follow Penny Post'
  }
  post.addEventListener('click', () => {
    if (!carryPost) {
      trail(false)
      sing(false)
      follow(false)
    }
    showPost(!carryPost)
  })
  lead.addEventListener('click', () => follow(!following))
  help.addEventListener('click', () => {
    if (help.dataset.story === 'music') sing(true)
    else follow(true)
    help.closest('dialog')?.close()
  })
  function routeCard(state: Snapshot, player?: Player, focus?: Interaction) {
    if (!player) return
    if (west) return followWest(state, player)
    if (!following && !music && (post.hidden || !carryPost)) {
      const carrying = carryDirections(state, player)
      if (carrying) return carrying
    }
    if (farming) return farming.directions(state, player, focus)
  }
  return (state: Snapshot, id: number, focus?: Interaction) => {
    const story = state.greenLife?.penny
    const book = state.greenLife?.post
    if (post.hidden === Boolean(book?.active)) {
      post.hidden = !book?.active
      showPost(!music && !west && !farming)
      if (!post.hidden) follow(false)
    }
    const job = missionCard(state, id, carryPost)
    lead.hidden = !story || (story.print !== undefined && Boolean(book?.active || book?.stamped))
    if (lead.hidden && following) follow(false)
    tune.hidden = !songGuide(state)
    if (tune.hidden && music) sing(false)
    const letter = music ? followMusic(state, id) : job.label === 'VILLAGE POST' ? undefined : following ? followLetter(state, id, job.label) : homeLetter(state, id)
    const player = state.players.find((p) => p.id === id)
    const route = routeCard(state, player, focus)
    return { job, player, letter: route?.card ?? letter, target: route?.target, music }
  }
}

export function createMissionHud(element: (id: string) => HTMLElement, boardButton: HTMLElement, spray: HTMLElement) {
  const writeJob = journalJob(element)
  const missionLabel = element('mission-label')
  const missionTitle = element('mission-title')
  const missionDescription = element('mission-description')
  const progress = element('progress-track')
  const segments = Array.from(progress.children)
  const progressLabel = element('progress-label')
  const missionStep = element('mission-step')
  const toggle = element('mission-toggle')
  const info = element('mission-info')
  const pinned = createPins(element)
  let previousLabel = ''
  let folded = false
  function fold(next: boolean) {
    folded = next
    info.hidden = folded
    toggle.setAttribute('aria-expanded', String(!folded))
    toggle.textContent = folded ? 'Details' : 'Less'
  }
  toggle.addEventListener('click', () => fold(!folded))
  const farmHud = element('farm-hud')
  return (state: Snapshot, id: number, followingCamera = true, focus?: Interaction) => {
    const { job, player, letter, target, music } = pinned(state, id, focus)
    document.body.toggleAttribute('data-ferry-welcome', followingCamera && welcoming(state, player))
    document.body.toggleAttribute('data-camping', Boolean(followingCamera && player && distance(player, camp) < camp.close))
    updateFarmHud(farmHud, state.farmWork)
    writeJob(job, letter)
    const card = withCallout(state, id, { ...job, ...letter })
    if (card.label !== previousLabel) {
      previousLabel = card.label
      fold(Boolean(letter || player?.vehicle) || ['ISLAND SERVICE', 'NEIGHBOR FAVOR', 'VILLAGE POST'].includes(card.label))
    }
    const driving = Boolean(player?.vehicle && Math.abs(state.vehicles[player.vehicle].speed) > practiceStopSpeedMps)
    toggle.hidden = driving && !letter
    if (toggle.hidden && !folded) fold(true)
    missionStep.hidden = folded && card.label === 'ISLAND SERVICE'
    missionTitle.hidden = missionStep.hidden
    element('mission-progress').hidden = progress.hidden = progressLabel.hidden = Boolean(letter)
    missionLabel.textContent = card.label
    missionTitle.textContent = card.title
    missionDescription.textContent = card.detail
    progress.toggleAttribute('data-danger', job.tone === 'danger')
    progress.setAttribute('aria-label', card.progress)
    progress.setAttribute('aria-valuemax', String(card.max))
    progress.setAttribute('aria-valuenow', String(card.value))
    progressLabel.textContent = card.text
    const count = card.max === percentProgressMax ? percentProgressSegments : Math.min(card.max, segments.length)
    segments.forEach((segment, index) => {
      segment.toggleAttribute('hidden', index >= count)
      segment.classList.toggle('active', card.value >= (index + 1) * card.max / count)
    })
    boardButton.hidden = state.mission !== 'complete'
    spray.hidden = !state.items.some((item) => item.kind === 'extinguisher' && item.holder === id)
    if (missionStep.textContent !== card.instruction) missionStep.textContent = card.instruction
    return { listening: music && Boolean(letter), hideTour: Boolean(letter), driving, target }
  }
}
