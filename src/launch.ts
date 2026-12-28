import * as T from 'three'
import {Form,detail} from './harbour-form'
import {Origami} from './voyage/shoal/origami'
import {launchPath,canopy,LaunchPose,type LaunchPath} from './launch-route'
import {V,mix,smooth,tau} from './math'
import type {Game} from './game'
import {q,shapes} from './forge'
import type {Shared} from './sky'
import type {Effects} from './fx'
import vertexShader from './shaders/launch.vert'
import surface from './shaders/launch.frag'
import monitor from './shaders/aster.glsl'
import windscreen from './shaders/windscreen.frag'

const fragmentShader=surface.replace('// ASTER_MONITOR',monitor)

type Vec=T.Vector3
enum Finish {Carbon,Enamel,Brass,Ice,Honey,Pulse,Lamp,Cloth,Scarf,Skin,Hair,Tint,Seat,Glove,White,Glass,Adult,Child,Locks,Visor}
const enum Joint {Shoulder=1,Elbow,Wrist,Head,Parent}
const stone=Finish.Carbon,bone=Finish.Enamel,brass=Finish.Brass
const ice=Finish.Ice,amber=Finish.Honey,white=Finish.White,ink=Finish.Tint
const axis=q(Math.PI/2),P=V()
const iceLight=V(.21,1.08,1.98),emberLight=V(1.91,1.16,.47)

// Cross-sections of the launch hull. Keep the gunwales, prow and keel
// continuous so their brushed enamel picks up a moving strip of sky.
function shell(f:Form,kind:number,rings:number[][],sides=12){
  const point=(i:number,u:number)=>{
    const [x,y,h,w,z=0]=rings[i],a=u*tau
    return V(x,y+h*Math.sin(a),z+w*Math.cos(a))
  }
  const p=V(),n=V(),dx=V(),da=V()
  for(let i=0;i<rings.length;i++)for(let j=0;j<=sides;j++){
    const u=j/sides
    p.copy(point(i,u))
    dx.subVectors(point(Math.min(rings.length-1,i+1),u),point(Math.max(0,i-1),u))
    da.subVectors(point(i,u+.01),point(i,u-.01))
    n.crossVectors(dx,da).normalize()
    const k=f.point(p,n,u,i/(rings.length-1),kind)
    if(i&&j)f.face(k-sides-2,k-1,k,k-sides-1)
  }
}

// Longitudinal sections, from the tip of the chin to the crown.
// Columns are height, half breadth, face and back of the skull.
const profile=[
  [-1,.016,.458,.423],[-.913,.341,.718,.044],[-.79,.566,.842,-.281],
  [-.657,.691,.891,-.57],[-.539,.769,.926,-.724],[-.444,.822,.924,-.846],
  [-.358,.883,.927,-.911],[-.284,.915,.93,-.976],[-.218,.944,.923,-1.014],
  [-.132,.956,.94,-1.05],[-.038,.952,.931,-1.088],[.038,.944,.922,-1.111],
  [.107,.951,.944,-1.12],[.191,.97,.979,-1.102],[.318,.961,.966,-1.085],
  [.481,.91,.929,-1.017],[.677,.757,.773,-.87],[.837,.544,.527,-.688],
  [.967,.222,.171,-.357],[1,.011,-.06,-.091]
]
function portrait(f:Form,center:Vec,s:number,joint:number){
  const child=joint===Joint.Head
  const finish=child?Finish.Child:Finish.Adult
  const angles=[0,.087,.159,.231,.326,.431,.546,.689,.842,1.023,1.247,1.579,2.09,2.584,Math.PI]
  const around=[...angles.slice(1).reverse().map(x=>-x),...angles]
  const sample=(a:number,j:number)=>{
    const [y,width,front,rear]=profile[j]
    const d=Math.cos(a),x=Math.sin(a)*width*(child?1.043:1)
    const hump=(u:number,v:number,w:number,h:number)=>Math.exp(-(((Math.abs(x)-u)/w)**2+((y-v)/h)**2))
    let z=mix(rear,front,.5+.5*d)
    if(d>0){
      z+=.175*d*(1-d*d)
      z-=.095*hump(.393,.022,.215,.112)
      z+=.078*hump(.521,-.214,.287,.191)
      z+=(child?.147:.193)*hump(0,-.104,.132,.296)+.132*hump(0,-.22,.148,.087)
      z+=.091*hump(.146,-.27,.059,.062)
      z+=.038*hump(0,-.516,.261,.101)
    }
    return V(x*.106,y*(child?.125:.133),z*.107).multiplyScalar(s).add(center)
  }
  for(let j=0;j<profile.length;j++)for(let k=0;k<around.length;k++){
    const a=around[k],p=sample(a,j)
    const up=sample(a,Math.min(profile.length-1,j+1)).sub(sample(a,Math.max(0,j-1)))
    const n=sample(a+.004,j).sub(sample(a-.004,j)).cross(up).normalize()
    const i=f.point(p,n,Math.sin(a)*profile[j][1],profile[j][0],finish,joint)
    if(k&&j)f.face(i-1-around.length,i-1,i,i-around.length)
  }
  // The hairline drops behind the ears. Sweep the short locks to one
  // side on the child's scalp, and tie the parent's hair back.
  for(let j=-1;j<=5;j++)for(let k=0;k<=28;k++){
    const a=k*tau/28,t=Math.max(0,j/5)
    const bang=child?.118*Math.sin(a*2.0-.7)+.067*Math.cos(a*7.+.7):.072*Math.sin(a*4+.774)
    const line=(child?.428:.532)-.513*(1-Math.cos(a))-bang
    const y=mix(line,1.157,t)
    const r=Math.sqrt(Math.max(.001,1-((y-.149)/1.011)**2))
    const n=V(Math.sin(a)*r,y-.149,Math.cos(a)*r)
    const p=V(n.x*.12-(child?.016:.003)*t,n.y*(child?.136:.141)+.0187,n.z*.137-.011)
    if(j<0)p.multiplyScalar(.783)
    const i=f.point(p.multiplyScalar(s).add(center),n.normalize(),k/28,t,Finish.Locks,joint)
    if(k&&j>=0)f.face(i-30,i-1,i,i-29)
  }
}

