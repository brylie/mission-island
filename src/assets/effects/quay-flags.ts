// Across, along and full width in metres. Sidewalks without the buffer read zero
// width and keep one world grid through their intersections.
export const pavingAttribute = 'pavingMetres'

// The courses use metres in both directions. Each row has its own offset.
// Filter out joints before they can become a ladder of white stripes in flight.
export const quayFlags = `
  {
  vec2 ground = vPositionW.xz;
  float variation = studyNoise(ground * .282);
  vec2 cell = ground * vec2(1.34,2.52);
  vec2 px = fwidth(cell);
  vec2 footprint = fwidth(pavingCourse.xy);
  float tone = 1.;
  float borderJoint = 0.;
  if (pavingCourse.z > 0.) {
    // Fit whole flags between two lengthwise borders, with half cuts on alternate rows.
    float border = min(.25, pavingCourse.z * .2);
    float span = pavingCourse.z - 2. * border;
    float count = max(1., floor(span / .74 + .5));
    vec2 scale = vec2(count / span, 2.52);
    cell = (pavingCourse.xy - vec2(border,0.)) * scale;
    px = footprint * scale;
    cell.x += .5 * mod(floor(cell.y), 2.);
    float inset = min(pavingCourse.x, pavingCourse.z - pavingCourse.x);
    if (inset < border) {
      cell = vec2(pavingCourse.y * 1.34, inset / border);
      px = vec2(footprint.y * 1.34, footprint.x / border);
      tone = .88;
    } else {
      // A half-cut stone still has a mortar joint against the border.
      borderJoint = .5 - (inset - border) * scale.x;
    }
  } else {
    float row = floor(cell.y);
    cell.x += fract(row * .618) + .21 * sin(row * .57);
  }
  float grade = fract(dot(floor(cell),vec2(.284,.423)));
  vec2 edge = abs(fract(cell)-.5);
  edge.x = max(edge.x, borderJoint);
  px = max(px, vec2(.001));
  vec2 joint = smoothstep(vec2(.482) - px,vec2(.496) + px,edge);
  float blockPx = max(px.x,px.y);
  float visibleJoints = 1. - smoothstep(.042,.29,blockPx);
  float grout = max(joint.x,joint.y) * visibleJoints;
  vec3 warm = mix(vec3(.39,.328,.271),vec3(.69,.544,.397),variation);
  vec3 rock = warm * (.965 + (grade - .5) * .19 * visibleJoints);
  surfaceAlbedo *= mix(rock * tone,vec3(.165,.131,.094),grout);
  }
`
