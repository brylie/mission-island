import './style.css'
import './storylines.css'
import { storyFileBytes } from '../workbench-save-contract'
import { configureSave, renderReplay } from './storylines-tools'
import { readStorage, writeStorage } from '../browser-storage'
import { parseStoryDraft, serializeStoryDraft, storyDraft } from '../storylines/authoring'
import { storyGraph } from '../storylines/graph'
import type { StoryDraft, StoryGraph, StoryNode } from '../storylines/model'
import { queryStory } from '../storylines/query'
import type { StoryQuery } from '../storylines/query'
import { downloadJsonFile } from './file-download'
import { createDiagram } from './storylines-diagram'
import { button, byId, element, label } from './storylines-dom'
import { editStory } from './storylines-editor'
import { packStoryDraft, restoreStoryDraft, sameProject } from './storylines-storage'
import { editLine, talkList } from './storylines-talk'
import { projectAction } from './storylines-routes'
import { inspect } from './storylines-inspector'

document.title = 'Storylines · Mission Island Workbench'
const key = 'mission-island-storylines-v1'
const defaultId = 'wren-swell'
const source = storyDraft()
let saved = readStorage('localStorage', key)
const restored = restoreStoryDraft(source, saved)
if (saved && !restored.recovery && !restored.draft && saved === readStorage('localStorage', key) && writeStorage('localStorage', key, null)) saved = null
let draft = restored.draft ?? source
let graph = storyGraph(draft)
let selection = ''
let query: StoryQuery = {}
const search = byId<HTMLInputElement>('search')
const diagram = createDiagram(select)

function notice(message: string) {
  byId('notice').textContent = message
}

function index() {
  const groups = byId('groups')
  const focused = groups.contains(document.activeElement)
  groups.replaceChildren()
  function group(title: string, ids: string[], field: 'resident' | 'career' | 'kind') {
    groups.append(element('h3', title))
    for (const id of new Set(ids)) {
      const match = { [field]: id }
      const nodes = queryStory(graph, match).nodes.filter((node) => field !== 'resident' || (node.kind !== 'resident' && node.kind !== 'remark'))
      const item = button('', () => browse(match))
      item.append(element('span', label(id)), element('span', String(nodes.length)))
      item.setAttribute('aria-current', String(query.kind !== 'remark' && query[field] === id))
      groups.append(item)
    }
  }
  if (query.text) {
    const results = queryStory(graph, query).nodes
    groups.append(element('h3', results.length + ' matching stories'))
    for (const node of results) {
      const item = button(node.title, () => select(node.id))
      item.setAttribute('aria-current', String(node.id === selection))
      groups.append(item)
    }
  }
  else {
    group('Residents', graph.nodes.flatMap((node) => node.resident && node.kind !== 'remark' ? [node.resident] : []), 'resident')
    const talk = button('', () => browse({ kind: 'remark' }))
    talk.append(element('span', 'Small talk'), element('span', String(draft.remarks.length)))
    talk.setAttribute('aria-current', String(query.kind === 'remark'))
    groups.append(talk)
    group('Careers', graph.nodes.flatMap((node) => node.careers), 'career')
    group('By type', graph.nodes.filter((node) => node.kind !== 'remark').map((node) => node.kind), 'kind')
  }
  if (focused) groups.querySelector<HTMLElement>('[aria-current=true]')?.focus({ preventScroll: true })
}

function scopeOf(node: StoryNode): StoryQuery {
  if (node.kind === 'remark') return { kind: 'remark', resident: node.resident }
  if (node.resident) return { resident: node.resident }
  return node.careers.length ? { career: node.careers[0] } : { id: node.id, direction: 'both' }
}

function select(id: string) {
  const node = graph.nodes.find((node) => node.id === id)
  if (!node) return
  const leave = (node.kind === 'remark' && query.kind !== 'remark') || !queryStory(graph, query).nodes.some((item) => item.id === id)
  browse(leave ? scopeOf(node) : query, id, leave)
}