// The pressure shells share the cabin mesh. Their curved visors ride on
// the existing transparent canopy draw so the seals cast proper silhouettes.
function helmet(f:Form,glass:Form,center:Vec,s:number,joint:number){
  const at=(x:number,y:number,z:number)=>V(x,y,z).multiplyScalar(s).add(center)
  const rows=(target:Form,kind:number,list:number[][],steps=24)=>{
    for(let j=0;j<list.length;j++){
      const [r,z]=list[j],a=list[Math.max(0,j-1)],b=list[Math.min(list.length-1,j+1)]
      const dr=b[0]-a[0],dz=b[1]-a[1]
      for(let k=0;k<=steps;k++){
        const angle=k*tau/steps,x=Math.cos(angle),y=Math.sin(angle)
        const p=at(x*r*.146,.005+y*r*(.163+.011*y),z)
        const n=r<.001?V(0,0,1):V(x*dz/.146,y*dz/.163,-dr).normalize()
        const i=target.point(p,n,.5+.5*r*x,.5+.5*r*y,kind,joint)
        if(k&&j)target.face(i-steps-2,i-1,i,i-steps-1)
      }
    }
  }
  rows(f,bone,[[.025,-.159],[.578,-.133],[.911,-.082],[.994,-.026],[1,.018]])
  rows(f,stone,[[1,.018],[1.035,.032],[1.018,.053],[.989,.057]])
  rows(f,brass,[[.989,.057],[.959,.066]])
  rows(glass,Finish.Visor,Array.from({length:8},(_,j)=>{
    const t=Math.asin(.959)*(1-j/7)
    return [Math.sin(t),.0153+.179*Math.cos(t)]
  }))
  f.pipe(stone,at(0,-.122,.018),at(0,-.118,.018),.138*s,.104*s,18,joint)
  f.pipe(stone,at(0,-.147,.018),at(0,-.122,.018),.143*s,.138*s,18,joint)
  f.pipe(brass,at(0,-.148,.018),at(0,-.141,.018),.146*s,.146*s,18,joint)
  for(const k of [-1,1]){
    f.part(bone,shapes.shaft,at(k*.146,-.014,-.014),V(.09,.034,.094).multiplyScalar(s),q(0,0,Math.PI/2),joint)
    f.part(ink,shapes.shaft,at(k*.163,-.014,-.014),V(.067,.012,.066).multiplyScalar(s),q(0,0,Math.PI/2),joint)
    f.box(ice,at(k*.149,-.014,.037),V(.012,.024,.008).multiplyScalar(s),q(),joint)
    const a=.658*k
    f.box(brass,at(.141*Math.sin(a),-.133,.018+.141*Math.cos(a)),V(.022,.02,.007).multiplyScalar(s),q(0,a),joint)
  }
}

