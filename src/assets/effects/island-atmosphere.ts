export const skyVertex = `
precision highp float;
attribute vec3 position;
uniform mat4 worldViewProjection;
varying vec3 ray;
void main() {
  ray = position;
  gl_Position = worldViewProjection * vec4(position, 1.);
  gl_Position.z = gl_Position.w;
}`

export const skyFragment = `
precision highp float;
varying vec3 ray;
uniform vec3 moonDirection, moonTint;
uniform float moonLight, moonPhase, moonStrength;
uniform vec3 sunDir;
uniform vec3 horizon;
uniform vec3 zenith;
uniform float time;
uniform vec4 meteor;
uniform float meteorDrop;
uniform float rain;
uniform float light;
uniform float physicalSky, submerged;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
    mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
float cloudDensity(vec3 direction) {
  vec2 p = direction.xz / (max(0.,direction.y)+.21)*3. + vec2(time*.025,-time*.015);
  mat2 wind = mat2(.823,.568,-.568,.823);
  p.y *= 1.42;
  vec2 q = wind * p + .62 * vec2(noise(p*.81),noise(p*.74+21.4));
  float cloud = noise(q)*.52+noise(wind*q*2.08)*.26+noise(q*4.32)*.14+noise(wind*q*8.97)*.08;
  return smoothstep(.485-.16*rain,.73-.13*rain,cloud);
}
void main() {
  vec3 d = normalize(ray);
  if (submerged > .5) {
    // Below the horizon the distant ocean meets the sky at the fog
    // colour. The actual moving surface supplies the overhead light.
    float shaft = smoothstep(.08,.98,d.y);
    gl_FragColor = vec4(horizon * (1. + shaft*.85) + vec3(.33,.36,.28)*shaft*light,1.);
    return;
  }
  float haze = 1.-smoothstep(-.02,.17,d.y);
  float opacity = mix(1., mix(max(.06,rain*.36),1.,haze), physicalSky);
  vec3 color = mix(mix(horizon, zenith, pow(max(d.y,0.),.56)), horizon, physicalSky) * opacity;
  // Let the west retain colour after the disc drops below the ridge.
  // The reflected blue of open sky separates bats from distant silhouettes.
  float dusk = (1.-smoothstep(.09,.42,abs(sunDir.y)))*(1.-rain*.81);
  float night = 1.-smoothstep(-.39,.06,sunDir.y);
  float twilight = dusk * (1.-smoothstep(.01,.43,sunDir.y));
  float rim = pow(1.-smoothstep(.0,.68,max(0.,d.y)),2.);
  vec3 late = mix(zenith, horizon, rim) + vec3(.108,.138,.222)*twilight;
  late += vec3(.59,.19,.09)*pow(max(0.,dot(d,sunDir)),4.)*twilight*rim;
  // Residual colour low over the water. A slow separate layer below
  // the high cloud bank reveals narrow breaks along the horizon.
  float afterglow = (1.-smoothstep(.0,.48,abs(sunDir.y)))*(1.-rain*.7);
  float lower = 1.-smoothstep(.0,.16,max(0.,d.y));
  float streak = noise(d.xz*12.+vec2(time*.013,d.y*39.+time*.003));
  late += vec3(.24,.119,.067)*afterglow*lower*(.41+.6*streak);
  late += vec3(.047,.054,.084)*lower*(.28+streak)*night;
  float veil = max(night,.68*twilight);
  color = mix(color,late,veil);
  opacity = mix(opacity,1.,veil);
  float darkness = (1.-smoothstep(-.21,-.06,sunDir.y)) * smoothstep(.025,.20,d.y) * (1.-rain*.88);
  if (darkness > .01) {
    vec2 sky = vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)));
    vec2 field = sky * 117.;
    vec2 cell = floor(field);
    float seed = hash(cell);
    vec2 center = vec2(hash(cell+17.),hash(cell-31.))*.64+.18;
    float star = (1.-smoothstep(.023,.126,length(fract(field)-center))) * step(.923,seed);
    star *= .29+.71*pow(hash(cell-12.),3.);
    float shimmer = .67+.33*sin(time*(.9+seed)+seed*70.);
    color += vec3(.75,.83,1.) * star * shimmer * darkness * (1.14-.65*moonLight);
    float band = abs(dot(d,normalize(vec3(.4,.51,-.77))));
    float dust = noise(d.xz*31.+d.y*9.);
    color += vec3(.032,.038,.06)*(1.-smoothstep(.01,.18,band))*dust*darkness*(1.-moonLight);
    if (meteor.z > 0. && rain == 0.) {
      vec2 delta = sky-meteor.xy;
      delta.x = atan(sin(delta.x),cos(delta.x));
      vec2 direction = vec2(meteor.w,-meteorDrop);
      float trail = clamp(-dot(delta,direction)/dot(direction,direction),0.,min(meteor.z,.37));
      float r = length(delta+direction*trail);
      float core = 1.-smoothstep(.0006,.005,r);
      float halo = .26*(1.-smoothstep(.002,.016,r));
      float tip = 1.-smoothstep(.002,.011,length(delta));
      vec3 tail = mix(vec3(.84,.9,1.),vec3(.39,.64,1.),trail*2.);
      color += (tail*(core+halo)*(1.-trail/.37)+tip)*sin(meteor.z*3.141593)*darkness;
    }
  }
  // Resolve the terminator on a sphere. On a new night this entire
  // branch is skipped, including occultation, bloom and atmospheric tint.
  if (moonStrength > .0 && d.y > .0) {
    vec3 right = normalize(cross(vec3(0.,1.,0.),moonDirection));
    vec3 up = cross(moonDirection,right);
    float radius = .034 + .006*(1.-moonDirection.y);
    vec2 local = vec2(dot(d,right),dot(d,up))/radius;
    float separation = length(d-moonDirection);
    float r = separation/radius;
    float halo = .134*exp(-r*.36) + .227*exp(-r*1.14);
    color += moonTint * moonLight * halo;
    if (r < 1.17) {
      float face = sqrt(max(0.,1.-dot(local,local)));
      float sunlight = local.x*sin(moonPhase) - face*cos(moonPhase);
      float phase = smoothstep(-.05,.05,sunlight);
      float cover = (1.-smoothstep(.945,1.04,r))*moonStrength*phase;
      float basin = noise(local*3.1+noise(local*2.)*.67)*.61 + noise(local*9.)*.30+noise(local*18.)*.09;
      float rock = .78+.31*basin-.213*smoothstep(.53,.73,basin);
      color = mix(color,moonTint*rock,cover);
      opacity = mix(opacity,1.,cover);
    }
  }
  float alignment = max(0.,dot(d,sunDir));
  float visible = smoothstep(-.12,.10,sunDir.y) * (1.-rain*.86);
  vec3 gold = vec3(1.,.58,.27);
  float halo = pow(alignment,12.)*.28 + pow(alignment,128.)*.47;
  float sun = smoothstep(.99984,.99993,alignment);
  color += (gold * halo * (1.-physicalSky) + vec3(1.,.87,.62)*sun)*visible;
  float mask = cloudDensity(d)*smoothstep(.008,.139,d.y);
  mask = max(mask, .51*smoothstep(.55,.79,streak)*lower*smoothstep(.008,.045,d.y));
  vec3 body = mix(vec3(.049,.067,.117) + moonTint*.068*moonLight, vec3(.84,.89,.92),light);
  body += vec3(.14,.117,.154)*twilight;
  body *= .88 + .19 * noise(d.xz * 7. + time*.012);
  float cloudOpacity = mask*mix(.85,.54,moonLight);
  color = mix(color, mix(body, horizon, rain*.45), cloudOpacity);
  gl_FragColor = vec4(color, mix(opacity, 1., cloudOpacity));
}`

