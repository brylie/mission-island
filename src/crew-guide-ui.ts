import { dayList, recipeBook } from './farm-book-ui'
import { farmToday } from './farm-day'
import { lunchGuide } from './farm-guide'
import { westGuide } from './west-guide'
import { rounds } from './worlds/starter/residents/rounds'
import { songGuide } from './road-music'
import { pennyGuide } from './penny-story'
import { postGuide } from './island-post'
import { crateDriverXp, haulerUnlockXp } from './ore-contracts'
import { careerProgressText } from './learner-vehicles'
import { charterText } from './ferry-charter'
import { ferryInteractions, ferryNextStep, ferryProjectOpen, ferryServiceRestored, tallyLines } from './ferry-repair'
import { jobs } from './jobs'
import { oddJobGuides } from './odd-job-copy'
import type { Player, Snapshot } from './protocol'
import { createResidentConversation } from './resident-conversation-ui'
import { favorGuides } from './residents/favors'
import { residentVisitingHours } from './residents/schedule'
import { crewHomes, jobPay, starterPay } from './world'
import { starterResident, starterResidents } from './worlds/starter/residents'

function favorTitle(receipt: Snapshot['lastFavorPay']) {
  return receipt && starterResident(receipt.resident)?.favors.find((favor) => favor.id === receipt.favor)?.title
}

function farmGuide(dialog: HTMLDialogElement) {
  const updateRecipes = recipeBook(dialog)
  const special = dialog.querySelector<HTMLElement>('#farm-special')!
  const supplies = dialog.querySelector<HTMLElement>('#farm-supplies')!
  const showDay = dayList(dialog.querySelector<HTMLElement>('#guide-farm-today')!)
  return (state: Snapshot, player: Player) => {
    updateRecipes(state.farmstead)
    showDay(farmToday(state, player))
    const next = lunchGuide(state)
    if (special.textContent !== next.special) special.textContent = next.special
    if (supplies.textContent !== next.supplies) supplies.textContent = next.supplies
  }
}

function showHours(neighbors: HTMLElement) {
  neighbors.replaceChildren(...starterResidents.map(({ identity, schedule }) => {
    const entry = document.createElement('li')
    entry.textContent = `${identity.name} · ${residentVisitingHours(schedule)}`
    return entry
  }))
}

function crewPay(state: Snapshot, player: Player) {
  const balance = `Crew bank · ${state.crewCoins} ${state.crewCoins === 1 ? 'coin' : 'coins'}`
  const latest = state.lastStarterPay && starterPay[state.lastStarterPay]
  const receipt = latest
    ? `Last starter payout · ${latest.label} · +${latest.coins} coins.`
    : `Starter pay goes straight into the shared crew bank. Earn ${jobPay.crate} coins per crate, ${jobPay.delivery} extra for finishing the delivery, and ${jobPay.fire} for clearing the lookout fire.`
  const xp = player.deliveryXp ?? 0
  const certification = xp >= haulerUnlockXp
    ? 'Certified to drive the Slatecliff ore truck.'
    : `Slatecliff ore truck certification takes ${haulerUnlockXp} driver XP. Earn ${crateDriverXp} XP for each crate you haul by truck and your crew delivers.`
  const kept = favorTitle(state.lastFavorPay)
  const favorPay = kept ? ` Last favor · ${kept} · +${state.lastFavorPay!.coins} coins.` : ''
  return `${balance}. ${receipt}${favorPay} ${xp} driver XP. ${certification} ${careerProgressText(player.drivingXp)}`
}

