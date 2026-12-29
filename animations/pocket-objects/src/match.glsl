uniform float scale, slide, angle, drop, burn, charred, smoke, spark;

vec3 striker(vec2 p, float grit) {
  float d = length(vec2(p.x-clamp(p.x,-165.,165.),p.y))-111.;
  float ambient = exp(-length(p*vec2(.0016,.0023)));
  float diagonal = exp(-pow(abs(p.x*.002+p.y*.0023),2.));
  vec3 bg = vec3(.017,.029,.054)+vec3(.072,.075,.106)*diagonal;
  bg += ambient*vec3(.044,.021,.028);
  bg += (grit-.5)*.022;
  if(d<2.) {
    vec2 cell = abs(fract(vec2(p.x+p.y,p.x-p.y)/20.)-.5);
    float grid = smoothstep(.015,.117,min(cell.x,cell.y));
    float textureValue = noise2d(p*.47)*.44+grit*.71+noise2d(p*.15)*.22;
    vec3 strip = vec3(.275,.139,.09)*(.47+.56*grid)*(.33+.84*textureValue);
    strip *= 1.-.62*exp(-abs(d)*.12);
    bg = mix(strip,bg,smoothstep(-.8,.8,d));
  }
  float rim = (p.y+111.)/222.;
  return bg+vec3(.18,.19,.22)*rim*exp(-abs(d-1.)*.38);
}

// Heated gases travel vertically; turbulence is advected up the plume.
vec3 fire(vec2 p) {
  float h = clamp(-p.y/238.,0.,1.);
  float t = time*6.;
  vec2 wind = p*vec2(.025,.017)+vec2(0.,t);
  float n = turbulence(wind+2.*turbulence(wind*.65));
  float lean = h*(18.*sin(t+h*6.)+9.*cos(t*1.4+h*4.))+h*17.;
  float breadth = 61.*(1.-pow(h,1.42));
  float x = p.x-lean+(n-.5)*(12.+h*54.);
  float d = length(vec2(x,p.y*.155+14.))-breadth;
  float core = 1.-smoothstep(-18.,6.,d+(n-.5)*13.);
  float edge = exp(-max(0.,d)*.072);
  vec3 color = mix(vec3(1.,.24,.012),vec3(1.,.83,.12),core);
  color = mix(color,vec3(1.32,1.17,.96),1.-smoothstep(-34.,-12.,d));
  float base = smoothstep(-38.,-8.,p.y);
  color = mix(color,vec3(.76,.61,1.25),base);
  return color*edge*(1.-smoothstep(-8.,38.,p.y))*(1.-smoothstep(.84,1.,h));
}

vec3 stick(vec3 bg, vec2 p, float grit) {
  vec2 q = mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
  float ember = max(burn,spark);
  float wood = noise2d(q*vec2(1.3,.02))+.53*noise2d(q*vec2(.32,.009));
  float gradient = smoothstep(-19.,-8.,q.x)-.6*smoothstep(-8.,19.,q.x);
  float shade = .74+.22*gradient+.23*(wood-.72)-.15*step(9.,q.x);
  vec3 shaft = vec3(1.,.842,.615)*shade*(1.+.36*burn);
  float line = q.y-89.*charred-wood*13.;
  shaft = mix(vec3(.055,.022,.013)*wood,shaft,smoothstep(-13.,14.,line));
  shaft += vec3(1.,.143,.018)*exp(-abs(line)*.09)*ember;
  float edge = max(abs(q.x)-17.,-q.y);
  bg *= 1.-.34*exp(-max(edge,0.)*.075);
  bg = mix(shaft,bg,smoothstep(-.55,.55,edge));

  // A pitted, uneven phosphorus head with a glowing cap and a charred neck.
  float n = noise2d(q*.38)*.64+grit*.82+noise2d(q*.105)*.37;
  float head = length(vec2(q.x,q.y-clamp(q.y,-29.,13.)))-35.+.15*q.y+3.1*(n-.86);
  float highlight = exp(-length(q-vec2(-17.,-34.))*.047);
  float red = (.32+.57*n+.24*highlight-.0058*q.x)*(.57+.43*smoothstep(-1.,17.,-head));
  vec3 cap = vec3(.66,.074,.042)*red+vec3(.33,.23,.17)*highlight;
  cap += max(0.,n-1.15)*.39;
  vec3 ash = vec3(.075,.051,.048)*red*red;
  float heat = smoothstep(-20.,52.,-q.y+(n-.9)*33.);
  ash += (vec3(1.,.16,.017)*heat+vec3(.67,.65,.14)*max(0.,n-1.)*heat)*ember*1.2;
  ash += vec3(1.,.36,.04)*ember*exp(-abs(head+2.)*.45);
  cap = mix(cap,ash,charred);
  bg *= 1.-.3*exp(-max(head,0.)*.073);
  return mix(cap,bg,smoothstep(-.75,.55,head));
}

void main() {
  vec2 p = (gl_FragCoord.xy-size*.5)*vec2(1.,-1.)/scale;
  vec2 q = p-vec2(mix(-155.,155.,slide),drop-2.);
  float grit = noise2d(p);
  vec3 color = striker(p,grit);
  vec3 warm = vec3(1.,.404,.097);
  float r = length(q+vec2(-10.,73.));
  float absorption = 1.-.72*(1.-smoothstep(108.,113.,length(vec2(p.x-clamp(p.x,-165.,165.),p.y))));
  color += burn*warm*(.17*exp(-r*.002)+1.95*exp(-r*.009))*absorption;
  color += spark*warm*exp(-length(q+vec2(42.,-2.))*.028);
  if(burn>0. && abs(q.x)<196. && q.y<50. && q.y>-320.) {
    color += burn*fire(q);
  }
  if(smoke>0.) {
    vec2 s = p-vec2(155.,-52.);
    float h = max(0.,-s.y);
    vec2 flow = s*.017 + vec2(0.,time*2.);
    float swirl = turbulence(flow);
    float x = s.x+sin(h*.028-time*3.)*h*.17+(swirl-.5)*h*.74;
    float plume = exp(-abs(x)/(4.+h*.118))*(1.-smoothstep(0.,263.,h));
    color += vec3(.46,.54,.69)*plume*smoke*swirl*smoothstep(-7.,12.,h);
  }
  color *= 1.-.38*exp(-max(0.,length(q-vec2(20.,28.))-22.)*.02);
  color = stick(color,q,grit);
  color += vec3(1.,.42,.07)*burn*.4*exp(-length(q+vec2(0.,52.))*.024);
  gl_FragColor=vec4(color,1.);
}