// Rig addresses are baked into the same draw as the surrounding cabin.
function family(f:Form,glass:Form){
  const {Cloth,Scarf,Skin,Hair,Glove}=Finish
  const orb=(kind:number,p:Vec,w:number,h:number,d:number,joint=0,a=0)=>{
    f.part(kind,shapes.gem,p,V(w,h,d),q(0,0,a),joint)
  }
  const head=(x:number,y:number,z:number,s:number,j:number)=>{
    const p=(dx:number,dy:number,dz:number)=>V(x+s*dx,y+s*dy,z+s*dz)
    portrait(f,p(0,0,0),s,j)
    helmet(f,glass,p(0,0,0),s,j)
    for(const k of [-1,1]){
      orb(Skin,p(.098*k,-.009,.003),.036*s,.061*s,.045*s,j)
      orb(Scarf,p(.11*k,-.01,.016),.013*s,.037*s,.009*s,j)
    }
    f.pipe(Skin,p(0,-.146,0),p(0,-.069,0),.054*s,.061*s,8,j)
  }
  // The parent bends in to steady the smaller passenger on the sill.
  const j=Joint.Parent
  orb(Cloth,V(-.299,-.083,.105),.492,.758,.293,j,-.17)
  orb(Scarf,V(-.258,.169,.121),.334,.116,.301,j,-.14)
  head(-.258,.318,.134,1.075,j)
  orb(Hair,V(-.337,.394,.061),.172,.141,.169,j)
  orb(Cloth,V(-.463,.062,.134),.209,.213,.208,j,.121)
  f.pipe(Cloth,V(-.478,.082,.128),V(-.509,-.158,.303),.098,.076,8,j)
  f.pipe(Scarf,V(-.488,.008,.181),V(-.492,-.022,.201),.106,.103,8,j)
  f.beam(Finish.Seat,V(-.294,.118,.249),V(-.321,-.253,.264),.018,.018,j)
  f.box(brass,V(-.381,.014,.235),V(.076,.063,.031),q(0,-.163,.037),j)
  f.box(ice,V(-.381,.02,.256),V(.041,.009,.012),q(0,-.163,.037),j)
  f.pipe(Cloth,V(-.51,-.158,.303),V(-.261,-.249,.392),.084,.053,8,j)
  f.pipe(Scarf,V(-.281,-.24,.388),V(-.245,-.253,.395),.061,.057,8,j)
  orb(Glove,V(-.204,-.264,.402),.138,.108,.113,j,-.13)
  f.pipe(Cloth,V(-.161,.076,.056),V(.147,.04,.104),.086,.057,7,j)
  // Small passenger. A wrist joint carries a palm, thumb and four fingers.
  orb(Cloth,V(.106,-.184,.241),.357,.525,.234)
  orb(Scarf,V(.105,.054,.261),.267,.095,.24)
  f.box(Scarf,V(.082,-.05,.365),V(.066,.182,.019),q(0,0,-.155))
  f.box(brass,V(.173,-.047,.35),V(.057,.049,.023))
  f.box(ice,V(.173,-.037,.363),V(.037,.009,.006))
  f.box(ink,V(.173,-.055,.363),V(.032,.007,.006))
  head(.105,.209,.249,.996,Joint.Head)
  f.pipe(Cloth,V(-.018,.01,.254),V(-.087,-.178,.301),.069,.049)
  f.pipe(Cloth,V(-.086,-.172,.302),V(-.022,-.248,.401),.052,.045)
  orb(Glove,V(.008,-.261,.422),.119,.083,.098)
  const shoulder=V(.243,.017,.26),elbow=V(.39,.033,.286),wrist=V(.411,.195,.305)
  f.pipe(Cloth,shoulder,elbow,.074,.057,8,Joint.Shoulder)
  f.pipe(Scarf,V(.304,.024,.271),V(.324,.026,.274),.071,.069,8,Joint.Shoulder)
  orb(Cloth,shoulder,.143,.144,.139,Joint.Shoulder)
  orb(Cloth,elbow,.12,.121,.11,Joint.Elbow)
  f.pipe(Cloth,elbow,wrist,.058,.046,8,Joint.Elbow)
  f.pipe(Scarf,V(.405,.154,.297),wrist,.053,.049,8,Joint.Elbow)
  f.pipe(stone,wrist,V(.412,.214,.309),.051,.047,8,Joint.Elbow)
  const hand=Joint.Wrist
  orb(Glove,V(.412,.241,.312),.116,.122,.068,hand)
  const digit=(a:Vec,b:Vec,r:number)=>{
    f.pipe(Glove,a,b,r,r*.638,6,hand)
    const end=b.clone().addScaledVector(V().subVectors(b,a).normalize(),.011)
    f.pipe(Glove,b,end,r*.638,.002,6,hand)
  }
  digit(V(.382,.228,.31),V(.324,.281,.313),.022)
  for(let i=0;i<4;i++){
    const k=i-1.5
    digit(V(.412+.024*k,.266,.311),V(.413+.041*k,.361-.013*k*k-.006*k,.316),.015)
  }
}

