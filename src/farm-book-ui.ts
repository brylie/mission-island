import { farmDishIcons, farmInk, farmSymbols } from './assets/geometry/farm-symbols'
import { nearbyPlot } from './farm'
import { tradeNames, tradePractice, trades } from './farm-week'
import { availableCompost, foodNames, harvestPay, onRack, penStep, portions, recipes, suggestedDish } from './farmstead'
import { farmToday, lessonLine, nextLesson, wantedLine, type DayLine } from './farm-day'
import { interactions } from './interaction-options'
import { farmCards, farmPageAt, menuTitles, type FarmCard, type FarmPage } from './interactions/farm-stalls'
import type { ClientMessage, Player, Snapshot } from './protocol'
import './farm-book.css'

export function seedKey(state: Snapshot, id: number): ClientMessage {
  const player = state.players.find((p) => p.id === id)
  if (player && farmPageAt(state, player) === 'bed') return { type: 'interact', choice: { action: 'farm-book' } }
  return { type: 'buy-seed' }
}

const svg = 'http://www.w3.org/2000/svg'
function picture({ icon, subject }: Pick<FarmCard, 'icon' | 'subject'>) {
  const art = document.createElementNS(svg, 'svg')
  art.setAttribute('viewBox', '0 0 72 64')
  art.setAttribute('aria-hidden', 'true')
  art.setAttribute('stroke', farmInk)
  art.setAttribute('stroke-width', '2.1')
  art.setAttribute('stroke-linecap', 'round')
  art.setAttribute('stroke-linejoin', 'round')
  for (const [d, fill] of farmSymbols[icon === 'plate' ? farmDishIcons[subject!] : icon]) {
    const path = document.createElementNS(svg, 'path')
    path.setAttribute('d', d)
    path.setAttribute('fill', fill)
    art.append(path)
  }
  return art
}

function write(node: HTMLElement, value: string) {
  if (node.textContent !== value) node.textContent = value
}

// A card that cannot be used yet stays in the tab order, so everyone can
// read what it needs, and a purchase never throws the reader off the page.
function ticket(card: FarmCard, choose: () => void, explain: (why: string) => void) {
  let blocked = card.blocked
  const item = document.createElement('button')
  item.type = 'button'
  item.onclick = () => blocked ? explain(blocked) : choose()
  const heading = document.createElement('strong')
  const description = document.createElement('span')
  const tag = document.createElement('small')
  const action = document.createElement('b')
  item.append(picture(card), tag, heading, description, action)
  return {
    item,
    update(next: FarmCard) {
      tag.hidden = !next.special
      write(tag, next.action === 'sell-portion' ? 'Pays extra today' : 'Lunch special')
      write(heading, next.name)
      write(description, next.detail)
      write(action, next.blocked ?? next.button)
      blocked = next.blocked
      item.setAttribute('aria-disabled', String(Boolean(blocked)))
      item.classList.toggle('special', Boolean(next.special))
    },
  }
}

function captions(page: FarmPage, state: Snapshot, player: Player) {
  const farm = state.farmstead
  const special = recipes[suggestedDish(farm)].name
  const lesson = nextLesson(farm)
  const ready = farm.herd.some((pen) => penStep(pen, state.islandTime) === 'bottled')
  switch (page) {
    case 'bed': return {
      place: 'Island Farm · Bed ' + (nearbyPlot(player) + 1),
      note: 'Spread compost before sowing. Harvest peas or squash to earn ' + harvestPay + ' crew coin.',
      tally: 'Finished compost × ' + availableCompost(farm, state.islandTime),
    }
    case 'bench': return {
      place: 'Island Farm',
      note: ready ? 'A chilled bottle is ready. Close this page and press E to collect it.' : state.basket ? 'The basket is out. New produce will wait here for the next run.' : 'Take a basket to the Farmers Market behind the Seabrook shop.',
      tally: 'On the rack × ' + portions(onRack(state)),
    }
    case 'stall': return {
      place: 'Seabrook · Pantry',
      note: [wantedLine(farm.week), 'Sell a portion or save it for the kitchen next door'].filter(Boolean).join('. ') + '. Next dish to try · ' + special.toLowerCase() + '.',
      tally: 'On the shelves × ' + portions(farm.pantry),
    }
    case 'kitchen': return {
      place: 'Seabrook · Long table',
      note: 'Use one of each ingredient listed. Each dish earns 2 extra coins the first time you share it in a day.' + (lesson ? ' Next to learn · ' + lesson + '.' : ''),
      tally: 'Dishes shared × ' + farm.served.reduce((sum, count) => sum + count, 0),
    }
    case 'slate': return {
      place: 'Island Farm · Day ' + (Math.max(0, farm.week.day) + 1),
      note: 'New jobs go up at dawn. Finishing one can bring another. A job you have started stays up. Orange flags mark the spots.',
      tally: trades.map((trade) => tradeNames[trade] + ' × ' + tradePractice(farm, trade)).join(' · '),
    }
  }
}

