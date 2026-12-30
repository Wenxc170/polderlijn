import type {Service} from './network.ts'
import {KM} from './math.ts'

const unit=KM/3600
const pull=.112,brake=.148

// Services are immutable working paths. Per-train cursors stay in the
// corresponding clock section, so sharing never transfers live progress.
const profiles=new WeakMap<Service,Map<string,ExpressPath>>()
type Cursor={segment:number}

/**
 * Distance / time envelope for an express leg. Points include every change
 * of line speed in travel order. Forward and backward energy sweeps account
 * for the distance needed to accelerate and brake before each restriction.
 * Extra timetable allowance buys coasting time away from the high-speed
 * core. Neither the published stops nor the arrival instant move.
 */
export class ExpressPath {
  static forService(line:Service,first:number,last:number,top:number,seconds:number){
    let table=profiles.get(line)
    if(!table)profiles.set(line,table=new Map())
    const key=first+':'+last+':'+top+':'+seconds
    let path=table.get(key)
    if(!path)table.set(key,path=new ExpressPath(line,first,last,top,seconds))
    return path
  }
  distance:number[]
  speed:number[]
  ceiling:number[]
  time:number[]=[0]
  scale:number
  constructor(line:Service,first:number,last:number,top:number,seconds:number){
    const x=[0],caps=[0]
    let at=0,peak=0
    for(let j=first;j<last;j++){
      const track=line.links[j],forward=track.a===line.nodes[j]
      const append=(end:number,limit:number)=>{
        const cap=Math.min(top,limit)*unit
        const count=Math.max(2,Math.ceil((end-at)/(KM*.95)))
        caps[caps.length-1]=Math.min(caps[caps.length-1],cap)
        for(let k=1;k<=count;k++){
          x.push(at+(end-at)*k/count);caps.push(cap)
        }
        at=end
        peak=Math.max(peak,cap)
      }
      const base=at,zones=track.zones
      if(zones){
        for(let k=0;k<zones.length;k++){
          const i=forward?k:zones.length-1-k
          const end=forward?zones[i][0]:1-(zones[i-1]?.[0]??0)
          append(base+track.length*end,zones[i][1])
        }
      }else append(base+track.length,track.speed)
    }
    const n=x.length
    caps[n-1]=0
    const energy=(v:number,d:number,a:number)=>Math.sqrt(v*v+2*d*a)
    const free=caps.slice()
    for(let i=n-2;i>=0;i--)free[i]=Math.min(free[i],energy(free[i+1],x[i+1]-x[i],brake))
    // Identify the longest sustained fast portion, independently of travel
    // direction. A brief peak on another branch is not a cruising section.
    let centre=at*.5,span=0,begin=-1
    for(let i=0;i<n;i++){
      if(caps[i]>=peak*.96){
        if(begin<0)begin=i
      }else if(begin>=0){
        const size=x[i-1]-x[begin]
        if(size>span){span=size;centre=(x[i-1]+x[begin])*.5}
        begin=-1
      }
    }
    const penalty=x.map((d,i)=>Math.min(1,Math.max(.0,Math.abs(d-centre)/Math.max(KM*1.8,span*.46)-.078,
      caps[i]<peak*.76?.91:0)))
    const v=caps.slice()
    // Coasting is controlled by one scalar, so duration is monotonic.
    const cost=(power:number)=>{
      for(let i=1;i<n-1;i++)v[i]=Math.min(caps[i]*(1-power*penalty[i]),energy(v[i-1],x[i]-x[i-1],pull))
      let duration=0
      for(let i=n-2;i>=0;i--){
        v[i]=Math.min(v[i],energy(v[i+1],x[i+1]-x[i],brake))
        duration+=2*(x[i+1]-x[i])/(v[i]+v[i+1])
      }
      return duration
    }
    let duration=cost(0)
    if(duration<seconds){
      let a=0,b=.90
      for(let i=0;i<12;i++){
        const m=(a+b)*.5
        if(cost(m)>seconds)b=m
        else a=m
      }
      duration=cost(a)
    }
    // Model distances can exceed survey lengths inside compressed junctions.
    // Use a constant distance conversion across a leg; never warp its clock.
    const ratio=duration/seconds
    this.scale=Math.max(1,ratio)
    this.speed=v.map(u=>u*ratio)
    this.distance=x
    this.ceiling=free.map(u=>u*this.scale)
    for(let i=1;i<n;i++)this.time[i]=this.time[i-1]+2*(x[i]-x[i-1])/(this.speed[i-1]+this.speed[i])
  }
  private locate(knots:number[],v:number){
    let a=0,b=knots.length-1
    while(b-a>1){
      const i=(a+b)>>1
      if(knots[i]<=v)a=i
      else b=i
    }
    return a
  }
  private velocity(i:number,x:number,v:number[]){
    const a=v[i],b=v[i+1],p=Math.max(0,Math.min(1,(x-this.distance[i])/(this.distance[i+1]-this.distance[i])))
    return Math.sqrt(Math.max(0,a*a*(1-p)+b*b*p))
  }
  private interval(x:number,cursor?:Cursor){
    if(!cursor)return this.locate(this.distance,x)
    const i=cursor.segment,d=this.distance
    if(x>=d[i]&&x<d[i+1])return i
    if(x>=d[i+1]&&x<d[i+2])return cursor.segment=i+1
    return cursor.segment=this.locate(d,x)
  }
  elapsed(x:number,cursor?:Cursor){
    const i=this.interval(x,cursor)
    return this.time[i]+2*(x-this.distance[i])/Math.max(.00001,this.speed[i]+this.velocity(i,x,this.speed))
  }
  sample(t:number){
    const i=this.locate(this.time,t),dt=Math.max(0,t-this.time[i])
    const v=this.speed[i],a=(this.speed[i+1]-v)/(this.time[i+1]-this.time[i])
    return {pos:this.distance[i]+dt*(v+.5*a*dt),speed:v+a*dt}
  }
  command(x:number,time:number,dt:number,cursor?:Cursor){
    const i=this.interval(x,cursor),u=this.velocity(i,x,this.speed)
    const spent=this.time[i]+2*(x-this.distance[i])/Math.max(.00001,this.speed[i]+u)
    const late=time-dt-spent
    const a=(this.speed[i+1]-this.speed[i])/(this.time[i+1]-this.time[i])
    // Approach a falling limit from below. A late train can eat into its
    // coasting allowance but must still clear every speed board legally.
    const ahead=Math.min(this.distance.at(-1)!,x+dt*Math.max(.05,u+a*dt*.5))
    const ceiling=this.velocity(ahead>this.distance[i+1]?this.locate(this.distance,ahead):i,ahead,this.ceiling)
    return Math.min(ceiling,Math.max(0,u+a*dt)*Math.max(.6,1+late*.019))
  }
}
