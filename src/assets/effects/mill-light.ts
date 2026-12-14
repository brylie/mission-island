export const millLight = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    varying vec2 floorAt;
    void main() {
      floorAt = uv;
      gl_Position = worldViewProjection * vec4(position,1.);
    }`,
  fragmentSource: `
    precision highp float;
    uniform float flame;
    uniform vec4 sash;
    uniform vec3 lightAt;
    uniform vec3 bars;
    uniform vec3 walkerA, walkerB;
    varying vec2 floorAt;
    // Approximate both moving silhouettes along the light-to-ground ray.
    float transmission(vec3 source, vec3 foot) {
      vec3 ray = vec3(floorAt.x,0.,floorAt.y)-source;
      float t = clamp(dot(foot.xz-source.xz,ray.xz)/max(.001,dot(ray.xz,ray.xz)),0.,1.);
      vec3 point = source+ray*t-foot;
      float head = length(point-vec3(0.,1.5,0.))-.16;
      float body = length(vec3(point.x,point.y-clamp(point.y,.24,1.18),point.z))-.246;
      float blur = .035+(1.-t)*.143;
      return .23+.77*smoothstep(-blur,blur,min(head,body));
    }
    void main() {
      float d = floorAt.y;
      float w = abs(floorAt.x);
      float opening = 1. - smoothstep(1.38+.31*d, 1.73+.54*d, w);
      // Trace a ray back to each pendant through its real sash. Glass
      // casts no shadow. The silhouette of the muntins softens outwards.
      float path = lightAt.z / (max(d,0.) + lightAt.z);
      vec2 pane = mix(lightAt.xy,vec2(w,0.),path)-sash.xy;
      float blur = .019 + (1.-path)*.039;
      vec2 inside = 1.-smoothstep(sash.zw-blur,sash.zw+blur,abs(pane));
      float crosspiece = min(abs(pane.y),abs(abs(pane.y)-bars.y));
      float mullion = smoothstep(bars.x*.4,bars.x+blur,min(abs(pane.x),crosspiece));
      float panes = inside.x*inside.y*(.18+.82*mullion);
      float toe = smoothstep(.5,1.35,d) * (1.-smoothstep(2.4,6.43,d));
      float wash = opening * (1.-smoothstep(-.4,6.6,d)) + bars.z*panes*toe;
      wash += .31*exp(-.30*(w*w+d*d));
      if (d<0.) wash = (1.-smoothstep(2.4,5.75,w)) * (1.-smoothstep(2.5,5.,-d));
      vec3 bulb = w>3.64 ? vec3(sign(floorAt.x)*lightAt.x,lightAt.y,-lightAt.z) : vec3(0.,3.09,-4.455);
      wash *= transmission(bulb,walkerA) * transmission(bulb,walkerB);
      gl_FragColor = vec4(mix(vec3(.92,.33,.06), vec3(1.,.72,.23), wash*.6), flame * clamp(wash,0.,1.) * .57);
    }`,
} as const
