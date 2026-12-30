import { mod, smooth } from './math.ts'
import {secondsPerTick} from './weather.ts'
import type { Link, Network } from './network.ts'
import type { Simulation } from './sim.ts'

// A miniature polder lane over the Groene Harttunnel crosses the *surface*
// railway. Distances are on the compressed model, not engineering plans.
export const polder={rail:'LDL–APN',track:839.845,road:'HFD–RTD',at:3982.701}
export const headway=5.64

// The other road is just 20.6 m north of the gates. Move both directions
// into a gap in the through traffic. Blend back to station time far away.
export function sideStreet(s:number,mid:number,dir:number,step:number,start:number){
  const x=dir*(s-mid)
  if(x< -181||x>232)return s
  const lag=mod(.5-dir*(mid-start)/step,1)*step
  return s-dir*lag*smooth(-181,-32,x)*(1-smooth(82,232,x))
}

export class Crossing {
  rail:Link
  center
  down=0
  alarm=false
  flash=0
  private started=-Infinity
  private clearAt=-Infinity
  private last=-Infinity
  constructor(net:Network){
    this.rail=net.byCode.LDL.edges.find(e=>e.code===polder.rail)!
    this.center=this.rail.point(polder.track)
  }
  update(sim:Simulation,time:number){
    const e=this.rail
    let eta=Infinity
    // Check the local approach blocks. Opposing moves keep the road
    // closed until both tails have cleared. Underground trains never count.
    for(const from of [e.a,e.b]){
      const middle=Math.floor((from===e.a?polder.track:e.length-polder.track)/e.span)
      for(let i=middle-2;i<=middle+1;i++){
        const t=sim.blocks.get(e.blockKey(from,i))
        if(!t||!t.departed||t.link!==e)continue
        const d=(polder.track-t.trackPos)*(t.reversed?-1:1)
        if(d< -t.half-13||d>t.half+Math.max(110,32*t.speed))continue
        eta=Math.min(eta,(d-t.half)/(Math.max(t.speed,1)*secondsPerTick))
      }
    }
    if(this.last<time-2||time<this.last){
      this.down=0;this.started=this.clearAt=-Infinity
    }
    this.last=time
    if(eta<Infinity){
      if(this.clearAt!==Infinity){
        // Snap to the appropriate phase if the tile loads mid-approach.
        this.started=time-Math.max(0,Math.min(6,6-eta),this.down*3.1)
        this.clearAt=Infinity
      }
      this.down=Math.max(this.down,smooth(1.52,4.27,time-this.started),1-smooth(.92,2.64,eta))
    }else{
      if(this.clearAt===Infinity)this.clearAt=time
      this.down=Math.min(this.down,1-smooth(.24,2.34,time-this.clearAt))
    }
    this.alarm=time<this.clearAt+2.34
    this.flash=Math.floor(time*3.34)%2
  }
  // Work in the driver's direction. Recover the lane index at the moment
  // red came on, queue behind the stop line, then release in sequence.
  distance(s:number,mid:number,dir:number,speed:number,step:number,time:number,bike=false){
    if(time>this.clearAt+50)return s
    const x=dir*(s-mid),was=x-speed*(time-this.started)
    const stop=bike?-11.94:dir>0?-29.58:-13.93
    if(was>=stop)return s
    const i=Math.floor((stop-was)/step)
    const limit=stop-i*(bike?2.52:6.58)
    let release=this.clearAt+2.32+i*.82
    if(!bike&&Number.isFinite(this.clearAt)){
      // Three queued vehicles per gap. Cars coming off the crossing must
      // clear the tracks before giving way at the second junction.
      const travel=-(stop+20.6*dir)/(speed*1.36)
      const earliest=this.clearAt+2.32+travel+1.03
      const first=earliest+mod(4.12-earliest,headway)
      const pass=first+Math.floor(i/3)*headway+(i%3)*1.22
      release=pass-travel-.89-i*6.58/(speed*1.36)
    }
    const go=Math.max(0,time-release)
    const target=limit+speed*1.36*(go-1.05*(1-Math.exp(-go/1.05)))
    const ease=Math.max(0,5-Math.abs(x-target))
    return mid+dir*(Math.min(x,target)-ease*ease/20)
  }
}
