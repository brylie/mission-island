import { seaLens } from '../assets/recipes/workbench-landscape-views.ts'
import { studioCamera } from '../assets/recipes/workbench-stage.ts'
import { dryMarketRainAge } from '../market-runoff.ts'
import { landscapeLink, landscapeWindow, readLandscapeView } from '../playtest-link.ts'
import { figureAddress, nobodyPlaced, readFigureAddress } from './placed-figure.ts'
import type { LandscapeShot } from './landscape-shot.ts'
import type { Values } from './subject.ts'
import type { Point } from '../world.ts'

type Frame = Omit<LandscapeShot, 'version' | 'name'>

// What the address asks of the Landscape Workbench: a whole view, a figure to place, or both.
export function readLandscapeAddress(location: { hash: string, search: string }) {
  if (location.hash.split('?')[0] !== '#landscape') return
  const params = new URLSearchParams(location.search)
  const shared = readLandscapeView(params)
  const figure = readFigureAddress(params)
  if (!shared) return { figure }
  const timeline = landscapeWindow(shared.time, shared.surveyAge)
  const options: Values = {
    survey: shared.surveyAge !== undefined,
    x: shared.focus[0],
    z: shared.focus[1],
    hour: shared.hour,
    islandNight: shared.islandNight ?? 1,
    rain: shared.rain,
    marketRainAge: shared.marketRainAge ?? dryMarketRainAge,
    clockStart: timeline.start,
  }
  return { figure, view: { id: 'landscape', options, camera: shared.camera, time: timeline.time, playing: false, grid: shared.grid, wireframe: shared.wireframe, turntable: false } }
}

export function landscapeSetupLink(base: string, { camera, time, options: values, grid, wireframe }: Frame) {
  return landscapeLink(base, {
    focus: [Number(values.x), Number(values.z)],
    camera: { ...camera, fov: camera.fov ?? studioCamera.fov },
    hour: Number(values.hour),
    islandNight: Number(values.islandNight ?? 1),
    rain: Number(values.rain),
    marketRainAge: Number(values.marketRainAge),
    surveyAge: values.survey ? time : undefined,
    time: Number(values.clockStart ?? 0) + time,
    grid,
    wireframe,
    placed: figureAddress(values),
  })
}

// A named view starts dry and empty, apart from a figure of its own.
export function scenicSettings({ focus, hour }: { focus: Point & { height: number }, hour: number }, clockStart: number, figure?: Values): Values {
  return {
    survey: false,
    x: focus.x,
    z: focus.z,
    focusHeight: focus.height,
    hour,
    rain: 0,
    marketRainAge: dryMarketRainAge,
    clockStart,
    ...seaLens,
    ...nobodyPlaced,
    ...figure,
  }
}

// Says over the view that a link's figure is missing, and marks the page so a capture fails
// instead of saving an empty chair. Call it without a problem once the figure settings change.
export function showFigureProblem(report: (text: string) => void, problem?: string) {
  const page = document.body.dataset
  if (problem) {
    page.figureError = `The figure in this link could not be placed: ${problem}.`
    report(page.figureError)
  }
  else if (page.figureError) {
    delete page.figureError
    report('')
  }
}
