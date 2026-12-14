export const groundLayerShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec4 color;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    uniform float light, clock, rangeM;
    uniform vec3 observer;
    uniform vec2 hoof, guestA, guestB;
    varying vec3 pigment;
    void main() {
      vec3 p = position;
      float tall = uv.x;
      float dist = length(observer - p);
      float show = 1. - smoothstep(rangeM*.49,rangeM,dist);
      float contact = min(length(p.xz-hoof), min(length(p.xz-guestA),length(p.xz-guestB)));
      float upright = .28 + .72*smoothstep(.04,.44,contact);
      float phase = clock * 1.69 + p.z * 1.47 - p.x*.45;
      vec2 wind = vec2(.11+.12*sin(phase)+.055*cos(p.z*6.4+clock),.08*sin(.63*phase));
      p.xz += wind * tall * color.a;
      p.y -= tall * (1.-show*upright);
      pigment = color.rgb * (.35+.79*color.a) * (.28+.72*light) * (.93 + .14*uv.y);
      gl_Position = worldViewProjection * vec4(p,1.);
    }
  `,
  fragmentSource: `
    precision highp float;
    varying vec3 pigment;
    void main(){ gl_FragColor=vec4(pigment,1.); }
  `,
} as const
