import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import { rampDeck } from './worlds/starter/ferry-terminal'
import { ferryTerminal } from './worlds/starter/layout/places'
import { ferryLandingModel, ferryWorkshop } from './assets/geometry/ferry-terminal-model'

import { bellForm } from './assets/geometry/bay-bells'
import { underside, meeting } from './assets/effects/sea-window'
import { seaLights } from './assets/effects/sea-lights'
import { type BayState, buoyPosition, packetPosition, lastBell } from './bay-bells'
import { motionTime, calendarRate } from './weather'
import { copySky, moonUniforms } from './water-sky'
import { reflectedSky } from './assets/effects/water-light'
import { Color3 } from '@babylonjs/core/Maths/math.color'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Vector2, Vector3, Vector4 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { shoreStations } from './worlds/starter/layout/terrain'
import { shoreDepthEncoding } from './assets/effects/shore-depth'
import { rgba8 } from './assets/rgba8'
import { shellglassWash } from './shellglass-tide'
import { tidePool, waterLevel } from './terrain'
import { island } from './world'
import { createShoreDepth } from './shore-depth'
import { shoreDefaults, type ShoreSettings } from './shader-studies'

const half = 0.5
const fullShaderQuality = 2
const surfaceReach = 0.62
const previewFogStart = 500
const previewFogEnd = 600
const basinCoordinateDecimals = 3
const packedDepthHighWeight = rgba8.max << shoreDepthEncoding.highShift
const outerDepth = (shoreStations.waterline.y - shoreStations.seabed.y).toFixed(basinCoordinateDecimals)
const glslDepthBias = String(shoreDepthEncoding.depthBias).replace(/^0[.]/, '.')

const vertexSource = `
precision highp float;
attribute vec3 position;
uniform mat4 world;
uniform mat4 worldViewProjection;
varying vec3 point;
void main() {
  point = (world * vec4(position, 1.0)).xyz;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}
`

const reach = ferryTerminal.width * half - ferryLandingModel.deck.rail.sideInset
const far = rampDeck.far + ferryWorkshop.pier.end
const { lantern } = ferryWorkshop

