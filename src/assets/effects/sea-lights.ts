// Project the lit side of the hull and the signalled float onto the
// existing wave field. XY is world XZ. The last two ship components
// carry its keel direction, or zero when the service is closed.
export const seaLights = `
uniform vec4 shipLine;
uniform vec3 signalLight;
float lampTrail(vec2 source, float broadside, float h, float chop, float slope) {
  vec2 route = source - eye.xz;
  float span = length(route);
  vec2 aim = route / max(span,.01);
  vec2 p = point.xz - eye.xz;
  float t = dot(aim,p) / max(span,.01);
  float reflection = eye.y / (eye.y+h);
  float sideways = dot(p,vec2(-aim.y,aim.x));
  float width = .24 + t * (broadside + min(1.7,.015*span));
  float wiggle = (chop-.5)*min(3.,.03*span) + .28*slope;
  float stripe = 1. - smoothstep(.34,1.,abs(sideways+wiggle)/max(.01,width));
  float wave = (.13+.87*smoothstep(.03,.46,abs(slope)+(chop-.52)*.61));
  float focus = .23+.77*(1.-smoothstep(.0,.52,abs(t-reflection+slope*.5)));
  return smoothstep(.01,.14,t) * (1.-smoothstep(.95,1.02,t)) * stripe * wave * focus;
}
vec3 bayColour(vec3 water, float chop, float swell, float slope) {
  if(dot(shipLine.zw,shipLine.zw)<.5 || eye.y < 0. || point.z > -17.) return water;
  // Only the two lamps over the water. Read the actual end posts
  // so changing the ramp in the study also moves their reflections.
  vec2 berth = pierFeet.xy;
  vec2 bank = abs(point.xz-berth);
  if(bank.x < 34. && bank.y < 34.) {
    vec2 side = vec2(pierFeet.z,0.);
    float edge = bank.x-side.x;
    float under = smoothstep(-1.3,.22,point.z-berth.y+swell*.08)*(1.-smoothstep(-.25,1.3,edge));
    water *= 1.-.54*under;
    float rustle = 1.-smoothstep(.0,.48,abs(edge+.15*slope));
    water += vec3(.11,.15,.13)*under*rustle*smoothstep(.27,.69,chop)*daylight;
    float light = 1.-smoothstep(pierHours.x,pierHours.y,daylight);
    if(light>0.) {
      float amber = lampTrail(berth-side,.13,pierFeet.w,chop,slope)
                  + lampTrail(berth+side,.13,pierFeet.w,chop,slope);
      float halo = 1.-smoothstep(.0,1.33,length(vec2(edge,bank.y)));
      water += vec3(1.,.51,.13)*light*(.43*halo+amber)*(1.-smoothstep(20.,34.,max(bank.x,bank.y)));
    }
  }
  vec2 d = shipLine.xy - point.xz;
  vec2 across = vec2(-shipLine.w,shipLine.z);
  float beam = abs(dot(d,across));
  float hull = (1.-smoothstep(8.,14.,abs(dot(d,shipLine.zw))))*(1.-smoothstep(2.,6.,beam+swell));
  water *= 1.-.56*hull;
  // The leading shoulder cuts two short V waves into the cross swell.
  // Further aft they leave long, broken trails and a narrow disturbed keel.
  float along = -dot(d,shipLine.zw);
  if(along > -13. && along < 46. && beam < 17.) {
    float run = along+13.;
    float lip = min(.39*run,3.2+.084*run);
    float gap = beam - lip + (chop-.5)*.81 + .19*slope;
    float bow = 1.-smoothstep(.07,.57,abs(gap));
    float stern = smoothstep(4.,12.,along)*(1.-smoothstep(.16,1.39,abs(gap-.23*(along-9.))));
    float churn = smoothstep(9.,13.,along)*(1.-smoothstep(1.6,4.7,beam));
    float foam = (bow+stern*.74+churn*.56) * (1.-smoothstep(10.,46.,along));
    water = mix(water,vec3(.59,.77,.81)*(.64+.36*daylight),
            min(.91,foam*(.16+.83*smoothstep(.22,.77,chop+.16*slope))));
  }
  float film = clamp(dot((shipLine.xy-eye.xz)/max(.01,length(shipLine.xy-eye.xz)),across),-1.,1.);
  float night = 1.-smoothstep(.14,.55,daylight);
  float wide = 1.5+5.*abs(film);
  float windows = lampTrail(shipLine.xy,wide,3.8,chop,slope);
  water += vec3(1.05,.51,.141)*windows*night*(.46+.47*abs(film));
  if(signalLight.z>0.) {
    float lantern = lampTrail(signalLight.xy,.18,1.,chop,slope);
    float falloff = 1.-smoothstep(.05,1.85,distance(signalLight.xy,point.xz));
    water += vec3(1.,.66,.19) * (lantern+falloff*.41) * (.39+.52*night) * signalLight.z;
  }
  return water;
}
`
