import { urgentCallout } from './odd-jobs.ts'
import { goldfinch as g } from './assets/geometry/goldfinch.ts'
import { cartPose, inesLead, inMarket, songStarted, type RoadSong } from './goldfinch.ts'
import type { Exchange } from './letter-exchange.ts'
import { goldfinchLines } from './storylines/scenes.ts'
import type { Snapshot } from './protocol.ts'
import type { FavorGuide } from './residents/definition.ts'
import { distance } from './world.ts'

function memory(story: RoadSong) {
  const who = story.hands.map(({ name }) => name).join(' and ')
  const during = story.duet ? 'pulled together' : story.hands.length > 1 ? 'took turns' : 'pulled her out'
  const first = story.line
    ? story.line.name + ' tossed Nell a line. '
    : story.answered ? 'She heard ' + story.answered.name + ' whistle through the trees. ' : ''
  return first + who + ' ' + during + '.'
}

export function marketExchange(state: Snapshot): Exchange[] {
  const story = state.greenLife?.song
  if (story?.free !== undefined) return [
    { line: '“My sister’s all right! ' + memory(story) + ' Now Nell can play all forty of her perfectly awful tunes.”', question: 'Which one is your favorite?' },
    { line: '“A silly little one called Two Left Boots. I pretend I can’t dance. Otherwise she’ll make me join in.”', question: 'Can we play it?' },
    { line: inMarket(story, state.islandTime) || goldfinchLines.concert === 'on-report'
      ? '“Goldfinch is by the produce boxes at the market. One handle sings low, one sings high. Try them together.”'
      : '“After dawn, look for Goldfinch by the produce boxes at the market. You can play one handle each.”' },
  ]
  if (story?.found) return [
    { line: '“You found my sister Nell! To get back, take Fire Road to the first stream. Look for her yellow scarf.”', question: 'How do we get it out?' },
    { line: '“Goldfinch rolls on firm planks. Pull either rope toward them. If a wheel sticks, lean the other way.”' },
  ]
  return [
    { line: '“' + inesLead + '”', question: 'What should we look for?' },
    { line: '“Her organ’s called Goldfinch. It rides on wheels. She ties her yellow scarf where the first stream runs under the road.”', question: 'How can we find her?' },
    { line: '“Take the red pickup west past Fire Supplies. Turn up the Highwood road. Listen on the left at the first stream. She always answers a whistle.”' },
  ]
}

const pulling = 'Pull either rope to the firm planks. W moves forward, A and D steer around roots. E lets go.'
const scarf = 'Fire Road · First stream. Follow the scraps of music southwest from the yellow scarf.'

export function songGuide(state: Snapshot): FavorGuide | undefined {
  const story = state.greenLife?.song
  if (!songStarted(story)) return
  const title = 'Two Left Boots'
  const organ = 'Nell’s organ, Goldfinch, is stuck in the mud on the way to market.'
  if (story.free !== undefined) {
    const next = story.home === undefined
      ? 'Tell Nell’s sister Ines the organ is free. Try Seabrook Market or her coral house across the square.'
      : inMarket(story, state.islandTime)
        ? 'Play together at the market. Try E at each handle. Red sings low, blue sings high.'
        : 'Visit the market again after dawn. Nell is leaving the organ for you to play.'
    return { title, detail: memory(story), next }
  }
  if (story.found) return {
    title,
    detail: organ + (story.line ? ' Nell doubled the ropes for an easier pull.' : ' Pull together or toss Nell a throw bag to help.'),
    next: scarf,
  }
  return {
    title,
    detail: 'Find Nell, the market musician. Her sister Ines runs the produce stall. The red pickup carries a whistle and throw bag.',
    next: 'From the market go west past Fire Supplies, then right for Highwood. Listen on the left at the first stream.',
  }
}

export function followMusic(state: Snapshot, id: number) {
  if (state.mission === 'fire' || state.events.fire || state.jobs.active || urgentCallout(state)) return
  const guide = songGuide(state), local = state.players.find((p) => p.id === id)
  if (!guide || !local) return
  const song = state.greenLife!.song!
  let instruction = guide.next
  if (song.free === undefined && song.found && distance(local, cartPose(song)) <= g.sight) {
    instruction = pulling
  }
  else if (song.free === undefined && distance(local, g.verge) < g.hairpin && (!song.found || distance(local, cartPose(song)) > g.sight)) {
    instruction = song.found ? scarf : 'Follow the scraps of music southwest from the yellow scarf. Listen, or use G with a whistle.'
  }
  else if (!song.found && song.free === undefined && local.z > g.hairpin && distance(local, g.verge) >= g.hairpin) {
    instruction = local.z > g.verge.z ? 'Back toward Seabrook. Look for a yellow scarf before the watch tower.' : 'Stay on Fire Road past the watch tower. Look left for a yellow scarf.'
  }
  return { label: 'NELL AND GOLDFINCH', title: guide.title, detail: guide.detail, instruction }
}
