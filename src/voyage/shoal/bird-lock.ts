import * as T from 'three'
import {Form} from '../../harbour-form'
import {shapes,q} from '../../forge'
import {V,smooth,clamp} from '../../math'
import type {FrameContext} from '../types'
import {livery,Paint as M,Yard} from './yard'
import {opening,firstKnock,secondKnock} from './ward'

const sides=[-1,1]
const {x:width}=opening
const center=1.278
const paneW=.947,paneH=.398
export const honey=V(2.64,.89,.126),blue=V(.055,1.669,3.17),rose=V(3.01,.141,.028)

// A double skinned transfer lock on the port ward. The service mouth is
// recessed. The shutter tracks continue behind its two ceramic cheeks.
function housing(ctx:FrameContext){
  const f=new Yard(303)
  f.skin([[-4.03,0,.637,1.98,1.53],[-2.39,0,.531,2.098,1.536],
    [-1.08,0,.531,2.036,1.514],[-.871,0,.531,1.874,1.412]],M.Nickel,M.Rib,.86)
  f.box(V(0,0,-.822),2.15,1.21,.118,M.Night)
  f.box(V(0,center,-.727),2.02,.886,.245,M.Night)
  for(const sign of sides){
    const box=(x:number,y:number,z:number,w:number,h:number,d:number,id:M,brightness=1)=>
      f.box(V(x*sign,y,z),w,h,d,id,brightness)
    box(1.49,.025,-.446,.916,1.76,.826,M.Enamel)
    box(1.414,1.317,-.556,.936,1.132,.953,M.Nickel)
    box(1.884,.477,-.308,.199,2.983,.749,M.Rib)
    box(1.869,.453,.089,.071,2.973,.043,M.Gold)
    for(const y of [-.778,.73,1.825]){
      box(1.884,y,.087,.237,.16,.127,M.Nickel)
      box(1.884,y,.154,.077,.077,.024,M.Night)
      box(1.884,y,.171,.05,.052,.023,M.Gold)
    }
    box(1.392,1.321,-.071,.615,.989,.138,M.Enamel)
    box(1.376,1.624,.009,.39,.228,.079,M.Night)
    for(let j=0;j<3;j++)box(1.376,1.559+.064*j,.047,.319,.027,.029,j===1?M.Gold:M.Amber,.36)
    box(1.454,.026,-.028,.624,1.27,.122,M.Night)
    box(1.428,-.456,.044,.481,.215,.087,M.Rib)
    for(let j=0;j<5;j++)box(1.273+.08*j,-.479,.088,.05,.151,.027,j<3?M.Enamel:M.Nickel)
    box(1.436,.454,.044,.421,.11,.056,M.Rib)
    box(1.436,.454,.086,.361,.054,.035,M.White,.46)
    for(const [r,z,id] of [[.204,.093,M.Rib],[.154,.148,M.Gold],[.112,.17,M.Night],[.061,.201,M.Nickel]]){
      f.cylinder(V(1.375*sign,1.143,z-.105),V(1.375*sign,1.143,z),r,r*.937,8,id)
    }
    box(1.375,1.143,.225,.252,.025,.088,M.Enamel)
    // Pressure flanges, ceramic gaskets and the cavity's indicator combs.
    box(width+.058,0,-.254,.113,1.437,.676,M.Rib)
    box(width+.081,0,.103,.059,1.458,.037,M.Gold)
    box(.995,center,-.223,.098,.976,.574,M.Rib)
    box(.994,center,.084,.029,.895,.028,M.Gold)
    for(let j=0;j<5;j++){
      box(width,-.023,-.253-.119*j,.027,1.08,.049,M.Oxide)
      box(.994,center-.341+j*.171,.104,.059,.052,.023,M.Nickel)
    }
    for(const y of [-.807,.669,1.829]){
      for(let j=0;j<4;j++)box(.236+.391*j,y,.081,.037,.049,.038,M.Night)
    }
    for(let j=0;j<5;j++){
      const a=V((.749+j*.183)*sign,-.969,.074)
      f.beam(a,a.clone().add(V(.098*sign,.146,0)),.096,j%3?M.Gold:M.Rib,.026)
    }
  }
  for(const [y,h] of [[-.808,.476],[.725,.31],[1.869,.386]]){
    f.box(V(0,y,-.449),2.077,h,.89,M.Rib)
    f.box(V(0,y,.019),2.372,h*.714,.084,M.Enamel)
    f.box(V(0,y-h*.376,.049),2.288,.043,.047,M.Gold)
  }
  for(const y of [-.679,.622]){
    f.box(V(0,y,.063),2.261,.124,.113,M.Night)
  }
  f.box(V(0,1.87,.081),1.801,.17,.056,M.Nickel)
  for(let j=-3;j<=3;j++)f.box(V(j*.23,1.87,.117),.168,.046,.024,j?M.Gold:M.White,.39)
  f.box(V(0,-.888,.076),1.251,.128,.054,M.Rib)
  for(let i=0;i<9;i++)f.box(V((i-4)*.103,-.888,.111),.057,.026,.018,i===4?M.White:M.Gold,.62)
  return f.mesh('Aster • Transfer lock',livery(ctx))
}

