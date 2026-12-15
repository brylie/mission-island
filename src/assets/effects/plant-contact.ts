// The root stays planted. Short grass flicks in a passing wave while the rush tips
// lean together. Only the crew close enough to part the stems can affect a patch.
export const bladeMotion = `
  vec2 giveWay(vec2 delta) {
    float q = dot(delta,delta);
    return delta * inversesqrt(.005+q) * (1.-smoothstep(.007,.34,q));
  }
`

export const poseBlade = `
  stemXZ = bladeRoot.xz;
  vec3 blade = positionUpdated - bladeRoot;
  float reach = max(0.,blade.y);
  float bend = reach * smoothstep(0.,.26,reach);
  if (meadowControls.y > 0.) {
    float gust = .44 + .56 * sin(dot(stemXZ, vec2(.37, .24)) - meadowControls.x * 2.7);
    float flutter = .20 * sin(dot(stemXZ, vec2(-.63, .92)) - meadowControls.x * 5.5);
    blade.xz += vec2(gust + flutter, gust * .53 - flutter) * bend * .29 * meadowControls.y;
  }
  vec2 nearStem = stemXZ + blade.xz * .32;
  vec2 part = giveWay(nearStem-meadowGuests.xy) + giveWay(nearStem-meadowGuests.zw);
  blade.xz += bend * .48 * part;
  blade.y -= .41 * bend * min(length(part),1.);
  float limit = meadowControls.z;
  if (limit > 0.) blade *= 1. - meadowFade(limit, distance(meadowEye, bladeRoot));
  positionUpdated = bladeRoot + blade;
`
