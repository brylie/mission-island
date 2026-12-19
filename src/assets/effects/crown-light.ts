// The root and tips use the same wind field. The alpha of each vertex
// is its height above the soil, independent of atlas cutout coverage.
export const leafWind = {
  CUSTOM_VERTEX_DEFINITIONS: 'uniform vec4 forestBreeze;',
  CUSTOM_VERTEX_UPDATE_WORLDPOS: `
    #ifdef VERTEXCOLOR
    vec2 patchPosition = worldPos.xz;
    float weight = color.a;
    float gust = sin(dot(patchPosition, vec2(.15,.26)) + forestBreeze.x * 1.87 + worldPos.y*.31);
    float shake = sin(dot(worldPos.xyz,vec3(-2.51,.71,2.77)) + forestBreeze.x * 5.34);
    float bend = (.036*gust + .009*shake) * weight * weight;
    worldPos.xz += forestBreeze.yz * bend;
    worldPos.y += .24 * bend * forestBreeze.w;
    vPositionW = worldPos.xyz;
    #endif`,
} as const

export const crownLight = {
  CUSTOM_FRAGMENT_DEFINITIONS: 'uniform vec4 lowSun, rimLight, lunar, shoulderAt;',
  CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
    // Clip only sprays that would lie between our eye and the back of
    // the walker. Keep the outside of the frame and the view beyond.
    if (shoulderAt.w > .5) {
      vec3 nearLeaf = vPositionW-vEyePosition.xyz;
      if (dot(nearLeaf,nearLeaf)<25.) {
        vec3 arm = shoulderAt.xyz+vec3(0.,1.24,0.)-vEyePosition.xyz;
        float d = dot(nearLeaf,arm)/max(.01,dot(arm,arm));
        vec3 across = nearLeaf-arm*clamp(d,0.,1.);
        float lip = mix(.94,.48,smoothstep(.04,.77,d));
        if (d<1. && dot(across,across)<lip*lip) discard;
      }
    }
    // Treat a branch as a volume of small leaves. A partly upward normal
    // spreads the light between both faces without making the shade white.
    normalW = normalize(normalW * .64 + vec3(.08,.38,.04));
    surfaceAlbedo *= vec3(.93,.97,.94);
  `,
  CUSTOM_FRAGMENT_BEFORE_FRAGCOLOR: `
    float night = 1.-lunar.w;
    float rim = pow(1.-abs(dot(normalW,normalize(vEyePosition.xyz-vPositionW))),2.);
    float back = max(0.,dot(rimLight.xyz,normalize(vPositionW-vEyePosition.xyz)));
    finalColor.rgb *= mix(vec3(1.),vec3(.39,.5,.61),night);
    finalColor.rgb += lunar.rgb * rimLight.w * (.026 + .105*rim*back) * max(0.,normalW.y+.22);
    if (lowSun.w > .001) {
      float incident = max(0.,dot(normalW,lowSun.xyz));
      float rangeAtten = 1.-smoothstep(42.,130.,distance(vEyePosition.xyz,vPositionW));
      float fleck = .68 + .32*sin(vPositionW.y*1.7+vPositionW.x*.8+sin(vPositionW.z));
      finalColor.rgb += vec3(.56,.194,.039) * (incident+.038) * lowSun.w * rangeAtten * fleck;
    }`,
} as const
