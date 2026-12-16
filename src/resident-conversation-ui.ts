import { residentWalks } from './walk-pages-ui'
import { windfishStory } from './windfish-story'
import { visitingSeat } from './garden-guest.ts'
import { gardenTalk } from './garden-talk'
import { visitorLine } from './post-perches'
import { marketExchange } from './road-music'
import { letterExchange, type Exchange } from './letter-exchange'
import { interactions, type InteractionChoice } from './interaction-options'
import { interactionChoice } from './interactions/definition'
import type { Player, Snapshot } from './protocol'
import { conversationLines, favorLine } from './residents/favors'
import type { ResidentAction } from './residents/interactions'
import { chooseRemark, remarkContext } from './residents/remarks'
import { atResident, residentAt, residentAwayMessage } from './residents/schedule'
import { islandRemarks } from './worlds/starter/island-remarks'
import { starterResidents } from './worlds/starter/residents'

const conversationCountSeed = 7919
const playerSeed = 104729
const nameLengthSeed = 131

type Choice = Extract<ResidentAction, 'accept-favor' | 'report-sound' | 'report-fault'>

function exchangeFor(id: string, state: Snapshot) {
  if (id === 'tove') return windfishStory(state)
  if (id === 'wren') return gardenTalk(state)
  return id === 'ines' ? marketExchange(state) : letterExchange(id, state)
}

function topicFor(id: string) {
  if (id === 'tove') return 'The flying fish'
  if (id === 'wren') return 'Ask about the garden'
  return id === 'ines' ? 'Ask about Nell' : 'Ask about Penny'
}

function gardenIntro(state: Snapshot, last?: number) {
  const garden = state.greenLife?.garden
  const here = garden?.visit?.bloom !== undefined && !!visitingSeat(state)
  const first = here || (garden?.patch?.when !== last && !state.gateRepair.swelling)
  return { first, next: !here && first ? garden?.patch?.when : last }
}

// Only a standalone favor can take the lead. A custom favor, letter or
// notice board already speaks through the original conversation lines.
function backgroundLines(dialog: HTMLDialogElement) {
  const panel = dialog.querySelector<HTMLDetailsElement>('#resident-background')!
  const title = panel.querySelector('summary')!
  const context = dialog.querySelector<HTMLElement>('#resident-context')!
  const conversation = dialog.querySelector<HTMLElement>('#resident-conversation')!
  return (name?: string) => {
    panel.hidden = !name
    if (!name) {
      panel.open = false
      if (context.parentElement !== conversation) conversation.prepend(context)
      return
    }
    const caption = 'More from ' + name
    if (title.textContent !== caption) title.textContent = caption
    if (context.parentElement !== panel) panel.append(context)
  }
}

function bindAnswers(dialog: HTMLDialogElement, buttons: Record<Choice, HTMLButtonElement>, choices: Map<Choice, InteractionChoice>, act: (choice: InteractionChoice) => void) {
  // Every choice goes back through the host, which checks the resident is still in reach and still waiting.
  for (const [action, button] of Object.entries(buttons) as [Choice, HTMLButtonElement][]) {
    button.addEventListener('click', () => {
      const choice = choices.get(action)
      if (choice) act(choice)
      dialog.close()
    })
  }
}

