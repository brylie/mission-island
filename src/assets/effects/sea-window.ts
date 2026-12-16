// The same two travelling folds light the sea floor and twist the long
// leaves. Anchor them in metres so they do not follow a swimmer's lens.
export const movingLight = `
float seaLace(vec2 p, float t) {
  vec2 q = mat2(.87,.49,-.49,.87) * p;
  vec2 a = q * vec2(3.2,4.7) + vec2(t*.57,-t*.83);
  vec2 b = vec2(q.y+.3*q.x,q.x-.2*q.y)*6.1+vec2(t*.81,t*.44);
  vec2 c = sin(a+sin(b*vec2(.51,.68))*.93);
  vec2 d = sin(b+vec2(c.y,c.x)*1.45);
  vec2 curl = abs(c+.51*d);
  float ray = min(curl.x,curl.y);
  return (1.-smoothstep(.0,.25,ray)) * (.63+.37*sin(a.y+a.x*.73)) + .19*d.x*d.y;
}
`

// A lens just below the surface sees a broken window of sky overhead.
// Lower angles pick up the colour of the water instead. Paint this on
// the underside of the actual sea plane, clipping the dry world behind it.
export const underside = `
  if (eye.y < point.y) {
    vec3 ray = normalize(point-eye);
    float span = length(point-eye);
    float current = (swell-.5)*.8 + (ruffle-.5)*.4;
    vec2 zone = mat2(.8,.6,-.6,.8)*point.xz;
    vec2 wrinkle = sin(zone*vec2(11.,16.)+2.7*chop+time*vec2(-1.4,1.19)+sin(zone.yx*6.37+time*.78));
    wrinkle += .41*sin(zone*vec2(-27.,19.)+1.6*wrinkle.yx+time*vec2(1.7,-2.14));
    vec2 wobble = (vec2(ripples*.29,current*.31)+.088*wrinkle*detail)*(1.+rain*.63);
    vec3 bent = normalize(ray + vec3(wobble.x,0.,wobble.y));
    float pool = smoothstep(.57,.74,bent.y);
    vec2 outside = bent.xz * 1.33;
    vec3 skyRay = normalize(vec3(outside.x,sqrt(max(.002,1.-dot(outside,outside))),outside.y));
    float dusk = 1.-smoothstep(.06,.46,abs(skySun.y));
    vec3 sky = mix(vec3(.91,.97,.88),vec3(.39,.84,.93),skyRay.y);
    sky = mix(sky,vec3(.97,.64,.39),dusk*(1.-rain)*.74);
    sky = mix(sky,vec3(.54,.69,.72),rain*.85);
    sky = mix(vec3(.035,.089,.148)+moonTint*moonLight*.18,sky,daylight);
    sky += glimmer(skyRay,chop,1.);
    vec3 echo = fogColor*(.97 + .49*ray.y + current*.31);
    echo += vec3(.08,.26,.23) * (max(0.,bent.y-.17)+max(0.,ripples)*.45)*daylight;
    float rim = pool*(1.-pool)*2.8;
    vec3 veil = mix(echo,sky,pool*.89);
    veil *= 1.-.52*meeting.x;
    veil += vec3(.43,.64,.59)*meeting.y*daylight;
    veil += rim * vec3(.19,.28,.21)*daylight;
    float dance = smoothstep(.02,.53,bent.y)*detail;
    veil *= 1.+(.071*wrinkle.x+.043*wrinkle.y+.1*current)*dance;
    veil += vec3(.42,.47,.35)*daylight*dance*pow(max(0.,dot(wrinkle,vec2(.34,.32))),6.);
    float farSide = smoothstep(1.,max(2.,fogEnd),span);
    float wet = above(ray,point.y,wobble);
    wet = max(wet,hullGlass(ray,point.y,wobble));
    float crest = .5+.5*wrinkle.x*wrinkle.y;
    float film = clamp(wet*(.91+.15*crest),0.,.89);
    veil += vec3(.24,.215,.12)*daylight*wet*crest;
    gl_FragColor = vec4(mix(veil,fogColor,farSide),1.-max(.28*meeting.x,film));
    return;
  }
`