// The day at a glance, on the slate and in the Crew guide.
export function dayList(list: HTMLElement) {
  let shown = ''
  return (lines: DayLine[]) => {
    const key = JSON.stringify(lines)
    if (key === shown) return
    shown = key
    list.replaceChildren(...lines.map(({ title, text, done }) => {
      const item = document.createElement('li')
      const heading = document.createElement('strong')
      const detail = document.createElement('span')
      heading.textContent = (done ? '✓ ' : '') + title
      detail.textContent = text
      item.classList.toggle('done', Boolean(done))
      item.append(heading, detail)
      return item
    }))
  }
}

export function recipeBook(guide: HTMLDialogElement) {
  const list = guide.querySelector<HTMLElement>('#farm-recipes')!
  const tally = guide.querySelector<HTMLElement>('#recipe-count')!
  const entries = recipes.map((recipe, subject) => {
    const card = document.createElement('li')
    const entry = document.createElement('div')
    const heading = document.createElement('strong')
    const needs = document.createElement('p')
    const note = document.createElement('p')
    needs.textContent = recipe.needs.map((id) => foodNames[id]).join(' + ')
    entry.append(heading, needs, note)
    card.append(picture({ icon: 'plate', subject }), entry)
    list.append(card)
    return (count: number, lesson: string) => {
      write(heading, recipe.name + (count ? ' · Served × ' + count : ''))
      write(note, count ? recipe.note : lesson || 'Ready to cook at the Market Kitchen')
      card.classList.toggle('tasted', count > 0)
    }
  })
  return (farm: Snapshot['farmstead']) => {
    write(tally, farm.served.filter(Boolean).length + ' of ' + entries.length + ' shared')
    entries.forEach((update, i) => void update(farm.served[i], lessonLine(farm, i)))
  }
}

export function createFarmBook(dialog: HTMLDialogElement, send: (msg: ClientMessage) => void) {
  const choices = dialog.querySelector<HTMLElement>('#farm-choices')!
  const title = dialog.querySelector<HTMLElement>('#farm-book-title')!
  const place = dialog.querySelector<HTMLElement>('#farm-place')!
  const note = dialog.querySelector<HTMLElement>('#farm-book-note')!
  const bank = dialog.querySelector<HTMLElement>('#farm-bank')!
  const tally = dialog.querySelector<HTMLElement>('#farm-tally')!
  const result = dialog.querySelector<HTMLElement>('#farm-result')!
  const close = dialog.querySelector<HTMLButtonElement>('.farm-close')!
  close.onclick = () => dialog.close()
  const today = dialog.querySelector<HTMLElement>('#farm-today')!
  const showDay = dayList(today)
  const items = new Map<string, ReturnType<typeof ticket>>()
  let page: FarmPage

  function update(state: Snapshot, player: Player) {
    if (!dialog.open) return
    if (farmPageAt(state, player) !== page || !interactions(state, player).some((o) => o.action === 'farm-book')) return dialog.close()
    const labels = captions(page, state, player)
    write(place, labels.place)
    write(note, labels.note)
    write(bank, 'Crew bank · ' + state.crewCoins + (state.crewCoins === 1 ? ' coin' : ' coins'))
    write(tally, labels.tally)
    today.hidden = page !== 'slate'
    if (page === 'slate') showDay(farmToday(state, player))
    const current = new Set<string>()
    const focus = document.activeElement
    for (const card of farmCards(page, state, player)) {
      const { action, subject } = card
      const key = action + '/' + subject
      current.add(key)
      if (!items.has(key)) {
        const entry = ticket(card, () => {
          send({ type: 'interact', choice: { action, subject } })
          if (action === 'take-basket' || action === 'start-dish' || action === 'plant' || action.startsWith('sow-')) dialog.close()
        }, (why) => write(result, card.name + ' · ' + why))
        items.set(key, entry)
        choices.append(entry.item)
      }
      items.get(key)!.update(card)
    }
    for (const [key, { item }] of items) {
      if (!current.has(key)) {
        item.remove()
        items.delete(key)
      }
    }
    if (focus instanceof HTMLButtonElement && !focus.isConnected) (choices.querySelector('button') ?? close).focus()
  }
  return {
    dialog,
    receipt(text: string) {
      if (dialog.open) write(result, text)
    },
    open(state: Snapshot, id: number, next: FarmPage) {
      const player = state.players.find((p) => p.id === id)
      if (!player) return
      page = next
      write(result, '')
      items.clear()
      choices.replaceChildren()
      title.textContent = menuTitles[page][0]
      dialog.dataset.page = page
      dialog.showModal()
      update(state, player)
      dialog.scrollTop = 0
    },
    update,
  }
}
