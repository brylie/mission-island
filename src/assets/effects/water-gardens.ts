// Vertex colour carries a blade's sunlit pigment. The fourth channel is distance
// up the blade, shared by the two edges, so a moving tip never stretches sideways.
export const waterGardenShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec4 color;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    uniform float clock, motion, light;
    varying vec3 pigment;
    void main() {
      vec3 p = position;
      float wave = clock * 1.95 + p.z * 1.4 + p.x * 0.5;
      float spring = color.a * color.a;
      p.x += (0.25 + sin(wave) + 0.36 * sin(wave * 2.4)) * motion * spring;
      p.z += cos(wave * 0.7) * motion * spring * 0.38;
      pigment = color.rgb * mix(0.29,1.14,color.a) * light * (0.85 + 0.26 * uv.x);
      gl_Position = worldViewProjection * vec4(p,1.0);
    }
  `,
  fragmentSource: `
    precision highp float;
    varying vec3 pigment;
    void main() { gl_FragColor = vec4(pigment, 1.); }
  `,
} as const
