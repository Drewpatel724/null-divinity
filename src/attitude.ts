import {Euler,Quaternion,Vector3} from 'three'
import {clamp,ease,tau,V} from './math'

const axis=V()
const orient=new Quaternion(),step=new Quaternion(),angles=new Euler(0,0,0,'YXZ')
type Rotatable={yaw:number,pitch:number,roll:number,forward:Vector3,right:Vector3,up:Vector3}
const read=(g:Rotatable)=>orient.setFromEuler(angles.set(g.pitch,-g.yaw,g.roll))
// Rotate in the pilot frame. Do not accumulate Euler increments in world
// space. Ring crossing is continuous even when the camera flies over a pole.
// The singularity convention only affects the yaw/roll split at the pole.
export function localTurn(g:Rotatable,yaw:number,pitch:number,roll:number){
  const angle=Math.hypot(yaw,pitch,roll)
  if(angle<1e-14)return
  axis.set(pitch/angle,-yaw/angle,roll/angle)
  read(g).multiply(step.setFromAxisAngle(axis,angle)).normalize()
  const {x,y,z,w}=orient
  const u=2*(x*z+y*w),v=1-2*(x*x+y*y),t=2*(w*x-y*z)
  const cosPitch=Math.hypot(u,v)
  if(cosPitch<1e-10){
    g.yaw=0
    g.roll=2*Math.atan2(z,w)
    if(g.roll>Math.PI)g.roll-=tau
    if(g.roll< -Math.PI)g.roll+=tau
  }else{
    g.yaw=Math.atan2(-u,v)
    g.roll=Math.atan2(2*(x*y+z*w),1-2*(x*x+z*z))
  }
  g.pitch=Math.atan2(t,cosPitch)
}

export function bankFrame(g:Rotatable){
  const c=Math.cos(g.roll),s=Math.sin(g.roll)
  g.right.multiplyScalar(c).addScaledVector(g.up,s)
  g.up.crossVectors(g.right,g.forward)
}

// Correct a bank without swinging the aiming ray. Arrest roll with a
// finite torque and a critically damped approach to the arresting horizon.
export function recover(roll:number,rate:number,dt:number){
  const w=6.6,k=rate+w*roll,decay=Math.exp(-w*dt)
  const angle=(roll+dt*k)*decay
  const speed=(rate-dt*w*k)*decay
  if(Math.abs(angle)<.00014&&Math.abs(speed)<.001)return [0,0]
  // Cap the correction rate for a full inversion.
  return [clamp(angle,roll-2.73*dt,roll+2.73*dt),clamp(speed,-2.73,2.73)]
}

// Drive roll only while a control is held. The angular motor ramps
// independently of the linear jets and does not roll in the headset.
export function rollStep(rate:number,input:number,dt:number){
  const k=input?9.5:11.6,target=input*1.82
  const next=rate+(target-rate)*ease(k,dt)
  return [next,target*dt+(rate-next)/k]
}

const thrust=V()
// Conservative coast. Steering adds impulse in the glove frame, never
// bleeds transverse momentum. Over-speed impulses from a slingshot or
// collision can always be cancelled with opposing thrust. At the suit
// speed limit only the outward part of manual acceleration is lost.
export function freeImpulse(g:Rotatable,v:Vector3,x:number,y:number,z:number,boost:number,dt:number){
  if(x===0&&y===0&&z===0)return
  const cap=Math.max(114,v.length())
  thrust.copy(g.right).multiplyScalar(x).addScaledVector(g.up,y).addScaledVector(g.forward,z).clampLength(0,1)
  v.addScaledVector(thrust,(58+107*boost)*dt).clampLength(0,cap)
}