const fragmentSource = `
precision highp float;
varying vec3 point;
uniform vec2 islandRadii;
uniform vec3 eye;
uniform vec3 fogColor;
uniform float fogStart;
uniform float fogEnd;
uniform float time;
uniform float waveScale;
uniform float choppiness;
uniform vec3 tint;
uniform float daylight;
uniform float rain;
${reflectedSky}
const vec4 pierFeet = vec4(${ferryTerminal.x.toFixed(basinCoordinateDecimals)},${far.toFixed(basinCoordinateDecimals)},${reach.toFixed(basinCoordinateDecimals)},${lantern.centre});
const vec2 pierHours = vec2(${lantern.night},${lantern.fall});
${seaLights}
uniform float clarity;
uniform float foamReach;
uniform float quality;
#ifdef SHORE_DEPTH
uniform sampler2D coastDepth;
uniform sampler2D basinDepth;
uniform vec4 coastBounds;
uniform vec4 basinBounds;
uniform float tideLift;

float washCoverage(vec2 p) {
  vec2 offset = p - vec2(${tidePool.x.toFixed(basinCoordinateDecimals)}, ${tidePool.z.toFixed(basinCoordinateDecimals)});
  vec2 across = vec2(dot(offset, vec2(${shellglassWash.cos}, -${shellglassWash.sin})),
    dot(offset, vec2(${shellglassWash.sin}, ${shellglassWash.cos})));
  float radius = length(across / vec2(${shellglassWash.rx}, ${shellglassWash.rz}));
  return (1. - smoothstep(.81, 1., radius)) * smoothstep(.007, .075, tideLift);
}

float unpackDepth(vec4 data) {
  return dot(data.rg, vec2(${packedDepthHighWeight.toFixed(1)}, ${rgba8.max.toFixed(1)}) / ${shoreDepthEncoding.max.toFixed(1)}) * ${shoreDepthEncoding.depthSpan} - ${glslDepthBias};
}
float depthAt(vec2 p) {
  vec2 coast = (p - coastBounds.xy) / coastBounds.zw;
  if (min(min(coast.x, coast.y), min(1. - coast.x, 1. - coast.y)) < 0.) return ${outerDepth};
  float depth = unpackDepth(texture2D(coastDepth, coast));
  vec2 uv = (p - basinBounds.xy) / basinBounds.zw;
  float edge = min(min(uv.x, uv.y), min(1. - uv.x, 1. - uv.y));
  if (edge > 0.) depth = mix(depth, unpackDepth(texture2D(basinDepth, uv)), smoothstep(0., .15, edge));
  return depth;
}
#endif

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 c = floor(p);
  vec2 q = fract(p);
  q = q * q * (3.0 - 2.0 * q);
  return mix(mix(hash(c), hash(c + vec2(1,0)), q.x),
             mix(hash(c + vec2(0,1)), hash(c + vec2(1,1)), q.x), q.y);
}
${meeting}
void main() {
  vec2 p = point.xz * waveScale;
  // The derivatives include field of view, so a distant wave resolves again
  // through binoculars. Suppress subpixel glitter before it becomes a grid.
  float footprint = max(length(dFdx(p)), length(dFdy(p)));
  float detail = 1. - smoothstep(.18, 1.36, footprint);
  float nearSparkle = 1. - smoothstep(.065, .43, footprint);
  vec2 ocean = mat2(.824, .567, -.567, .824) * p;
  float swellBand = noise(ocean * .035 + vec2(time*.013, time*.021));
  p += vec2(swellBand * 4.7, swellBand * -2.83);
  float swell = noise(p * 0.58 + vec2(time * 0.30, -time * 0.19));
  float chop = quality == 1.0 ? swell : noise(p * 2.45 + vec2(-time * 0.56, time * 0.48));
  float gust = quality == 1.0 ? .5 : noise(p * 0.22 + vec2(time * 0.056, time * 0.08));
  // A pair of distorted wave trains. Taper broad crests and high
  // frequencies separately as the viewing angle approaches the horizon.
  float ruffle = quality == 1.0 ? chop : noise(ocean*.93+vec2(time*.31,time*-.13));
  float phase = dot(p, vec2(1.24, 0.85)) + time * 2.05 + swell * 5.2 + gust*8.6 + ruffle*2.7;
  float crossWave = sin(dot(ocean, vec2(-2.07, 1.54)) - time * 2.7 + chop * 3.8 + swellBand*8.);
  float ripples = sin(phase) * 0.36 + crossWave * 0.22 + (chop - 0.5) * 0.56;
  ripples = mix((swellBand - .5) * .54, ripples, detail);
  vec2 meeting = max(contact(firstWake,swell,chop), contact(secondWake,swell,chop));
  #ifndef SHELLGLASS_WASH
    ${underside}
  #endif
  float flecks = nearSparkle * smoothstep(.12,.64,ruffle) * pow(max(0.0, sin(phase + crossWave * 0.7)), 8.0) * smoothstep(0.47, 0.78, chop);
  vec3 color = mix(vec3(0.080, 0.37, 0.44), vec3(0.20, 0.57, 0.64), 0.52 + ripples * 0.63 * choppiness);
  color += vec3(0.28, 0.35, 0.34) * flecks * (0.38 + gust) * choppiness;

  float shallow = 0.;
  float foam = 0.;
  float opacity = 1.;
#ifdef SHORE_DEPTH
  if (quality > 0.) {
    float depth = depthAt(point.xz);
    #ifdef SHELLGLASS_WASH
    depth += tideLift;
    #endif
    depth = max(0., depth);
    shallow = exp(-depth / max(.04, clarity * .54)) * smoothstep(0., .22, clarity);
    color = mix(color, mix(vec3(.14,.58,.54), vec3(.39,.76,.67), swell), shallow * .88);
    if (foamReach > 0. && depth < foamReach + .1) {
      float reach = foamReach * (.55 + .45 * sin(time * 1.85 + swell * 4.));
      float front = depth - reach;
      float crest = 1. - smoothstep(.015, .066, abs(front));
      float trail = (1. - smoothstep(-.035, .018, front)) * smoothstep(-.16, -.036, front);
      float gaps = smoothstep(.24, .69, chop);
      foam = (.75 * crest + .37 * trail) * gaps * smoothstep(.001, .045, depth)
        * smoothstep(.0, .15, foamReach);
    }
    #ifdef SHELLGLASS_WASH
    opacity = washCoverage(point.xz);
    #else
    if (tideLift > .007) foam *= 1. - washCoverage(point.xz);
    #endif
  } else {
    vec2 coast = point.xz / islandRadii;
    float a = atan(coast.y, coast.x);
    float north = max(0.0, sin(a));
    float r = length(coast) / ((1.0 + 2.85 * north * north) * (1.0 + sin(a * 5.0 + 0.2) * 0.018 + cos(a * 9.0) * 0.013));
    shallow = 1.0 - smoothstep(1.012, 1.145, r);
    color = mix(color, mix(vec3(0.25,0.65,0.61), vec3(0.48,0.82,0.70), swell * 0.58 + chop * 0.42), shallow * 0.86);
    float wave = fract(r * 52.0 + time * 0.43 + swell * 0.16 + gust * 0.09);
    float ridge = smoothstep(0.73, 0.91, wave) * (1.0 - smoothstep(0.96, 1.0, wave));
    float breakers = ridge * (1.0 - smoothstep(1.024, 1.082, r))
      * smoothstep(1.000, 1.007, r) * smoothstep(0.25, 0.72, chop);
    float wash = (1.0 - smoothstep(0.0004, 0.0035, abs(r - 1.003 - sin(time + swell * 4.8) * 0.0016)))
      * smoothstep(0.29, 0.60, chop);
    foam = min(0.78, breakers * 0.87 + wash * 0.62);
  }
#endif
  color *= 1.-.53*meeting.x;
  foam = max(foam,meeting.y);
  foam *= mix(.34, 1., detail);
  color = mix(color, vec3(0.86, 0.96, 0.91), foam);
  color += (tint - vec3(0.1373, 0.4902, 0.5451)) * 0.72;
  color *= mix(vec3(0.22, 0.32, 0.49), vec3(1.0), daylight) * (1.0 - 0.28 * rain);
  vec3 view = normalize(eye-point);
  vec3 slope = vec3((swell-.5)*.11+.034*crossWave*detail,1.,ripples*.089);
  vec3 reflected = reflect(-view,normalize(slope));
  if (view.y > 0.) color += glimmer(reflected,chop,smoothstep(.001,.08,view.y)*(1.-foam));
  color = bayColour(color,chop,swell,ripples);
  float distanceToEye = length(eye - point);
  float fog = smoothstep(fogStart, fogEnd, distanceToEye);
  float grazing = 1. - smoothstep(.018, .28, abs(normalize(eye - point).y));
  fog = max(fog, grazing * .55 * smoothstep(13., 150., distanceToEye));
  // The seabed can be several metres down while fish and swimmers are
  // immediately below the surface. Keep their silhouettes through the
  // first layer of water. Fade the window out at grazing angles, in storms
  // or well before the far edge of the submerged terrain.
  float transmission = shallow * .73;
#ifdef SHORE_DEPTH
  float nearby = 1. - smoothstep(13., 28., distanceToEye);
  float through = smoothstep(.05, .6, dot(view, normalize(slope)));
  float window = nearby * through * smoothstep(.0, 1.35, clarity) * (1.-.35*rain);
  transmission = mix(transmission, max(transmission, .47 + .1*through), window);
  transmission *= 1.-.16*window;
  // Only transmit a view of deep sand where there is floor behind it.
  // Fade by the slant path through water, including grazing angles.
  float deep = 1.-smoothstep(.0,.32,shallow);
  float path = distanceToEye + ${outerDepth} / max(.035,abs(view.y));
  transmission *= 1.-deep*smoothstep(29.,53.,path);
#endif
  gl_FragColor = vec4(mix(color, fogColor, fog), max(max(1. - transmission*(1.-meeting.x*.74), foam + .19), fog) * opacity);
}
`

