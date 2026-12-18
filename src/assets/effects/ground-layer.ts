export const groundLayerShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec4 color;
    attribute vec2 uv;
    #ifdef INSTANCES
      attribute vec4 world0, world1, world2, world3;
      attribute vec4 instanceColor;
    #endif
    uniform mat4 viewProjection;
    uniform float light, clock, rangeM, rain;
    uniform vec2 fieldCentre;
    uniform vec3 observer, door, moonTint;
    uniform float lowSun;
    #ifdef MAP_SHADE
      uniform mat4 lightSpace;
      varying vec3 shadowPoint;
    #endif
    #ifdef INSTANCES
      uniform vec4 nipA, nipB, nipC, nipD;
      float bite(vec2 root, vec4 patchData) {
        vec2 delta = root - patchData.xy;
        return patchData.z * (1.-smoothstep(.17,patchData.w*patchData.w,dot(delta,delta)));
      }
    #endif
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
      #ifdef INSTANCES
        vec3 root = world3.xyz;
        float dist = length(fieldCentre - root.xz);
        float reach = rangeM * color.a * instanceColor.a;
        if (dist >= reach) {
          gl_Position = vec4(2.,2.,2.,1.);
          return;
        }
        vec3 p = root + world0.xyz*position.x + world1.xyz*position.y + world2.xyz*position.z;
        float tall = world1.y * position.y;
        if (nipA.z > 0.) {
          float cut = max(max(bite(root.xz,nipA),bite(root.xz,nipB)),max(bite(root.xz,nipC),bite(root.xz,nipD)));
          p -= world1.xyz * position.y * cut;
          tall *= 1.-cut;
        }
        float petiole = uv.x;
        vec3 base = instanceColor.rgb * color.rgb;
        float side = uv.y;
        float motion = 1.;
      #else
        vec3 p = position;
        float tall = uv.x;
        float petiole = abs(uv.y);
        vec3 base = color.rgb;
        float side = 0.;
        vec3 root = p - vec3(0.,tall,0.);
        float motion = step(0.,uv.y);
        float dist = length(fieldCentre - root.xz);
        float reach = rangeM;
      #endif
      float show = (1.-smoothstep(reach*.62,reach,dist))*smoothstep(.28,.92,length(observer - root));
      vec3 trace = vec3(0.);
      float contact = min(length(root.xz-hoof), min(length(root.xz-guestA),length(root.xz-guestB)));
      if (motion > 0. && (contact < 2.8 || sole0.z + sole3.z > 0.)) {
        trace = part(root.xz,sole0)+part(root.xz,sole1)+part(root.xz,sole2)
              + part(root.xz,sole3)+part(root.xz,sole4)+part(root.xz,sole5);
      }
      float upright = (.30+.70*smoothstep(.03,.37,contact)) * (1.-min(.81,trace.z));
      float phase = clock * 1.69 + root.z * 1.47 - root.x*.45;
      vec2 wind = vec2(.11+.12*sin(phase)+.055*cos(p.z*6.4+clock),.08*sin(.63*phase));
      float gust = .72+.34*sin(root.x*.41+root.z*.2-clock*.76)+rain*.32;
      p.xz += (trace.xy*.86+wind*gust) * tall * petiole * motion;
      #ifdef INSTANCES
        // Shrink the bank slope offset along with the spread and blade height.
        p.y -= tall * (1.-upright);
        p = mix(root,p,show);
      #else
        p.y -= tall * (1.-show*mix(1.,upright,motion));
        p.y -= .133*(1.-show)*(1.-motion);
      #endif
      float scattered = .98 + .056*sin(phase+root.x*3.)*motion;
      vec3 lightColor = mix(vec3(.092,.132,.179)+moonTint*.53,vec3(.937,.945,.828),light);
      lightColor *= mix(vec3(1.),vec3(1.38,.73,.407),lowSun);
      vec2 porch = door.xy-p.xz;
      float warm = (1.-smoothstep(1.24,2.1+.36*max(porch.y,0.),abs(porch.x))) * (1.-smoothstep(0.,6.6,porch.y));
      lightColor += door.z * vec3(1.2,.52,.094) * step(0.,porch.y)*warm;
      vec3 damp = mix(vec3(1.),vec3(.76,.826,.824), rain);
      vec3 shaft = mix(vec3(.556,.628,.543),vec3(1.108,1.135,1.166),sqrt(petiole));
      pigment = base * shaft * lightColor * damp * (.96 + .13*side) * scattered;
      #ifdef INSTANCES
        // As a fan closes, the root and soil take over its highlight.
        // Use each blade's own staggered reach, never a shared distance ring.
        pigment *= .61 + .39*show;
      #endif
      #ifdef MAP_SHADE
        shadowPoint = (lightSpace*vec4(p,1.)).xyz*.5+.5;
      #endif
      gl_Position = viewProjection * vec4(p,1.);
    }
  `,
  fragmentSource: `
    precision highp float;
    varying vec3 pigment;
    #ifdef MAP_SHADE
      uniform highp sampler2DShadow leafShadow;
      uniform float light, rain;
      varying vec3 shadowPoint;
    #endif
    void main(){
      vec3 paint = pigment;
      #ifdef MAP_SHADE
        vec3 edge = min(shadowPoint,1.-shadowPoint);
        float coverage = smoothstep(0.,.04,min(edge.x,min(edge.y,edge.z)));
        float shade = 1.-texture(leafShadow,vec3(shadowPoint.xy,shadowPoint.z-.0004));
        paint *= mix(vec3(1.),vec3(.493,.608,.745),shade * coverage * light * (1.-rain*.75));
      #endif
      gl_FragColor=vec4(paint,1.);
    }
  `,
} as const