// The conversation half of the crew guide dialog. Each talk adds one remark chosen for the moment; the
// count and the last remark are this client's own, so talking again gives a different line when one fits.
export function createResidentConversation(dialog: HTMLDialogElement, act: (choice: InteractionChoice) => void) {
  const background = backgroundLines(dialog)
  const walks = residentWalks(dialog, act)
  const greeting = dialog.querySelector<HTMLElement>('#resident-line')!
  const remark = dialog.querySelector<HTMLElement>('#resident-remark')!
  const advice = dialog.querySelector<HTMLElement>('#resident-advice')!
  const favor = dialog.querySelector<HTMLElement>('#resident-favor')!
  const clues = dialog.querySelector<HTMLDetailsElement>('#resident-clues')!
  const fieldNotes = dialog.querySelector<HTMLElement>('#resident-field-notes')!
  const buttons: Record<Choice, HTMLButtonElement> = {
    'accept-favor': dialog.querySelector('#resident-accept')!,
    'report-sound': dialog.querySelector('#resident-report-sound')!,
    'report-fault': dialog.querySelector('#resident-report-fault')!,
  }
  let sewn: number | undefined, recalled: number | undefined
  const talks = new Map<string, { count: number, last?: string }>()
  const choices = new Map<Choice, InteractionChoice>()
  let speaker = -1
  const topics = dialog.querySelector<HTMLElement>('#letter-buttons')!
  const more = dialog.querySelector<HTMLButtonElement>('#letter-more')!
  const help = dialog.querySelector<HTMLButtonElement>('#letter-help')!
  const change = dialog.querySelector<HTMLButtonElement>('#letter-switch')!
  let page = 0, visiting = true, aside = ''
  let chain: Exchange[] = []
  let current: { state: Snapshot, player: Player } | undefined
  function select(index: number, letter: boolean) {
    visiting = letter
    page = index
    clues.open = false
    if (current) present(current.state, current.player)
    if (more.hidden) (help.hidden ? change : help).focus()
  }
  more.addEventListener('click', () => select(page + 1, true))
  change.addEventListener('click', () => select(0, !visiting))

  function letterTurn(id: string, state: Snapshot) {
    const market = id === 'ines'
    const next = exchangeFor(id, state)
    if (chain[0]?.line !== next[0]?.line) page = 0
    chain = next
    topics.hidden = !chain.length
    const turn = visiting && chain[page]
    const question = turn && turn.question
    more.hidden = !question
    help.hidden = id === 'tove' || id === 'wren' || !turn || Boolean(question) || (market ? state.greenLife?.song?.home !== undefined : Boolean(state.greenLife?.penny?.first))
    help.dataset.story = market ? 'music' : 'penny'
    if (question && more.textContent !== question) more.textContent = question
    const caption = turn ? 'Something else…' : topicFor(id)
    if (change.textContent !== caption) change.textContent = caption
    advice.hidden = Boolean(turn)
    remark.hidden = Boolean(turn) || !aside
    if (turn && greeting.textContent !== turn.line) greeting.textContent = turn.line
    return Boolean(turn)
  }

  bindAnswers(dialog, buttons, choices, act)

  function present(state: Snapshot, player: Player) {
    current = { state, player }
    const resident = starterResidents[speaker]
    if (!resident) return
    walks.present(speaker, atResident(resident, state, player), state.journal.walks)
    if (letterTurn(resident.id, state)) {
      choices.clear()
      background()
      favor.hidden = clues.hidden = true
      for (const button of Object.values(buttons)) button.hidden = true
      return
    }
    const lines = conversationLines(resident, state)
    if (greeting.textContent !== lines[0]) greeting.textContent = lines[0]
    if (advice.textContent !== lines[1]) advice.textContent = lines[1]
    const asking = favorLine(resident, state) ?? ''
    if (favor.textContent !== asking) favor.textContent = asking
    background(asking ? resident.identity.name : undefined)
    favor.hidden = !asking
    // Field clues a resident passes on, such as Mara's tide-pool outing, follow the shared journal too.
    const notes = resident.conversation.fieldNotes?.(state) ?? []
    clues.hidden = notes.length === 0
    if (notes.join('\n') !== [...fieldNotes.children].map(({ textContent }) => textContent).join('\n')) {
      fieldNotes.replaceChildren(...notes.map((line) => Object.assign(document.createElement('p'), { textContent: line })))
    }
    const open = interactions(state, player).filter((option) => option.subject === speaker)
    choices.clear()
    for (const [action, button] of Object.entries(buttons) as [Choice, HTMLButtonElement][]) {
      const option = open.find((entry) => entry.action === action)
      if (option) choices.set(action, interactionChoice(option))
      button.hidden = !option
      if (button.textContent !== (option?.label ?? '')) button.textContent = option?.label ?? ''
    }
  }

  return {
    // A notice board read in the same dialog: plain lines, nobody to answer and nothing to choose.
    board(lines: readonly string[]) {
      background()
      walks.close()
      speaker = -1
      current = undefined
      topics.hidden = true
      advice.hidden = false
      choices.clear()
      greeting.textContent = lines[0] ?? ''
      advice.textContent = lines.slice(1).join('\n')
      for (const element of [remark, favor, ...Object.values(buttons)]) element.hidden = true
      clues.hidden = true
      fieldNotes.replaceChildren()
      return true
    },
    // Fills the conversation and returns the title, or undefined when the id is not a resident.
    show(state: Snapshot, player: Player, id: string) {
      clues.open = false
      background()
      walks.close()
      visiting = id === 'ines' ? !talks.has(id) || state.greenLife?.song?.free !== undefined : !state.greenLife?.post?.stamped
      if (id === 'tove') visiting = state.greenLife?.windfish?.up !== undefined || !state.residents.tove.active
      if (id === 'wren') ({ first: visiting, next: sewn } = gardenIntro(state, sewn))
      page = 0
      chain = []
      speaker = starterResidents.findIndex((resident) => resident.id === id)
      const resident = starterResidents[speaker]
      if (!resident) return undefined
      const memory = talks.get(id) ?? { count: 0 }
      const seed = (memory.count * conversationCountSeed + player.id * playerSeed + Math.floor(state.islandTime) + id.length * nameLengthSeed) >>> 0
      const said = chooseRemark(resident, islandRemarks, remarkContext(resident, state, player), seed, memory.last)
      talks.set(id, { count: memory.count + 1, last: said?.template })
      const guest = id === 'tove' ? state.greenLife?.guests : undefined
      const story = guest?.seen !== recalled ? visitorLine(guest) : undefined
      if (story) recalled = guest?.seen
      remark.textContent = story ?? (said ? `“${said.text}”` : '')
      aside = remark.textContent
      this.refresh(state, player)
      return `${resident.identity.name} · ${resident.identity.role}`
    },
    // Keeps the lines, the favor and the choices current while the conversation is open. The remark stays put.
    refresh(state: Snapshot, player: Player) {
      const resident = starterResidents[speaker]
      if (!resident) return
      const spot = residentAt(resident.schedule, state)
      if (spot.indoors && spot.stop === 'home') {
        this.board([residentAwayMessage(resident)])
        return
      }
      present(state, player)
    },
  }
}
