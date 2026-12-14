import { welcoming } from './bay-bells'
import { updateFarmHud } from './farm-order-ui'
import { followLetter, homeLetter } from './home-letter'
import { missionCard } from './mission-card'
import type { Snapshot } from './protocol'

const percentProgressMax = 100
const percentProgressSegments = 3

export function createMissionHud(element: (id: string) => HTMLElement, boardButton: HTMLElement, spray: HTMLElement) {
  const missionLabel = element('mission-label')
  const missionTitle = element('mission-title')
  const missionDescription = element('mission-description')
  const progress = element('progress-track')
  const segments = Array.from(progress.children)
  const progressLabel = element('progress-label')
  const missionStep = element('mission-step')
  const toggle = element('mission-toggle')
  const info = element('mission-info')
  const lead = element('follow-penny')
  const help = element('letter-help')
  const post = element('follow-post')
  let following = false
  let carryPost = true
  function showPost(carry: boolean) {
    carryPost = carry
    post.setAttribute('aria-pressed', String(carry))
    post.textContent = carry ? 'Put away the village post' : 'Follow the village post'
  }
  function follow(active: boolean) {
    following = active
    if (active && !post.hidden) showPost(false)
    lead.setAttribute('aria-pressed', String(active))
    lead.textContent = active ? 'Put away Penny Post' : 'Follow Penny Post'
  }
  post.addEventListener('click', () => {
    if (!carryPost) follow(false)
    showPost(!carryPost)
  })
  lead.addEventListener('click', () => follow(!following))
  help.addEventListener('click', () => {
    follow(true)
    help.closest('dialog')?.close()
  })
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
  return (state: Snapshot, id: number, followingCamera = true) => {
    document.body.toggleAttribute('data-ferry-welcome', followingCamera && welcoming(state, state.players.find((p) => p.id === id)))
    updateFarmHud(farmHud, state.farmWork)
    const story = state.greenLife?.penny
    const book = state.greenLife?.post
    if (post.hidden === Boolean(book?.active)) {
      post.hidden = !book?.active
      showPost(true)
      if (!post.hidden) follow(false)
    }
    const job = missionCard(state, id, carryPost)
    lead.hidden = !story || (story.print !== undefined && Boolean(book?.active || book?.stamped))
    if (lead.hidden && following) follow(false)
    const letter = job.label === 'VILLAGE POST' ? undefined : following ? followLetter(state, id, job.label) : homeLetter(state, id)
    const card = letter ? { ...job, ...letter } : job
    if (card.label !== previousLabel) {
      previousLabel = card.label
      fold(Boolean(letter) || ['ISLAND SERVICE', 'NEIGHBOR FAVOR', 'VILLAGE POST'].includes(card.label))
    }
    missionStep.hidden = folded && card.label === 'ISLAND SERVICE'
    missionTitle.hidden = missionStep.hidden
    element('mission-progress').hidden = progress.hidden = progressLabel.hidden = Boolean(letter)
    missionLabel.textContent = card.label
    missionTitle.textContent = card.title
    missionDescription.textContent = card.detail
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
  }
}
