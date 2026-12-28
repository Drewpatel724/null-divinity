varying vec3 vLocal,vWorld,vNormal;
varying vec2 vUv;
varying float vPart;
uniform vec3 uEye;
uniform vec4 uGreeting;
uniform sampler2D uNoise;
uniform float uTime;

// ASTER_MONITOR

float oval(vec2 p,vec2 radius){
  vec2 x=p/radius;
  return exp(-dot(x,x));
}
vec3 faces(float child,vec3 n,vec3 eye,vec3 grain){
  vec2 face=vUv;
  float x=abs(face.x),y=face.y;
  vec2 p=vec2(x,y);
  float aa=clamp(.327*length(fwidth(face)),.002,.067);
  float blush=oval(p-vec2(.549,-.224),vec2(.329,.149));
  vec3 skin=mix(vec3(.447,.196,.119),vec3(.491,.241,.146),child);
  skin=mix(skin,vec3(.637,.165,.094),.36*blush);
  skin*=.923+.125*grain.r+.032*grain.b;
  float shine=0.;
  if(vLocal.z>.164+.112*child){
    float smile=.34+.66*uGreeting.z;
    // The eyelids close over the iris. The two passengers blink at
    // independent rates, even while the small arm is waving.
    float blink=abs(fract(uTime*(.189+.066*child)+.419*child)-.49);
    float awake=smoothstep(.003,.028,blink);
    float side=x-.398;
    float arch=1.-pow(clamp(abs(side)/(.172+.02*child),0.,1.),2.);
    float center=.026+.039*side+.011*smile;
    float lid=.058+.014*child;
    float open=awake*arch*lid;
    float d=abs(y-center)-open;
    float eyeMask=(1.-smoothstep(-aa,aa,d))*smoothstep(0.,.18,arch);
    vec2 offset=vec2(side-sign(face.x)*(.014*child+.01*sin(uTime*.84)),(y-center+.007)*1.24);
    float iris=length(offset);
    vec3 eyeColor=mix(vec3(.037,.054,.041),vec3(.398,.319,.254),smoothstep(.074-aa,.084+aa,iris));
    eyeColor=mix(vec3(.012,.008,.007),eyeColor,smoothstep(.039-aa,.051+aa,iris));
    eyeColor*=.754-.273*offset.y;
    skin*=1.-.293*oval(offset,vec2(.24,.154));
    skin=mix(skin,eyeColor,eyeMask);
    float lash=1.-smoothstep(.004,.014+aa,abs(y-center-open));
    skin*=1.-.84*lash*smoothstep(0.,.13,arch);
    shine=oval(offset-vec2(-.021,.021),vec2(.015+aa*.14))*eyeMask*.807;
    float brow=.201-.903*(side-.038)*(side-.038)+.014*smile;
    float width=.021+.012*(1.-smoothstep(-.1,.12,side));
    float hair=oval(vec2(side,y-brow),vec2(.238,width));
    skin=mix(skin,vec3(.052,.023,.014),smoothstep(.103,.73,hair));
    // Nose, cheek creases, philtrum and a small answering smile.
    skin*=1.-.201*child*smoothstep(.81,.915,grain.b)*blush;
    skin*=1.-.61*oval(p-vec2(.091,-.282),vec2(.043,.018));
    skin*=1.-.113*oval(p-vec2(.014,-.37),vec2(.037,.078));
    float corner=clamp(x/(.286+.029*child),0.,1.);
    float mouth=-.521+(.073+.033*child)*smile*corner*corner;
    float widthAt=1.-smoothstep(.221,.321+.038*child,x);
    float lips=oval(vec2(x,y-mouth+.008),vec2(.318,.058));
    skin=mix(skin,vec3(.428,.101,.092),.81*lips);
    skin*=1.-widthAt*.744*(1.-smoothstep(.006,.013+aa,abs(y-mouth)));
    skin*=1.-.19*oval(p-vec2(.282,-.449),vec2(.028,.034));
    skin+=vec3(.052,.015,.006)*oval(p-vec2(.053,-.547),vec2(.129,.018));
  }
  vec3 up=normalize(vec3(-.713,.657,.529));
  float bounce=.483+.47*max(dot(n,up),0.);
  float edge=pow(1.-max(0.,dot(eye,n)),2.);
  vec3 glow=vec3(.949,.511,.239)*edge;
  vec3 c=skin*vec3(1.063,.982,.91)*bounce+glow*vec3(.68,.711,.787);
  c+=vec3(1.,.853,.62)*shine;
  return c;
}