function hull(){
  const solid=new Form(),glass=new Form()
  const f=solid
  shell(f,bone,[[-1.56,-.276,.016,.083],[-1.39,-.341,.148,.366],[-.91,-.392,.21,.521],
    [-.32,-.444,.22,.586],[.476,-.424,.204,.569],[1.164,-.367,.156,.43],
    [1.509,-.335,.138,.215],[1.691,-.303,.016,.016]])
  shell(f,stone,[[-1.368,-.453,.014,.061],[-.814,-.554,.149,.366],[.41,-.566,.144,.41],
    [1.12,-.451,.093,.25],[1.553,-.368,.015,.024]])
  shell(f,bone,[[-1.421,.165,.018,.101],[-1.128,.321,.21,.461],[-.758,.562,.172,.507],
    [-.266,.64,.145,.487],[.33,.611,.113,.458],[.681,.551,.086,.405],[.947,.419,.014,.295]])
  f.box(stone,V(-.852,.121,0),V(.461,1.013,.838),q(0,0,-.047))
  f.box(stone,V(.041,-.291,0),V(1.824,.092,1.022))
  f.box(ink,V(-.044,.134,-.392),V(1.37,.887,.05))
  f.box(Finish.Lamp,V(-.025,.147,-.352),V(1.308,.845,.032))
  f.box(stone,V(.004,.517,.091),V(1.41,.081,.683))
  f.box(Finish.Lamp,V(-.092,.493,-.071),V(.866,.046,.194))
  for(let i=-2;i<=2;i++){
    f.box(brass,V(i*.206,.163,-.327),V(.015,.8,.021))
    f.box(Finish.Seat,V(-.135+i*.216,-.117,-.117),V(.204,.532,.131),q(-.21))
  }
  // Off-axis turbine cowlings echo Aster's open twin halos.
  for(const k of [-1,1]){
    const p=(x:number,y:number,z:number)=>V(x,y,k*z)
    const at=(a:number,r:number,z:number)=>p(-1.062+r*Math.cos(a),.062+r*Math.sin(a),z)
    const ring=(r:number,width:number,z:number,d:number,kind:number,steps=32)=>{
      for(let i=0;i<steps;i++){
        const a=i*tau/steps,b=(i+1)*tau/steps
        f.quad(kind,at(a,r-width,z),at(b,r-width,z),at(b,r,z),at(a,r,z))
        f.quad(kind,at(a,r,z),at(b,r,z),at(b,r,z-d),at(a,r,z-d))
        f.quad(kind,at(a,r-width,z),at(b,r-width,z),at(b,r-width,z-d),at(a,r-width,z-d))
        f.quad(kind,at(a,r-width,z-d),at(b,r-width,z-d),at(b,r,z-d),at(a,r,z-d))
      }
    }
    f.level('far')
    ring(.591,.058,.478,.113,brass,14)
    f.level('near')
    ring(.591,.054,.478,.113,brass)
    ring(.544,.016,.488,.028,amber)
    ring(.309,.065,.557,.064,bone)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      f.beam(i%2?stone:brass,at(a,.191,.509),at(a+.21,.571,.44),.029,.045)
      f.box(i%3?ice:white,at(a,.302,.535),V(.052,.074,.059),q(0,0,a))
    }
    f.level('both')
    for(const [r,z,d,kind] of [[.235,.49,.198,stone],[.196,.567,.076,brass],[.158,.596,.067,ice],[.111,.632,.013,white]]){
      f.part(kind,shapes.bar,at(0,0,z),V(2*r,d,2*r),axis)
    }
    shell(f,bone,[[-1.721,-.245,.025,.04,k*.402],[-1.512,-.243,.165,.21,k*.464],
      [-1.129,-.296,.178,.219,k*.479],[-.808,-.364,.12,.147,k*.475],[-.65,-.396,.014,.018,k*.399]],8)
    f.part(ice,shapes.bar,p(-1.635,-.241,.431),V(.232,.187,.254),q(0,0,Math.PI/2))
    f.beam(brass,p(-.63,.476,.443),p(-.603,-.327,.496),.063,.055)
    f.beam(ink,p(-.604,.492,.432),p(.661,.473,.419),.068,.05)
    f.beam(amber,p(-.588,.493,.472),p(.671,.464,.446),.017,.02)
    f.beam(bone,p(.634,.502,.42),p(.862,-.27,.455),.085,.091)
    f.beam(brass,p(.687,.49,.416),p(.923,-.266,.422),.026,.048)
    f.beam(stone,p(-.642,-.292,.499),p(.927,-.278,.453),.086,.098)
    f.beam(brass,p(-.609,-.269,.516),p(.932,-.262,.476),.018,.022)
    f.beam(ice,p(-.596,-.324,.534),p(.975,-.301,.499),.015,.019)
    // Faceted, wraparound pressure glass with a thin edge seal.
    const {a,b,c,d,e,h}=canopy(k)
    glass.quad(Finish.Glass,a,b,c,d)
    f.quad(ink,b,e,h,c)
    f.beam(brass,e,h,.051,.051)
    f.beam(brass,h,c,.034,.038)
    f.beam(amber,p(.913,-.282,.442),p(1.442,-.293,.257),.024,.026)
    f.box(ink,p(.065,-.455,.578),V(1.14,.236,.046))
    f.box(Finish.Pulse,p(.065,-.454,.603),V(1.087,.191,.016))
    f.level('near')
    f.beam(brass,p(-.75,-.467,.519),p(-.518,-.643,.327),.04,.034)
    for(let i=0;i<4;i++){
      f.box(brass,p(.706+.087*i,-.422,.539-.022*i),V(.04,.152,.047),q(0,.18*k,-.31))
    }
    f.level('both')
    f.box(white,p(1.443,-.311,.213),V(.169,.068,.083),q(0,.46*k,-.23))
  }
  f.quad(ink,V(1.334,-.304,-.349),V(1.334,-.304,.349),V(.881,.418,.314),V(.881,.418,-.314))
  f.beam(brass,V(.881,.419,-.32),V(.881,.419,.32),.057)
  f.beam(ice,V(.906,.405,-.215),V(.906,.405,.215),.018)
  f.pipe(stone,V(-.697,.687,0),V(-.879,1.008,0),.042,.016)
  f.part(amber,shapes.gem,V(-.879,1.008,0),V(.076,.088,.074))
  f.level('far')
  for(const [x,y,k] of [[-.252,.324,1.13],[.116,.209,.964]]){
    f.part(Finish.Skin,shapes.gem,V(x,y,.229),V(.219,.281,.214).multiplyScalar(k))
    f.box(Finish.Cloth,V(x,y-.337*k,.17),V(.293,.468,.184).multiplyScalar(k))
  }
  f.level('near')
  family(f,glass)
  return [solid.geometry(),glass.geometry()]
}


