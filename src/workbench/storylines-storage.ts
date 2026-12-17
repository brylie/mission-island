import { parseStoryDraft, serializeStoryDraft, splitStoryFiles } from '../storylines/authoring.ts'
import type { StoryDraft } from '../storylines/model.ts'

export function sameProject(a: StoryDraft, b: StoryDraft) {
  return JSON.stringify(splitStoryFiles(a)) === JSON.stringify(splitStoryFiles(b))
}

export function packStoryDraft(project: StoryDraft, edited: StoryDraft) {
  return JSON.stringify({ baseline: serializeStoryDraft(project), contents: serializeStoryDraft(edited) })
}

export function restoreStoryDraft(project: StoryDraft, saved: string | null): { draft?: StoryDraft, recovery?: string } {
  if (!saved) return {}
  try {
    const record = JSON.parse(saved) as { baseline?: unknown, contents?: unknown }
    const contents = typeof record.contents === 'string' ? record.contents : saved
    const current = serializeStoryDraft(project)
    const { draft } = parseStoryDraft(contents)
    if (draft && sameProject(project, draft)) return {}
    if (record.baseline === current && draft) return { draft }
    return { recovery: contents }
  }
  catch {
    return { recovery: saved }
  }
}
