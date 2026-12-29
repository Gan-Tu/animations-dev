// Emboss the gauze threads on top of the three loose leaf textures.
varying vec2 vUv;
varying float fold, lightness;
uniform sampler2D textureAtlas;
uniform float tea, wet, depth;
void main(){
  vec2 p=vUv-.5, q=abs(p);
  float edge=max(q.x,q.y);
  float stitches=smoothstep(.403,.434,edge);
  vec2 g=vec2(cos(p.y*260.+fold*4.),sin(p.x*260.+fold*3.));
  vec2 pattern=sin(p*336.+fold*2.);
  float mesh=pow(max(0.,max(g.x,g.y)),5.);
  vec2 sampleUV=vec2((tea+.5+p.x*.94)/3., .5+p.y*.46);
  vec3 leaves=texture2D(textureAtlas,sampleUV).rgb;
  float sag=pow(max(0.,1.-edge*2.),.45);
  float lump=pow(max(0.,(1.-p.x*p.x*4.)*(1.-p.y*p.y*4.)),.5);
  vec3 fabric=mix(vec3(.98,.966,.94),vec3(.941,.925,.883),wet*.84);
  vec3 color=mix(leaves*1.06,fabric,.106+.16*mesh+.06*pattern.x*pattern.y);
  color+=.17*fold+.05*lump;
  color=mix(color,fabric,stitches*.956);
  color+=stitches*(.075*pattern.x*pattern.y-.15*smoothstep(.438,.45,edge)+.19*smoothstep(.458,.5,edge));
  color=mix(color,vec3(1.),.24*exp(-pow(abs(edge-.424)*124.,2.)));
  color+=(lightness-.72)*.13+.22*stitches*fold;
  vec3 dye=tea<.5?vec3(.06,.135,.5):tea<1.5?vec3(.48,.21,.059):vec3(.51,.062,.107);
  color=mix(color,dye,wet*.061+depth*.35);
  float alpha=mix(.97,.82,stitches)-.21*depth;
  gl_FragColor=vec4(color,alpha);
}
