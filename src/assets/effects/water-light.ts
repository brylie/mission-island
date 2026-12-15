export const reflectedSky = `
uniform vec3 moonDirection, moonTint, skySun;
uniform float moonLight;
vec3 glimmer(vec3 reflected, float roll, float exposed) {
  vec3 radiance = vec3(0.);
  if (moonLight > 0.) {
    // Reflection is dark when the moon is absent or behind the far bank.
    vec3 miss = reflected - moonDirection;
    float d = dot(miss.xz,miss.xz) + miss.y*miss.y*.24;
    radiance = moonLight * moonTint * (.75*exp(-d*646.) + .18*exp(-d*54.));
  }
  if (skySun.y > 0.) {
    float sun = max(0.,dot(reflected,skySun));
    radiance += vec3(1.,.79,.57)*(pow(sun,256.)*.38+pow(sun,38.)*.08);
  }
  return radiance * (1.-.84*rain) * exposed * (.77 + .23*roll);
}`
