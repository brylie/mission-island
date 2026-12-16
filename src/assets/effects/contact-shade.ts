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
    float crumble(vec2 p) {
      vec3 k = fract(p.xyx * vec3(.1031,.103,.0973));
      k += dot(k,k.yzx+33.33);
      return fract((k.x+k.y)*k.z);
    }
    float soil(vec2 p) {
      vec2 i = floor(p);
      vec2 t = smoothstep(vec2(0.),vec2(1.),fract(p));
      return mix(mix(crumble(i),crumble(i+vec2(1.,0.)),t.x),
                 mix(crumble(i+vec2(0.,1.)),crumble(i+1.),t.x),t.y);
    }
    float oldSlot(vec2 p) {
      p.x = abs(p.x) - .028 + p.y*.16;
      return 1.-smoothstep(.48,1.,length(p/vec2(.026,.06)));
    }
    void main() {
      if (shape.x < 0.) {
        float grain = soil(offset*vec2(4.,6.)) + soil(offset*vec2(9.,19.)) - 1.;
        float grit = grain*.28 + (soil(offset*2.)-.5)*.32;
        gl_FragColor = vec4(vec3(.22,.122,.058)+grain*.055,shape.w*(1.+grain*.42)*(1.-smoothstep(.18,1.,abs(offset.x)+grit)));
        if (abs(shape.y) < 1.) {
          vec2 mud = shape.zy;
          float mark = oldSlot(mud+vec2(.07,.67))*.58 + oldSlot(mud-vec2(.04,.04)) + oldSlot(mud+vec2(.025,-.79))*.76;
          gl_FragColor.rgb *= 1.-mark*.68;
          gl_FragColor.a = mix(gl_FragColor.a,.71,mark);
        }
        return;
      }
      vec2 border = max(vec2(0.),abs(offset)-shape.xy);
      float falloff = 1.-smoothstep(0.,shape.z,length(border));
      gl_FragColor = vec4(.035,.068,.063,shape.w*falloff*falloff);
    }
  `,
} as const
