// The courses use metres in both directions. Each row has its own offset.
// Filter out joints before they can become a ladder of white stripes in flight.
export const quayFlags = `
  {
  vec2 ground = vPositionW.xz;
  float variation = studyNoise(ground * .282);
  vec2 cell = ground * vec2(1.34,2.52);
  float row = floor(cell.y);
  cell.x += fract(row * .618) + .21 * sin(row * .57);
  float grade = fract(dot(floor(cell),vec2(.284,.423)));
  vec2 edge = abs(fract(cell)-.5);
  vec2 px = max(fwidth(ground) * vec2(1.34,2.52), vec2(.001));
  vec2 joint = smoothstep(vec2(.482) - px,vec2(.496) + px,edge);
  float blockPx = max(px.x,px.y);
  float visibleJoints = 1. - smoothstep(.042,.29,blockPx);
  float grout = max(joint.x,joint.y) * visibleJoints;
  vec3 warm = mix(vec3(.39,.328,.271),vec3(.69,.544,.397),variation);
  vec3 rock = warm * (.965 + (grade - .5) * .19 * visibleJoints);
  surfaceAlbedo *= mix(rock,vec3(.165,.131,.094),grout);
  }
`
