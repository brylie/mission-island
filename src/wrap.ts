// A headless, data-only recipe. Never accept images, free text or arbitrary shader inputs.
export const threads = {
  lagoon: '#208181',
  pine: '#234337',
  twilight: '#344478',
  poppy: '#ca3b37',
  honey: '#ffb733',
  flour: '#fff2ce',
  lilac: '#bb8cda',
  mulberry: '#842454',
  sky: '#8dd8ee',
  ink: '#231e2b',
} as const
export const yarns = Object.keys(threads) as (keyof typeof threads)[]
export const cuts = ['kerchief', 'mantle', 'pennant'] as const
export const cloths = ['wool', 'linen', 'satin'] as const
export const motifs = ['plain', 'stripe', 'tartan', 'stars', 'waves'] as const
export const lengths = ['cropped', 'regular', 'long'] as const
export const across = 9
export const stitches = across * across
export const badgeThreads = ['ground', 'border', 'mark', 'light'] as const
type Yarn = keyof typeof threads
export type Wrap = {
  cut: typeof cuts[number]
  fabric: typeof cloths[number]
  pattern: typeof motifs[number]
  length: typeof lengths[number]
  ground: Yarn
  border: Yarn
  mark: Yarn
  light: Yarn
  badge: string
}
export const firstWrap: Wrap = {
  cut: 'mantle',
  fabric: 'linen',
  pattern: 'waves',
  length: 'regular',
  ground: 'twilight',
  border: 'sky',
  mark: 'honey',
  light: 'flour',
  badge: '000020000' + '000322000' + '000030000' + '000232000' + '002233200' + '022233320' + '000030000' + '033333330' + '002222200',
}
const fields = { cut: cuts, fabric: cloths, pattern: motifs, length: lengths, ground: yarns, border: yarns, mark: yarns, light: yarns }
export const wrapKeys = Object.keys(fields) as (keyof typeof fields)[]
const sizeLimit = 4096
const format = 'mission-island/wrap'
const version = 1

export function wrapFile(design: Wrap) {
  return { format, version, units: 'metres', attachment: 'shoulders', source: 'Mission Island · Workbench', design: { ...design } }
}

function readWrap(value: unknown): Wrap | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return
  const w = value as Wrap
  if (Object.keys(w).length !== wrapKeys.length + 1 || typeof w.badge !== 'string' || w.badge.length !== stitches || /[^0-3]/u.test(w.badge)) return
  const clean = { ...firstWrap, badge: w.badge }
  for (const key of wrapKeys) {
    const choices: readonly string[] = fields[key]
    if (!Object.hasOwn(w, key) || !choices.includes(w[key])) return
    Object.assign(clean, { [key]: w[key] })
  }
  return clean
}

export function readWrapFile(value: unknown) {
  if (!value || typeof value !== 'object') return
  const file = value as ReturnType<typeof wrapFile>
  if (file.format === format && file.version === version && file.attachment === 'shoulders' && file.units === 'metres') return readWrap(file.design)
}

export async function openWrap(file: File) {
  if (file.size > sizeLimit) return
  try {
    return readWrapFile(JSON.parse(await file.text()))
  }
  catch { return }
}

// On the wire only. File designs retain the human-readable names. Append palette entries, never reorder.
export function threadCode(w: Wrap) {
  return wrapKeys.map((key) => (fields[key] as readonly string[]).indexOf(w[key])).join('') + w.badge
}
export function unpackWrap(code: unknown) {
  if (typeof code !== 'string' || code.length !== stitches + wrapKeys.length || /[^0-9]/u.test(code)) return
  const options = Object.fromEntries(wrapKeys.map((key, i) => [key, fields[key][Number(code[i])]]))
  return readWrap({ ...options, badge: code.slice(wrapKeys.length) })
}
