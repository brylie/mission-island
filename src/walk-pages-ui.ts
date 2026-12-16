import { walks } from './assets/geometry/curiosity'
import type { Walk } from './curiosity-sites'
import type { InteractionChoice } from './interaction-options'
import type { WalkJournal } from './walks'
import { starterResident, starterResidents } from './worlds/starter/residents'
import { memories, returnHint, sharedReply, walksOf, wantsWalkReply } from './worlds/starter/walk-stories'

const sketches: Record<Walk, string> = {
  tree: 'M12 9V3h8v6m0 14v6h-8v-6 M25 16a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M11 13l5 3 6-4',
  house: 'M4 5q9 2 24-1 M10 6 7 24m15-19 3 18 M5 24l21-1 1 3-21 1z M14 6V3m-2 3v2',
  landing: 'M6 3h20v14H6z M12 7h8l-5 7 M10 17v4m12-4v3 M3 25q3-3 7 0t7 0 7 0 6 0',
  stones: 'M4 9q13 1 17-2c4-3-3-7-5-3 M2 15h24c6 0 3-8-1-5 M6 21q3-2 13-1c9 0 4 9-1 6',
  garden: 'M20 3C6 3 3 22 17 24q8 1 11-7C17 24 11 8 20 3Z M4 28q11-3 24 0 M23 6v6m-3-3h6',
  survey: 'M15 17Q9 9 2 12q8 2 12 9l-3 5 5-3 4 2-1-6Q24 9 30 9q-8-3-14 7l-4-1',
  arch: 'M16 3 19 12 29 11 21 18 25 28 16 22 7 28 11 18 3 11 13 12Z M16 11v4m-3 3-1 2m7-2 2 2',
  camp: 'M4 18l12-12 12 12 M7 16v10h18V16 M12 26v-8h8v8 M24 8l2-4m-5 2V3m6 9 3-2',
  birds: 'M6 27h20M10 26V15m12 11V15 M5 10c6-11 13-7 11 0-5 5-10 3-13 1l2-1M16 8l6 1-6 1M9 10l-5 5m5-5 5 5m7 1h7m-3 3v-6',
}

function sketch(key: Walk) {
  const ns = 'http://www.w3.org/2000/svg'
  const ink = document.createElementNS(ns, 'svg')
  ink.setAttribute('viewBox', '0 0 32 32')
  ink.setAttribute('aria-hidden', 'true')
  const drawing = document.createElementNS(ns, 'path')
  drawing.setAttribute('d', sketches[key])
  ink.append(drawing)
  return ink
}

const line = (textContent: string) => Object.assign(document.createElement('p'), { textContent })

function walkRow(key: Walk, notes: WalkJournal) {
  const item = document.createElement('li'), body = document.createElement('div')
  const seen = notes.visited.includes(key), told = notes.heard.includes(key)
  const { clue, found, title, owner } = memories[key]
  const person = starterResident(owner)!.identity.name
  const heading = document.createElement('strong')
  heading.textContent = seen ? walks[key].name : title
  const credit = document.createElement('small')
  credit.textContent = seen ? (told ? 'Found · ' + person : 'Found') : 'Look for · ' + person
  body.append(heading, ' ', credit, line(seen ? found : '“' + clue + '”'))
  if (seen) {
    const hint = returnHint(key, notes)
    if (hint) body.append(line(hint))
    if (told) {
      const detail = document.createElement('details')
      detail.append(Object.assign(document.createElement('summary'), { textContent: person + '’s memory' }), line('“' + clue + '”'))
      const reply = sharedReply(key, notes)
      if (reply) detail.append(line('“' + reply + '”'))
      body.append(detail)
    }
  }
  item.className = 'walk-row'
  item.toggleAttribute('data-found', seen)
  item.append(sketch(key), body)
  return item
}

export function walkList(list: HTMLElement, tally: HTMLElement, notes?: WalkJournal) {
  const pending = notes?.heard.filter((key) => !notes.visited.includes(key)) ?? []
  const found = notes?.visited.slice().reverse() ?? []
  const order = [...pending, ...found]
  tally.textContent = order.length ? 'Our shared walks · Ask again when you get back.' : 'Where do the neighbours go on a day off?'
  if (!notes || !order.length) {
    const start = document.createElement('li')
    start.className = 'walk-start'
    start.append(sketch('camp'), line('Talk to someone in Seabrook and ask about a favourite walk. Or take a look around on your own. Use E when you spot something curious.'))
    list.replaceChildren(start)
    return
  }
  const expanded = [...list.querySelectorAll<HTMLDetailsElement>('details[open]')].map((item) => item.dataset.walk)
  const focused = document.activeElement?.closest('details')?.dataset.walk
  const rows = order.map((key) => walkRow(key, notes))
  list.replaceChildren(...rows)
  rows.forEach((row, i) => {
    const details = row.querySelector('details')
    if (!details) return
    details.dataset.walk = order[i]
    details.open = expanded.includes(order[i])
    if (focused === order[i]) details.querySelector('summary')?.focus({ preventScroll: true })
  })
}

// Asking is deliberate. Do not write to the journal when a player only
// came to hand in a favour or listen to the opening line.
export function residentWalks(dialog: HTMLDialogElement, act: (choice: InteractionChoice) => void) {
  const details = dialog.querySelector<HTMLDetailsElement>('#resident-walks')!
  const story = dialog.querySelector<HTMLElement>('#walk-stories')!
  let speaker = -1, shown = '', canAsk = false
  details.addEventListener('toggle', () => {
    if (details.open && canAsk && speaker >= 0 && !details.hidden) act({ action: 'ask-walk', subject: speaker })
  })
  return {
    close() {
      speaker = -1
      details.open = false
      details.hidden = true
      shown = ''
      story.replaceChildren()
    },
    present(index: number, nearby: boolean, notes?: WalkJournal) {
      speaker = index
      const keys = walksOf(starterResidents[index].id, notes)
      details.hidden = !keys.length
      const told = keys.every((key) => notes?.heard.includes(key))
      canAsk = nearby && wantsWalkReply(keys, notes)
      if (!details.open) return
      const lines = told
        ? keys.map((key) => '“' + (sharedReply(key, notes!) ?? memories[key].clue) + '”')
        : []
      const footer = canAsk ? 'Ask again to share what you found.' : 'In your shared journal · J → Walks'
      const text = lines.join(' ') || (nearby ? 'Waiting for a reply…' : 'Catch up with them and ask again when you’re close.')
      if (shown === text + footer) return
      shown = text + footer
      const foot = document.createElement('small')
      foot.textContent = told ? footer : text
      story.replaceChildren(...lines.map(line), foot)
    },
  }
}
