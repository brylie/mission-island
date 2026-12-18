import { addWestPath } from './west-path.ts'
import { addRemarks } from './talk.ts'
import { source } from './source.ts'
import { addEvents } from './events.ts'
import type { StoryDraft, StoryGraph } from './model.ts'
import { addPaths } from './paths.ts'
import { residentGraph } from './residents.ts'

// Pass only a checked draft. No snapshot, renderer or running host is required.
export function storyGraph(draft?: StoryDraft): StoryGraph {
  const graph = residentGraph(draft, true)
  addPaths(graph, draft?.tours)
  addEvents(graph, (draft ?? source).scenes.goldfinch)
  addWestPath(graph, (draft ?? source).scenes['west-track'])
  addRemarks(graph, (draft ?? source).remarks)
  return graph
}
