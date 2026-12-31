// A continuous pear-shaped coat beneath a layer of individually groomed
// tapered filaments. Lighting is baked into the varying in display space.
uniform float apricot;
varying vec3 tint;
#ifdef FILAMENT
  attribute vec3 root;
  attribute vec4 randoms;
#endif

void main() {
  #ifdef FILAMENT
    vec3 n=root;
  #else
    vec3 n=position;
  #endif
  float waist=1.-.16*n.y;
  vec3 p=n*vec3(65.*waist,70.+5.*min(0.,n.y),57.*waist);
  vec3 normal=normalize(normalMatrix*normalize(n+vec3(0.,.16*(1.-n.y*n.y),0.)));
  vec3 view=(modelViewMatrix*vec4(p,1.)).xyz;
  float light=clamp(.47+.41*normal.y-.16*normal.x,0.,1.);
  float edge=pow(max(0.,1.-abs(normal.z)),2.);
  float sun=max(0.,normal.y*.6-normal.x*.78);
  vec3 cream=mix(vec3(.80,.695,.66),vec3(.989,.95,.924),light);
  vec3 peach=mix(vec3(.85,.352,.067),vec3(1.,.58,.185),light);
  peach=mix(peach,vec3(1.,.742,.51)*(.86+.14*light),1.-smoothstep(-.41,.16,n.y));
  vec3 col=mix(cream,peach,apricot);
  col+=vec3(.17,.125,.08)*sun*sun*(.28+edge);
  col+=vec3(.17,.172,.15)*edge*(.3+sun);
  col+=vec3(.028,.059,.09)*pow(max(0.,normal.y),6.);
  float socket=length(vec2(abs(p.x)-17.,p.y-22.));
  float cheek=1.-smoothstep(2.,17.,socket);
  col-=step(0.,p.z)*cheek*mix(.105,.16,apricot);
  #ifdef FILAMENT
    float t=position.y;
    vec3 jitter=randoms.xyz-.5;
    vec3 comb=normalize(vec3(n.x,n.y-.30,-.13)+jitter*.43);
    float lengthScale=5.+8.*randoms.w;
    float shortHair=mix(1.,.48,cheek);
    vec3 tip=mat3(modelViewMatrix)*((n*.36+comb*.79+jitter*.29)*lengthScale*shortHair);
    vec2 side=normalize(vec2(-tip.y,tip.x)+vec2(.0001));
    float thickness=.27+.68*randoms.z;
    view+=tip*t;
    view.xy+=side*position.x*thickness;
    col+=jitter.x*.068+jitter.y*.033+.032*t;
    col+=edge*vec3(.046,.032,.04);
  #else
    col-=.016;
  #endif
  tint=col;
  gl_Position=projectionMatrix*vec4(view,1.);
}
