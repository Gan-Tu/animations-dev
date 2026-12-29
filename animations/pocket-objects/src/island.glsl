uniform sampler2D coast, relief;
uniform float high, dusk, dark;
void main() {
  vec2 p = (vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)/size)*vec2(400.,880.);
  p.y-=115.;
  vec2 uv = vec2(p.x/400.,1.-max(-p.y*.39,p.y)/765.);
  vec3 paint = texture2D(coast,uv).rgb;
  float sea = smoothstep(.0,.22,paint.b-paint.r);
  float wave = turbulence(p*vec2(.05,.21)+vec2(.48,-.85)*time);
  float ripple = turbulence(p*vec2(.063,.41)+vec2(-.78,-1.08)*time);
  float chop = wave+ripple-1.;
  vec2 drift = vec2(chop, wave-.5)*vec2(.008,.003);
  vec3 col = texture2D(coast,uv+drift*sea).rgb;

  // The sandbar is higher in the middle. Move the waterline over its relief
  // and break the foam into smaller fronts as they reach the beach.
  float height = texture2D(relief,uv).r;
  float level = high*1.47-.29 + .14*chop + .032*sin(p.y*.26+time*2.35);
  float flood = level-height;
  float edge = p.y-548.+24.*sin(.021*p.x)-11.*chop;
  float shore = smoothstep(171.,193.,p.y)*(1.-smoothstep(-6.,3.,edge));
  float reach = 1.-smoothstep(180.,253.,p.x-22.*chop)*smoothstep(354.,443.,p.y);
  float depth = shore*reach*smoothstep(-.04,.1,flood)*smoothstep(0.,.33,high);
  vec2 swells = vec2(.05+.48*uv.x,.971+.026*sin(p.y*.062+1.3*chop+.26*time));
  vec3 water = texture2D(coast,swells+drift).rgb;
  water += vec3(.11,.32,.21)*height*(1.-high*.56)+.12*chop;
  float shallows = smoothstep(.0,.7,height);
  col = mix(col,water,depth*min(1.,1.-sea*.67+shallows*.65));
  col += vec3(.69,.8,.75)*smoothstep(.65,1.,high)*smoothstep(.3,.72,ripple)
    *exp(-abs(shore-.51)*6.)*reach*(1.-sea);
  float surf = exp(-abs(flood)*27.)+.45*exp(-abs(flood+.14)*45.);
  col += vec3(.86,.95,1.)*surf*shore*smoothstep(.1,.34,high)*ripple;
  float ocean = max(depth,sea);
  col += ocean*(.042*chop+.22*smoothstep(.41,.74,chop));

  // Warm slanting light gives way to a cool moon path on the water.
  float side = smoothstep(-45.,410.,p.x+70.*chop);
  float reflection = exp(-abs(p.x-351.+33.*chop)*.037)*ocean;
  vec3 midnight = vec3(.043,.123,.26)+vec3(.16,.28,.5)*col.g+col*.13;
  midnight *= .41+.74*smoothstep(.025,.59,col.g);
  midnight += reflection*vec3(.9,.83,.72)*smoothstep(.07,.5,chop);
  col = mix(col,midnight,dark);
  float sunset = side*(.035+ocean*(.43+.27*chop+.34*reflection));
  col = mix(col,vec3(.024,.042,.14)+col*vec3(.75,.47,.52)+vec3(1.,.35,.15)*sunset,dusk*.93);
  float lantern = length(p-vec2(285.,482.));
  col += (vec3(1.,.49,.15)*exp(-lantern*.052)+vec3(1.3,1.,.68)*exp(-lantern*.15))*dark;
  col *= .69+.31*smoothstep(6.,108.,p.y);
  col = mix(col,vec3(.008,.051,.087),smoothstep(572.,766.,p.y)*.89);
  gl_FragColor=vec4(col,1.);
}
