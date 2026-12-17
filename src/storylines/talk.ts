import { remarkScripts } from '../worlds/starter/island-remarks.ts'
import type { StoryGraph, StoryRemark } from './model.ts'

function conditions({ rain, stop, tier, standing }: StoryRemark, script?: string) {
  const lines: string[] = []
  if (script) lines.push(script)
  if (rain !== undefined) lines.push(rain ? 'Rain' : 'Dry weather')
  if (stop) lines.push('At ' + stop.join(' or '))
  if (tier) lines.push('Trust · ' + tier.join(' or '))
  if (standing) lines.push('Standing · ' + standing.join(' or '))
  return lines
}

export function addRemarks(graph: StoryGraph, remarks: StoryRemark[]) {
  const speakers = graph.nodes.filter((node) => node.kind === 'resident')
  for (const line of remarks) {
    const { resident, text, hours } = line
    const id = 'remark:' + line.id
    const person = speakers.find((node) => node.resident === resident)
    const script = remarkScripts[line.id]?.label
    graph.nodes.push({
      id,
      kind: 'remark',
      title: text,
      resident,
      careers: [],
      places: person?.places ?? [],
      starts: person ? 'Talk to ' + person.title + '.' : 'Talk to any resident.',
      timing: hours ? `${hours[0]}:00 to ${hours[1]}:00${hours[0] > hours[1] ? ' overnight' : ''}` : 'Any visiting hour',
      script,
      conditions: conditions(line, script),
      completion: `One fitting line is picked by weight (this line · ${line.weight ?? 1}). No task to complete.`,
      repeat: true,
      scope: 'personal',
      rewards: [],
      editable: true,
      source: `src/worlds/starter/storylines/${resident}-talk.json`,
    })
    for (const to of line.related ?? []) graph.edges.push({ from: id, to, kind: 'related', label: 'Related moment' })
  }
}
