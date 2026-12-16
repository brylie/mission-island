import { addEvents } from './events.ts'
import type { StoryDraft, StoryGraph } from './model.ts'
import { addPaths } from './paths.ts'
import { residentGraph } from './residents.ts'

// Pass only a checked draft. No snapshot, renderer or running host is required.
export function storyGraph(draft?: StoryDraft): StoryGraph {
  const graph = residentGraph(draft)
  addPaths(graph)
  addEvents(graph)
  return graph
}
