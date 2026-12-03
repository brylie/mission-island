import { Color3 } from '@babylonjs/core/Maths/math.color'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { streamWater as look } from './assets/recipes/stream-water.ts'

// Fresh water in Highwood's streams: clear and peaty when low, silty in flood, thinning to wet
// ground at its edges and fading out where it runs into the sea. Each vertex carries `shade`:
// its side of the stream (-1 to 1), metres downstream, silt (0 to 1) and how much water is left (0 to 1).

export const streamShade = { name: 'shade', size: look.shadeSize } as const

const s = look.shader
const f = (value: number) => (Number.isInteger(value) ? value.toFixed(1) : String(value))
const pair = (values: readonly number[]) => values.map(f).join(', ')

const vertexSource = `
precision highp float;
attribute vec3 position;
attribute vec4 shade;
uniform mat4 world;
uniform mat4 worldViewProjection;
varying vec3 point;
varying vec4 water;
void main() {
  point = (world * vec4(position, 1.0)).xyz;
  water = shade;
  gl_Position = worldViewProjection * vec4(position, 1.0);
}
`

const fragmentSource = `
precision highp float;
varying vec3 point;
varying vec4 water;
uniform vec3 eye;
uniform vec3 fogColor;
uniform float fogStart;
uniform float fogEnd;
uniform float time;
uniform float daylight;
uniform float rain;
uniform vec3 clearColor;
uniform vec3 floodColor;
uniform vec3 wetColor;
uniform vec3 sheenColor;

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
void main() {
  float silt = water.z;
  float ragged = (noise(point.xz * ${f(s.raggedScale)}) - 0.5) * ${f(s.raggedAmount)};
  float side = abs(water.x) + ragged;
  // The middle is water; from there out it thins to wet ground and is gone at the edge.
  float body = 1.0 - smoothstep(${pair(s.bodyEdge)}, side);
  float wet = 1.0 - smoothstep(${pair(s.wetEdge)}, side);
  float run = water.y - time * mix(${f(s.runSpeed.clear)}, ${f(s.runSpeed.flood)}, silt);
  float ripple = noise(vec2(run * ${f(s.rippleAlong)}, water.x * ${f(s.rippleAcross)})) * ${f(s.rippleShare)} + noise(point.xz * ${f(s.broadScale)} + time * ${f(s.broadSpeed)}) * ${f(s.broadShare)};
  vec3 color = mix(clearColor, floodColor, silt);
  color *= ${f(s.rippleDark)} + ripple * ${f(s.rippleLight)};
  vec3 view = normalize(eye - point);
  float sheen = pow(1.0 - clamp(view.y, 0.0, 1.0), ${f(s.sheenPower)});
  color = mix(color, sheenColor, (${f(s.sheenBase)} + ${f(s.sheenGrazing)} * sheen) * smoothstep(${pair(s.sheenRipple)}, ripple));
  color += sheenColor * ${f(s.glint)} * smoothstep(${pair(s.glintRipple)}, ripple) * (${f(s.glintClear)} + silt * ${f(s.glintSilt)});
  color = mix(wetColor, color, body);
  color *= mix(vec3(${s.night.map(f).join(', ')}), vec3(1.0), daylight) * (1.0 - ${f(s.rainDark)} * rain);
  float alpha = max(body * mix(${f(s.opacity.clear)}, ${f(s.opacity.flood)}, silt), wet * ${f(s.opacity.wet)}) * water.w;
  float fog = smoothstep(fogStart, fogEnd, length(eye - point));
  gl_FragColor = vec4(mix(color, fogColor, fog), alpha);
}
`

export function createStreamMaterial(scene: Scene) {
  const material = new ShaderMaterial('Stream water', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', streamShade.name],
    uniforms: ['world', 'worldViewProjection', 'eye', 'fogColor', 'fogStart', 'fogEnd', 'time', 'daylight', 'rain', 'clearColor', 'floodColor', 'wetColor', 'sheenColor'],
    needAlphaBlending: true,
  })
  material.backFaceCulling = false
  material.disableDepthWrite = true
  material.setColor3('clearColor', Color3.FromHexString(look.clearTint))
  material.setColor3('floodColor', Color3.FromHexString(look.floodTint))
  material.setColor3('wetColor', Color3.FromHexString(look.wetTint))
  material.setColor3('sheenColor', Color3.FromHexString(look.sheenTint))
  const origin = Vector3.Zero()
  return {
    material,
    pose(this: void, time: number, daylight: number, rain: number) {
      material.setFloat('time', time)
      material.setFloat('daylight', daylight)
      material.setFloat('rain', rain)
      material.setVector3('eye', scene.activeCamera?.globalPosition ?? origin)
      material.setColor3('fogColor', scene.fogColor)
      material.setFloat('fogStart', scene.fogStart)
      material.setFloat('fogEnd', scene.fogEnd)
    },
  }
}
