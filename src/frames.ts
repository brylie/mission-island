// The wearable file carries only named fittings. Geometry and materials always come from the game.
export const fittings = {
  glasses: { label: 'Frames', choices: { none: 'No glasses', round: 'Portholes', square: 'Bookshop', wing: 'Swallows', mono: 'Monocle' } },
  enamel: { label: 'Finish', choices: { cocoa: 'Walnut', gold: 'Hammered gold', rose: 'Raspberry', jade: 'Bottle green', blue: 'Peacock', black: 'Ink', pearl: 'Sea pearl' } },
  lens: { label: 'Lens', choices: { clear: 'Clear', smoke: 'Smoked sun', amber: 'Sunset', teal: 'Deep sea' } },
  gauge: { label: 'Rim', choices: { wire: 'Fine wire', classic: 'Classic', chunky: 'Chunky resin' } },
  span: { label: 'Width', choices: { slim: 'Narrow', medium: 'Regular', wide: 'Wide' } },
  bridge: { label: 'Fit', choices: { low: 'Down the nose', mid: 'Level', high: 'Lifted' } },
} as const

export type Frames = { [K in keyof typeof fittings]: keyof typeof fittings[K]['choices'] }
export const frameKeys = Object.keys(fittings) as (keyof Frames)[]
export const opticalDefaults: Frames = { glasses: 'round', enamel: 'cocoa', gauge: 'classic', lens: 'clear', span: 'medium', bridge: 'mid' }
const format = 'mission-island/frames'
const version = 1
const fileLimit = 4096
export function frameFile(parts: Record<string, unknown>) {
  const design = Object.fromEntries(frameKeys.map((key) => [key, typeof parts[key] === 'string' && Object.hasOwn(fittings[key].choices, parts[key]) ? parts[key] : opticalDefaults[key]]))
  return { format, version, units: 'named fittings', attachment: 'head', design }
}
export function readFrameFile(raw: unknown): Frames | undefined {
  if (!raw || typeof raw !== 'object') return
  const file = raw as ReturnType<typeof frameFile>
  const d = file.design
  if (file.format !== format || file.version !== version || !d || typeof d !== 'object' || Object.keys(d).length !== frameKeys.length) return
  const safe = frameFile(d).design
  if (d.glasses === 'none' || frameKeys.some((k) => safe[k] !== d[k])) return
  return safe as Frames
}
export async function openFrames(file: File) {
  if (file.size > fileLimit) return
  try {
    return readFrameFile(JSON.parse(await file.text()))
  }
  catch { return }
}
