import { daySeconds } from '../weather'

export function previewCamp({ crossing, hull, mast }: Record<string, unknown>) {
  if (!crossing) return
  const loose = crossing === 'loose'
  const time = crossing === 'dawn' ? daySeconds : 1
  const show = { image: [Number(hull), Number(mast)], artist: [0, 1], joined: loose ? undefined : 0 }
  return { show, time }
}
