import { loft } from '../assets/geometry/boat-loft.ts'
import { goldfinch } from '../assets/geometry/goldfinch.ts'
import { penny } from '../assets/geometry/penny-post.ts'
import { brassPockets } from '../assets/geometry/seabrook-post.ts'
import { nightWatch } from '../assets/recipes/night-watch.ts'
import { ferryStages } from '../ferry-repair.ts'
import { cartPose, emptySong, nellAt } from '../goldfinch.ts'
import { postPay } from '../island-post.ts'
import { secondIslandGoal } from '../jobs.ts'
import { ferryTerminal } from '../world.ts'
import { starterFireSites } from '../worlds/starter/layout/fire-sites.ts'
import { watchSites } from '../worlds/starter/layout/places.ts'
import { rounds } from '../worlds/starter/residents/rounds.ts'
import type { GoldfinchLines, StoryGraph } from './model.ts'
import { place } from './paths.ts'

const once = { scope: 'crew', repeat: false, timing: 'Once per crew' } as const

function mailboat({ nodes, edges }: StoryGraph) {
  const base = { ...once, source: 'src/penny-post.ts', careers: ['post'] }
  nodes.push({
    ...base,
    id: 'penny:hull',
    title: 'Find Penny',
    kind: 'event',
    places: [place('Lantern Water grate', penny.broken)],
    starts: 'Find the broken blue hull at the grate.',
    conditions: ['Approach on foot.'],
    completion: 'Lift the hull.',
    rewards: ['Choose one repair'],
  }, {
    ...base,
    id: 'penny:wood',
    title: 'Carve a keel',
    kind: 'choice',
    places: [place('Cradle', penny.cradle)],
    starts: 'Bring the hull to the cradle.',
    conditions: ['Carry one timber.', 'Penny still needs repair.'],
    completion: 'Fit a wooden keel.',
    rewards: ['Penny can float'],
  }, {
    ...base,
    id: 'penny:sail',
    title: 'Sew a storm sail',
    kind: 'choice',
    places: [place('Loom', penny.loom)],
    starts: 'Visit Kit for a sailcloth loan.',
    conditions: ['Kit has lent cloth.', 'Penny still needs repair.'],
    completion: 'Stitch the sail at the loom.',
    rewards: ['Penny can float'],
  }, {
    ...base,
    id: 'penny:launch',
    title: 'Send Penny down the pool',
    kind: 'activity',
    places: [place('Lantern Water slip', penny.start), place('Dock', penny.finish)],
    starts: 'Launch from either bank.',
    conditions: ['Either repair is enough.', 'Only one voyage at a time.'],
    completion: 'Catch Penny in the water or collect her at the dock.',
    rewards: ['Report the first voyage to Mara'],
    repeat: true,
    timing: 'After repair',
  })
  for (const to of ['penny:wood', 'penny:sail']) {
    edges.push({ from: 'penny:hull', to, kind: 'requires', label: 'Recover the hull' }, { from: to, to: 'penny:launch', kind: 'alternative', group: 'repair', mode: 'any', label: 'Either repair' })
  }
  edges.push({ from: 'penny:launch', to: 'mara-penny', kind: 'requires', label: 'First voyage' })
}

function post({ nodes, edges }: StoryGraph) {
  for (const [id, route] of Object.entries(rounds)) {
    const target = 'post:' + id
    const conditions = ['No other active round or completion today.']
    if (id === 'shipyard') conditions.push('Kit’s print takes priority until stamped.')
    else conditions.push('The post office chooses the next route in rotation.')
    if (id === 'reunion') conditions.push('Ferry service restored.')
    const pockets = route.stops.map((key) => brassPockets[key])
    nodes.push({
      id: target,
      kind: 'service',
      title: route.title,
      careers: ['post'],
      scope: 'crew',
      places: [brassPockets.post, ...pockets].map((pocket) => place(pocket.name, pocket)),
      starts: 'Collect a round at Seabrook clock hall. ' + route.letter,
      conditions,
      completion: `Visit ${pockets.map((pocket) => pocket.name).join(' then ')}. File the reply at the clock hall.`,
      timing: 'One completed round per island day. Open rounds carry over.',
      repeat: id !== 'shipyard',
      coins: postPay,
      rewards: [`${postPay} coins split between ferry and crew`, 'First round earns the post office signature'],
      source: 'src/island-post.ts',
    })
  }
  edges.push({ from: 'kit-penny', to: 'post:shipyard', kind: 'unlocks', label: 'First print' }, { from: 'ferry:open', to: 'post:reunion', kind: 'unlocks', label: 'Added to rotation' })
}