// The foil has been folded a little tighter to clear the curved glass.
// Swing the cord about its roof hook and turn the crane about its crown.
// Sampling both motions at dawn keeps successive visits and both eyes aligned.
class Keepsake extends T.Group {
  private readonly swivel=new T.Group()
  private readonly bird=new Origami()
  constructor(exterior:T.ShaderMaterial){
    super()
    this.name='Interval • The returned paper bird'
    // Hang behind the sweep of the child’s arm as it rises for the wave.
    this.position.set(.642,.486,.061)
    const cord=new Form()
    cord.pipe(brass,V(0,.012,0),V(0,-.023,0),.018,.011)
    cord.pipe(Finish.Seat,V(0,-.017,0),V(0,-.394,0),.0037)
    cord.part(brass,shapes.gem,V(0,-.356,0),V(.018,.029,.018))
    cord.part(ice,shapes.gem,V(0,-.378,0),V(.013,.014,.013))
    this.swivel.position.y=-.391
    this.bird.scale.setScalar(.782)
    this.bird.position.set(.009,-.055,0).multiplyScalar(this.bird.scale.x)
    this.swivel.add(this.bird)
    this.add(new T.Mesh(cord.geometry(),exterior),this.swivel)
  }
  swing(dawn:number,motion:number,roll:number){
    const w=dawn*4.946
    const lean=.084*motion*Math.sin(w-.6)
    this.rotation.set(.047*Math.sin(.931*w)*motion,0,lean-.368*roll)
    this.swivel.rotation.set(.359+.078*motion*Math.sin(.63*w),
      .169+.214*motion*Math.sin(.376*w),-.096+.063*motion*Math.sin(w-.94),'YXZ')
    this.bird.fold(-.083+.035*motion*Math.cos(w-1.36))
  }
}

