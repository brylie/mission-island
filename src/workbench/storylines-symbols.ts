import type { StoryNode } from '../storylines/model'

const paths = {
  speech: 'M6 17H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-6 4z M7 9h10M7 13h6',
  fork: 'M12 21v-6a5 5 0 0 0-5-5H5V3M2 6l3-3 3 3M12 15a5 5 0 0 1 5-5h2V3M16 6l3-3 3 3',
  medal: 'M19 9a7 7 0 1 1-14 0 7 7 0 1 1 14 0M8 15l-2 7 6-3 6 3-2-7M9 9l2 2 4-4',
  flag: 'M5 22V3c5-4 9 4 16 0v11c-7 4-11-4-16 0',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v7l4 2',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  repeat: 'M20 9a8 8 0 0 0-15-1L3 11M3 5v6h6M4 15a8 8 0 0 0 15 1l2-3M21 19v-6h-6',
}

export function symbol(kind: keyof typeof paths) {
  const ns = 'http://www.w3.org/2000/svg'
  const icon = document.createElementNS(ns, 'svg')
  icon.setAttribute('viewBox', '0 0 24 24')
  icon.setAttribute('aria-hidden', 'true')
  icon.setAttribute('class', 'story-symbol')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', paths[kind])
  icon.append(path)
  return icon
}

export function storySymbol(kind: StoryNode['kind']) {
  if (kind === 'resident' || kind === 'favor') return symbol('speech')
  if (kind === 'outcome' || kind === 'choice') return symbol('fork')
  if (kind === 'qualification' || kind === 'milestone' || kind === 'career') return symbol('medal')
  return symbol('flag')
}
