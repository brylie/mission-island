import './shader-sources'
import { guardGround } from './ground-guard'
import { islandLightingPreset } from './assets/recipes/island-lighting'
import { almanac } from './assets/recipes/lantern-moon'
import { lanternMoon } from './lantern-moon'
import { throughWater } from './water-columns'
import { copySky, moonUniforms, shareSky } from './water-sky'
import { forestSun } from './assets/trees/crown-light'
import { Atmosphere } from '@babylonjs/addons/atmosphere'
import { Camera } from '@babylonjs/core/Cameras/camera'
import '@babylonjs/core/Culling/ray' // Registers the camera ray methods used by Atmosphere.
import { Constants } from '@babylonjs/core/Engines/constants'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import { fallingRain, type RainRoof } from './falling-rain'
import type { Scene } from '@babylonjs/core/scene'
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight'
import type { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight'
import type { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator'
import type { Weather } from './protocol'
import { firstLight, goldenHourLight, goldenHourPreset } from './golden-hour'
import { createSunShafts } from './island-sun-shafts'
import { dawnHour, solarAngle, weatherAt } from './weather'
import { skyFragment, skyVertex } from './assets/effects/island-atmosphere'
import { waterAt } from './lantern-water'
import { fallingStar } from './night-watch'
import { nightWatch } from './assets/recipes/night-watch'
import { islandAtmosphere } from './assets/recipes/island-atmosphere'

export function sceneWeather(fixed?: Weather, live?: Weather) {
  return fixed ? { weather: fixed } : { weather: live ?? { hour: dawnHour, rain: 0 }, weatherAt: live && weatherAt }
}

// Align only the two light-space coordinates that address shadow texels.
// Motion along the sun ray is free, even on a steep hill.
const right = Vector3.Zero(), upwards = Vector3.Zero()
function steadyShadow(light: DirectionalLight, extent: number) {
  Vector3.CrossToRef(Vector3.UpReadOnly, light.direction, right)
  right.normalize()
  Vector3.CrossToRef(light.direction, right, upwards)
  upwards.normalize()
  const step = extent / islandLightingPreset.shadow.mapSize
  for (const axis of [right, upwards]) {
    const d = Vector3.Dot(light.position, axis)
    axis.scaleAndAddToRef(Math.round(d / step) * step - d, light.position)
  }
}

function placeShadow(camera: Vector3, close: boolean, sunlight: DirectionalLight, sun: Vector3, rainRoof?: RainRoof) {
  const solar = islandAtmosphere.sun
  // A town-sized receiver needs a few centimetres per shadow texel, even
  // when the caster list also contains terrain a kilometre away. Re-centre
  // along the light vector so this still works at dusk and on a high ridge.
  const local = close && !rainRoof
  const extent = local ? solar.nearShadowWidth : 0
  if (sunlight.shadowFrustumSize !== extent) sunlight.shadowFrustumSize = extent
  if (local) {
    sunlight.direction.scaleToRef(-solar.shadowDistance, sunlight.position).addInPlace(camera)
    steadyShadow(sunlight, extent)
  }
  else sunlight.position.set(camera.x + sun.x * solar.shadowDistance, solar.shadowHeight, camera.z + sun.z * solar.shadowDistance)
}
const morningSky = Color3.FromArray(goldenHourPreset.dawn.tint)
const morningGround = Color3.FromArray(goldenHourPreset.dawn.floor)

function dawnFill(sky: HemisphericLight, sun: Vector3, rain: number) {
  const weight = firstLight(sun, rain)
  if (!weight) return
  sky.intensity += weight * goldenHourPreset.dawn.intensity
  Color3.LerpToRef(sky.diffuse, morningSky, weight, sky.diffuse)
  Color3.LerpToRef(sky.groundColor, morningGround, weight, sky.groundColor)
}

const groundTint = Color3.FromHexString(islandLightingPreset.skyFill.groundColor)

function applyNight(sky: HemisphericLight, key: DirectionalLight, weather: Weather, light: number, golden: ReturnType<typeof goldenHourLight>, moon: ReturnType<typeof lanternMoon>) {
  const { skyFill } = islandAtmosphere
  sky.intensity = (skyFill.minimum + light * skyFill.daylightGain - weather.rain * skyFill.rainLoss) * golden.fillScale + moon.light * almanac.fill
  sky.diffuse.set(...golden.fill)
  const dark = 1 - light
  key.direction.set(-moon.x, -moon.y, -moon.z)
  key.diffuse.set(moon.tint[0], moon.tint[1], moon.tint[2])
  key.intensity = almanac.direct * moon.light
  sky.intensity *= 1 - dark * almanac.darkness
  sky.groundColor.copyFrom(groundTint).scaleInPlace(1 - dark * (1 - almanac.darkness))
  const [r, g, b] = almanac.ambient
  sky.diffuse.r *= 1 - (1 - r) * dark
  sky.diffuse.g *= 1 - (1 - g) * dark
  sky.diffuse.b *= 1 - (1 - b) * dark
}

function skyFrame(scene: Scene, material: ShaderMaterial, nightIndex: number | undefined, weather: Weather, sun: Vector3, horizon: Color3) {
  const moon = lanternMoon(nightIndex ?? 0, weather.hour, weather.rain)
  shareSky(scene, moon, sun)
  copySky(scene, material)
  horizon.r += moon.tint[0] * moon.light * almanac.haze
  horizon.g += moon.tint[1] * moon.light * almanac.haze
  horizon.b += moon.tint[2] * moon.light * almanac.haze
  return moon
}

function valleyMoon(scene: Scene) {
  const key = new DirectionalLight('Valley moon', Vector3.Down(), scene)
  key.shadowEnabled = false
  key.specular.set(0, 0, 0)
  return key
}

// The sky draws two small light tables once and reads them back from the
// graphics card. Every physically based material waits for both. Babylon does
// not repeat a read that fails, so ask again until they arrive.
const tableRetryMs = 3000

function keepLightTables(scene: Scene, physical: Atmosphere) {
  let waited = 0
  const watch = scene.onAfterRenderObservable.add(() => {
    const { transmittanceLut: direct, diffuseSkyIrradianceLut: sky } = physical
    if (direct?.hasLutData && (!sky || sky.hasLutData)) return scene.onAfterRenderObservable.remove(watch)
    waited += scene.getEngine().getDeltaTime()
    if (waited < tableRetryMs) return
    waited = 0
    direct?.markDirty()
  })
}

export function createAtmosphere(scene: Scene, sky: HemisphericLight, sunlight: DirectionalLight, shadows: ShadowGenerator, diameter: number = islandAtmosphere.dome.diameter, rainRoof?: RainRoof) {
  const meteor = Vector4.Zero()
  const { dome: skyDome, scatteringMinimum, sun: solar, tint, zenith: zenithTint, fog, visualLight } = islandAtmosphere
  const engine = scene.getEngine()
  const key = valleyMoon(scene)
  const physical = Atmosphere.IsSupported(engine)
    ? new Atmosphere('Island atmospheric scattering', scene, [sunlight], {
        skyRenderingGroup: -1,
        aerialPerspectiveRenderingGroup: -1,
        // The sky compositor uses its own LUT. Disabling the aerial
        // compositor alone still draws its 32 unused layers per camera.
        isAerialPerspectiveLutEnabled: false,
        globeAtmosphereRenderingGroup: -1,
        minimumMultiScatteringIntensity: scatteringMinimum,
      })
    : undefined
  const updateSunShafts = physical && !engine.isWebGPU && shadows.usePercentageCloserFiltering
    ? createSunShafts(scene, shadows)
    : undefined
  const waterLight = throughWater(scene, shadows.usePercentageCloserFiltering)
  let physicalReady = false
  let drawPhysicalSky = false
  let incidentSunIntensity = Math.PI
  let groundSunIntensity = sunlight.intensity
  const groundSunColor = sunlight.diffuse.clone()
  guardGround(scene)
  if (physical) {
    keepLightTables(scene, physical)
    // Give the atmosphere incoming sunlight and keep the weather-driven
    // light levels on the island's existing materials.
    physical.onBeforeLightVariablesUpdateObservable.add(() => {
      sunlight.intensity = incidentSunIntensity
    })
    physical.onAfterRenderLutsForCameraObservable.add(() => {
      sunlight.intensity = groundSunIntensity
      sunlight.diffuse.copyFrom(groundSunColor)
    })
    // Composite the sky before the ocean and other transparent meshes.
    scene.onBeforeRenderingGroupObservable.add(({ renderingManager }) => {
      if (drawPhysicalSky && renderingManager === scene.renderingManager) physical.drawSkyCompositor()
    }, 1)
  }
  const dome = CreateSphere('Atmospheric sky', { diameter, segments: skyDome.segments }, scene)
  dome.isPickable = false
  dome.alwaysSelectAsActiveMesh = true
  dome.alphaIndex = -1
  const material = new ShaderMaterial('Island atmosphere', scene, { vertexSource: skyVertex, fragmentSource: skyFragment }, {
    attributes: ['position'],
    uniforms: [...moonUniforms, 'worldViewProjection', 'sunDir', 'horizon', 'zenith', 'time', 'meteor', 'meteorDrop', 'rain', 'light', 'physicalSky', 'submerged'],
    needAlphaBlending: true,
  })
  material.backFaceCulling = false
  material.disableDepthWrite = true
  material.alphaMode = Constants.ALPHA_PREMULTIPLIED_PORTERDUFF
  dome.material = material
  const rain = fallingRain(scene, rainRoof)
  const sun = Vector3.Zero()
  const daylight = { sun, intensity: 0, rain: 0 }
  const horizon = new Color3()
  const zenith = new Color3()
  const dusk = Color3.FromHexString(tint.dusk)
  const day = Color3.FromHexString(tint.day)
  const night = Color3.FromHexString(tint.night)
  const rainTint = Color3.FromHexString(tint.rain)
  const haze = Color3.FromArray(goldenHourPreset.haze)
  function waterHaze(submerged: boolean, light: number, rain: number) {
    material.setFloat('submerged', Number(submerged))
    if (submerged) {
      const { start, reach, rgb, night, clearGain } = islandAtmosphere.submerged
      scene.fogStart = start
      scene.fogEnd = reach + clearGain * light * (1 - rain)
      horizon.set(...rgb).scaleInPlace(night + (1 - night) * light)
      scene.fogColor.copyFrom(horizon)
      scene.clearColor.set(horizon.r, horizon.g, horizon.b, 1)
    }
  }

  return {
    daylight,
    supportsSunShafts: Boolean(updateSunShafts) || waterLight.supported,
    update(time: number, weather: Weather, camera: Vector3, close: boolean, { shaftIntensity = 1, fogScale = 1, nightIndex, wind, clock }: { wind?: number, clock?: number, nightIndex?: number, shaftIntensity?: number, fogScale?: number } = {}) {
      const theta = solarAngle(weather.hour)
      sun.set(-Math.cos(theta), Math.sin(theta), solar.azimuthOffset).normalize()
      const light = Math.max(0, Math.min(1, (sun.y + solar.lightBias) * solar.lightGain))
      const twilight = Math.max(0, 1 - Math.abs(sun.y) * solar.twilightFalloff)
      Color3.LerpToRef(night, day, light, horizon)
      Color3.LerpToRef(horizon, dusk, twilight * tint.twilightBlend * (1 - weather.rain), horizon)
      const golden = goldenHourLight(sun.y, weather.rain)
      // Fog and the horizon take on the warm haze, so distance reads as low sunlight.
      Color3.LerpToRef(horizon, haze, golden.hazeAmount, horizon)
      Color3.LerpToRef(horizon, rainTint, weather.rain * tint.horizonRainBlend, horizon)
      const [red, green, blue] = zenithTint.minimum
      const [redGain, greenGain, blueGain] = zenithTint.lightGain
      zenith.set(red + light * redGain, green + light * greenGain, blue + light * blueGain)
      Color3.LerpToRef(zenith, rainTint, weather.rain * tint.zenithRainBlend, zenith)
      const moon = skyFrame(scene, material, nightIndex, weather, sun, horizon)
      forestSun(scene, sun, golden.amount, light, moon, time, wind, clock)
      physicalReady ||= physical?.isReady() ?? false
      const level = waterAt(camera)
      const submerged = camera.y < level
      drawPhysicalSky = !submerged && physicalReady && scene.activeCamera?.mode === Camera.PERSPECTIVE_CAMERA
      scene.fogColor.copyFrom(horizon)
      if (drawPhysicalSky) scene.clearColor.set(0, 0, 0, 1)
      else scene.clearColor.set(horizon.r, horizon.g, horizon.b, 1)
      if (close) {
        scene.fogStart = (fog.start - weather.rain * fog.rainStartLoss) * fogScale
        scene.fogEnd = (fog.end - weather.rain * fog.rainEndLoss) * fogScale
      }
      waterHaze(submerged, light, weather.rain)
      dome.position.copyFrom(camera)
      material.setVector3('sunDir', sun)
      material.setColor3('horizon', horizon)
      material.setColor3('zenith', zenith)
      material.setFloat('rain', weather.rain)
      material.setFloat('light', light)
      material.setFloat('time', time)
      const star = fallingStar(wind ?? time)
      if (star) meteor.set(star.x, star.y, star.phase, star.drift)
      else meteor.set(0, 0, 0, 0)
      material.setVector4('meteor', meteor)
      material.setFloat('meteorDrop', nightWatch.drop)
      material.setFloat('physicalSky', Number(drawPhysicalSky))
      // A cooler, dimmer sky fill lets the warm key light carry golden hour.
      applyNight(sky, key, weather, light, golden, moon)
      dawnFill(sky, sun, weather.rain)
      incidentSunIntensity = Math.PI * (1 - weather.rain * solar.incidentRainLoss)
      groundSunColor.set(...golden.sun)
      sunlight.diffuse.copyFrom(groundSunColor)
      groundSunIntensity = Math.max(0, sun.y) ** solar.groundFalloff * (1 - weather.rain * solar.groundRainLoss) * golden.sunScale
      sunlight.intensity = groundSunIntensity
      daylight.intensity = groundSunIntensity
      daylight.rain = weather.rain
      sunlight.direction.copyFrom(sun).scaleInPlace(-1)
      if (!physical) sunlight.direction.y = -Math.max(solar.minimumGroundElevation, sun.y)
      placeShadow(camera, close, sunlight, sun, rainRoof)
      waterLight.update(wind ?? time, camera.y, level, sun, weather.rain, shaftIntensity)
      updateSunShafts?.(drawPhysicalSky ? sun.y : 0, weather, groundSunColor, shaftIntensity)
      rain(!submerged && close ? weather.rain : 0, wind ?? time, clock ?? time, camera, light)
      return visualLight.minimum + light * visualLight.daylightGain + moon.light * almanac.ground
    },
  }
}