enum Part {Frame,Seal,Led,Wall,Sleeve,Cuff,Gauntlet,Stitch}
function mechanisms(){
  const f=new Form()
  const {Frame,Seal,Led,Wall,Sleeve,Cuff,Gauntlet,Stitch}=Part
  for(const side of sides){
    const x=side*width*.5
    f.box(Frame,V(x,0,-.138),V(width,1.172,.113),undefined,side)
    f.box(Seal,V(.039*side,0,-.077),V(.078,1.133,.023),undefined,side)
    f.box(Seal,V(x,.403,-.072),V(.842,.029,.027),undefined,side)
    f.box(Seal,V(x,-.417,-.072),V(.842,.029,.027),undefined,side)
    f.box(Led,V(side*1.059,0,.122),V(.037,1.102,.053))
    f.box(Led,V(0,side>0?.622:-.679,.123),V(1.968,.041,.025))
    for(const k of sides){
      for(let j=0;j<2;j++){
        f.beam(Led,V(side*(1.259+j*.237),0,.097),V(side*(1.416+j*.237),k*.226,.097),.047,.031)
      }
    }
    for(let j=0;j<4;j++)f.box(Led,V(side*1.021,0,-.113-.143*j),V(.027,.718,.031))
  }
  f.box(Wall,V(0,center,-.579),V(1.939,.855,.035))
  // The child's left glove matches the one on the dispatch launch. The
  // convex inspection port magnifies its image. Give each finger a separate
  // bend and pad, so all five flatten against the same plane in sequence.
  f.pipe(Sleeve,V(.036,-.392,-.173),V(0,-.046,-.016),.064,.044,9,2)
  f.pipe(Cuff,V(.007,-.102,-.04),V(0,-.054,-.018),.053,.051,10,2)
  f.pipe(Stitch,V(0,-.064,-.025),V(0,-.044,-.015),.053,.049,10,2)
  const palm=new T.SphereGeometry(.5,12,8)
  f.part(Gauntlet,palm,V(0,0,-.023),V(.114,.124,.054),q(0,0,-.064),2)
  // Soft reinforcement strips follow the creases of the palm.
  f.part(Stitch,palm,V(-.027,-.014,-.002),V(.029,.054,.014),q(0,0,-.39),2)
  f.part(Stitch,palm,V(.026,-.016,-.002),V(.025,.046,.014),q(0,0,.27),2)
  f.part(Stitch,palm,V(.002,.017,.001),V(.064,.017,.009),q(0,0,-.079),2)
  palm.dispose()
  const digit=(base:T.Vector3,tip:T.Vector3,r:number,index:number)=>{
    const middle=V().lerpVectors(base,tip,.53)
    f.pipe(Gauntlet,base,middle,r,r*.86,7,index)
    f.pipe(Gauntlet,middle,tip,r*.87,r*.694,7,index)
    f.pipe(Stitch,middle,V().lerpVectors(middle,base,.135),r*.9,r*.919,7,index)
    f.part(Gauntlet,shapes.gem,tip,V(1.48,1.57,1.468).multiplyScalar(r),undefined,index)
  }
  digit(V(-.032,-.015,-.018),V(-.088,.039,-.012),.021,3)
  for(let i=0;i<4;i++){
    const k=i-1.5
    digit(V(.024*k,.024,-.016),V(.041*k,.123-.013*k*k-.006*k,-.007),.015,4+i)
  }
  return f.geometry()
}