function visibleTitle() {
  const title = query.resident ?? query.career ?? query.kind
  return title ? label(title) : query.text ?? graph.nodes.find((item) => item.id === query.id)?.title ?? 'All stories'
}

function browsePath(next: StoryQuery, depthControl = false) {
  browse(next, next.id)
  const target = depthControl ? 'button:last-child' : '[aria-pressed=true]'
  byId('path-controls').querySelector<HTMLButtonElement>(target)?.focus()
}

function focusControls() {
  const toolbar = byId('path-controls')
  toolbar.replaceChildren()
  toolbar.hidden = !query.id
  if (!query.id) return
  const root = query.id
  for (const direction of ['before', 'both', 'after'] as const) {
    const action = button(label(direction), () => browsePath({ ...query, direction }))
    action.setAttribute('aria-pressed', String(query.direction === direction))
    toolbar.append(action)
  }
  toolbar.append(button(query.depth ? 'All steps' : 'One step', () => {
    const expanded: StoryQuery = { id: root, direction: query.direction }
    if (!query.depth) expanded.depth = 1
    browsePath(expanded, true)
  }))
}

function hideProfiles(view: StoryGraph, node?: StoryNode) {
  if ((!query.resident && !query.id) || node?.kind === 'resident') return
  const profiles = new Set(view.nodes.filter((item) => item.kind === 'resident').map((item) => item.id))
  view.nodes = view.nodes.filter((item) => !profiles.has(item.id))
  view.edges = view.edges.filter((edge) => !profiles.has(edge.from) && !profiles.has(edge.to))
}

function renderView(view: StoryGraph, reset: boolean) {
  const category = query.resident ? 'Resident' : query.career ? 'Career' : query.kind ? 'Story type' : query.id ? 'Focused path' : 'Search'
  byId('category').textContent = category + ' · ' + view.nodes.length + ' entries'
  byId('heading').textContent = visibleTitle()
  index()
  const dirty = !sameProject(draft, source)
  byId('draft-status').textContent = dirty ? 'Local draft' : 'Game source'
  byId<HTMLButtonElement>('discard').disabled = !dirty
  const save = byId('story-save')
  byId('save-rejoin').hidden = !dirty
  if (dirty) save.setAttribute('aria-describedby', 'save-rejoin')
  else save.removeAttribute('aria-describedby')
  focusControls()
  const talking = query.kind === 'remark'
  byId('talk-lines').hidden = !talking
  byId('plot').hidden = talking
  if (talking) {
    byId('category').textContent = 'Ambient dialogue · ' + view.nodes.length + ' lines'
    byId('heading').textContent = 'Small talk'
    talkList(graph, view.nodes, query.resident, selection, (resident) => browse(resident ? { kind: 'remark', resident } : { kind: 'remark' }), select, () => editLine(draft, graph, query.resident ?? 'island', commit))
  }
  else diagram(view, selection, reset)
}

function browse(next: StoryQuery, id?: string, reset = true) {
  query = next
  const view = queryStory(graph, query)
  if (query.resident && query.kind !== 'remark') view.nodes = view.nodes.filter((item) => item.kind !== 'remark')
  const node = view.nodes.find((node) => node.id === id) ?? view.nodes.find((node) => node.kind !== 'resident') ?? view.nodes[0]
  hideProfiles(view, node)
  selection = node?.id ?? ''
  search.value = query.text ?? ''
  renderView(view, reset)
  if (!node) {
    byId('details').replaceChildren()
    return
  }
  const offer = node.editable ? draft.offers.find((row) => row.id === selection) : undefined
  inspect(graph, node, offer, {
    projectAction: projectAction(draft, graph, node, commit),
    remark: node.kind === 'remark' ? draft.remarks.find((line) => 'remark:' + line.id === node.id) : undefined,
    select,
    talk: () => browse({ kind: 'remark', resident: node.resident }),
    editLine: () => editLine(draft, graph, node.resident!, commit, node),
    focus: () => browsePath({ id: selection, direction: 'both', depth: 1 }),
    career: (career) => browse({ career }, selection),
    edit: (current) => editStory(draft, graph, node.resident!, current, commit),
  })
  if (offer) renderReplay(byId('story-replay'), offer, graph)
  const params = new URLSearchParams({ node: selection })
  for (const [k, value] of Object.entries(query)) params.set(k, String(value))
  history.replaceState(null, '', '#' + params.toString())
}

