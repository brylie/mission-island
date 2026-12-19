import { starterFinishId } from './starter.ts'
import { headwaters } from '../assets/geometry/headwaters.ts'
import { westBends, westPine, westKit, westShelter } from '../west-walk.ts'
import { windowHours } from './episode.ts'
import type { StoryEdge, StoryGraph, StoryNode, StoryPlace } from './model.ts'
import { place } from './paths.ts'
import { daylightWalk, practiceAllowed, preparations, westLineLabels, type WestTrackScene, type WestTrackStep } from './west-track.ts'

type Step = Exclude<WestTrackStep, 'busy'>
const pine = place('Split pine', westPine)
const shelter = place('Rock shelter', westShelter)
const id = (step: Step) => 'west-track:' + step

export function addWestPath({ nodes, edges }: StoryGraph, scene: WestTrackScene) {
  const wait = scene.dawns + (scene.dawns === 1 ? ' dawn' : ' dawns') + ' after marking · ' + windowHours(scene)
  const quiet = 'Finish the starter shift. No active fire.'
  const either = practiceAllowed(scene, 'done')
  function add(step: Step, kind: StoryNode['kind'], places: StoryPlace[], completion: string, conditions: string[] = [], timing = 'Once per crew') {
    nodes.push({
      id: id(step),
      title: westLineLabels[step],
      resident: 'kit',
      scope: 'crew',
      kind,
      places,
      starts: scene[step],
      conditions,
      completion,
      timing,
      repeat: step === 'practice' || step === 'signal',
      rewards: step === 'thanks' || step === 'practice' ? ['Jo’s print on the first walk to shelter.'] : [],
      careers: step === 'call' ? ['rescue'] : [],
      editable: true,
      source: 'src/worlds/starter/storylines/west-track.json',
    })
  }
  add('road', 'task', [place('Alder Creek branch', headwaters.branch), place('Road grate', headwaters.grate)], 'Move the branch and clear the grate.')
  add('lead', 'event', [place('West track trailhead', westKit)], 'Pick up Kit’s sailcloth near the split pine.', ['No previous favor or trust needed.'])
  const turns = westBends.map((bend) => bend.spots.map((point, i) => place(bend.name + ' · ' + (i + 1), point)))
  for (const [index, step] of (['first', 'second'] as const).entries()) {
    add(step, 'task', turns[index], 'Tie a strip at either spot.')
  }
  add('wait', 'milestone', [shelter], 'Come back for a free evening.', [scene.busy], wait)
  add('call', 'choice', [pine], 'Walk with Jo or send the patrol.', [quiet], wait)
  add('meet', 'task', [pine], 'Meet Jo on foot.', [], 'No countdown')
  add('guide', 'task', [pine, shelter], 'Walk ahead and wait for Jo at the shelter.', [], 'No countdown')
  add('signal', 'activity', turns.flat(), 'Press E by the next tied strip and stay there until Jo arrives.', ['A partner stays beside Jo. Before scouting, they can press E at the lantern to wait with Jo.'], 'Optional at each turn, including practice')
  add('thanks', 'outcome', [shelter], 'Walk complete. Press E at the shelter to see Jo’s print or keep exploring. The print keeps the first group at the doorway and both strip choices.')
  add('patrol', 'outcome', [shelter], 'Jo arrives with the patrol. Walk together in daylight for a print.')
  add('practice', 'activity', [pine, shelter], 'Reach shelter together for a print, even after patrol. Ending practice early keeps the original outcome.', [either ? 'After either outcome.' : 'After patrol only.', quiet], windowHours(daylightWalk))

  function link(from: Step, to: Step, label: string, kind: StoryEdge['kind'] = 'requires') {
    edges.push({ from: id(from), to: id(to), label, kind })
  }
  for (const [index, { step }] of preparations.entries()) link(step, preparations[index + 1]?.step ?? 'wait', westLineLabels[step])
  edges.push({ from: starterFinishId, to: id('call'), kind: 'requires', label: 'Starter shift complete' })
  link('wait', 'call', wait, 'unlocks')
  link('call', 'meet', 'Go yourself', 'outcome')
  for (const from of (['call', 'meet', 'guide'] as const)) {
    const label = from === 'call' ? 'Let patrol go' : 'Hand over to patrol'
    edges.push({ from: id(from), to: id('patrol'), kind: 'alternative', mode: 'any', group: 'west-patrol', label })
  }
  link('meet', 'guide', 'Jo joins you')
  link('guide', 'signal', 'Optional signal with a partner', 'related')
  link('guide', 'thanks', 'Reach the shelter', 'outcome')
  for (const from of (['patrol', 'thanks'] as const)) {
    if (from === 'thanks' && !either) continue
    edges.push({ from: id(from), to: id('practice'), kind: 'alternative', mode: 'any', group: 'west-walk', label: 'Optional daylight walk' })
  }
  link('practice', 'meet', 'Same route in daylight', 'related')
  edges.push(
    { from: 'resident:kit', to: id('lead'), kind: 'related', label: 'Kit left the bundle' },
    { from: 'kit-sail', to: id('lead'), kind: 'related', label: 'More sailcloth from Kit' },
  )
}