void main(){
  vec3 eye=normalize(uEye-vWorld);
  vec3 n=normalize(vNormal);
  if(dot(eye,n)<0.)n=-n;
  float rim=pow(1.-max(0.,dot(eye,n)),3.);
  vec3 sun=normalize(vec3(.305,.109,-1.));
  vec3 planet=normalize(vec3(0.,4.,-66.)-vWorld);
  vec3 ray=reflect(-eye,n);
  float key=max(0.,dot(n,sun)),sheen=max(0.,dot(ray,sun));
  float edge=pow(max(0.,dot(ray,planet)),18.);
  float sky=smoothstep(-.41,.61,ray.y);
  vec3 reflected=mix(vec3(.08,.157,.207),vec3(1.12,.897,.731),sky);
  float towers=abs(sin(ray.x*10.42+ray.z*20.1));
  reflected*=.798+.352*smoothstep(.71,.976,towers);
  reflected+=vec3(.39,.621,1.43)*edge;
  reflected+=vec3(1.21,.831,.542)*(1.63*pow(sheen,12.)+5.45*pow(sheen,105.));
  vec3 sunlit=vec3(1.314,.98,.739)*key+vec3(.138,.164,.204)*(.46+.388*n.y);
  sunlit+=vec3(.28,.45,.88)*max(0.,dot(n,planet));
  vec2 uv=vLocal.xy+vec2(.56,.91)*vLocal.z;
  vec3 grain=texture2D(uNoise,uv*vec2(.504,2.112)).rgb;
  float material=vPart;
  vec3 c;
  if(material>17.5){
    float parting=sin(vUv.x*6.2831853+.86);
    vec2 fibers=vec2(vUv.x+.059*vUv.y*parting,vUv.y*.082);
    vec3 hair=texture2D(uNoise,fibers*vec2(3.,1.)).rgb;
    float strands=.5+.5*sin(fibers.x*1241.29+hair.r*11.);
    float fill=.301+.237*hair.b+.663*hair.g+.151*strands;
    float band=exp(-63.*pow(abs(vUv.y-.463+parting*.3),2.));
    c=vec3(.036,.017,.01)*fill+vec3(.113,.061,.021)*band*fill;
    c+=vec3(.997,.501,.24)*rim*(.245+.389*hair.g);
    gl_FragColor=vec4(c,1.);
    return;
  }
  if(material>15.5){
    gl_FragColor=vec4(faces(step(16.5,material),n,eye,grain),1.);
    return;
  }
  if(material<2.5){
    vec2 cells=uv*vec2(4.68,9.43);
    vec2 d=abs(fract(cells)-.5);
    float visible=1.-smoothstep(.16,.557,length(fwidth(cells)));
    float seam=smoothstep(.46,.49,max(d.x,d.y))*visible;
    float rivet=(1.-smoothstep(.034,.074,length(d-.383)))*visible;
    vec3 coat=material<.5?vec3(.038,.070,.104):material<1.5?vec3(.766,.814,.864):vec3(1.04,.548,.183);
    float metal=material<.5?.083:material<1.5?.204:.601;
    c=coat*(sunlit*(1.-.5*metal)+reflected*(metal+.51*rim));
    c=mix(c,reflected*.57,rim*.4);
    c*=.86+.225*grain.g+.059*grain.b-.488*seam-.43*rivet;
    c+=vec3(.91,.71,.38)*.031*visible*step(.422,d.x)*step(d.x,.452);
  }else if(material<3.5){
    c=vec3(.141,1.559,2.67)*(.37+.63*uGreeting.w);
  }else if(material<4.5){
    c=vec3(2.437,1.141,.192);
  }else if(material<5.5){
    c=monitor();
  }else if(material<6.5){
    float l=.78+.21*cos(vUv.x*6.28)+.218*vUv.y;
    c=vec3(1.517,.921,.407)*(l+.092*grain.r);
  }else if(material<10.5||abs(material-13.)<.25){
    vec3 tint=material<7.5?vec3(.051,.134,.187):material<8.5?vec3(.877,.16,.031):
              material<9.5?vec3(.584,.248,.124):material<10.5?vec3(.051,.026,.018):vec3(.314,.255,.191);
    c=tint*(vec3(.172,.169,.202)+.261*sunlit);
    float backlight=.14+max(0.,n.y)*.37+rim*.696;
    c+=tint*vec3(1.194,.738,.429)*backlight;
    c+=vec3(1.2,.805,.314)*rim*.618;
    c*=.83+.171*grain.g+.094*grain.b;
    if(material<8.5){
      vec2 weave=vLocal.xy*vec2(419.,371.);
      float fiber=sin(weave.x+sin(weave.y)*1.7)*cos(weave.y);
      float detail=1.-smoothstep(2.,7.,length(fwidth(weave)));
      float fold=.5+.5*sin(vLocal.y*133.+2.7*sin(vLocal.x*19.)+grain.g);
      c*=.843+.193*fold+.114*fiber*detail;
    }
  }else if(material<11.5){
    c=vec3(.008,.037,.059)+reflected*vec3(.134,.241,.278)*(.31+.74*rim);
  }else if(material<12.5){
    c=vec3(.117,.062,.039)*(.41+grain.g)+vec3(.27,.124,.041)*rim;
  }else{
    c=vec3(3.,2.953,2.4)*(.62+.38*uGreeting.w);
  }
  gl_FragColor=vec4(c,1.);
}

