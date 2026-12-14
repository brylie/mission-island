export const millReflections = {
  reach: 33,
  samples: 192,
  top: 39,
  bottom: -3,
  crown: 0.21,
  crownRise: 0.32,
  slope: 0.77,
  centre: 0.5,
} as const

export const millWater = `
uniform sampler2D valley;
uniform vec4 bank, keel;
uniform vec3 shelf;
uniform vec3 eye;
uniform float time, daylight;
uniform vec3 clearColor, sheenColor, fogColor;
uniform float fogStart, fogEnd;
uniform float lowCost;

vec2 millUV(vec2 at) {
  return (at-bank.xy)/bank.z+.5;
}
float heightOverWater(float sampleHeight) {
  return sampleHeight*bank.w + shelf.x;
}
float shadeHash(vec2 p) {
  vec3 p3 = fract(p.xyx * vec3(.1031,.1030,.0973));
  p3 += dot(p3, p3.yxz+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float breeze(vec2 p) {
  vec2 i = floor(p), q = fract(p);
  q = q*q*(3.-2.*q);
  return mix(mix(shadeHash(i),shadeHash(i+vec2(1.,0.)),q.x),
             mix(shadeHash(i+vec2(0.,1.)),shadeHash(i+1.),q.x),q.y);
}
vec3 valleyLook(vec2 origin, vec3 ray, float distortion, out float openSky) {
  // Coarse reflections follow the terrain horizon. At grazing angles even a
  // low shrub occludes the sky, while below the camera one sees into water.
  float bluff = 0., leaf = 0., wood = 0.;
  float limit = lowCost > .5 ? 5. : 10.;
  float stepM = 30./limit;
  for (int j=0; j<10; j++) {
    if (float(j) >= limit) break;
    float run = (float(j)+.48)*stepM;
    vec2 at = origin + ray.xz*run;
    vec2 uv = millUV(at);
    if (max(abs(uv.x-.5),abs(uv.y-.5)) >= .5) break;
    vec4 topo = texture2D(valley,uv);
    float elevation = ray.y*run;
    float above = heightOverWater(topo.r)-elevation;
    float crown = heightOverWater(topo.g)-elevation;
    bluff = max(bluff,smoothstep(-.4,.74,above));
    leaf = max(leaf,smoothstep(-1.,1.,crown)*smoothstep(.03,.54,topo.a));
    wood = max(wood,topo.b*(1.-smoothstep(.55,1.1,abs(shelf.y-elevation))));
  }
  float ridge = max(max(bluff,wood),leaf);
  openSky = 1.-ridge;
  float skyward = smoothstep(0.,.77,ray.y);
  vec3 air = mix(fogColor, mix(vec3(.028,.046,.09),sheenColor,daylight),skyward);
  vec3 face = mix(vec3(.28,.266,.197),vec3(.118,.237,.176),leaf);
  face = mix(face,vec3(.16,.127,.1),wood);
  face *= (.81+.3*distortion)*daylight;
  return mix(air,face,ridge);
}
void main() {
  vec2 coord = point.xz-bank.xy;
  vec3 view = normalize(eye-point);
  float footprint = max(length(dFdx(coord)),length(dFdy(coord)));
  float crisp = 1.-smoothstep(.028,.21,footprint);
  float fine = 1.-smoothstep(.014,.079,footprint);
  float depth = -heightOverWater(texture2D(valley,millUV(point.xz)).r);
  float margin = smoothstep(.01,.62,depth);
  float wind = breeze(coord*.27 + vec2(time*.074,-time*.028));
  float reach = exp(-.086*dot((coord-vec2(0.,shelf.z))*vec2(1.7,.64),(coord-vec2(0.,shelf.z))*vec2(1.7,.64)));
  vec2 p = mat2(.92,.392,-.392,.92)*coord;
  float longWave = sin(dot(p,vec2(.78,2.77)) + time*1.41 + wind*3.4);
  float west = sin(dot(p,vec2(-2.31,5.1)) + time*1.78 + longWave*.8);
  float gust = breeze(p*vec2(.84,3.8) + vec2(-.43,.71)*time);
  float cap = cos(dot(p,vec2(2.24,17.1)) + time*2.7 + gust*3.7);
  float grain = (lowCost > .5 ? .5 : breeze(p*vec2(4.2,17.)+vec2(.64,1.17)*time));
  vec2 ripples = vec2(.36*west+.23*longWave,.58*longWave+.29*west);
  ripples += crisp*vec2(.35*cap+gust-.5, (gust-.5)*1.58+.51*cap);
  ripples += (grain-.5)*fine*vec2(.48,1.3);
  ripples *= (.021 + .029*wind + .053*reach + .049*rain)*(.65+.35*margin);
  // The two diverging crests are local to the moving hull. Bend the
  // reflection with them so the wake reads equally well in moonlight.
  float wake = 0.;
  if (keel.w > 0.) {
    vec2 d = point.xz - keel.xy;
    float tail = d.y - d.x*keel.z;
    float side = d.x + d.y*keel.z;
    float crest = abs(side) - (.15+.32*tail);
    float line = smoothstep(-.2,.23,tail)*(1.-smoothstep(.42,2.,tail));
    wake = line*keel.w*(1.-smoothstep(.01,.12+footprint,abs(crest)))*crisp;
    ripples += vec2(sign(side),-.41)*wake*.12;
  }
  vec3 normal = normalize(vec3(ripples.x,1.,ripples.y));
  vec3 ray = reflect(-view,normal);
  float openSky;
  vec3 light = valleyLook(point.xz,ray,wind,openSky);
  float sheen = pow(1.-clamp(dot(view,normal),.0,1.),3.);
  vec3 jade = mix(vec3(.37,.438,.294),clearColor,smoothstep(.03,1.82,depth));
  jade *= (.88+.2*wind+.037*west+.019*cap*crisp)*daylight;
  vec3 waterColor = mix(jade,light,.12+.71*sheen);
  float foam = reach*smoothstep(.54,.91,gust*.63+grain*.37);
  waterColor += daylight*vec3(.49,.61,.54)*(foam+.36*wake);
  if (view.y > 0.) waterColor += glimmer(ray,cap,openSky);
  float fog = smoothstep(fogStart,fogEnd,length(eye-point));
  gl_FragColor = vec4(mix(waterColor,fogColor,fog),mix(.24,.91,margin)+.07*sheen);
}
`
