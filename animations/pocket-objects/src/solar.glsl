// Coordinates in the plane of the switch, +y downward.
uniform float scale, slide, daylight, collapse, flash, spin;

vec3 track(vec2 p, float day) {
  vec2 q = vec2(p.x-clamp(p.x,-171.,171.),p.y);
  float d = length(q)-133.;
  vec2 normal = q/max(1.,length(q));
  float light = dot(normal,vec2(.54,.84));
  float rough = noise2d(p*.91) + noise2d(p*.23) - 1.;
  vec3 base = mix(vec3(.057,.084,.158),vec3(.934,.904,.837),day);
  float shadow = length(vec2(q.x-14.,q.y-25.))-133.;
  vec3 inside = base*(1.-.52*smoothstep(-15.,12.,shadow));
  inside *= 1.-.16*exp(d*.032)*step(d,0.);
  inside += mix(vec3(.021,.026,.048),vec3(.16,.16,.145),day)
      *max(0.,light)*exp(-abs(d+6.)*.07);
  vec3 color = mix(inside,base,smoothstep(-2.,2.,d));
  color += (light*.11+.018)*exp(-abs(d-1.)*.39);
  color += vec3(.076,.085,.12)*max(0.,light)*exp(-abs(d-3.)*.113);
  color -= base*.034*length(p/550.);
  return color + rough*mix(.009,.027,day);
}

vec3 sun(vec3 bg, vec2 p, float radius) {
  float r = length(p)/radius;
  vec3 gold = vec3(1.,.39,.045);
  bg *= 1.-.32*exp(-abs(length(p-vec2(7.,18.))-radius)*.035);
  if (r>1.6) return bg;
  float t = time*.24;
  vec2 uv = p/radius;
  uv *= 1.24-.36*sqrt(max(0.,1.-r*r));
  float gas = turbulence(uv*5.+t);
  vec2 flow = uv*22.+vec2(t,0.)+2.4*gas;
  float surface = turbulence(flow)+.47*noise2d(flow*3.-t)+.25*noise2d(flow*7.+t);
  float heat = .97*surface + .51*gas - .63*r*r;
  vec3 ball = mix(vec3(.93,.36,.032),vec3(1.,.72,.16),smoothstep(.2,.85,heat));
  ball = mix(ball,vec3(1.09,1.,.69),smoothstep(.72,1.42,heat));
  ball += .35*smoothstep(1.24,1.49,heat)+.13*exp(-abs(r-.985)*60.);
  vec3 corona = gold*(.95+surface*.65);
  bg = mix(bg,corona,clamp((.28+gas*.66)*exp(-max(0.,r-1.)*12.),0.,1.));
  return mix(bg,ball,1.-smoothstep(.985,1.01,r));
}

// Lensed rear arc, photon ring, and a brighter foreground band crossing
// the shadow. The thin filaments orbit at different angular velocities.
vec3 horizon(vec3 bg, vec2 p) {
  vec2 q = mat2(.962,-.273,.273,.962)*p;
  float r = length(q);
  vec3 amber = vec3(1.,.66,.29);
  bg += amber*(.24*exp(-r*.006)+.32*exp(-abs(r-55.)*.034));
  if(r>148.) return bg;
  float a = atan(q.y,q.x);
  float orbit = time*1.8;
  float ring = abs(r-45.);
  float filament = noise2d(vec2(r*1.2,2.*sin(a-orbit)));
  float belt = smoothstep(45.,54.,r)*(1.-smoothstep(54.,69.,r));
  float light = 2.3*exp(-ring*1.04)+.62*exp(-abs(r-52.)*.68)
    + belt*(.08+.61*filament*filament)*(.72-.46*sin(a));
  bg = mix(vec3(.027,.012,.005),bg,smoothstep(42.,46.,r));
  float x = q.x/111.;
  float edge = sqrt(max(0.,1.-x*x));
  float bend = exp(-x*x*2.75);
  float back = q.y+(28.+48.*bend)*edge;
  float front = q.y-(29.-13.*bend)*edge;
  float speed = sin(3.*a - orbit);
  float beam = 1.35+.85*sin(2.*a+orbit);
  float side = smoothstep(.02,.72,x);
  float fade = 1.-smoothstep(.68,1.12,abs(x));
  float stream = min(abs(front)*1.91,abs(back));
  float bands = noise2d(vec2(stream*.54+speed,4.*x-orbit));
  float rays = (.36+bands*bands*1.81)*exp(-stream*.12)
       + .37*exp(-abs(stream-9.)*.7) + .16*exp(-abs(stream-15.)*.8);
  light += fade*(.52+side*1.1)*rays;
  light += fade*beam*.71*exp(-abs(front)*.78);
  light += 1.7*exp(-length((q-vec2(63.,17.))*vec2(.064,.125)));
  vec3 emission = mix(amber,vec3(1.,.96,.84),smoothstep(.4,2.,light));
  return bg+emission*light;
}

void main() {
  vec2 p = (gl_FragCoord.xy-size*.5)*vec2(1.,-1.)/scale;
  vec2 q = p-vec2(mix(-171.,171.,slide),0.);
  float r = length(q);
  float maxR = length(size/scale*.5)+192.;
  float edge = r-daylight*maxR;
  float flare = 0.;
  if(daylight>0. && daylight<1.) {
    float a = atan(q.y,q.x);
    edge += sin(a*3.+spin)*18.+cos(a*5.-spin)*9.
      + 17.*(turbulence(q*.026-time*3.)-.5);
    flare = 2.4*exp(-abs(edge)*.13)+.61*exp(-abs(edge)*.025);
  }
  float day = daylight==0. ? 0. : 1.-smoothstep(-3.,4.,edge);
  vec3 col = track(p,day);
  vec3 gold = vec3(1.,.48,.16);
  col += gold*flare;
  float k = 1.-.75*collapse;
  vec2 local = q/k;
  float star = smoothstep(.1,.85,slide);
  if(star<1.) col = mix(col,horizon(col,local),1.-star);
  if(star>0.) col = mix(col,sun(col,local,96.),star);
  col += flash*(gold*1.5*exp(-r*.011) + vec3(2.8,2.65,2.1)*exp(-r*.026));
  gl_FragColor=vec4(col,1.);
}
