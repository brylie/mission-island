// The last broad ripple in the cedar narrows as it goes over the edge.
// A half cycle of the arc is water in flight, then a short burst of spray.
export const rillShader = {
  vertexSource: `
    precision highp float;
    attribute vec3 position;
    attribute vec2 uv;
    uniform mat4 worldViewProjection;
    varying vec2 v;
    void main() {
      v=uv;
      gl_Position=worldViewProjection*vec4(position,1.);
    }
  `,
  fragmentSource: `
    precision highp float;
    varying vec2 v;
    uniform float clock, light, damp;
    void main() {
      float lane = floor(v.x/2.);
      float x = 2.*(v.x - lane*2.)-1.;
      float t = clock + lane*1.72;
      float y = v.y;
      float u = lane==2. ? sqrt(.13+y) : y;
      float wave = 27.*u - 19.*t;
      float fine = sin(29.*x + sin(9.*u-4.*t))*.5 + .5;
      float ripple = sin(wave + 2.4*sin(5.*x + 7.*u-t) + sin(10.*x+t*.59));
      float flash = smoothstep(.67,.99,ripple)*(.14+.61*fine);
      vec3 glint = vec3(.91,.97,.94);
      vec3 green = vec3(.14,.29,.29);
      vec3 colour;
      float a;
      if(lane<1.5) {
        float waves = sin(11.*x+4.*u-t);
        float edge = smoothstep(.74,1.,abs(x)+ripple*.075);
        colour = mix(green,vec3(.39,.58,.61),.38+.23*waves+.12*ripple);
        colour = mix(colour,glint,flash+edge*.37);
        a = .72-.26*edge;
      } else if(lane<2.5) {
        float wobble = .054*sin(wave)+.038*sin(wave*1.47);
        float off = abs(x + wobble);
        float width = .77-.47*u+.087*ripple;
        float core = 1.-smoothstep(width-.11,width+.12,off);
        float beads = smoothstep(.69,.99,ripple)*smoothstep(.42,.88,fine)*(1.-smoothstep(.45,1.,off));
        colour = mix(vec3(.33,.51,.51),glint,.18+.57*fine+flash);
        a = core*(.31+.27*fine+.23*flash)+.62*beads;
      } else {
        float r = length(vec2(x,y*2.-1.));
        float crest = fract(t*2.7+.024*sin(15.*x+9.*y));
        float ring = (1.-smoothstep(.024,.085,abs(r-crest)))*(1.-crest);
        float mist = (1.-smoothstep(.01,.53,r))*(.56+.4*ripple);
        a = .6*ring + mist;
        colour = glint;
      }
      if(lane==1. && damp<=1.) {
        colour = vec3(.125,.078,.045);
        a = damp*.56;
      }
      gl_FragColor=vec4(colour*(.22+.78*light),a);
    }
  `,
}
