import * as T from 'three'
import skyURL from '../assets/firmament.webp'
import skyShader from './shaders/sky.frag'
import corona from './shaders/corona.glsl'
import {solarVertex} from './solar'
import { V, SUN, HOLE, HORIZON, rng, mix, clamp } from './math'

// Integrate a family of null geodesics once. Each row is a different
// impact parameter. u = r_s / r. u'' + u = 1.5 u². Higher resolution
// near the critical trajectory preserves the thin secondary image.
export function geodesics() {
  const w=768,h=1024
  const values=new Uint16Array(w*h*2)
  const step=2*Math.PI/(w-1)
  const toHalf=T.DataUtils.toHalfFloat
  for(let j=0;j<h;j++){
    const s=j/(h-1)*4-1, b=(1+s*Math.abs(s))*Math.sqrt(6.75)
    let u=0,d=1/Math.max(.004,b),exit=0
    const a=(x:number)=>x*(1.5*x-1)
    for(let i=0;i<w;i++){
      const index=(j*w+i)*2
      values[index]=toHalf(clamp(u,0,1.01))
      const half=d+a(u)*step*.5
      u+=half*step
      d=half+a(u)*step*.5
      if(u>1){u=1.01;d=0}
      if(u<0&&!exit)exit=step*(i+1-u/d/step)-Math.PI
      if(exit){u=0;d=0}
    }
    for(let i=0;i<w;i++)values[(j*w+i)*2+1]=toHalf(exit||Math.PI)
  }
  const tex=new T.DataTexture(values,w,h,T.RGFormat,T.HalfFloatType)
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
}

// Periodic turbulence channels used for plasma, lens streaks and gas.
export function makeNoise(){
  const random=rng(12447),n=512
  const vals=new Float32Array(n*n)
  for(let i=0;i<vals.length;i++)vals[i]=random()
  const array=new Uint8Array(n*n*4)
  function sample(x:number,y:number,count:number){
    const ix=Math.floor(x),iy=Math.floor(y),m=count-1
    const a=ix&m,b=ix+1&m,c=(iy&m)*n,d=(iy+1&m)*n
    const u=x-ix,v=y-iy
    return mix(mix(vals[a+c],vals[b+c],u*u*(3-2*u)),mix(vals[a+d],vals[b+d],u*u*(3-2*u)),v*v*(3-2*v))
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let f=0,r=0,height=1,s=0
    for(let k=4;k<=512;k*=2){
      const q=sample(x*k/n,y*k/n,k)
      f+=q*height;r+=Math.abs(q-.5)*height;s+=height;height*=.61
    }
    const p=(y*n+x)*4
    array[p]=clamp((f/s-.5)*1.9+.5)*255
    array[p+1]=clamp(r/s*2.9)*255;array[p+2]=vals[p/4]*255
    array[p+3]=255
  }
  const noise=new T.DataTexture(array,n,n)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.generateMipmaps=true;noise.minFilter=T.LinearMipMapLinearFilter
  noise.magFilter=T.LinearFilter;noise.needsUpdate=true
  return noise
}

export const quadVS=`varying vec2 vUV;
void main(){vUV=position.xy*0.5+0.5;gl_Position=vec4(position.xy,1.,1.);}`

import {penumbraUniforms} from './penumbra'

export function sharedUniforms(noise:T.Texture,stars:T.Texture) {
  return {
    ...penumbraUniforms(noise),
    uRegion:{value:0},uStars:{value:stars},uNoise:{value:noise},
    uTime:{value:0},uNow:{value:0},uAge:{value:1},uInterval:{value:0},uDawn:{value:0},uDescent:{value:0},
    uSun:{value:SUN},uHole:{value:HOLE},uRadius:{value:HORIZON},
    uWave:{value:-1},uPower:{value:0},uMode:{value:0},uMotion:{value:1},
    uStorm:{value:V()},uThunder:{value:0},uWake:{value:1},uCoarse:{value:0},
    uPulseCenter:{value:V()},uPulseColor:{value:V(0,.8,1)},
    uPulse:{value:0},uFlash:{value:0},uHurt:{value:0},
    uEye:{value:V()},uLook:{value:new T.Matrix3()},uFocal:{value:new T.Vector2()},uCenter:{value:new T.Vector2()},
    uTint:{value:V(.09,.72,1)},uHeat:{value:0},uBank:{value:0},uGun:{value:0},uShot:{value:0},uGrip:{value:0}
  }
}
export type Shared=ReturnType<typeof sharedUniforms>
export async function textures(){
  const stars=await new T.TextureLoader().loadAsync(skyURL)
  stars.wrapS=T.RepeatWrapping
  return sharedUniforms(makeNoise(),stars)
}
export function createSky(uniforms:Shared) {
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:true,depthWrite:false,vertexShader:solarVertex,fragmentShader:skyShader.replace('// SOLAR_TRANSPORT',corona),
    uniforms:{...uniforms,uGeodesic:{value:geodesics()}}
  }))
  // Draw at the far plane once opaque structures have filled depth.
  // Fragments behind the skyline skip gravitational transport entirely.
  mesh.name='Celestial field'
  mesh.frustumCulled=false;mesh.renderOrder=9000
  return mesh
}
