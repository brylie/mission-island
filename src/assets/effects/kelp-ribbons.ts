export const ribbonShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec4 color;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    uniform float clock, motion;
    uniform vec3 amber, blue;
    vec2 part(vec3 p,vec3 body) {
      vec3 gap=p-body;
      return gap.xz*(1.-smoothstep(.0,.92,length(gap)));
    }
    varying vec3 pigment, place;
    varying vec2 leaf;
    void main() {
      vec3 p = position;
      float w = clock * 1.41 + p.z * .68 + p.x * 1.19;
      float v = w - color.a*2.7;
      float bend = uv.x>1.5 ? 0. : color.a * (.63+.16*color.a);
      if(uv.x<1.5) p.xz += (part(p,amber)+part(p,blue)) * min(1.,color.a*3.)*1.17;
      p.x += (.38 + sin(v) + .25*sin(v*1.72 + p.z + clock*.67)) * motion * bend;
      p.z += cos(v*.72 + p.x*.32) * motion * bend*.61;
      p.y -= motion*.14*bend*abs(cos(v));
      pigment = color.rgb;
      leaf = uv;
      place = p;
      gl_Position = worldViewProjection * vec4(p,1.);
    }
  `,
  fragmentSource: `
    precision highp float;
    uniform vec3 eye, haze, surfSun;
    uniform float fogEnd, clock, light, swell;
    varying vec3 pigment, place;
    varying vec2 leaf;
    /* lace */
    float grain(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float scuff(vec2 p) {
      vec2 i=floor(p),f=fract(p);
      vec2 a=f*f*(3.-2.*f);
      return mix(mix(grain(i),grain(i+vec2(1.,0.)),a.x),
        mix(grain(i+vec2(.0,1.)),grain(i+1.),a.x),a.y);
    }
    void main() {
      float edge = abs(leaf.x);
      float vein = 1.-smoothstep(.0,.11,edge);
      float backlit = smoothstep(.82,1.,edge);
      float fibre = .015*sin(leaf.x*25.+2.7*sin(leaf.y*13.+leaf.x*1.9)+place.z*3.);
      float rib = .033*sin(leaf.y*38.+leaf.x*3.1+place.x*4.);
      float bite = .019*sin(leaf.y*71.+place.x*8.)+.068*pow(.5+.5*sin(leaf.y*49.+place.z*18.),6.);
      if(edge>1.-bite && edge<1.5 && leaf.y>.3)discard;
      vec3 shaft = incoming(surfSun);
      vec2 at = place.xz-(place.y+.115)*shaft.xz/shaft.y;
      vec2 pools = poolLight(at,clock);
      float ray = seaLace(at,clock)*.69+pools.x*pools.y*.51;
      float halfBlade = mix(.91,1.12,smoothstep(-.31,.42,leaf.x));
      vec3 kelp = pigment * (vec3(.30,.39,.48) + vec3(.96,.81,.48)*sqrt(leaf.y)) * halfBlade;
      kelp *= .87 + fibre + rib + .33*vein + .16*backlit;
      kelp += vec3(.15,.16,.069)*(backlit*.53+vein)*leaf.y;
      if(edge>1.5){
        vec2 face = mat2(.87,.49,-.49,.87)*place.xz+place.y*vec2(.4,.83);
        float strata=scuff(face*vec2(7.,10.));
        float grit=grain(floor(face*155.))-.5;
        float salts=scuff(face*24.+strata*1.14);
        float layer=place.y*21.+strata*4.+face.x*4.1;
        kelp=pigment*(.67+.26*strata+.23*salts+.08*grit+.035*sin(layer));
        kelp += vec3(.128,.156,.06)*smoothstep(.65,.94,salts)*strata;
        kelp += vec3(.087,.082,.067)*(1.-smoothstep(.0,.14,abs(sin(layer))))*salts;
      }
      kelp *= light*(1.+ray*swell*.41);
      float fog = smoothstep(.19, fogEnd, distance(eye,place));
      gl_FragColor = vec4(mix(kelp,haze,fog),1.);
    }
  `,
} as const

export const underShade = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    attribute vec4 color;
    uniform mat4 worldViewProjection;
    uniform vec3 eye;
    varying vec2 offset;
    varying vec4 shape;
    void main() {
      offset=uv;
      shape=color;
      shape.w*=1.-smoothstep(3.,9.,length(eye-position));
      gl_Position=worldViewProjection*vec4(position,1.);
    }
  `,
  fragmentSource: `
    precision highp float;
    varying vec2 offset;
    varying vec4 shape;
    void main() {
      vec2 border=max(vec2(0.),abs(offset)-shape.xy);
      float falloff=1.-smoothstep(0.,shape.z,length(border));
      gl_FragColor=vec4(.02,.08,.08,shape.w*falloff*falloff);
    }
  `,
} as const
