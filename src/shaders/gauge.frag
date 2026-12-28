precision highp float;
varying vec3 w,n,local,alloy;
varying float id;
uniform vec4 uManifest;
uniform vec3 uSun,uEye,uTint;
uniform mat3 uLook;
uniform sampler2D uAlloy,uStars;
uniform float uFlash,uWake,uPower,uChime;
const float tau=6.28318531;
float line(float d,float thickness){
  float feather=max(.067,fwidth(d)*.54);
  return 1.-smoothstep(thickness-feather,thickness+feather,abs(d));
}
float rail(vec2 p,vec2 a,vec2 b) {
  vec2 s=p-a,l=b-a;
  return length(s-l*clamp(dot(s,l)/dot(l,l),0.,1.));
}
float digit(vec2 p,float value){
  int k=int(value+.5);
  int bits=k==0?63:k==1?6:k==2?91:k==3?79:k==4?102:k==5?109:k==6?125:k==7?7:k==8?127:111;
  float d=1.e4;
  vec2 x=vec2(1.11,0.),y=vec2(0.,.77);
  if((bits&1)!=0)d=min(d,rail(p,-x+vec2(0,2.54),x+vec2(0,2.54)));
  if((bits&2)!=0)d=min(d,rail(p,vec2(1.62,1.29)-y,vec2(1.62,1.29)+y));
  if((bits&4)!=0)d=min(d,rail(p,vec2(1.62,-1.29)-y,vec2(1.62,-1.29)+y));
  if((bits&8)!=0)d=min(d,rail(p,-x-vec2(0,2.54),x-vec2(0,2.54)));
  if((bits&16)!=0)d=min(d,rail(p,vec2(-1.62,-1.29)-y,vec2(-1.62,-1.29)+y));
  if((bits&32)!=0)d=min(d,rail(p,vec2(-1.62,1.29)-y,vec2(-1.62,1.29)+y));
  if((bits&64)!=0)d=min(d,rail(p,-x,x));
  return 1.-smoothstep(.146,.47,d);
}
void main(){
  vec2 xy=local.xy;
  float r=length(xy),a=atan(xy.y,xy.x)/tau;
  float turn=fract(.25-a);
  vec2 uv=xy*.0035+alloy.z*.15;
  vec4 etch=texture2D(uAlloy,uv);
  vec3 z=normalize(n+.081*vec3(etch.rg*2.-1.,0.));
  vec3 V=normalize(-w),L=normalize(transpose(uLook)*(uSun-uEye)*.00045+vec3(-.25,.57,1.));
  vec3 R=reflect(-V,z),d=uLook*R;
  vec3 sky=textureLod(uStars,vec2(.5+atan(d.x,-d.z)/tau,.5+asin(clamp(d.y,-1.,1.))/3.14159265),2.).rgb;
  int k=int(alloy.x+.5);
  bool brass=k==2||k==5||k==11;
  vec3 base=k==0?vec3(.098,.142,.208):k==1?vec3(.387,.435,.458):
    k==2?vec3(.77,.436,.126):k==3?vec3(.78,.724,.576):
    k==4?vec3(.012,.02,.035):k==5?vec3(1.,.58,.14):k==10?vec3(.049,.066,.091):
    k==11?vec3(.53,.21,.056):vec3(1.);
  vec3 emit=vec3(0.);
  if(k==7||k==8||k==9||k==12){
    base*=.18;
    emit=k==7?vec3(1.4,.296,.009):k==8?vec3(.071,1.13,1.79):k==9?vec3(1.78,.04,.014):vec3(1.09,1.18,1.28);
  }
  if(k==5&&id>1.5&&id<2.5)emit+=vec3(1.27,.417,.086);
  if(id>2.5&&id<3.5){
    float ripple=uChime*exp(-.088*abs(r-29.*uChime));
    emit+=vec3(2.1,1.04,.32)*(1.67*ripple+.51*uChime);
  }
  if(k==3){
    float stripe=170.*a;
    float marks=line(fract(turn*60.+.5)-.5,.096)*line(r-25.64,1.049);
    marks+=.88*line(fract(turn*12.+.5)-.5,.025)*line(r-24.65,1.74);
    marks+=.74*line(r-22.62,.136)+.81*line(r-23.01,.062);
    base*=1.-clamp(marks,0.,1.)*.945;
    base*=.937+.063*sin(stripe*32.+r);
  }
  if(id<.5&&k==0&&abs(xy.x)<11.26&&abs(xy.y+11.)<3.9&&local.z>8.72){
    float seat=clamp(floor(xy.x/5.63+2.),0.,3.);
    float serial=mod(floor(uManifest.x/pow(10.,3.-seat)),10.);
    float dash=digit(xy+vec2((1.5-seat)*5.63,11.),serial);
    base*=.167;
    emit+=mix(vec3(1.49,.54,.132),vec3(.246,1.432,1.67),uManifest.y)*dash;
  }
  float load=step(.0001,uManifest.w)*step(turn,uManifest.w);
  if(k==2&&r>37.03&&local.z>5.8)emit+=uTint*(.094+load*.56);
  float tooth=sin(454.*a+1.7*r);
  float ni=max(.012,dot(L,z)),nv=max(0.,dot(V,z));
  float rim=pow(1.-nv,3.);
  float spec=pow(max(0.,dot(R,L)),57.);
  float light=exp(-132.*abs(R.x-.21+.22*R.z))*.31+exp(-29.*abs(R.y+.43))*.48;
  vec3 color=base*(.243+.37*ni+.24*sky)*(.79+etch.b*.37)*alloy.y;
  if(brass)color*=1.+.081*tooth;
  float metal=k==4||k==3||k==10?.113:.628;
  color+=metal*(spec*vec3(1.62,.81,.42)+sky*sky*.43+rim*vec3(.126,.44,.72)+light)*(.3+base);
  color+=uWake*emit*(.94+uPower*.38)+uFlash*.28;
  gl_FragColor=vec4(color,1.);
}
