precision highp float;
varying vec2 vUV;
uniform sampler2D uRaw,uHalo1,uHalo2,uHalo3,uHalo4,uHalo5;
uniform vec2 uPixel;
uniform vec3 uTint;
uniform sampler2D uNoise;
uniform float uWarp;
uniform float uMode,uNow,uWave,uPower,uMotion,uDamage,uKick,uFlash,uHurt,uVelocity,uFade,uAspect,uCoarse;
vec3 film(vec3 x) {
  // A soft shoulder for emissive surfaces with a cool black point.
  x=max(vec3(0.),x)*.89;
  vec3 v=clamp((x*(2.51*x+.035))/(x*(2.43*x+.59)+.14),0.,1.);
  return pow(v,vec3(.45455));
}
float grain(vec2 uv){return fract(52.982*fract(dot(uv,vec2(.06711056,.00583715))));}
vec3 smoothEdges(vec2 uv){
  vec3 c=texture2D(uRaw,uv).rgb;
  vec3 t=texture2D(uRaw,uv+vec2(0.,uPixel.y)).rgb,b=texture2D(uRaw,uv-vec2(0.,uPixel.y)).rgb;
  vec3 r=texture2D(uRaw,uv+vec2(uPixel.x,0.)).rgb,l=texture2D(uRaw,uv-vec2(uPixel.x,0.)).rgb;
  vec3 av=(l+r+t+b)*.25;
  float strength=smoothstep(.012,.25,length(c-av))*.25;
  return mix(c,min(av,c*1.5+.18),strength);
}
// During a crossing the two poles of the optical field become adjacent.
// Separate the continuous observer clock from reversible local time.
vec3 foldLight(vec3 image,vec2 p,float radius,float amount){
  float theta=atan(p.y,p.x)*.15915494;
  float depth=1./(.18+radius);
  float lane=theta*3.+.062*depth*amount;
  float advance=uNow*.47*uMotion;
  vec2 a=texture2D(uNoise,vec2(lane,depth*.105+advance)).rg;
  vec2 b=texture2D(uNoise,vec2(lane*6.,depth*.087+advance*.79)).rg;
  float fog=clamp(.7*a.x+.5*b.y,0.,1.);
  float strand=pow(max(.01,fog),5.);
  float veil=smoothstep(.07,.94,amount);
  float edge=abs(radius-(.56-.47*amount+.014*(a.x-.4)));
  float shell=.004/max(.003,edge);
  float horizon=pow(max(.01,1.-smoothstep(0.,.83,radius)),6.);
  float spread=.8*smoothstep(.0,.7,radius)+.2;
  vec3 spun=mix(vec3(.22,.077,.020),vec3(.075,.37,.54),smoothstep(.22,.63,a.y));
  vec3 seam=mix(vec3(.7,.37,.16),vec3(.52,.93,1.48),b.x);
  vec3 light=spun*(.042+.48*fog+2.12*strand)*spread;
  light+=seam*(.041+shell*(.49+1.16*strand)+.22*exp(-edge*36.));
  light+=vec3(1.,.76,.47)*horizon*(.15+5.*amount*amount);
  light+=seam*.68*exp(-abs(p.y)*112.)*exp(-radius*6.)*amount;
  vec3 swept=texture2D(uRaw,vec2(.5)+p/vec2(uAspect,1.)*(1.-amount*.29)).rgb;
  image=mix(image,swept,.32*amount*uMotion);
  float cover=smoothstep(.33, .939,amount);
  vec3 result=image*(1.-cover)+light*veil;
  return mix(image*(1.-cover)+vec3(.015,.026,.049)*cover,result,uMotion);
}
void main(){
  vec2 c=vUV-.5,p=c*vec2(uAspect,1.);
  float d=length(p);
  float fracture=0.,split=0.;
  if(uWave>=0.){
    float ring=d-uWave*(.65+uAspect*.6);
    fracture=exp(-abs(ring)*21.);
    split=exp(-abs(ring)*9.);
  }
  float edge=dot(c,c)*2.;
  float speed=uVelocity*uMotion;
  float channel=(.00085*edge+split*.045*uMotion+.0017*speed+.012*uHurt*uMotion);
  float distort=(.056*fracture+uKick*.017+uPower*.018)*uMotion;
  vec2 uv=vUV+c*(distort-speed*.013*edge);
  if(uWarp>.0001){
    float bend=uWarp*uMotion*(.14+.61*edge);
    uv-=c*bend+vec2(c.y,-c.x)*bend*.35;
  }
  vec3 col=uCoarse>.5?texture2D(uRaw,uv).rgb:smoothEdges(uv);
  if(uCoarse<.5||channel>.003){
  col.r=mix(col.r,texture2D(uRaw,uv+c*channel).r,.7);
  col.b=mix(col.b,texture2D(uRaw,uv-c*channel).b,.7);
  }
  if(speed>.1){
    col=mix(col,(texture2D(uRaw,uv-c*speed*.034).rgb+texture2D(uRaw,uv-c*speed*.016).rgb)*.5,speed*edge*.6);
  }
  vec3 haze;
  if(uCoarse>.5){
    haze=texture2D(uHalo1,uv).rgb*.23+texture2D(uHalo3,uv).rgb*.56+texture2D(uHalo5,uv).rgb*.75;
  }else{
    haze=texture2D(uHalo1,uv).rgb*.14+texture2D(uHalo2,uv).rgb*.19+
      texture2D(uHalo3,uv).rgb*.26+texture2D(uHalo4,uv).rgb*.38+texture2D(uHalo5,uv).rgb*.57;
  }
  col+=haze*.59;
  col+=uTint*(fracture*.59+split*.08);
  float intensity=abs(uMode);
  vec3 tint=uMode<0.?vec3(.56,.22,1.):(uMode>1.5?vec3(1.,.46,.08):vec3(.15,.8,1.));
  if(intensity>.0){
    float v=dot(col,vec3(.27,.55,.18));
    col=mix(col,vec3(v)*tint,.45*edge+.095);
    col+=tint*edge*edge*.135;
  }
  col+=uHurt*edge*vec3(.65,.018,.004)+uFlash*vec3(.33,.72,.94)*(.32+edge)*(.28+.72*uMotion);
  col*=1.-smoothstep(.12,.9,edge)*.49;
  if(uWarp>.0001)col=foldLight(col,p,d,uWarp);
  col=film(col);
  col+=vec3(.5,.75,1.)*.009;
  col+=(grain(gl_FragCoord.xy+floor(uNow*13.))-.5)*.019;
  gl_FragColor=vec4(mix(col,vec3(.003,.009,.016),uFade),1.);
}
