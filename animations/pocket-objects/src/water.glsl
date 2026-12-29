// A section through the cup, in normalized top-down coordinates. Inverse
// advection lets every point of the film be sampled, even when seeking backwards.
uniform sampler2D noiseMap;
uniform float clock, age, pour, tea, drain, spin, disturbance;
uniform vec2 focus, bag, origin;
varying vec2 vUv;
const float PI=3.14159265;
mat2 rot(float angle) {
  float c=cos(angle), s=sin(angle); return mat2(c,s,-s,c);
}
float sq(float x){return x*x;}
float gauss(float x){return exp(-x*x);}
float ramp(float x,float a,float b) {return smoothstep(a,b,x);}
vec2 field(vec2 p) {
  // The noise map stores the two components of a curl field.
  return texture2D(noiseMap,p).rg*2.-1.;
}
vec2 eddies(vec2 p,float t){
  vec2 a=field(p*.54+vec2(.128,.052)*t);
  mat2 r = mat2(1.21,-1.55,1.55,1.21);
  p=r*p; a+=.5*field(.54*p-.081*t+a*.07);
  p=r*p; a+=.24*field(.54*p+vec2(.092,-.073)*t+a*.12);
  return a;
}
vec2 whirl(vec2 p,vec2 c,float f,float a){
  vec2 d=p-c;return c+rot(a*exp(-f*dot(d,d)))*d;
}
float bouquet(vec2 p,float t) {
  // Leading bulbs of concentrated tea are pulled apart by paired vortices.
  float density=0.;
  for(int i=0; i<6; i++){
    float k=float(i);
    float s=sin(7.3*k+3.);
    float a=k*1.04719755 + .25*s + .026*t;
    float phase = smoothstep(.0,.83,t+s*.084);
    vec2 q=rot(a)*p;
    float speed=.54+.06*cos(k*4.);
    vec2 u=q-vec2(phase*speed,0.);
    float rad= .045 + phase*(.143+s*.02)+.036*ramp(t,.7,2.75);
    vec2 z=u/rad;
    float focal=dot(z,z);
    float plume=exp(-focal*1.13);
    vec2 tail=(q-vec2(.48*speed*phase,0.))/vec2(.328,.11+.025*s);
    float thread=exp(-dot(tail,tail)*1.5);
    float fin= (1.-ramp(focal,.35,1.12)) * .19;
    density+= (plume*1.06 + thread*.39 + fin)*(.96+.17*s);
  }
  return min(1.,density);
}
float windowLight(vec2 p) {
  vec2 w=rot(.19)*(p-vec2(-.266,-.421));
  w*=1.+vec2(.22,-.12)*w.y;
  float blur=.012;
  vec2 b=abs(w);
  float edge=(1.-smoothstep(.185-blur,.185+blur,b.x))*(1.-smoothstep(.272-blur,.272+blur,b.y));
  float sash=smoothstep(.008,.026,b.x)*smoothstep(.004,.025,abs(b.y-.086));
  return edge*sash*(1.-ramp(b.y,.10,.39))*(1.-.56*ramp(w.y,-.1,.275));
}
void main(){
  vec2 p=vec2(vUv.x-.5,.5-vUv.y)*2.0;
  float r=length(p);
  if(r>1.) discard;
  float light=dot(p,vec2(.55,.81));
  // White glazed interior, with the shadow of the lip and a warm bounce.
  vec3 glaze=vec3(.946,.947,.951)+.063*light-.018*r*r;
  glaze+=.049*gauss(r*3.9)+.019*gauss((r-.78)*8.);
  glaze-=.070*gauss((r-.985)*13.)+.055*gauss((r-.925)*6.)*(1.-light);
  glaze+=.055*ramp(r,.959,1.);
  float tt=max(0.,age), mixT=max(0.,pour);
  float lifted = ramp(age,-.15,.3);
  float sink=ramp(drain,0.,1.);
  vec2 level=p-vec2(0.,.13*sink);
  float waterRadius= .993*(1.-sink);
  level.y/=1.-.19*sink;
  float rr=length(level);
  float depth=(waterRadius-rr);
  float inside=smoothstep(-.003,.014,depth);
  float swirl=spin*exp(-1.55*r*r);
  float impact=length(p-bag);
  float ripples=sin(49.*impact-20.*tt)*gauss((impact-.2-.84*tt)*4.3)*gauss((tt-.18)*2.);
  float dp=length(p-origin);
  float ring=sin(47.*dp-24.*mixT)*gauss((dp-.3)*2.0)*ramp(pour,-.05,.2)*(1.-ramp(pour,.48,1.22));
  float gesture=length(p-focus);
  float wave=disturbance*sin(40.*gesture-clock*14.)*exp(-gesture*4.);
  vec2 n=eddies(p*.6+vec2(.56,.3),clock*.35);
  vec2 q=rot(-swirl-sink*(1.-rr)*1.18-.035*tt)*level;
  q=q/(1.-sink*.77);
  // A few small rotating currents, with independently advected fine detail.
  float vorticity=ramp(tt,.31,2.56);
  float fogT=min(tt,8.)*.37+clock*.048;
  q+=n*(.060+.075*vorticity);
  q=whirl(q,vec2(-.42,-.30),6.9,2.96*vorticity);
  q=whirl(q,vec2(.35,.32),7.,-2.46*vorticity);
  q=whirl(q,vec2(-.25,.46),12.,1.94*vorticity);
  q=whirl(q,vec2(.34,-.42),13.,2.2*vorticity);
  vec2 f=eddies(q*.97,fogT);
  vec2 bend=q+(.034+.115*vorticity)*f;
  vec2 high=eddies(bend*1.95+.17*f,-fogT*.46);
  bend+=high*.035*vorticity;
  float wisps=bouquet(bend,tt);
  wisps=.64*wisps+.36*bouquet(mix(bend,q,.62)+f*.025,tt-.13);
  float frost = ramp(tt,.22,1.41);
  float tint = ramp(tt,.00,.55)*(.24+.76*ramp(tt,.2,1.4));
  float smoke = clamp(wisps*(.988-.30*frost)+.065*f.x+.07*high.y,0.,1.);
  // Depth attenuation of light passing through tea above a white cup.
  vec3 pale, rich;
  if (tea<.5) {pale=vec3(.315,.474,.918);rich=vec3(.064,.076,.523);}
  else if(tea<1.5) {pale=vec3(.832,.565,.294); rich=vec3(.348,.076,.031);}
  else {pale=vec3(.956,.355,.385);rich=vec3(.47,.014,.105);}
  float pigment=ramp(tt,.042,.55)*smoke;
  vec3 water=mix(glaze,pale,tint);
  water=mix(water,rich,clamp(pigment+.152*frost,0.,1.));
  if(pour>0.) {
    // Trace the stream back through a counter-rotating pair. Fine filaments
    // retain their sharp boundaries longer than the bulk colour change.
    float flow=ramp(mixT,0.,1.13);
    vec2 v=rot(-swirl-.093*mixT)*level/(1.-.69*sink)-origin;
    v+=n*.067;
    v=whirl(v,vec2(-.27,.23),9.,-3.57*flow);
    v=whirl(v,vec2(.24,-.14),13.,2.89*flow);
    vec2 w=eddies(v*1.35+vec2(.2,.4),clock*.29);
    v+=.186*w*flow;
    vec2 features=eddies(v*3.3+w*.13,-clock*.18);
    v+=.067*features*flow;
    if (tea>.5 && tea<1.5){
      vec2 line=rot(.61)*v;
      float across = line.y+.062*sin(line.x*18.+clock*1.8);
      float breadth=.039+.084*flow+.046*features.x;
      float distanceToMilk=length(vec2(line.x/(.076+.67*flow),across/max(.025,breadth)));
      float stream=(1.-ramp(distanceToMilk,.51,1.42))*.82 + .24*gauss(distanceToMilk*.48);
      float clouds=gauss(distanceToMilk*.48)*(.46+.33*w.x);
      float veil=clamp((flow*.32+clouds*.62+stream*.67)*ramp(pour,0.,.16),0.,1.);
      water=mix(water,vec3(1.,.947,.847),veil);
      water=mix(water,vec3(.835,.659,.517),ramp(pour,.72,1.96)*.38);
    } else {
      float acid=length(v)-.115*w.x-.119*features.y;
      float stain=1.-ramp(acid,-.15+flow*.94,.14+flow*1.32);
      vec3 fresh=tea<.5?vec3(.856,.212,.843):vec3(1.,.516,.249);
      vec3 deep=tea<.5?vec3(.36,.067,.667):vec3(.758,.054,.168);
      float insideInk=.21+.59*smoke+.13*w.x+.135*features.x-.15*stain;
      vec3 changed=mix(fresh,deep,clamp(insideInk,0.,1.));
      water=mix(water,changed,ramp(pour,0.,.14)*clamp(stain+.28*flow,0.,1.));
    }
  }
  // Soft light from the window, reflected and slightly refracted at the lip.
  water+= (.069*light+.022*f.x+.012*high.x)*tint;
  water+=vec3(.048,.033,.005)*tint*gauss((rr-.82)*6.);
  water=mix(water,glaze,ramp(sink,.0,1.)*.56);
  water+=.066*(ripples*lifted+.53*ring+wave)*(1.-ramp(r,.74,1.));
  float rumple=(ripples*lifted+.52*ring+wave)*.018;
  vec2 distorted=p+(.006+.015*tint)*f+.011*n+vec2(rumple,-rumple*.76);
  float reflection=windowLight(distorted);
  water=mix(water,vec3(1.),reflection*(.41-.17*tint));
  float meniscus=.31*gauss((depth-.018)*48.)+.053*gauss((depth-.068)*15.);
  water=mix(water,vec3(.99,.989,.995),meniscus);
  water-=.048*gauss((depth-.039)*49.);
  vec3 c=mix(glaze,water,inside);
  c-=.105*sin(PI*sink)*gauss((depth+.037)*11.);
  c+=.13*sin(PI*sink)*gauss((depth-.014)*65.);
  c-=max(0.,(.06-.127*light))*gauss((depth-.042)*12.)*inside;
  c+=.034*gauss((depth-.006)*126.);
  c=mix(c,mix(glaze,pale,.51),gauss((r-.967)*137.)*sin(PI*sink)*.8*tint);
  c=mix(c,vec3(.969,.973,.981),ramp(r,.972,1.));
  gl_FragColor=vec4(c,1.);
}
