export const contactShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    attribute vec4 color;
    uniform mat4 worldViewProjection;
    varying vec2 offset;
    varying vec4 shape;
    void main() {
      offset = uv;
      shape = color;
      gl_Position = worldViewProjection * vec4(position,1.);
    }
  `,
  fragmentSource: `
    precision highp float;
    varying vec2 offset;
    varying vec4 shape;
    void main() {
      vec2 border = max(vec2(0.),abs(offset)-shape.xy);
      float falloff = 1.-smoothstep(0.,shape.z,length(border));
      gl_FragColor = vec4(.035,.068,.063,shape.w*falloff*falloff);
    }
  `,
} as const
