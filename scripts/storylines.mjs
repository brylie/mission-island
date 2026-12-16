import console from 'node:console'
import process from 'node:process'
import { readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { queryStory } from '../src/storylines/query.ts'

const help = `Read Mission Island storylines as JSON. Nothing is written.
  npm run -s storylines
  npm run -s storylines -- --resident wren --outline
  npm run -s storylines -- --career delivery --kind qualification
  npm run -s storylines -- --id ferry:charter --direction before --depth 1
  npm run -s storylines -- --source --resident wren > edits.json
  npm run -s storylines -- --draft edits.json --check
  npm run -s storylines -- --draft edits.json --place Seabrook | jq '.nodes[].title'

Combine exact --id, --resident, --career, --kind and partial --text, --place
filters. With --direction before|after|both, follow incoming or outgoing
progression links from matches. --depth N limits hops in each direction.
Both walks are independent. Related and priority links are shown between
selected nodes but never followed. No filters returns the whole graph.

--outline      Keep only node IDs, kinds, titles and short links.
--source       Emit the full editable interchange JSON. Add --resident wren
               for the Git file src/worlds/starter/storylines/wren.json.
--draft FILE   Preview full JSON or one resident file over installed data.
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
  outline: flag,
  help: flag,
}

function parseQuery(values) {
  const { direction, depth } = values
  if (direction && !['before', 'after', 'both'].includes(direction)) throw new Error('Expected --direction before, after or both.')
  if (depth === undefined) return values
  if (!direction || !/^\d+$/.test(depth) || !Number.isSafeInteger(Number(depth))) throw new Error('Use --depth with a nonnegative integer and --direction.')
  return { ...values, depth: Number(depth) }
}

function readDraft(api, file) {
  const current = api.storyDraft()
  if (!file) return { draft: current, diagnostics: api.validateStoryDraft(current) }
  const input = readFileSync(file === '-' ? 0 : file, 'utf8')
  const owner = JSON.parse(input)?.resident
  if (owner === undefined) return api.parseStoryDraft(input)
  const name = residentFile(api, owner)
  const files = api.splitStoryFiles(current)
  const draft = api.joinStoryFiles({ ...files, [name]: input })
  return { draft, diagnostics: api.validateStoryDraft(draft) }
}

function residentFile(api, owner) {
  if (typeof owner !== 'string' || !api.storyFilenames.includes(owner + '.json')) throw new Error('Unknown story resident.')
  return owner + '.json'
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
  const query = parseQuery(filters)
  if ([check, source, outline].filter(Boolean).length > 1) throw new Error('Choose one of --check, --source or --outline.')
  if (check && Object.keys(filters).length) throw new Error('Use --check without filters.')
  if (source && Object.keys(filters).some((key) => key !== 'resident')) throw new Error('Only --resident can filter --source.')
  const api = await import('../src/storylines/authoring.ts')
  const { draft, diagnostics } = readDraft(api, file)
  if (!draft || diagnostics.some((item) => item.severity === 'error')) {
    process.exitCode = 1
    return console.error(JSON.stringify({ diagnostics }))
  }
  if (source) {
    const json = query.resident ? api.splitStoryFiles(draft)[residentFile(api, query.resident)] : api.serializeStoryDraft(draft)
    return process.stdout.write(json)
  }
  const { storyGraph } = await import('../src/storylines/graph.ts')
  const graph = storyGraph(draft)
  if (check) return console.log(JSON.stringify({ nodes: graph.nodes.length, edges: graph.edges.length, diagnostics }))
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