const vertexShader=`
attribute vec2 section;
uniform vec4 uTouch;
varying vec3 vLocal,vNormal,vFabric,vView;
varying float vPart;
void main(){
  float tag=section.y;
  vec3 p=position,n=normal;
  if(abs(tag)==1.)p.x+=tag*1.059*(1.-uTouch.x);
  if(tag>1.){
    float stroke=uTouch.y;
    float tip=smoothstep(.017,.126,p.y);
    float tap=uTouch.z;
    float curl=(1.-stroke)*(1.03+.047*tag)+tap*.21;
    p.z-=tip*(.012+curl*.09)*(1.-stroke)+.023*tap*tip;
    p.y-=tip*curl*.054+.022*tap;
    p.x+=.007*tap;
    p.x*=1.-.267*(1.-stroke);
    float a=-.51*(1.-stroke)+.092*uTouch.w;
    mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
    p.xy=turn*p.xy;
    n.xy=turn*n.xy;
    p.xy=p.xy*1.594+vec2(.093-.169*(1.-stroke),1.228-.496*(1.-stroke));
    p.z-=.044+.292*(1.-stroke)+.026*tap;
  }
  vView=(cameraPosition-(modelMatrix*vec4(p,1.)).xyz)*mat3(modelMatrix);
  vPart=section.x;
  vLocal=p;
  vFabric=position;
  vNormal=n;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragmentShader=`