function music({ nodes, edges }: StoryGraph, lines: GoldfinchLines) {
  const script = { editable: true, source: 'src/worlds/starter/storylines/goldfinch.json' }
  const base = { ...once, source: 'server/goldfinch.ts', resident: 'ines', careers: ['rescue'] }
  const hollow = place('Goldfinch hollow', nellAt)
  const verge = place('Fire Road · first stream', goldfinch.verge)
  const market = place('Seabrook Market', goldfinch.market)
  const boards = place('Firm planks', cartPose({ ...emptySong(), along: goldfinch.stage }))
  nodes.push({
    ...base,
    ...script,
    id: 'goldfinch:lead',
    title: 'Ines misses the music',
    kind: 'event',
    places: nodes.find((row) => row.id === 'resident:ines')!.places,
    starts: 'Ines · ' + lines.lead,
    conditions: ['Talk to Ines during visiting hours.'],
    completion: 'Listen for directions to the yellow scarf at the first stream on Fire Road.',
    rewards: ['A whistle nearby can draw a musical reply.'],
  }, {
    ...base,
    id: 'goldfinch:find',
    title: 'A musician in the woods',
    kind: 'task',
    places: [verge, hollow],
    starts: 'Follow Ines’s directions to the yellow scarf.',
    conditions: ['A vehicle and rescue gear are optional.'],
    completion: 'Find Nell beside the organ cart.',
    rewards: [],
  }, {
    ...base,
    ...script,
    id: 'goldfinch:pull',
    title: 'Goldfinch in the mud',
    kind: 'task',
    places: [hollow, place('Organ cart', cartPose(emptySong())), boards],
    starts: 'Nell · ' + lines.request,
    conditions: ['Speak to Nell, take a rope or land a throw bag by the wheel.', 'Pull alone or together. Steer around the roots.'],
    completion: 'Get the wheels onto the firm planks so Nell can roll the organ to market.',
    rewards: ['Nell · ' + lines.thanks],
  }, {
    ...base,
    id: 'goldfinch:duet',
    title: 'Two Left Boots',
    kind: 'activity',
    places: [market],
    starts: 'Find Goldfinch beside the produce boxes.',
    conditions: ['Tell Ines the cart is free.'],
    timing: 'From the dawn following the report to Ines',
    repeat: true,
    completion: 'Play a crank alone or turn red and blue together for a duet.',
    rewards: ['Low and high parts of Nell’s tune'],
    source: 'src/goldfinch.ts',
  })
  edges.push({ from: 'goldfinch:lead', to: 'goldfinch:find', kind: 'requires', label: 'Ines asks for help' }, { from: 'goldfinch:lead', to: 'goldfinch:pickup', kind: 'unlocks', label: 'Optional pickup stop' }, { from: 'goldfinch:find', to: 'goldfinch:pull', kind: 'requires', label: 'Find Nell' })
  edges.push({ from: 'goldfinch:pull', to: 'ines-goldfinch', kind: 'requires', label: 'Cart free' }, { from: 'ines-goldfinch', to: 'goldfinch:duet', kind: 'unlocks', label: 'Next dawn' })
}

