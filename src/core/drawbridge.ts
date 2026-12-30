import {smooth} from './math.ts'
import type {Incident} from './sim.ts'
import {secondsPerTick} from './weather.ts'

// Traffic and trains advance on the same clock, including accelerated play.
// Give the last road users time to cross before raising the two leaves.
// Derive all phases from the event, including when the camera arrives late.
export class BridgeGate {
  a=0
  b=0
  warning=false
  angle=0
  barrier=0
  private start=-Infinity
  private finish=-Infinity
  private last=-Infinity

  update(event:Incident|undefined,time:number,simTime:number){
    if(time<this.last)this.start=this.finish=-Infinity
    this.last=time
    if(event?.openedAt!==undefined){
      this.start=time-(simTime-event.openedAt)/secondsPerTick
      this.finish=time+(event.end-simTime)/secondsPerTick
    }
    const age=time-this.start,remaining=this.finish-time
    this.warning=age>=0&&remaining>0
    this.barrier=smooth(.25,1.93,age)*smooth(.1,1.87,remaining)
    this.angle=1.314*smooth(5.8,9.31,age)*smooth(2.3,6.11,remaining)
  }
  // A queue released at 1.67 v regains just 0.67 seconds per second.
  // Keep its raw, undisplaced vehicles in the tile until they catch up.
  get busy(){return this.last>=this.start&&this.last<this.finish+(this.finish-this.start+9)/.67}
  get backtrack(){return this.busy?Math.min(this.finish-this.start+4,this.last-this.start):0}

  distance(raw:number,dir:number,speed:number,spacing:number,bike=false){
    if(!this.busy)return raw
    const gate=dir>0?this.a:this.b
    const dt=this.last-this.start
    const x=(raw-gate)*dir,before=x-speed*dt
    const stop=bike?-6.81:-8.3
    if(before>=stop){
      // A bicycle or slow car already beyond the stop line must
      // clear the deck. Maintain its order and then ease back to speed.
      if(speed>9.6||before>64)return raw
      const gain=(9.6-speed)*Math.min(5.65,dt)*(1-smooth(40,64,before))
      return raw+dir*gain*(1-smooth(6,22,dt))
    }
    const rank=Math.floor((stop-before)/spacing)
    const target=stop-rank*(bike?2.86:6.68)
    const go=Math.max(0,this.last-this.finish-rank*(bike?.53:.81))
    const limit=target+speed*1.67*(go-.81*(1-Math.exp(-go/.81)))
    const ease=Math.max(0,4-Math.abs(x-limit))
    return gate+dir*(Math.min(x,limit)-ease*ease/16)
  }
}