export const sandWaves = `
  float depthInSea = surfClock.z-vPositionW.y;
  if (depthInSea > .0 && groundEye<29.) {
    vec2 coast = vPositionW.xz;
    float nearBottom = smoothstep(.03,.77,depthInSea)*(1.-smoothstep(10.,29.,groundEye));
    vec2 dune = mat2(.82,-.57,.57,.82)*coast;
    float line = dune.x*24. + 2.2*sin(dune.y*2.+groundMid.x) + 10.*groundMid.x + 7.*groundBroad.x;
    float bed = .76*sin(line)+.24*sin(2.*line+.88);
    float shoal = smoothstep(.04,.77,groundMid.x*.43+groundBroad.x*.57);
    float depthTint = smoothstep(.32,4.4,depthInSea);
    vec3 shaft = incoming(surfSun);
    vec2 sampleAt = coast + depthInSea*shaft.xz/shaft.y;
    vec2 pools = poolLight(sampleAt,surfClock.x);
    float lens = seaLace(sampleAt,surfClock.x)*.69 + pools.x*pools.y*.51;
    vec3 salt = mix(vec3(.77,.91,.85),vec3(.27,.58,.68),depthTint);
    vec3 dapple = salt * (1.-.32*shoal+.14*bed*(1.-cliff));
    dapple += vec3(.54,.62,.44)*lens*surfClock.y;
    vec3 pearl = vec3(.68,.57,.405)*(.87+.22*groundFine);
    float deep = smoothstep(2.35,4.14,depthInSea + .3 * (groundMid.x-.5));
    dapple *= mix(vec3(1.),vec3(.54,.77,.86),deep*(.87+.13*groundBroad.x));
    surfaceAlbedo = mix(surfaceAlbedo,pearl,.47*nearBottom*sandShare);
    surfaceAlbedo *= mix(vec3(1.),dapple,nearBottom);
    #ifdef NORMAL
      vec3 skew = vec3(.82,.0,.57) * (.086*cos(line)+.026*cos(line*2.+.88));
      // A hard change of vertex normal at the toe of the authored
      // shelf otherwise draws a straight line through the eelgrass.
      float toe = smoothstep(3.24,4.17,depthInSea)*sandShare*(1.-smoothstep(.0,.08,length(faceNormal.xz)));
      float exposure = clamp(dot(faceNormal.xz,vec2(.72,.69)),-.5,.5);
      float ledge = smoothstep(1.9,3.2,depthInSea)*nearBottom;
      surfaceAlbedo *= 1. + ledge*(exposure*.83 - rockShare*.28);
      normalW = normalize(mix(normalW,vec3(.0,1.,.0),toe)+skew*nearBottom*(1.-cliff));
    #endif
  }
`

// A soft light pattern cast through a broken surface. Project the same
// patches onto the sand, fronds and any other opaque object in the beam.
export const refractLight = `
vec3 incoming(vec3 sky) {
  vec2 slope = .74*sky.xz;
  return vec3(slope.x,sqrt(1.-dot(slope,slope)),slope.y);
}
vec2 crossing(vec2 p) {
  return vec2(3.21*p.x-3.72*p.y,3.8*p.x+3.3*p.y);
}
vec2 tidalAxes(vec2 p) {
  return vec2(5.23*p.x+1.21*p.y,-.79*p.x+6.85*p.y);
}
// A few harmonics of a rounded crest. Filter each axis separately:
// looking along a glint needs a much finer strip than crossing it.
vec2 crest(vec2 phase, vec2 span) {
  vec2 a = cos(phase);
  vec2 b = 2.*a*a-1.;
  vec2 c = 2.*a*b-a;
  vec2 d = 2.*b*b-1.;
  return .2256 + .3867*a*(1.-smoothstep(.85,2.95,span))
               + .2417*b*(1.-smoothstep(.42,1.47,span))
               + .1074*c*(1.-smoothstep(.28,.97,span))
               + .0322*d*(1.-smoothstep(.2,.72,span));
}
vec2 poolSample(vec2 p,float t,vec4 span) {
  vec2 a = mat2(.87,.49,-.49,.87)*p;
  vec2 b = vec2(a.x-.44*a.y,a.y+.57*a.x);
  float veil = .39 + .32*sin(b.y*1.83+a.x*.33+t*.28) + .31*sin(a.x*2.83-b.y*.86-t*.19);
  vec2 drift = sin(a*vec2(1.43,1.65)+t*vec2(.31,-.27));
  vec2 lines = crest(tidalAxes(p)+drift*.75+vec2(.37,-.31)*t,span.xy);
  vec2 crossed = crest(crossing(p)+drift.yx*.63+vec2(-.26,.15)*t,span.zw);
  return vec2(veil, max(.0, dot(lines,vec2(.61,.79))+dot(crossed,vec2(.84,.72))-.29));
}
vec2 poolLight(vec2 p,float t) {
  return poolSample(p,t,vec4(.0));
}
`

