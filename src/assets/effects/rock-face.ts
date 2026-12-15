// The metre-sized edges must still break up the crag after the millimetre
// granite grain and the fine fissures have gone to their average. The two
// oblique projections are fixed in the world so the cut continues round a
// corner. Only the finer marks soften as they approach a pixel.
export const rockFace = `
vec3 rockFace(inout vec3 stone, vec3 p, vec3 facing, float cliff, float rangeM,
              float mid, float fine, float lightPatch) {
  vec2 section = vec2(dot(p.xz,vec2(.81,-.59)), p.y + dot(p.xz,vec2(.24,.09)));
  vec2 crossSection = vec2(dot(p.xz,vec2(.59,.81)), p.y - dot(p.xz,vec2(.06,.22)));
  vec3 shelf = groundNoise(section * vec2(.116,.38) + vec2(.5,.38)*mid);
  vec3 scar = groundNoise(crossSection * vec2(.21,.16) + vec2(.29,-.47)*shelf.x);
  float nearRock = 1.-smoothstep(80.,290.,rangeM);
  float chip = mix(.5,groundNoise((section + .5*crossSection)*vec2(.77,1.35) + scar.x).x,nearRock);
  // Faces split along a weathered seam. A bright upper lip leads
  // into a dark, broken undercut, then shelves out into rough scree.
  float seam = .67*shelf.x + .33*scar.x + .12*(chip-.5);
  float lipShare = smoothstep(.16,.67,.59*mid+.41*scar.x);
  float under = 1.-smoothstep(.013,.083,abs(seam-.41));
  float rim = 1.-smoothstep(.01,.055,abs(seam-.49));
  float planes = smoothstep(.42,.51,seam);
  // Wet streaks break across the joints. Greens find the flatter
  // ledges while the exposed ends carry pale rusty streaks.
  vec3 run = groundNoise(p.xz * vec2(.53,.43) + p.y*vec2(.015,-.029) + scar.x*.22);
  float damp = smoothstep(.49,.8,run.x*.57 + .27*mid + .16*fine - .07*facing.z);
  float ledge = smoothstep(.38,.69,.36*mid + .26*lightPatch + .22*chip + .16*fine
    + .30*(facing.y-.58) + .18*damp - .12*planes);
  float contrast = (.75 + .38*planes + .28*(scar.x-.5) + .36*(chip-.5) + .21*(fine-.5));
  contrast *= 1. + (.19*rim-.45*under)*(.4+.6*lipShare) - .29*damp;
  vec3 exposed = mix(vec3(.78,.93,1.05),vec3(1.16,.96,.78),smoothstep(.31,.77,scar.x));
  vec3 face = mix(exposed,vec3(.39,.66,.29),ledge);
  stone *= mix(vec3(1.), face*contrast,cliff);
  vec2 slope = .105*scar.yz+.08*shelf.yz;
  return vec3(.81*slope.x+.59*slope.y, .19*(under-rim) - .21*(planes-.5), -.59*slope.x+.81*slope.y)*cliff;
}
`
