import { goldfinch as g } from './assets/geometry/goldfinch.ts'
import { cartPose, inMarket, type RoadSong } from './goldfinch.ts'
import type { Exchange } from './letter-exchange.ts'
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
    { line: '“Nell told me everything. ' + memory(story) + ' I got my sister back. And all forty of her perfectly awful tunes.”', question: 'Which one is your favorite?' },
    { line: '“A silly little one called Two Left Boots. I pretend I can’t dance. Otherwise she’ll make me join in.”', question: 'Can we play it?' },
    { line: inMarket(story, state.islandTime)
      ? '“See Goldfinch by the produce boxes? One handle sings low, one sings high. Try them together.”'
      : '“Come back after dawn. She’ll leave Goldfinch beside the produce boxes. You can play one handle each.”' },
  ]
  if (story?.found) return [
    { line: '“You found Nell! To get back, take Fire Road to the first stream. Look for her yellow scarf.”', question: 'How do we get it out?' },
    { line: '“Take a rope each and head for the boards. Just one will work. If a wheel sticks, lean the other way.”' },
  ]
  return [
    { line: '“Hear how quiet it is? My sister Nell should be here by now, playing for the market. I can’t even hear her wrong notes.”', question: 'Where did she go?' },
    { line: '“Up the Fire Road with Goldfinch. That’s her little organ on wheels. She ties her yellow scarf where the first stream runs under the road.”', question: 'How can we find her?' },
    { line: '“Take the red pickup west past Fire Supplies. Turn up the Highwood road. Listen on the left at the first stream. She always answers a whistle.”' },
  ]
}

const pulling = 'Take a rope and walk toward the planks. Steer around the roots. E lets go.'
const scarf = 'Fire Road · First stream. Follow the scraps of music southwest from the yellow scarf.'

export function songGuide(state: Snapshot): FavorGuide | undefined {
  const story = state.greenLife?.song
  if (!story || (story.told === undefined && !story.answered && !story.found)) return
  const title = 'Two Left Boots'
  if (story.free !== undefined) {
    const next = story.home === undefined
      ? 'Tell Ines at Seabrook Market. Look for the yellow shop south of the clock hall.'
      : inMarket(story, state.islandTime)
        ? 'Play together at the market. Try E at each handle. Red sings low, blue sings high.'
        : 'Visit the market again after dawn. Nell is leaving the organ for you to play.'
    return { title, detail: memory(story), next }
  }
  if (story.found) return {
    title,
    detail: story.line ? 'Nell doubled the ropes. The cart will be lighter now.' : 'One rope works. Pull on both together for more speed, or toss Nell a throw bag.',
    next: scarf,
  }
  return {
    title,
    detail: 'Find Ines’s sister on Fire Road. The red pickup at Fire Supplies has a whistle and a throw bag on the back.',
    next: 'From the market go west past Fire Supplies, then right for Highwood. Listen on the left at the first stream.',
  }
}

export function followMusic(state: Snapshot, id: number) {
  if (state.mission === 'fire' || state.events.fire || state.jobs.active) return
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
  return { label: 'FROM THE MARKET', title: guide.title, detail: guide.detail, instruction }
}
