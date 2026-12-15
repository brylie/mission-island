export const walkingHome = {
  vertexSource: `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  attribute vec4 color;
  uniform mat4 worldViewProjection;
  varying vec2 floorAt;
  varying vec4 glass;
  varying vec3 worldAt;
  void main() {
    floorAt = uv;
    glass = color;
    worldAt = position;
    gl_Position = worldViewProjection * vec4(position,1.);
  }`,
  fragmentSource: `
  precision highp float;
  uniform float dusk;
  uniform vec3 viewer;
  uniform vec3 crewA, crewB;
  uniform vec4 sash;
  varying vec2 floorAt;
  varying vec4 glass;
  varying vec3 worldAt;
  // A soft pass of shade when someone crosses between the lamp and the path.
  float passes(vec3 light, vec3 foot) {
    vec3 ray = worldAt-light;
    float t = clamp(dot(foot.xz-light.xz,ray.xz)/max(.001,dot(ray.xz,ray.xz)),0.,1.);
    vec3 p = light + t*ray - foot;
    p.y -= clamp(p.y,.19,1.43);
    return mix(.28,1.,smoothstep(.085,.35,length(p)));
  }
  void main() {
    vec3 source = glass.xyz;
    vec2 delta = worldAt.xz-viewer.xz;
    float fade = 1.-smoothstep(324.,1600.,dot(delta,delta));
    vec2 q = floorAt;
    float lamp = dusk*glass.w*fade;
    if (lamp<.001) discard;
    float glow;
    if (q.y < 0.) {
      // The eave cannot transmit light. Admit a little diffuse warmth
      // between the frame and the boards without washing out the paint.
      vec2 fromPane = abs(vec2(q.x,-q.y-2.))-sash.xy;
      glow = .28*exp(-3.1*length(max(fromPane,0.)))*(1.-smoothstep(.85,1.05,max(abs(q.x),abs(-q.y-2.))));
    } else {
      float toGround = source.y-worldAt.y;
      float fraction = sash.z / (sash.z + q.y);
      vec2 intercept = vec2(q.x*fraction,sash.w-toGround*fraction);
      float blur = .023+.088*(1.-fraction);
      vec2 pane = 1.-smoothstep(sash.xy-blur,sash.xy+blur,abs(intercept));
      float cross = smoothstep(.007,.017+blur,min(abs(intercept.x),abs(intercept.y)));
      float broken = pane.x*pane.y*mix(.24,1.,cross);
      float surround = exp(-1.5*(q.x*q.x+.12*q.y*q.y));
      float fall = (1.-smoothstep(2.48,4.65,q.y)) * (1.-smoothstep(1.02,1.74,abs(q.x)));
      glow = (.27*broken + .15*surround)*fall;
      glow *= passes(source,crewA)*passes(source,crewB);
    }
    gl_FragColor = vec4(vec3(1.,.51,.188),lamp*glow);
  }`,
} as const
