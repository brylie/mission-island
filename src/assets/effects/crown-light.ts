// Fixed in metres so two overlapping boughs share the same broken sunlight.
// A second, skewed lattice cuts small openings in the outer leaves. Its
// contrast falls back to the crown colour before a leaf becomes subpixel.
// A warm translucent edge on the sunward sprays. The residual is
// bounded in screen space and falls away into fog beyond the near stand.
export const crownLight = {
  CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
    float night = 1.-lunar.w;
    float rim = pow(1.-abs(dot(normalW,normalize(vEyePosition.xyz-vPositionW))),2.);
    float back = max(0.,dot(rimLight.xyz,normalize(vPositionW-vEyePosition.xyz)));
    finalColor.rgb *= mix(vec3(1.),vec3(.32,.43,.58),night);
    finalColor.rgb += lunar.rgb * rimLight.w * (.026 + .105*rim*back) * max(0.,normalW.y+.22);
    if (lowSun.w > .001) {
      float incident = max(0.,dot(normalW,lowSun.xyz));
      float rangeAtten = 1.-smoothstep(42.,130.,distance(vEyePosition.xyz,vPositionW));
      float fleck = .68 + .32*sin(vPositionW.y*1.7+vPositionW.x*.8+sin(vPositionW.z));
      finalColor.rgb += vec3(.56,.194,.039) * (incident+.038) * lowSun.w * rangeAtten * fleck;
    }`,
  CUSTOM_FRAGMENT_DEFINITIONS: `
    float leafSeed(vec3 p) {
      p = fract(p * vec3(.1031,.11369,.13787));
      p += dot(p,p.yzx+19.19);
      return fract((p.x+p.y)*p.z);
    }
    vec2 leafPair(vec3 p) {
      vec3 base = floor(p);
      vec3 d = fract(p) - .5;
      float shade = leafSeed(base);
      vec2 turn = vec2(shade-.51, .28);
      vec2 q = vec2(d.x+d.z*.56, d.y-d.z*.22);
      float side = dot(q,turn) * 3.2;
      float rib = dot(q,vec2(-turn.y,turn.x))*1.6;
      return vec2(shade, 1.-smoothstep(.24,.34,abs(side)+rib*rib));
    }`,
  CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
    vec3 grove = vPositionW * vec3(3.2,4.7,3.8);
    float crisp = 1.-smoothstep(.075,.52,length(fwidth(vPositionW)));
    if (crisp > .001) {
      vec2 coarse = leafPair(grove + sin(vPositionW.zxy*4.8)*.21);
      vec2 blade = leafPair(grove.zxy*vec3(2.4,1.9,1.7)+coarse.x);
      float holes = coarse.x * .58 + blade.x * .42;
      float edge = 1. - abs(dot(normalize(vEyePosition.xyz-vPositionW),normalW));
      if (holes < (.287+.094*edge)*crisp && blade.y < .57) discard;
      float value = .46 + .4*blade.x + .27*coarse.x + .31*blade.y;
      surfaceAlbedo *= mix(vec3(1.),vec3(value * .96,value, .92*value) + vec3(.015,.006,0.)*coarse.y,crisp);
    }`,
} as const
