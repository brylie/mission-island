import { Color3 } from '@babylonjs/core/Maths/math.color'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { streamWater as look } from './assets/recipes/stream-water.ts'

// Fresh water in Highwood's streams: clear and peaty when low, silty in flood, thinning to wet
// ground at its edges and fading out where it runs into the sea. Each vertex carries `shade`:
// its side of the stream (-1 to 1), metres downstream, silt (0 to 1) and how much water is left (0 to 1).

export const streamShade = { name: 'shade', size: look.shadeSize } as const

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
  float ragged = (noise(point.xz * 2.6) - 0.5) * 0.3;
  float side = abs(water.x) + ragged;
  // The middle is water; from there out it thins to wet ground and is gone at the edge.
  float body = 1.0 - smoothstep(0.55, 0.8, side);
  float wet = 1.0 - smoothstep(0.72, 1.0, side);
  float run = water.y - time * mix(0.5, 1.6, silt);
  float ripple = noise(vec2(run * 2.2, water.x * 2.4)) * 0.6 + noise(point.xz * 5.0 + time * 0.4) * 0.4;
  vec3 color = mix(clearColor, floodColor, silt);
  color *= 0.86 + ripple * 0.3;
  vec3 view = normalize(eye - point);
  float sheen = pow(1.0 - clamp(view.y, 0.0, 1.0), 3.0);
  color = mix(color, sheenColor, (0.12 + 0.5 * sheen) * smoothstep(0.35, 0.8, ripple));
  color += sheenColor * 0.35 * smoothstep(0.74, 0.86, ripple) * (0.35 + silt * 0.65);
  color = mix(wetColor, color, body);
  color *= mix(vec3(0.22, 0.32, 0.49), vec3(1.0), daylight) * (1.0 - 0.28 * rain);
  float alpha = max(body * mix(0.82, 0.96, silt), wet * 0.6) * water.w;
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