uniform sampler2D uNoise,uAlloy;
uniform vec3 uSignal;
uniform vec4 uTouch;
varying vec3 vLocal,vNormal,vFabric,vView;
varying float vPart;
void main(){
  vec3 p=vLocal;
  vec3 n=normalize(vNormal);
  vec2 uv=p.xy;
  float emboss=texture2D(uAlloy,uv*.336).r;
  vec3 dust=texture2D(uNoise,vec2(8.9,2.51)*uv).rgb;
  float key=max(0.,dot(n,vec3(-.327,.779,.526)));
  vec3 c;
  if(vPart<1.5){
    float bolt=length(abs(vFabric.xy)-vec2(.88,.323));
    vec2 stamp=abs(vFabric.xy);
    float stripe=step(.203,stamp.x)*step(stamp.x,.798)*step(stamp.y,.218);
    vec3 enamel=vec3(.243,.243,.237);
    enamel=mix(enamel,vec3(.328,.131,.039),stripe*step(.64,fract(stamp.x*6.74+stamp.y*6.74)));
    if(vPart>.5||bolt<.034)enamel=vec3(.031,.043,.058);
    c=enamel*(.13+key)*(.48+.783*emboss+.43*dust.r);
    c+=uSignal*(.044+.022*key)*exp(-5.*abs(abs(uv.y)-.536));
  }else if(vPart<2.5){
    c=uSignal*(.766+.193*key+.28*emboss);
  }else if(vPart<3.5){
    // A second row of recessed medical panels beyond the frosted port.
    vec2 w=p.xy-vec2(0.,1.274);
    vec2 rear=w-vView.xy*(.259/max(.64,abs(vView.z)));
    float rib=abs(fract(2.51*rear.x+.467)-.5);
    float slat=abs(fract(17.1*rear.y+.33)-.5);
    float light=exp(-abs(rear.y-.231)*13.)*smoothstep(.052,.128,rib);
    float relay=smoothstep(.628,.659,abs(w.x))*smoothstep(.201,.213,abs(w.y))*
       step(.28,fract(w.x*19.))*step(.15,fract(w.y*28.));
    float glow=exp(-1.89*length(vec2(rear.x+.159,rear.y-.056)));
    float seal=smoothstep(.019,.096,rib);
    float louvre=smoothstep(.018,.12,slat);
    c=vec3(.009,.027,.048)*(.33+.53*emboss+.46*louvre);
    c+=vec3(.744,.269,.068)*glow*(.131+.137*uTouch.y)*(.63+.451*seal);
    c+=vec3(.388,.167,.065)*light*(.34+glow)*(.81+.33*louvre);
    c+=vec3(.063,.118,.142)*smoothstep(.337,.421,abs(w.y))*(.472+.351*dust.g);
    c+=uSignal*relay*.088;
  }else{
    vec3 cloth=vPart<4.5?vec3(.045,.118,.192):vPart<5.5?vec3(.917,.203,.024):
       vPart<6.5?vec3(.337,.268,.206):vec3(.151,.119,.091);
    if(vPart>4.5&&vPart<5.5){
      float thread=abs(fract((vFabric.y-.048)*94.)-.5);
      cloth*=.43+.692*smoothstep(.041,.249,thread);
      if(vFabric.y<-.092)cloth=vec3(.163,.113,.074);
    }
    float weave=sin(919.*vFabric.x)*cos(783.*vFabric.y);
    float strength=1.-smoothstep(.003,.013,length(fwidth(uv)));
    float rim=pow(1.-abs(n.z),1.82);
    c=cloth*(.343+.74*key+.37*max(0.,n.z))*(.774+.327*dust.r+.105*strength*weave);
    c+=vec3(.841,.394,.132)*(.054+.264*rim)*uTouch.y;
    c*=.39+.663*uTouch.y;
  }
  gl_FragColor=vec4(c,1.);
}`
const glass=`
varying vec2 vUv;
varying vec3 vRay;
uniform sampler2D uNoise;
uniform vec2 uPrint;
void main(){
  vec2 p=vUv*2.-1.;
  vec2 w=p*vec2(.947,.398)+vec2(-.093,.05);
  vec3 eye=normalize(vRay);
  float fresnel=pow(1.-abs(eye.z),2.81);
  float reflection=exp(-abs(p.y-.147*p.x-.821+eye.y*.37)*19.);
  float wet=texture2D(uNoise,p*vec2(.68,.21)).g;
  float speck=texture2D(uNoise,p*vec2(4.91,2.89)).g;
  // Frost blooms in the heat of each contact, leaving a fading impression.
  float hand=length((w-vec2(0.,-.005))*vec2(1.1,1.))-.085;
  hand=min(hand,length(w-vec2(-.14,.062))-.023);
  for(int i=0;i<4;i++){
    float k=float(i)-1.5;
    vec2 point=vec2(.06535*k,.196-.0207*k*k-.00956*k);
    hand=min(hand,length(w-point)-.017);
  }
  float smear=.011*(speck+wet-1.);
  float fog=uPrint.x*exp(-abs(hand+smear)*132.)+.119*uPrint.x*exp(-abs(hand)*28.);
  float ring=0.;
  for(int i=0;i<2;i++){
    float t=uPrint.y-.112*float(i);
    ring+=step(0.,t)*(1.-smoothstep(.13,.72,t))*exp(-abs(length(w)-.114-.791*t)*83.);
  }
  float rim=smoothstep(.841,.998,max(abs(p.x),abs(p.y)));
  vec3 c=vec3(.209,.463,.641)*(.032+.038*wet+.157*rim+.265*fresnel+reflection*.33);
  c+=vec3(.766,.551,.304)*fog*(.203+.373*speck);
  c+=vec3(.269,.789,.921)*ring*.177;
  gl_FragColor=vec4(c,.085+.151*rim+.217*fresnel+.127*fog);
}`

export class ServiceLock extends T.Group {
  private readonly lamp=V()
  private readonly touch=new T.Vector4()
  private readonly print=new T.Vector2()
  private readonly window
  private readonly insert
  constructor(ctx:FrameContext){
    super()
    const details=new T.ShaderMaterial({
      vertexShader,fragmentShader,side:T.DoubleSide,
      uniforms:{uNoise:ctx.u.uNoise,uAlloy:ctx.steel.uniforms.uAlloy,
        uSignal:{value:this.lamp},uTouch:{value:this.touch}}
    })
    this.insert=new T.Mesh(mechanisms(),details)
    this.insert.name='Aster • Pressure doors and inner ward'
    this.window=new T.Mesh(new T.PlaneGeometry(paneW*2,paneH*2),new T.ShaderMaterial({
      vertexShader:`varying vec2 vUv;varying vec3 vRay;
        void main(){
          vUv=uv;
          vec4 wall=modelMatrix*vec4(position,1.);
          vRay=(cameraPosition-wall.xyz)*mat3(modelMatrix);
          gl_Position=projectionMatrix*viewMatrix*wall;
        }`,
      fragmentShader:glass,transparent:true,depthWrite:false,premultipliedAlpha:true,
      uniforms:{uNoise:ctx.u.uNoise,uPrint:{value:this.print}}
    }))
    this.window.position.set(0,center,-.014)
    this.window.name='Aster • Inspection glass'
    this.add(housing(ctx),this.insert,this.window)
  }
  animate(distance:number,shut:number,t:number,color:T.Vector3){
    this.window.visible=distance<29
    this.insert.visible=distance<121
    if(!this.insert.visible)return
    this.lamp.copy(color)
    const reach=smooth(.387,firstKnock,t)*(1-smooth(3.62,4.529,t))
    const tap=smooth(firstKnock,.936,t)*(1-smooth(.936,secondKnock,t))
    this.touch.set(shut,reach,tap,Math.sin(3.92*clamp(t,0,5)))
    this.print.set(smooth(.825,.924,t)*(1-smooth(5.1,9.2,t)),clamp(t-firstKnock,-1,2))
  }
}