export function createCrewGuide(dialog: HTMLDialogElement, setDismissed: (dismissed: boolean) => void, act: Parameters<typeof createResidentConversation>[1]) {
  const title = dialog.querySelector<HTMLElement>('#guide-title')!
  const note = dialog.querySelector<HTMLElement>('#guide-note')!
  const conversation = dialog.querySelector<HTMLElement>('#resident-conversation')!
  const updateWest = westGuide(dialog, act)
  const talk = createResidentConversation(dialog, act)
  const favors = dialog.querySelector<HTMLElement>('#guide-favors')!
  const neighbors = dialog.querySelector<HTMLElement>('#guide-neighbors')!
  const home = dialog.querySelector<HTMLElement>('#guide-home')!
  const updateLunch = farmGuide(dialog)
  const workTitle = dialog.querySelector<HTMLElement>('#guide-work-title')!
  const work = dialog.querySelector<HTMLElement>('#guide-work')!
  const pay = dialog.querySelector<HTMLElement>('#guide-pay')!
  const receipts = dialog.querySelector<HTMLDetailsElement>('#guide-receipts')!
  const lead = dialog.querySelector<HTMLElement>('#guide-lead')!
  const toggle = dialog.querySelector<HTMLButtonElement>('#toggle-fisher-lead')!
  const slips = dialog.querySelector<HTMLElement>('#ferry-slips')!
  let readingTally = false
  let renderedTally = ''

  function refreshTally(state: Snapshot, player: Player) {
    const board = tallyLines(state)
    const options = ferryInteractions(state, player)
    const entries = options.filter(({ action }) => action === 'ferry-order' || action === 'ferry-donate')
    const key = JSON.stringify([board, entries])
    if (renderedTally === key) return
    renderedTally = key
    title.textContent = board.title
    talk.board(board.lines)
    for (const id of ['ferry-donate', 'ferry-order'] as const) {
      const button = slips.querySelector<HTMLButtonElement>('#' + id)!
      const option = entries.find(({ action }) => id === action)
      button.hidden = !option
      if (option) {
        button.textContent = option.label
        button.onclick = () => {
          act({ action: id, subject: option.subject })
          dialog.close()
        }
      }
      else button.onclick = null
    }
    slips.hidden = !entries.length
  }

  let shownFavors = ''
  showHours(neighbors)

  function showLead(visible: boolean) {
    lead.hidden = !visible
    toggle.setAttribute('aria-expanded', String(visible))
    toggle.textContent = visible ? 'Put away Mara’s lead' : 'Recall Mara’s lead'
  }

  toggle.addEventListener('click', () => {
    showLead(lead.hidden)
    setDismissed(lead.hidden)
  })

  function showFavors(state: Snapshot, player: Player) {
    const entries = favorGuides(starterResidents, state, player)
    const post = postGuide(state)
    const life = state.greenLife
    if (life?.post?.stamped && life.verse === undefined) entries.push({
      title: 'The other side of Penny',
      detail: rounds.shipyard.replies[0],
      next: rounds.shipyard.replies[1],
    })
    if (post) entries.unshift(post)
    const letter = pennyGuide(state)
    if (letter) entries.unshift(letter)
    const music = songGuide(state)
    if (music) entries.unshift(music)
    entries.unshift(...oddJobGuides(state, player))
    const key = JSON.stringify(entries)
    if (key === shownFavors) return
    shownFavors = key
    favors.replaceChildren(...entries.map(({ title: heading, detail, next }) => {
      const section = document.createElement('section')
      const [h3, first, second] = [document.createElement('h3'), document.createElement('p'), document.createElement('p')]
      h3.textContent = heading
      first.textContent = detail
      second.textContent = next
      section.append(h3, first, second)
      return section
    }))
  }

  function update(state: Snapshot, player: Player, opening = false) {
    if (!dialog.open) return
    // A conversation follows shared progress, so a finding from a crewmate's swing appears while it is open.
    if (readingTally) return refreshTally(state, player)
    if (note.hidden) return talk.refresh(state, player)
    updateLunch(state, player)
    const order = state.jobs.active
    const restored = ferryServiceRestored(state)
    const project = restored || ferryProjectOpen(state)
    const heading = !order && restored ? 'Three bells home' : order ? jobs[order.id].title : state.mission === 'complete' ? 'Your next job' : 'Your first shift'
    const direction = order
      ? 'Your crew already has an order. Follow the progress and destination on the mission card.'
      : project
        ? ferryNextStep(state)
        : state.mission === 'complete'
          ? 'Pick an order at Harbor Depot or call on a neighbour. Each order and each neighbour helped count towards reopening the landing. ' + charterText(state)
          : state.mission === 'fire'
            ? 'Pick up the extinguishers at Fire Supplies and head to Forest Lookout. Putting out the fire opens the Harbor Job Board back at the depot.'
            : 'Cross the depot lane to the Harbor Depot crate stack south of the cottages. One crewmate can load the flatbed from the back with E while the other boards with F. Once loaded, follow the road east to Seabrook. Next comes the lookout fire, then the job board beside the depot.'
    for (const [element, value] of [
      [home, crewHomes[player.id].name],
      [workTitle, heading],
      [work, direction],
      [pay, crewPay(state, player)],
    ] as const) {
      if (element.textContent !== value) element.textContent = value
    }
    updateWest(state, player, opening)
    showFavors(state, player)
  }

  return {
    update,
    receipts: (lines: string[]) => {
      receipts.hidden = !lines.length
      receipts.querySelector('div')!.replaceChildren(...lines.map((text) => {
        const line = document.createElement('p')
        line.textContent = text
        return line
      }))
    },
    open(state: Snapshot, player: Player, talking: string | false, dismissed: boolean) {
      // The ferry tally board opens in the same dialog as a conversation, without a resident to answer.
      readingTally = talking === 'tally'
      renderedTally = ''
      slips.hidden = true
      const board = readingTally ? tallyLines(state) : undefined
      const speaking = board ? talk.board(board.lines) && board.title : talking ? talk.show(state, player, talking) : undefined
      title.textContent = speaking || 'Crew guide'
      conversation.hidden = !speaking
      dialog.toggleAttribute('data-resident', Boolean(speaking && !readingTally))
      note.hidden = Boolean(speaking)
      if (!speaking) showLead(!dismissed)
      dialog.showModal()
      update(state, player, true)
      // The guide can outgrow a small screen. Reopen at the current lead,
      // never at a previous scroll position beside the Close button.
      if (!speaking) title.focus({ preventScroll: true })
      conversation.scrollTop = dialog.scrollTop = 0
    },
  }
}
