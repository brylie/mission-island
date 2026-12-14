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
    uniform vec4 sole0, sole1, sole2, sole3, sole4, sole5;
    varying vec3 pigment;
    vec3 part(vec2 p, vec4 sole) {
      vec2 away = p - sole.xy;
      float r2 = dot(away,away);
      float bent = sole.z * (1.-smoothstep(.007,.176,r2));
      float recoil = 1. - .32 * sin(sole.w * 13.);
      return vec3(away * inversesqrt(.015+r2)*recoil,1.) * bent;
    }
    void main() {
      vec3 p = position;
      float tall = uv.x;
      float dist = length(observer - p);
      float show = 1. - smoothstep(rangeM*.49,rangeM,dist);
      float contact = min(length(p.xz-hoof), min(length(p.xz-guestA),length(p.xz-guestB)));
      vec3 trace = part(p.xz,sole0)+part(p.xz,sole1)+part(p.xz,sole2)
                 + part(p.xz,sole3)+part(p.xz,sole4)+part(p.xz,sole5);
      float upright = (.34 + .66*smoothstep(.06,.41,contact)) * (1.-min(.81,trace.z));
      p.xz += trace.xy * tall * color.a * .84;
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
