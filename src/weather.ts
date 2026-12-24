import type { Weather } from './protocol'

const minutesPerHour = 60
const clockDigits = 2
export function clockTime(hour: number) {
  const hours = Math.floor(hour)
  const minutes = Math.floor((hour - hours) * minutesPerHour)
  return `${String(hours).padStart(clockDigits, '0')}:${String(minutes).padStart(clockDigits, '0')}`
}

export const daySeconds = 480
export const dawnHour = 6
export const hoursPerHalfDay = 12

// Saves, event histories, hydrology and daylight share one calendar. Changing
// the host pace only changes how many calendar seconds pass per real second.
const secondsPerMinute = 60
export const quickDay = daySeconds / secondsPerMinute
export const summerDay = 60
export const eveningHour = 17.45
const duskHour = 18
export const hoursPerDay = 24
const nightLightFade = 3.6
const showerCycleDays = 3
const dryDayIndex = 2
const showerStartPhase = 0.43
const showerDailyOffset = 0.07
const showerDurationPhase = 0.15
const showerRamp = 55

type Timed = { islandTime: number, dayMinutes?: number }

export function validPace(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= quickDay && value <= summerDay
}

export function calendarRate(minutes = quickDay) {
  return quickDay / minutes
}

// For synchronised gull poses, waves and short-lived cues. A rest advances
// this phase too, but never fast-forwards the physical simulation.
export function motionTime(state: Timed) {
  return state.islandTime / calendarRate(state.dayMinutes)
}

export function motionWeather(minutes?: number) {
  const scale = calendarRate(minutes)
  return scale === 1 ? weatherAt : (time: number) => weatherAt(time * scale)
}

export function canWaitForEvening(hour: number) {
  return hour >= dawnHour && hour < eveningHour
}

export function thisEvening(seconds: number) {
  return nextDawn(seconds) - daySeconds + (eveningHour - dawnHour) * daySeconds / hoursPerDay
}

export function isNight(hour: number) {
  return hour < dawnHour || hour >= duskHour
}

export function nextDawn(seconds: number) {
  return (Math.floor(seconds / daySeconds) + 1) * daySeconds
}

// How many dawns have passed between two island times.
export function dawnsBetween(from: number, to: number) {
  return Math.floor(to / daySeconds) - Math.floor(from / daySeconds)
}

export function weatherAt(seconds: number): Weather {
  const day = seconds / daySeconds + dawnHour / hoursPerDay
  const index = Math.floor(day)
  const phase = day - index
  const cycleDay = index % showerCycleDays
  const shower = cycleDay !== dryDayIndex
  const start = showerStartPhase + cycleDay * showerDailyOffset
  const rain = shower ? Math.max(0, Math.min(1, (phase - start) * showerRamp, (start + showerDurationPhase - phase) * showerRamp)) : 0
  return { hour: phase * hoursPerDay, rain }
}

// How far through the day's shower an island time is, from 0 as it starts to 1 as it ends, or
// undefined on a dry day or outside the shower.
export function showerProgress(seconds: number) {
  const day = seconds / daySeconds + dawnHour / hoursPerDay
  const index = Math.floor(day)
  const cycleDay = index % showerCycleDays
  if (cycleDay === dryDayIndex) return undefined
  const progress = (day - index - (showerStartPhase + cycleDay * showerDailyOffset)) / showerDurationPhase
  return progress >= 0 && progress <= 1 ? progress : undefined
}

export function solarAngle(hour: number) {
  return (hour - dawnHour) * Math.PI / hoursPerHalfDay
}

export function daylight(hour: number) {
  return Math.max(0, Math.sin(solarAngle(hour)))
}

export function nightLighting(hour: number) {
  return 1 - Math.min(1, daylight(hour) * nightLightFade)
}

const dryRainThreshold = 0.35
const drySampleSeconds = 5
const dryLookbackHours = 48

// Whether the calendar day at this moment has a shower at any hour.
export function showerDue(seconds: number) {
  return Math.floor(seconds / daySeconds + dawnHour / hoursPerDay) % showerCycleDays !== dryDayIndex
}

// Hours since the last rain heavier than a light drizzle, looking back at most two days.
export function dryHoursAt(seconds: number) {
  const secondsPerHour = daySeconds / hoursPerDay
  for (let back = 0; back <= dryLookbackHours * secondsPerHour; back += drySampleSeconds) {
    if (weatherAt(Math.max(0, seconds - back)).rain > dryRainThreshold) return back / secondsPerHour
    if (seconds - back <= 0) return back / secondsPerHour
  }
  return dryLookbackHours
}

// A dry morning at the start of a new game has no invented earlier shower.
// The calendar repeats after three days, including one dry day.
export function hoursFromShower(seconds: number) {
  const day = seconds / daySeconds + dawnHour / hoursPerDay
  for (let index = Math.floor(day); index >= 0 && day - index < showerCycleDays; index--) {
    const phase = index % showerCycleDays
    const elapsed = day - index - showerStartPhase - phase * showerDailyOffset
    if (phase !== dryDayIndex && elapsed >= 0) return elapsed * hoursPerDay
  }
  return Infinity
}