export const sunShaftFragment = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D sceneDepth;
uniform highp sampler2DShadow sunDepth;
uniform mat4 inverseViewProjection;
uniform mat4 sunViewProjection;
uniform vec3 eye;
uniform vec3 sunDirection;
uniform vec3 sunColor;
uniform float morningMist;
uniform float strength;

float sunlight(vec3 uvDepth) {
  vec3 edge = min(uvDepth, 1. - uvDepth);
  float coverage = smoothstep(0., .015, min(edge.x, min(edge.y, edge.z)));
  return mix(1., texture(sunDepth, vec3(uvDepth.xy, uvDepth.z - .0005)), coverage);
}

void main() {
  vec4 surface = texture2D(textureSampler, vUV);
  float depth = texture2D(sceneDepth, vUV).r;
  vec4 end = inverseViewProjection * vec4(vUV * 2. - 1., depth * 2. - 1., 1.);
  vec3 ray = end.xyz / end.w - eye;
  vec3 direction = normalize(ray);
  float cosine = dot(direction, sunDirection);
  float anisotropy = mix(.64, .60, morningMist);
  float phase = pow((1. - anisotropy) * (1. - anisotropy) /
    (1. + anisotropy * anisotropy - 2. * anisotropy * cosine), 1.5);

  const int samples = 24;
  float stepSize = min(length(ray), 85.) / float(samples);
  float offset = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  vec3 stepWorld = direction * stepSize;
  vec3 position = eye + stepWorld * offset;
  // The sun uses an orthographic shadow camera, so its depth coordinates
  // advance linearly along the view ray.
  vec3 uvDepth = (sunViewProjection * vec4(position, 1.)).xyz * .5 + .5;
  vec3 stepDepth = (sunViewProjection * vec4(stepWorld, 0.)).xyz * .5;
  float transmission = 1.;
  float scattering = 0.;
  float dew = 0.;
  for (int i = 0; i < samples; i++) {
    float density = mix(.036, .054, morningMist) * exp(-max(position.y, 0.) * .13);
    float opacity = 1. - exp(-density * stepSize);
    scattering += transmission * opacity * sunlight(uvDepth);
    // A low pocket of mist above cool ground. Nearby detail stays clear.
    float valley = 1.-smoothstep(5.,16.,position.y);
    float strand = sin(position.x*.27+position.z*.11)+sin(position.z*.78-position.x*.15);
    float mist = valley*exp(-abs(position.y-5.8+strand*.46)*.46);
    dew += mist*stepSize*smoothstep(3.,17.,length(position-eye));
    transmission *= 1. - opacity;
    position += stepWorld;
    uvDepth += stepDepth;
  }
  float milk = (1.-exp(-dew*.057))*morningMist*strength;
  vec3 air = mix(vec3(.58,.68,.77),sunColor,.31+phase*.21);
  vec3 lit = mix(surface.rgb, sunColor, strength * phase * scattering);
  gl_FragColor = vec4(mix(lit,air,milk),surface.a);
}`
