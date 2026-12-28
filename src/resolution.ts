import {clamp} from './math'

// Apply a pixel budget and change *detail* independently. On small canvases
// the resolution may already be at the floor, yet the GPU can be over budget
// on vertex work. Use a longer recovery window to avoid hopping between LODs.
export class AutoDetail{
  coarse=false
  private count=0
  private mean=.018
  private delay=0
  reset(){
    this.coarse=false
    this.count=0
    this.mean=.018
    this.delay=0
  }
  update(dt:number,scale:number,pixels:number){
    if(dt<=0||pixels<=0)return scale
    this.mean+=.13*(Math.min(dt,.09)-this.mean)
    const minimum=clamp(Math.sqrt(198000/pixels),.36,1)
    if(++this.count>24&&this.mean>.028){
      this.count=0
      // Treat both the pixel ceiling and the scaled geometric detail as
      // independent constraints. Small native displays still drop trim.
      if(scale>minimum+.005){
        const next=Math.max(minimum,scale*.85)
        if(next<.54)this.coarse=true
        return next
      }
      if(!this.coarse){
        this.coarse=true
        this.delay=190
      }
      return minimum
    }
    if(this.delay>0)this.delay--
    if(this.count>145&&this.mean<.019){
      this.count=0
      if(this.coarse&&!this.delay&&scale>=.62){
        this.coarse=false
        this.delay=168
        return scale
      }
      if(scale<.995)return Math.min(1,scale*1.075)
    }
    return Math.max(scale,minimum)
  }
}
