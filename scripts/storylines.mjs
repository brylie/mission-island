import console from 'node:console'
import process from 'node:process'
import { readFileSync } from 'node:fs'
import { text } from 'node:stream/consumers'
import { parseArgs } from 'node:util'
import { queryStory } from '../src/storylines/query.ts'

const help = `Read Mission Island storylines as JSON. Nothing is written.
  npm run -s storylines
  npm run -s storylines -- --resident wren --outline
  npm run -s storylines -- --source --resident wren --kind remark
  npm run -s storylines -- --id ines-goldfinch --related
  npm run -s storylines -- --scene west-track --outline
  npm run -s storylines -- --source --scene goldfinch
  npm run -s storylines -- --source --kind order
  npm run -s storylines -- --source --career rescue
  npm run -s storylines -- --career delivery --kind qualification
  npm run -s storylines -- --id ferry:charter --direction before --depth 1
  npm run -s storylines -- --source --resident wren > edits.json
  npm run -s storylines -- --draft edits.json --check
  npm run -s storylines -- --draft edits.json --place Seabrook | jq '.nodes[].title'

Combine exact --id, --resident, --career, --kind and partial --text, --place
filters. With --direction before|after|both, follow incoming or outgoing
progression links from matches. --depth N limits hops in each direction.
Both walks are independent. Neither follows priority or related links.
No filters returns the whole graph.

--related      Include one hop of related moments in either direction.
               These links describe context, never prerequisites.

--outline      Keep only node IDs, kinds, titles and short links.
--source       Emit the full editable interchange JSON. Add --resident wren
               for the Git file src/worlds/starter/storylines/wren.json.
               Add --kind remark for wren-talk.json or use island for shared lines.
               --kind order emits board.json. --career rescue or farming
               emits that tour's file. Keep its final stop in place.
               --scene goldfinch or west-track selects a scene. Add --source for its Git file.
--draft FILE   Preview full JSON or one Git file over installed data.
               Use - to read stdin.
               Combine --draft and --source to normalize a validated draft.
--check        Report diagnostics for the draft or current storylines.
--help         Show this guide. Invalid input exits nonzero.`

const string = { type: 'string' }
const flag = { type: 'boolean' }
const options = {
  id: string,
  resident: string,
  career: string,
  kind: string,
  text: string,
  place: string,
  direction: string,
  depth: string,
  draft: string,
  check: flag,
  source: flag,
  scene: string,
  outline: flag,
  related: flag,
  help: flag,
}

function parseQuery(values) {
  const { direction, depth } = values
  if (direction && !['before', 'after', 'both'].includes(direction)) throw new Error('Expected --direction before, after or both.')
  if (depth === undefined) return values
  if (!direction || !/^\d+$/.test(depth) || !Number.isSafeInteger(Number(depth))) throw new Error('Use --depth with a nonnegative integer and --direction.')
  return { ...values, depth: Number(depth) }
}

async function readDraft(api, file) {
  const current = api.storyDraft()
  if (!file) return { draft: current, diagnostics: api.validateStoryDraft(current) }
  const input = file === '-' ? await text(process.stdin) : readFileSync(file, 'utf8')
  const parsed = JSON.parse(input)
  let name
  if (parsed?.resident !== undefined) name = residentFile(api, parsed.resident, Object.hasOwn(parsed, 'remarks'))
  else if (parsed?.career !== undefined) name = tourFile(parsed.career)
  else if (parsed?.scene === 'goldfinch' || parsed?.scene === 'west-track') name = parsed.scene + '.json'
  else if (parsed?.board && !parsed.offers) name = 'board.json'
  else return api.parseStoryDraft(input)
  const files = api.splitStoryFiles(current)
  const draft = api.joinStoryFiles({ ...files, [name]: input })
  return { draft, diagnostics: api.validateStoryDraft(draft) }
}

function residentFile(api, owner, talk) {
  const suffix = talk ? '-talk.json' : '.json'
  if (typeof owner !== 'string' || !api.storyFilenames.includes(owner + suffix)) throw new Error('Unknown story resident.')
  return owner + suffix
}

function tourFile(career) {
  if (career !== 'rescue' && career !== 'farming') throw new Error('Choose the rescue or farming tour.')
  return career + '-tour.json'
}

function sourceJSON(api, draft, query) {
  const keys = Object.keys(query)
  if (!keys.length) return api.serializeStoryDraft(draft)
  const files = api.splitStoryFiles(draft)
  if (keys.length === 1 && query.scene) return files[query.scene + '.json']
  if (keys.length === 1 && query.career) return files[tourFile(query.career)]
  if (keys.length === 1 && query.kind === 'order') return files['board.json']
  if (query.resident && keys.every((key) => key === 'resident' || (key === 'kind' && query.kind === 'remark'))) {
    return files[residentFile(api, query.resident, query.kind === 'remark')]
  }
  throw new Error('Filter --source with --resident [--kind remark], --kind order, --scene goldfinch|west-track or --career rescue|farming.')
}

function outlineGraph(graph) {
  return {
    nodes: graph.nodes.map(({ id, kind, title }) => ({ id, kind, title })),
    edges: graph.edges.map(({ from, to, kind, mode, count, signature }) => ({ from, to, kind, mode, count, signature })),
  }
}

async function run() {
  const { values } = parseArgs({ options })
  const { help: showHelp, draft: file, source, check, outline, ...filters } = values
  if (showHelp) return console.log(help)
  for (const [name, value] of Object.entries(values)) {
    if (typeof value === 'string' && !value.trim()) throw new Error('Empty value for --' + name)
  }
  if (filters.scene && !['goldfinch', 'west-track'].includes(filters.scene)) throw new Error('Use --scene goldfinch or west-track.')
  const query = parseQuery(filters)
  if ([check, source, outline].filter(Boolean).length > 1) throw new Error('Choose one of --check, --source or --outline.')
  if (check && Object.keys(filters).length) throw new Error('Use --check without filters.')
  const api = await import('../src/storylines/authoring.ts')
  const { draft, diagnostics } = await readDraft(api, file)
  if (!draft || diagnostics.some((item) => item.severity === 'error')) {
    process.exitCode = 1
    return console.error(JSON.stringify({ diagnostics }))
  }
  if (source) return process.stdout.write(sourceJSON(api, draft, query))
  const { storyGraph } = await import('../src/storylines/graph.ts')
  const graph = storyGraph(draft)
  if (check) {
    const { remarkAdvisories } = await import('../src/storylines/remark-advice.ts')
    const warnings = draft.remarks.flatMap(remarkAdvisories)
    return console.log(JSON.stringify({ nodes: graph.nodes.length, edges: graph.edges.length, diagnostics: [...diagnostics, ...warnings] }))
  }
  if (diagnostics.length) console.error(JSON.stringify({ diagnostics }))
  const result = queryStory(graph, query)
  console.log(JSON.stringify(outline ? outlineGraph(result) : result))
}

try {
  await run()
}
catch (error) {
  process.exitCode = 1
  console.error(JSON.stringify({ diagnostics: [{ severity: 'error', path: 'input', message: error.message }] }))
}
