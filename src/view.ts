import * as T from 'three'
import {Shared,createSky} from './sky'
import {lensParams,type EyeFrame} from './rig'
import {Optics} from './optics'
import {metal} from './metal'
import {Cosmos} from './cosmos'
import {shipSkin} from './shipyard-skin'
import {dust,Flotsam} from './drift'
import {Penumbra} from './penumbra'
import {Occlusion} from './culling'
import {instrument} from './dial'
import {AutoDetail} from './resolution'
import {Hands} from './hands'
import {IDLE} from './flight'
import { Seed } from './energy'
import { Landmarks } from './landmarks'
import {Cathedral} from './cathedral'
import {Opponents} from './adversaries'
import {Interval} from './interval'
import {Eras} from './eras'
import {Metropolis} from './metropolis'
import {Weather} from './weather'
import { Game } from './game'
import type { Scenery, Mission } from './voyage/types'
import { region } from './voyage/crossing'
import { scenes } from './voyage/map'
import { Effects } from './fx'
import {rad,clamp,smooth} from './math'


export class View{
  camera=new T.PerspectiveCamera(66,1,.103,11000)
  scene=new T.Scene()
  renderer:T.WebGLRenderer
  steel;cosmos;hands;optics;motes;flotsam;seed;fx;landmarks;cathedral;opponents;interval;eras;weather
  metropolis:Metropolis
  cull=new Occlusion()
  shadows=new Penumbra()
  width=0;height=0;scale=1;low=false
  desiredWidth=1;desiredHeight=1
  quality='auto'
  private budget=new AutoDetail()
  coarse=false
  limit=.00061
  rendered=0
  constructor(canvas:HTMLCanvasElement,public u:Shared){
    const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',
      preserveDrawingBuffer:__TEST__||location.search.includes('capture')})
    renderer.info.autoReset=false
    const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
    this.low=!!(ext&&/SwiftShader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)))
    this.optics=new Optics(renderer,u)
    this.steel=metal(u)
    this.cosmos=new Cosmos(this.steel)
    this.cosmos.yards.surface.material=shipSkin(this.steel)
    this.motes=dust(u)
    this.flotsam=new Flotsam(this.steel)
    this.hands=new Hands(u)
    this.fx=new Effects(u)
    this.seed=new Seed(this.steel,u)
    this.landmarks=new Landmarks(this.steel,u,this.cosmos.works)
    this.cathedral=new Cathedral(this.steel,u,this.cosmos.works)
    this.opponents=new Opponents(this.steel,u)
    this.interval=new Interval(this.steel,u,renderer)
    this.weather=new Weather(u)
    this.scene.add(this.weather.clouds)
    this.eras=new Eras(this.steel,u,this.cosmos.works)
    this.scene.add(this.landmarks.root,this.cathedral.root,this.opponents.root,this.interval.root,this.eras.root)
    this.metropolis=new Metropolis(this.steel,u,this.cosmos.city[0],this.cosmos.works.garden)
    this.scene.add(this.metropolis.root)
    this.cull.register(this.eras.root)
    this.cull.register(this.cathedral.nave)
    this.scene.add(createSky(u),this.cosmos.group,this.flotsam.root,this.motes,this.seed.root,this.fx.root)
    this.cull.register(this.cosmos.group)
    this.resize()
  }
  loseContext(){
    this.shadows.dispose()
    // Retire Three's target listeners with the old context. Otherwise the
    // next resize attempts to free handles owned by the previous one.
    const {frame,earlier,halo}=this.optics
    for(const target of [frame,earlier,...halo,this.interval.sea.image])target.dispose()
    this.cachedFracture=-1
  }
  resize(scale=this.scale){
    this.scale=scale
    this.camera.aspect=innerWidth/innerHeight
    const native=__TEST__?1:Math.min(devicePixelRatio||1,1.65)
    const pixelLimit=this.quality==='cinematic'?4194304:this.low?2180000:3280000
    const dpr=Math.min(native,Math.sqrt(pixelLimit/(innerWidth*innerHeight)))
    this.desiredWidth=innerWidth*dpr;this.desiredHeight=innerHeight*dpr
    this.width=Math.max(1,Math.round(this.desiredWidth*scale));this.height=Math.max(1,Math.round(this.desiredHeight*scale))
    const antialias=(this.quality==='cinematic'||
      this.quality==='auto'&&!this.coarse&&!this.low&&scale>.96&&navigator.maxTouchPoints===0)&&this.width*this.height<=2600000
    this.optics.resize(this.width,this.height,antialias)
  }
  setQuality(quality:string){
    this.mean=.018;this.count=0
    this.quality=quality
    this.budget.reset()
    this.coarse=quality==='performance'
    this.resize(1)
    this.adapt(0,true)
  }
  adapt(dt:number,active:boolean){
    if(this.quality==='cinematic')return
    if(this.quality==='performance'||active&&this.low){
      const cap=this.low?this.quality==='performance'?153600:256000:851968
      const s=clamp(Math.sqrt(cap/(this.desiredWidth*this.desiredHeight)),.26,1)
      if(Math.abs(this.scale-s)>.005)this.resize(s)
      this.coarse=true
      return
    }
    if(!active||this.rendered<5)return
    const s=this.budget.update(dt,this.scale,this.desiredWidth*this.desiredHeight)
    const detailChanged=this.coarse!==this.budget.coarse
    this.coarse=this.budget.coarse
    if(Math.abs(s-this.scale)>.0001||detailChanged&&s>.96)this.resize(s)
  }
  count=0;mean=.018
  linked=false
  private eyeScale=1
  private lastWidth=0
  private lastHeight=0
  enterHeadset(){
    this.linked=true
    this.eyeScale=this.quality==='performance'?.69:.89
    this.mean=.014;this.count=0
    this.coarse=this.quality!=='cinematic'
    this.lastWidth=this.lastHeight=0
  }
  adaptHeadset(width:number,height:number,dt:number){
    if(dt>0)this.mean+=.11*(dt-this.mean)
    if(++this.count>72&&this.quality!=='cinematic'){
      const limit=this.quality==='performance'?.68:.94
      this.eyeScale=clamp(this.eyeScale*(this.mean>.019?.89:this.mean<.014?1.045:1),.45,limit)
      this.count=0
    }
    const pixelLimit=this.quality==='cinematic'?2250000:this.quality==='performance'?510000:1180000
    const factor=Math.min(this.eyeScale,Math.sqrt(pixelLimit/(width*height)))
    const w=Math.max(8,Math.round(factor*width)),h=Math.max(8,Math.round(factor*height))
    if(this.lastWidth===w&&this.lastHeight===h)return
    this.width=this.lastWidth=w;this.height=this.lastHeight=h
    this.optics.resize(w,h,false,false)
  }
  leaveHeadset(){
    this.linked=false
    this.u.uCenter.value.set(0,0)
    this.renderer.setRenderTarget(null)
    this.camera.near=.103;this.camera.far=11000
    this.setQuality(this.quality)
    this.resize()
  }
  frame(g:Game,eye?:EyeFrame){
    const {camera,renderer,u,optics}=this,t=g.now
    this.rendered++
    this.changeScenery(g.mission)
    u.uCoarse.value=this.coarse?1:0
    renderer.info.reset()
    const idle=g.status===IDLE
    const entry=idle?0:1-smooth(0,3.76,g.elapsed)
    const sway=(idle?1:.12)*g.motion,shake=g.kick*g.motion
    const portrait=smooth(1.54,.5,camera.aspect)
    const boost=clamp((g.speed-32)/76)
    if(eye){
      camera.copy(eye.camera,false)
      u.uEye.value.copy(camera.position)
      lensParams(camera,u.uFocal.value,u.uCenter.value)
    }else{
    camera.fov=66+portrait*25+(boost*11+g.kick*3+entry*4)*g.motion
    camera.position.copy(g.pos)
    camera.position.x+=.35*Math.sin(t*.514)*sway
    camera.position.y+=.36*Math.sin(t*.74)*sway
    const intro=entry*g.motion
    const roll=g.roll+g.bank*g.motion+Math.sin(t*.581)*sway*.004+intro*.074*Math.sin(g.elapsed*2.13)+shake*.018*Math.sin(t*36)
    camera.rotation.set(g.pitch+.004*sway*Math.sin(t*.512)+Math.sin(t*49)*shake*.0085-.012*intro,
      -g.yaw-(idle?1:1-smooth(0,2.8,g.elapsed))*portrait*.182+.005*sway*Math.cos(t*.407)+Math.sin(t*37)*shake*.006,roll,'YXZ')
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    u.uFocal.value.set(camera.aspect,1).multiplyScalar(Math.tan(camera.fov*.5*rad))
    u.uCenter.value.set(0,0)
    }
    u.uTime.value=g.world;u.uNow.value=g.now;u.uAge.value=g.age;u.uInterval.value=g.beyond?1:0
    u.uEye.value.copy(camera.position)
    u.uLook.value.setFromMatrix4(camera.matrixWorld)
    u.uWave.value=g.wave;u.uShot.value=g.fire;u.uGrip.value=g.grip;u.uPower.value=g.power;u.uMode.value=g.mode
    u.uHeat.value=g.gunHeat;u.uBank.value=g.readyShots;u.uGun.value=g.stage>=6&&!g.away?1:0
    u.uMotion.value=eye?0:g.motion;u.uFlash.value=g.flash;u.uHurt.value=g.hurt
    u.uPulse.value=g.pulse;u.uPulseColor.value.copy(g.pulseColor);u.uPulseCenter.value.copy(g.pulseAt)
    const split=!g.beyond&&g.wave>=0&&g.wave<.87&&g.previousAge!==g.age
    if(split&&(eye||!this.coarse||g.fractureTime!==this.cachedFracture)){
      // This observer borrows the current simulation. Rendering the old age
      // cannot change progression or undo the new age's contact response.
      const old=Object.create(g) as Game
      old.age=g.previousAge
      this.configure(old)
      this.fx.lances.mesh.visible=false
      this.fx.end()
      optics.before()
      renderer.render(this.scene,camera)
      this.cachedFracture=g.fractureTime
    }
    this.configure(g)
    for(const h of this.hands.hands)h.coarse=this.coarse
    const hands={reading:instrument(g),inspect:eye?0:g.raiseWrist,recoil:g.recoil,heat:g.gunHeat,shots:g.launchCount,banked:g.volleyBank.length,now:g.now,opening:idle?1:smooth(1.42,3.65,g.elapsed),fall:g.fall,
      power:g.power,grip:g.grip,fire:g.fire,speed:clamp(g.speed/42),strafe:g.strafe,surge:g.surge,turnX:g.turnX,turnY:g.turnY,rewind:g.mode===-1,motion:eye?0:g.motion}
    if(eye)this.hands.updateEye(hands,camera.projectionMatrix,eye.hands,eye.offset)
    else this.hands.update(hands,camera.aspect)
    this.fx.lances.update(g,this.hands,camera,this.fx.bolts,this.fx)
    this.fx.end()
    optics.params.uVelocity.value=boost
    optics.params.uKick.value=g.kick+g.recoil*.052
    optics.params.uFade.value=g.fade
    optics.params.uWarp.value=g.journey.warp
    if(g.beyond)this.interval.sea.reflect(renderer,camera,this.scene,this.width,this.height)
    optics.begin()
    optics.deferResolve()
    try{
      renderer.render(this.scene,camera)
      if(split)optics.fracture()
    }finally{
      optics.resumeResolve()
    }
    this.hands.render(renderer)
    optics.finish(eye?.output)
    if(eye){renderer.clearDepth();renderer.render(eye.overlay,camera)}
  }
  private excursion?:Scenery
  private lastMission:Mission|null=null
  private homeObjects:T.Object3D[]=[]
  private changeScenery(m:Mission|null){
    if(this.lastMission===m)return
    this.fx.clear(true)
    if(this.excursion){
      this.scene.remove(this.excursion.root)
      this.excursion.dispose?.()
      this.excursion=undefined
    }
    if(m){
      if(!this.homeObjects.length)this.homeObjects=this.scene.children.filter(obj=>obj!==this.fx.root)
      this.scene.remove(...this.homeObjects)
      const build=scenes[m.id]
      if(!build)throw new Error('Missing scenery for '+m.id)
      this.excursion=build({u:this.u,steel:this.steel,renderer:this.renderer},m)
      this.scene.add(this.excursion.root)
    }else if(this.homeObjects.length){
      this.scene.add(...this.homeObjects)
    }
    this.lastMission=m
    this.cachedFracture=-1
  }
  cachedFracture=-1
  private configure(g:Game){
    const {u,camera}=this
    u.uAge.value=g.age
    u.uRegion.value=g.mission?region[g.mission.id]:0
    if(g.age===1)u.uTint.value.set(.035,.67,1)
    else if(g.age===0)u.uTint.value.set(1,.54,.14)
    else u.uTint.value.set(.58,.17,1)
    if(g.mission&&this.excursion){
      this.shadows.disable(u)
      u.uWake.value=1;u.uInterval.value=0;u.uDawn.value=0;u.uDescent.value=0
      u.uThunder.value=0
      this.fx.begin(g,this.height)
      this.excursion.update(g,this.fx,this.coarse,camera)
        return
    }
    this.cosmos.group.visible=!g.beyond
    if(!g.beyond){
      this.cosmos.update(g.world,g.age)
      this.cosmos.yards.update(g.world,g.age,camera,this.coarse)
      this.flotsam.render(g.bodies,g.pos,g.held,g.stage>=2,this.coarse?camera:undefined)
    }
    this.seed.update(g.world,g.pos,g.stage===0&&g.elapsed>3.3,.08+.92*smooth(3.3,5.26,g.elapsed))
    this.fx.begin(g,this.height)
    u.uWake.value=g.status===IDLE?1:smooth(1.31,3.42,g.elapsed)
    this.weather.update(g,this.fx,this.coarse)
    this.landmarks.update(g,this.fx)
    this.eras.update(g,this.fx,this.coarse)
    this.metropolis.update(g,this.fx,this.coarse,camera)
    this.cathedral.update(g,this.fx)
    this.opponents.update(g,this.fx)
    this.interval.update(g,this.fx)
    u.uDescent.value=g.stage===7&&!g.away?smooth(142,0,g.distance):0
    if(!g.beyond)this.cull.cull(camera,this.coarse?.008:this.scale<.8?.0038:this.limit,this.coarse)
    this.flotsam.root.visible=!g.beyond
    this.motes.visible=!g.beyond
    this.motes.geometry.setDrawRange(0,this.coarse?Math.round(this.motes.geometry.index!.count/3):Infinity)
    this.motes.material.uniforms.uScale.value=this.height*(this.coarse?.98:.75)
    this.motes.material.uniforms.uIntro.value=g.openingDust
    this.shadows.update(this.renderer,this.scene,this.steel,this.cull,u,!this.linked&&!g.beyond&&!this.coarse&&!this.renderer.xr.isPresenting&&(this.quality==='cinematic'||!this.low&&this.scale>.78))
  }
}