export interface SurfacePose {
  face: TransformNode
  arms: TransformNode[]
  hands: TransformNode[]
}

const outsideBay = -50
const emptyLens = new Vector3(0, outsideBay, 0)
function showSwimmer(material: ShaderMaterial, pose?: SurfacePose) {
  material.setVector3('friendFace', pose?.face.getAbsolutePosition() ?? emptyLens)
  if (!pose) return
  material.setVector3('leftShoulder', pose.arms[0].getAbsolutePosition())
  material.setVector3('rightShoulder', pose.arms[1].getAbsolutePosition())
  material.setVector3('leftPalm', pose.hands[0].getAbsolutePosition())
  material.setVector3('rightPalm', pose.hands[1].getAbsolutePosition())
}

export function createOceanMaterial(scene: Scene, mode: 'ocean' | 'preview' | 'wash' = 'ocean') {
  const preview = mode === 'preview'
  const defines = preview ? [] : ['#define SHORE_DEPTH']
  if (mode === 'wash') defines.push('#define SHELLGLASS_WASH')
  const material = new ShaderMaterial(mode === 'wash' ? 'Shellglass depth and foam' : 'Island water', scene, { vertexSource, fragmentSource }, {
    attributes: ['position'],
    uniforms: [...moonUniforms, 'firstWake', 'secondWake', 'hull', 'friendFace', 'leftShoulder', 'rightShoulder', 'leftPalm', 'rightPalm', 'world', 'worldViewProjection', 'shipLine', 'signalLight', 'islandRadii', 'eye', 'fogColor', 'fogStart', 'fogEnd', 'time', 'waveScale', 'choppiness', 'tint', 'daylight', 'rain', 'clarity', 'foamReach', 'quality', 'coastBounds', 'basinBounds', 'tideLift'],
    samplers: preview ? [] : ['coastDepth', 'basinDepth'],
    defines,
    needAlphaBlending: !preview,
  })
  material.setVector2('islandRadii', new Vector2(island.width * half, island.length * half))
  if (!preview) material.backFaceCulling = false
  if (mode === 'wash') material.disableDepthWrite = true
  material.setFloat('waveScale', 1)
  material.setFloat('choppiness', 1)
  material.setColor3('tint', Color3.FromHexString('#237d8b'))
  if (!preview) {
    const coast = createShoreDepth(scene, 'coast')
    const basin = createShoreDepth(scene, 'basin')
    material.setTexture('coastDepth', coast.texture).setVector4('coastBounds', coast.bounds)
    material.setTexture('basinDepth', basin.texture).setVector4('basinBounds', basin.bounds)
  }
  const origin = Vector3.Zero()
  const ship = Vector4.Zero(), lamp = Vector3.Zero()
  const mouths = [Vector3.Zero(), Vector3.Zero()]
  const hull = Vector4.Zero()
  function waterlines(state?: BayState) {
    for (const [i, line] of mouths.entries()) {
      const swimmer = state?.players.find((p) => p.id === i && p.connected && p.swimming && !p.seat)
      if (swimmer) line.set(swimmer.x, swimmer.z, Math.max(0, 1 - (swimmer.under ?? 0) / surfaceReach))
      else line.setAll(0)
    }
    const boat = state?.skiff
    if (boat) hull.set(boat.x, boat.z, Math.sin(boat.heading), Math.cos(boat.heading))
    else hull.setAll(0)
    material.setVector3('firstWake', mouths[0]).setVector3('secondWake', mouths[1]).setVector4('hull', hull)
  }
  function welcome(state?: BayState) {
    waterlines(state)
    ship.setAll(0)
    lamp.setAll(0)
    if (state?.ferryRepair.restoredAt !== undefined) {
      const pos = packetPosition(motionTime(state))
      const tune = state.ferryRepair.tune
      ship.set(pos.x, pos.z, Math.cos(pos.yaw), -Math.sin(pos.yaw))
      const previous = lastBell(tune)
      const bell = tune?.signal ?? previous
      if (bell) {
        const site = buoyPosition(bell.bell, state)
        const progress = (state.islandTime - bell.at) / (calendarRate(state.dayMinutes) * bellForm.flash)
        lamp.set(site.x, site.z, tune?.signal ? 1 : Math.max(0, 1 - progress))
      }
    }
    material.setVector4('shipLine', ship)
    material.setVector3('signalLight', lamp)
  }
  return {
    material,
    setAppearance(color: string, size: number, choppiness: number) {
      material.setColor3('tint', Color3.FromHexString(color))
      material.setFloat('waveScale', 1 / size)
      material.setFloat('choppiness', choppiness)
    },
    pose(this: void, time: number, daylight = 1, rain = 0, shore: ShoreSettings = shoreDefaults, localWaterLevel = waterLevel, state?: BayState, partner?: SurfacePose) {
      showSwimmer(material, partner)
      welcome(state)
      copySky(scene, material)
      material.setFloat('tideLift', localWaterLevel - waterLevel)
      material.setFloat('clarity', shore.clarity)
      material.setFloat('foamReach', shore.foamReach)
      material.setFloat('quality', shore.quality === 'off' ? 0 : shore.quality === 'low' ? 1 : fullShaderQuality)
      material.setFloat('daylight', daylight)
      material.setFloat('rain', rain)
      material.setFloat('time', time)
      material.setVector3('eye', scene.activeCamera?.globalPosition ?? origin)
      material.setColor3('fogColor', scene.fogColor)
      material.setFloat('fogStart', preview ? previewFogStart : scene.fogStart)
      material.setFloat('fogEnd', preview ? previewFogEnd : scene.fogEnd)
    },
  }
}