export class Launch extends T.Group {
  private readonly motion=new T.Vector4()
  private path?:LaunchPath
  private readonly pose=new LaunchPose()
  private readonly surface
  private readonly canopy
  private readonly exterior
  private keepsake?:Keepsake
  private delivered=false
  constructor(u:Shared){
    super()
    this.name='Interval • Aster dispatch'
    const [hullGeo,glassGeo]=hull()
    const uniforms={...u,uGreeting:{value:this.motion}}
    const exterior=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
    const glass=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:windscreen,side:T.DoubleSide,
      transparent:true,depthWrite:false,forceSinglePass:true})
    this.exterior=exterior
    this.surface=hullGeo
    this.canopy=new T.Mesh(glassGeo,glass)
    this.add(new T.Mesh(hullGeo,exterior),this.canopy)
  }
  // Sample just once as the clock starts. A hand-flown approach can
  // have any heading, and a portrait display has its open sky above the
  // orb. Subsequent free flight never pulls the launch with the viewer.
  arrive(g:Game,focal:T.Vector2){
    this.delivered=g.journey.paperBird
    if(this.delivered&&!this.keepsake){
      this.keepsake=new Keepsake(this.exterior)
      this.add(this.keepsake)
    }
    this.path=launchPath(g,focal)
  }
  update(dawn:number,motion:number,fx:Effects,viewer:Vec,coarse:boolean){
    this.path?.sample(dawn,motion,this.pose)
    this.visible=this.pose.visible
    if(!this.visible)return
    const {time:t,scale}=this.pose
    this.position.copy(this.pose.position)
    this.quaternion.copy(this.pose.quaternion)
    this.scale.setScalar(scale)
    this.updateMatrix()
    const near=this.position.distanceToSquared(viewer)<(coarse?17:26)**2
    this.canopy.visible=near
    if(this.keepsake){
      this.keepsake.visible=this.delivered&&near
      if(this.keepsake.visible)this.keepsake.swing(dawn,motion,this.pose.roll)
    }
    detail(this.surface,near)
    const salute=smooth(8.74,9.73,t)*(1-smooth(12.13,13.283,t))
    const look=smooth(7.96,9.027,t)*(1-smooth(13.04,14.29,t))
    const wave=salute*Math.sin(5.51*(t-9.661))*(1-smooth(11.87,12.43,t))
    const drive=1-.864*smooth(21.4,24.04,t)*(1-smooth(28,30.5,t))
    this.motion.set(salute,wave,look,drive)
    for(const side of [-1,1]){
      P.set(-1.062,.062,.655*side).applyMatrix4(this.matrix)
      fx.point(P,iceLight,.656*scale,.89*drive)
      P.set(-1.714,-.24,.432*side).applyMatrix4(this.matrix)
      fx.point(P,iceLight,.529*scale,.64*drive)
      P.set(1.47,-.31,.221*side).applyMatrix4(this.matrix)
      fx.point(P,emberLight,.273*scale,.71)
    }
    P.set(-.879,1.008,0).applyMatrix4(this.matrix)
    fx.point(P,emberLight,.296*scale,.32+.633*Math.pow(.5+.5*Math.sin(3.602*dawn),7))
  }
}


