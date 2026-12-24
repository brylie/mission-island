import { survey, type Property } from './property-survey'
import type { Point } from '../world'

self.onmessage = ({ data }: MessageEvent<{ site: Property, at: Point }>) => {
  self.postMessage({ survey: survey(data.site, data.at) })
}