function independent({ nodes, edges }: StoryGraph) {
  const places = [place('Boat loft', loft)]
  nodes.push({
    ...once,
    id: 'loft:crossing',
    title: 'Lantern crossing',
    kind: 'activity',
    careers: [],
    places,
    starts: 'Take a line in the boat loft.',
    conditions: ['Align both ends with each pair of lights.'],
    completion: 'Hold steady at the final lights.',
    rewards: ['The first crossing starts Button’s visit.'],
    repeat: true,
    timing: 'Reset the rig for another crossing.',
    source: 'server/boat-loft.ts',
  }, {
    ...once,
    id: 'loft:button',
    title: 'Bring Button down',
    kind: 'event',
    careers: [],
    places,
    starts: 'Look for Button on the raised cabin.',
    conditions: ['A completed crossing and Button aboard.'],
    timing: 'From the dawn following the first crossing',
    completion: 'Lower the cabin through the lights.',
    rewards: ['Button’s paw print'],
    source: 'src/boat-loft.ts',
  }, {
    id: 'event:night-watch',
    title: 'Night watch',
    kind: 'event',
    careers: [],
    scope: 'crew',
    places: watchSites.map((tower) => place(tower.name, tower)),
    starts: 'Use a tower finder to call the next pair of shooting stars.',
    conditions: ['No active wildfire.', 'The sky must stay clear through the second star.'],
    completion: 'Follow the bearing until the second star passes or conditions change.',
    timing: `Clear nights from ${nightWatch.minHour}:00 until ${nightWatch.maxHour}:00`,
    repeat: true,
    rewards: [],
    source: 'src/night-watch.ts',
  }, {
    id: 'event:wildfire',
    title: 'Wildfire watch',
    kind: 'event',
    careers: ['rescue'],
    scope: 'crew',
    places: starterFireSites.map((site) => place(site.name, site)),
    starts: 'A scheduled fire ignites after the starter shift.',
    conditions: ['The crew is awake.', 'Daylight and dry weather permit ignition.', 'The host rolls the site and severity.'],
    completion: 'Put out every burning hotspot.',
    timing: 'Random island-day delay. Dry spells can advance the next fire.',
    repeat: true,
    rewards: ['Crew coins depend on severity and spread'],
    source: 'server/wildfire.ts',
  })
  edges.push({ from: 'loft:crossing', to: 'loft:button', kind: 'unlocks', label: 'Next dawn' }, { from: 'starter:fire', to: 'event:wildfire', kind: 'unlocks', label: 'Begin scheduling' })
}

function ferry({ nodes, edges }: StoryGraph) {
  const places = [place('Ferry terminal', ferryTerminal)]
  const base = { ...once, places, careers: ['construction'] }
  const charter = 'ferry:charter'
  nodes.push({
    ...base,
    id: charter,
    title: 'Ferry charter',
    kind: 'milestone',
    starts: 'The crew can earn signatures before finishing the starter shift.',
    conditions: ['Finish the starter shift.', 'Each completed board order counts, including repeats.', 'Each resident signs once for kept work. Later trust changes leave signatures intact.'],
    completion: `Combine ${secondIslandGoal} completed orders or distinct signatures.`,
    rewards: ['Ferry repairs open'],
    source: 'src/ferry-charter.ts',
  })
  edges.push({ from: 'starter:fire', to: charter, kind: 'requires', label: 'Starter shift complete', group: 'starter', mode: 'all' })
  const contribution = { to: charter, kind: 'contributes', group: 'charter', mode: 'count', count: secondIslandGoal } as const
  const signs: Record<string, string> = { 'loft:button': 'Button', 'aviation:checkout': 'Windstone' }
  for (const { id, kind, resident } of nodes) {
    if (kind === 'order') edges.push({ ...contribution, from: id, label: 'Each completion counts' })
    const signature = kind === 'favor' ? resident : id.startsWith('post:') ? 'Post office' : signs[id]
    if (signature) edges.push({ ...contribution, from: id, signature, label: 'One signature · ' + signature })
  }
  let from = charter
  for (const stage of ferryStages) {
    const id = 'ferry:' + stage.id
    nodes.push({
      ...base,
      id,
      title: stage.title,
      kind: 'task',
      starts: 'Contribute at the terminal yard.',
      conditions: ['Order a timber haul or fit local parts at the pallet.', stage.id === 'deck' ? 'Fit timber only.' : 'Fit timber or stone.'],
      completion: `Supply ${stage.coins} crew coins and ${stage.crates} parts in any order.`,
      rewards: [stage.id === 'open' ? 'Ferry service restored' : 'Next repair stage'],
      source: 'src/ferry-repair.ts',
    })
    edges.push({ from, to: id, kind: 'requires', label: from === charter ? 'Charter ready' : 'Previous stage complete' })
    from = id
  }
}

export function addEvents(graph: StoryGraph, lines: GoldfinchLines) {
  mailboat(graph)
  post(graph)
  music(graph, lines)
  independent(graph)
  ferry(graph)
}