function commit(edited: StoryDraft, id = selection) {
  const clean = sameProject(edited, source)
  const next = clean ? null : packStoryDraft(source, edited)
  const unchanged = readStorage('localStorage', key) === saved
  const ok = unchanged && !restored.recovery && writeStorage('localStorage', key, next)
  if (ok) saved = next
  draft = edited
  graph = storyGraph(draft)
  if (!ok) {
    const reason = !unchanged ? 'Another tab changed the draft.' : restored.recovery ? 'Older draft retained.' : 'Browser storage unavailable.'
    notice(reason + ' Current edits are in memory only. Export before closing.')
  }
  else notice(clean ? 'Showing project source.' : 'Draft stored in this browser. Project files are unchanged.')
  const node = graph.nodes.find((item) => item.id === id)
  if (node) select(node.id)
  else openLink()
}

function openLink() {
  const params = new URLSearchParams(location.hash.slice(1))
  const id = params.get('node') ?? defaultId
  const node = graph.nodes.find((item) => item.id === id) ?? graph.nodes.find((item) => item.id === defaultId) ?? graph.nodes[0]
  const scope: StoryQuery = {}
  for (const key of ['resident', 'career', 'kind', 'text', 'id'] as const) {
    const value = params.get(key)
    if (value) scope[key] = value
  }
  if (scope.id) {
    const direction = params.get('direction')
    scope.direction = direction === 'after' || direction === 'before' ? direction : 'both'
    if (params.get('depth') === '1') scope.depth = 1
  }
  const valid = Object.keys(scope).length && queryStory(graph, scope).nodes.includes(node)
  browse(valid ? scope : scopeOf(node), node.id)
}

search.oninput = () => {
  const text = search.value.trim()
  const caret = search.selectionStart
  const value = search.value
  const node = graph.nodes.find((item) => item.id === selection) ?? graph.nodes[0]
  browse(text ? { text } : scopeOf(node), selection)
  search.value = value
  search.setSelectionRange(caret, caret)
}
const file = byId<HTMLInputElement>('file')
byId('discard').onclick = () => {
  if (confirm('Discard all local story edits and reload the game source?')) commit(source)
}
byId('export').onclick = () => downloadJsonFile('storylines-draft.json', serializeStoryDraft(draft))
byId('import').onclick = () => file.click()
file.onchange = async () => {
  const chosen = file.files?.[0]
  file.value = ''
  if (!chosen) return
  if (chosen.size > storyFileBytes) return notice('Choose a storylines JSON file up to 1 MiB.')
  try {
    const checked = parseStoryDraft(await chosen.text())
    if (!checked.draft) return notice(checked.diagnostics.map((item) => item.path + ' · ' + item.message).join(' '))
    if (draft === source || confirm('Replace the local draft with the imported file?')) commit(checked.draft)
  }
  catch {
    notice('Unable to read this file. Your draft is unchanged.')
  }
}
window.addEventListener('hashchange', openLink)
openLink()
if (restored.draft) notice('Restored a local draft. Discard to return to the current project.')
if (restored.recovery) {
  notice('Project changed or draft is invalid. Showing project source. Download the earlier draft before making changes.')
  const download = button('Recover JSON', () => downloadJsonFile('storylines-recovery.json', restored.recovery!))
  const clear = button('Delete older draft', () => {
    if (!confirm('Delete the older draft from this browser?')) return
    if (readStorage('localStorage', key) !== saved || !writeStorage('localStorage', key, null)) {
      notice('Could not clear storage. Check other tabs before reloading.')
      return
    }
    restored.recovery = undefined
    saved = null
    download.remove()
    clear.remove()
    commit(draft)
  })
  byId('draft-status').after(download, clear)
}
configureSave(byId<HTMLButtonElement>('story-save'), () => draft, notice)
