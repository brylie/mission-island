import { bareFish } from '../windfish'

const full = 100
export function previewWindfish(settings: Record<string, unknown>, time: number, elapsed: number) {
  const view = bareFish()
  view.ends[0].paid = Number(settings.blueLoop ?? 0) / full
  view.ends[1].paid = Number(settings.goldFloat ?? 0) / full
  if (view.ends.every((p) => p.paid === 1)) view.up = time - (settings.windRise ? elapsed : full)
  return view
}
