import { bindResidents } from './bind-residents.ts'
import type { StoryDraft } from './model.ts'
import { source } from './source.ts'
import { validateRules } from './validation.ts'

export function storyResidents(draft: StoryDraft = source) {
  const [issue] = validateRules(draft)
  if (issue) throw new Error(issue.path + ' · ' + issue.message)
  return bindResidents(draft)
}
