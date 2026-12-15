// A moving sample from one world-aligned field. The camera moves the
// wrap boundaries through the island. It does not carry the drops along.
export const showerShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 viewProjection;
    uniform vec4 volume, shower, shelter, viewSize;
    uniform vec3 observer;
    uniform float eave;
    varying vec3 streak;
    void main() {
      float size = fract(position.x * 17.31 + position.y * 7.89 + position.z * 11.03);
      float speed = volume.w * (.73 + size * .34);
      // Advance the parcel down its own line. Wrap whole streaks beyond
      // the eye, keeping the same position for a nearby second camera.
      float y = observer.y - volume.z + mod(position.y * volume.y - shower.x * speed - observer.y + volume.z, volume.y);
      vec2 drift = shower.zw * (1.17 - size * .38);
      vec2 offset = mod(position.xz * volume.x - y * drift - observer.xz + volume.x*.5,volume.x)-volume.x*.5;
      vec3 head = vec3(observer.x+offset.x, y, observer.z+offset.y);
      vec3 travel = vec3(drift.x, -1., drift.y);
      float span = (.075 + .113*size) * (.8 + .2*shower.y);
      vec3 tail = head + span * travel;
      // Every vertex uses the same contact. Clip both sides of the
      // streak together where it disappears under the roof.
      vec2 atRoof = head.xz + (head.y - eave) * drift;
      // Include drops whose projected line enters through a gable or
      // side wall between the highest roof point and ground.
      bool inside = all(lessThan(abs(head.xz - shelter.xy), shelter.zw))
                 || all(lessThan(abs(tail.xz - shelter.xy), shelter.zw));
      if (inside || all(lessThan(abs(atRoof - shelter.xy), shelter.zw))) {
        if (head.y <= eave) {
          gl_Position = vec4(2.,2.,2.,1.);
          streak = vec3(0.);
          return;
        }
        tail = head + travel * min(head.y - eave, span);
      }
      vec4 a = viewProjection * vec4(head,1.);
      vec4 b = viewProjection * vec4(tail,1.);
      float range = distance(observer,head);
      float edge = max(abs(offset.x),abs(offset.y)) / volume.x;
      float amount = smoothstep(1.05,3.8,range)*(1.-smoothstep(.34,.49,edge));
      float layer = (y-observer.y+volume.z)/volume.y;
      amount *= smoothstep(.01,.18,min(a.w,b.w));
      amount *= smoothstep(.01,.12,layer)*(1.-smoothstep(.84,1.,layer));
      vec2 delta = (b.xy*max(a.w,.01)-a.xy*max(b.w,.01))*viewSize.xy;
      vec2 across = vec2(-delta.y,delta.x)/max(.001,length(delta));
      vec4 projected = mix(a,b,uv.y);
      float px = (.76+.49*size) * min(1.28, 1.14-.022*range);
      projected.xy += across*uv.x*px*projected.w*2./viewSize.xy;
      gl_Position = projected;
      streak = vec3(uv, amount * (.4+.6*size) * viewSize.z * shower.y);
    }
  `,
  fragmentSource: `
    precision highp float;
    varying vec3 streak;
    uniform vec3 rainTint;
    void main() {
      float head = smoothstep(.0,.32,streak.y);
      float tail = 1.-smoothstep(.38,1.,streak.y);
      float softness = smoothstep(.0,1.,1.-abs(streak.x));
      gl_FragColor = vec4(rainTint,streak.z*head*tail*softness);
    }
  `,
} as const