export const lightInWater = `
precision highp float;
varying vec2 vUV;
uniform sampler2D textureSampler;
uniform sampler2D sceneDepth;
uniform mat4 inverseViewProjection;
uniform vec3 eye, skySun;
uniform float time, surfaceY, strength;
/* sunlight */
void main(){
  vec4 scene = texture2D(textureSampler,vUV);
  float depth = texture2D(sceneDepth,vUV).r;
  vec4 hit = inverseViewProjection * vec4(vUV*2.-1.,depth*2.-1.,1.);
  vec3 ray = hit.xyz/hit.w-eye;
  vec3 view = normalize(ray);
  vec3 sun = incoming(skySun);
  float cover = surfaceY-eye.y;
  float toSky = cover/max(.0001,view.y);
  float farthest = min(9.,toSky);
  float travel = min(length(ray),farthest);
  // Integrate over the actual water between the lens and the nearer
  // of the surface and the first visible object. The projected step
  // collapses towards the sun, preserving the finest broken shafts.
  const int count = /* samples */;
  float stride = travel/float(count);
  vec2 projection = sun.xz/sun.y;
  vec2 water = eye.xz+projection*cover;
  vec2 delta = (view.xz-projection*view.y)*stride;
  vec4 blur = abs(vec4(tidalAxes(delta),crossing(delta)));
  vec2 uv = water+delta*.5;
  float illumination = 0.;
  float average = 0.;
  for(int i=0;i<count;i++){
    vec2 l = poolSample(uv,time,blur);
    float d = (float(i)+.5)*stride;
    float ceiling = cover-view.y*d;
    float atten = (1.-.093*d) * (1.-.104*ceiling);
    illumination += max(.14,l.x)*max(.31,l.x)*(.025+1.82*l.y)*atten;
    average += atten;
    uv += delta;
  }
  float forward = max(0.,dot(view,sun));
  float amount = illumination*stride*(.48+.62*forward*forward);
  float gleam = smoothstep(.5,.99,forward)*.038*average*stride;
  float opacity = (1.-exp(-max(.0,amount+gleam)))*strength;
  vec3 scatter = mix(vec3(.32,.85,.77),vec3(.99,.99,.76),.2+.65*forward);
  vec3 result = mix(scene.rgb,scatter,opacity);
  // Thin washes of light pick out the backs of moving fish and swimmers.
  float below = cover-view.y*travel;
  float lit = smoothstep(.035,.21,below)*(1.-smoothstep(3.,7.,travel));
  if(lit>0.){
    vec2 patchLight = poolLight(water+(view.xz-projection*view.y)*travel,time);
    result += vec3(.38,.47,.29)*lit*strength*patchLight.x*patchLight.y*(scene.rgb+.13);
  }
  gl_FragColor = vec4(result,scene.a);
}`

// A pale discontinuous rim and the small dark trough pulled after it.
// This lives on the sea plane so both eyes see the very same waterline.
export const meeting = `
uniform vec3 firstWake, secondWake;
uniform vec3 friendFace, leftShoulder, rightShoulder, leftPalm, rightPalm;

// Preserve the dry part of a nearby moving silhouette where the sight
// line crosses its shoulders or the gunwale. The source is the colour
// already behind this wave in the same pass, never a second island.
uniform vec4 hull;
float glimpse(vec3 target, vec3 ray, float reach, float softness) {
  vec3 offset = target-eye;
  float d = dot(offset,ray);
  vec3 error = offset-d*ray;
  return step(.01,d) * (1.-smoothstep(reach-softness,reach+softness,length(error)));
}
float sleeve(vec3 shoulder, vec3 palm, vec3 ray, vec3 bend) {
  vec3 start = shoulder+bend-eye;
  vec3 reach = palm-shoulder;
  vec3 projection = reach - ray*dot(reach, ray);
  float t = clamp(-dot(start,projection)/max(.0001,dot(projection,projection)),.0,1.);
  return glimpse(shoulder+bend+reach*t,ray,.23,.108);
}
float above(vec3 ray, float surface, vec2 wobble) {
  if(friendFace.y<surface-1.1) return 0.;
  float fade = 1.-smoothstep(3.,7.5,length(friendFace-eye));
  if(fade==.0) return .0;
  vec3 bend = vec3(wobble.x,0.,wobble.y)*.14;
  vec3 chest = (leftShoulder+rightShoulder)*.5;
  vec3 head = mix(chest,friendFace,.80);
  float person = max(glimpse(chest+bend,ray,.36,.13),glimpse(head+bend,ray,.39,.118));
  float reach = max(sleeve(leftShoulder,leftPalm,ray,bend),sleeve(rightShoulder,rightPalm,ray,bend));
  return fade*max(person,reach)*.85;
}
float hullGlass(vec3 ray, float surface, vec2 wobble) {
  vec2 p = hull.xy-eye.xz;
  if(dot(p,p)>100. || dot(hull.zw,hull.zw)<.01) return .0;
  vec3 c = vec3(hull.x,surface+.19,hull.y);
  c.xz += wobble*.22;
  vec3 keel = vec3(hull.z,0.,hull.w);
  float farSide = glimpse(c+keel*1.35,ray,.88,.18);
  float beam = glimpse(c,ray,1.14,.16);
  float stern = glimpse(c-keel*1.37,ray,1.03,.15);
  return max(farSide,max(beam,stern))*(1.-smoothstep(4.,10.,length(p)))*.74;
}

vec2 contact(vec3 source, float swell, float chop) {
  vec2 rel = point.xz - source.xy;
  float r2 = dot(rel,rel);
  if (source.z <= .0 || r2>3.) return vec2(0.);
  float r = sqrt(r2);
  float crease = dot(rel,vec2(.73,.61));
  float bend = .035*sin(crease*16.+time*2.7+chop*3.1)
              +.023*sin(18.*rel.y-7.*rel.x-time*3.2);
  float d = r+bend+.045*(swell-.5);
  // Only the water touching the body follows it. The expanding
  // disturbances are independent world-space stroke contacts.
  float skin = 1.-smoothstep(.18,.46,d);
  float glint = smoothstep(.16,.29,d)*(1.-smoothstep(.29,.38,d));
  return vec2(skin*.69, glint*chop*.23)*source.z;
}
`
