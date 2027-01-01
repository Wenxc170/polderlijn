import type {Service} from './network.ts'
import {clamp,KM} from './math.ts'
import {metre,traction,pull} from './traction.ts'

// A path is immutable and shared between departures of the same service.
// Each train carries only its own cursor and current movement authority.
const profiles=new WeakMap<Service,Map<string,ExpressPath>>()
type Cursor={segment:number,authority:number,grade:number}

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
  grades:number[]=[]
  time:number[]=[0]
  scale:number
  constructor(line:Service,first:number,last:number,top:number,seconds:number){
    const motor=traction(line.model)
    const x=[0],caps=[0],total=line.offset[last]-line.offset[first]
    let peak=0,begin=0,span=0,previous=0
    for(let j=first;j<last;j++){
      const e=line.links[j],forward=e.a===line.nodes[j],base=line.offset[j]-line.offset[first]
      const append=(end:number,limit:number)=>{
        const cap=Math.min(top,limit)/3.6
        let at=x[x.length-1]
        if(end<=at+1e-7)return
        if(peak<cap){peak=cap;span=0;previous=at}
        if(cap!==peak)previous=end
        else if(end-previous>span){begin=previous;span=end-begin}
        caps[caps.length-1]=Math.min(caps[caps.length-1],cap)
        // Resolve the jerk ramps at both stops, speed boards and changes of
        // gradient. More distant open-line points need only a coarse grid.
        const railHeight=(u:number)=>e.point(forward?u-base:e.length-u+base).y
        let y=railHeight(at)
        const add=(s:number)=>{
          if(s-at<1e-7)return
          const next=railHeight(s)
          this.grades.push(clamp((next-y)*metre/Math.max(s-at,40),-.016,.016))
          x.push(s);caps.push(cap);at=s;y=next
        }
        if(at<4*metre)add(Math.min(end,4*metre))
        const lastKnot=Math.max(at,Math.min(end,total-4*metre))
        if(lastKnot>at){
          const grid=(finish:number,step:number)=>{
            if(finish<=at)return
            const start=at,left=finish-start
            const n=Math.max(2,Math.ceil(left/step))
            for(let i=1;i<=n;i++)add(start+left*i/n)
          }
          grid(Math.min(lastKnot,.97*KM),.107*KM)
          grid(Math.min(lastKnot,total-.96*KM),peak>50?.55*KM:.37*KM)
          grid(lastKnot,.132*KM)
        }
        add(end)
      }
      if(e.zones){
        for(let k=0;k<e.zones.length;k++){
          const i=forward?k:e.zones.length-1-k
          const end=forward?e.zones[i][0]:1-(e.zones[i-1]?.[0]??0)
          append(base+e.length*end,e.zones[i][1])
        }
      }else append(base+e.length,e.speed)
    }
    const n=x.length,v=caps.slice(),grades=this.grades
    caps[n-1]=v[n-1]=0
    // A long high-speed corridor gets a sustained full-speed window. Spend
    // the slack outside it, on the urban approaches and an unpowered run-in.
    const fast=peak>=50&&span>KM*7&&top>=180
    const core=fast?x.map(d=>d>begin+span*.09&&d<begin+span*.72):null
    // With time in hand the driver can cut power on the final approach.
    // Dissipate kinetic energy over an actual distance, accounting for
    // grade and rolling resistance. Short hops need almost no coasting.
    const coastStart=Math.max(total*.64,total-5.2*KM)
    const rollout=x.map(d=>Math.max(0,(d-coastStart)/metre))
    const dist=x.map((s,i)=>(s-(x[i-1]??0))/metre)
    const brakes=grades.map((g,i)=>Math.max(.26,motor.brake*(i===n-2?.56:.92)+g*7))
    // Integrate v² both ways. Acceleration depends on tractive effort,
    // available power and mass. The brake sweep sees beyond link boundaries.
    const run=(scale:number,cruise:number,window:boolean)=>{
      for(let i=1;i<n-1;i++){
        const u=v[i-1],d=dist[i]/scale,g=grades[i-1]
        let economical=cruise
        if(rollout[i]>0&&cruise>5){
          const loss=(motor.rolling+motor.drag*cruise*cruise)*2*rollout[i]/scale
          economical=Math.sqrt(Math.max(cruise*cruise*.69,cruise*cruise-loss))
        }
        const cap=Math.min(caps[i],window&&core?.[i]?peak:economical)
        if(u>=cap){v[i]=cap;continue}
        const middle=Math.sqrt(u*u+d*pull(motor,u,g))
        const a=pull(motor,middle,g)*(i===1?.64:.943)
        v[i]=Math.min(cap,Math.sqrt(u*u+2*a*d))
      }
      let duration=0
      for(let i=n-2;i>=0;i--){
        v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*brakes[i]*dist[i+1]/scale))
        duration+=2*dist[i+1]/(scale*(v[i]+v[i+1]))
      }
      return duration
    }
    let scale=1
    const full=peak*1.12
    // Some modelled throats are longer than their timetable permits. Fit
    // metres per scene unit once per leg, never boost motor power or brake
    // strength to hit an impossible deadline. Leave room for recovery.
    const budget=seconds-Math.min(3.4,seconds*.035)
    let duration=run(1,full,true)
    if(duration>budget){
      let lo=1,hi=Math.max(1.1,(duration/budget)**2)
      while(run(hi,full,true)>budget&&hi<10000)hi*=1.35
      for(let k=0;k<10;k++){
        const m=(lo+hi)*.5
        if(run(m,full,true)>budget)lo=m
        else hi=m
      }
      scale=hi
    }
    let lo=0,hi=full
    const window=!!core&&run(scale,Math.min(11,total/(metre*seconds*scale)*.7),true)>seconds
    for(let k=0;k<13;k++){
      const m=(lo+hi)*.5
      if(run(scale,m,window)>seconds)lo=m
      else hi=m
    }
    duration=run(scale,hi,window)
    this.scale=scale
    this.distance=x
    this.speed=v.map(u=>u*(metre*scale*duration/seconds))
    // Independent safety envelope. A delayed train may use the unused
    // effort and cruise allowance but cannot overrun a lower speed board.
    const free=this.ceiling=caps.slice()
    free[0]=caps[1]
    for(let i=n-2;i>=0;i--)
      free[i]=Math.min(free[i],Math.sqrt(free[i+1]**2+2*brakes[i]*1.09*dist[i+1]/scale))
    for(let i=0;i<n;i++){
      free[i]*=metre*scale
      if(i)this.time[i]=this.time[i-1]+2*(x[i]-x[i-1])/(this.speed[i-1]+this.speed[i])
    }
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
    const a=v[i],b=v[i+1],p=clamp((x-this.distance[i])/(this.distance[i+1]-this.distance[i]))
    return Math.sqrt(Math.max(0,a*a+(b*b-a*a)*p))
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
    return {pos:this.distance[i]+dt*(v+.5*a*dt),speed:Math.max(0,v+a*dt)}
  }
  command(x:number,time:number,dt:number,cursor:Cursor,speed:number){
    const i=this.interval(x,cursor),u=this.velocity(i,x,this.speed)
    const spent=this.time[i]+2*(x-this.distance[i])/Math.max(.00001,this.speed[i]+u)
    const late=time-dt-spent
    const a=(this.speed[i+1]-this.speed[i])/(this.time[i+1]-this.time[i])
    const ahead=x+dt*Math.max(speed,u+.5*a*dt,.01)
    const j=ahead>this.distance[i+1]?this.locate(this.distance,ahead):i
    cursor.grade=this.grades[i]
    cursor.authority=this.velocity(j,ahead,this.ceiling)
    // Start changing effort before the next break in the speed curve.
    // Following the derivative with a short error correction avoids
    // oscillating between traction and braking near cruise speed.
    const left=this.time[i+1]-spent
    let gradient=a
    if(left<2.45&&i+2<this.time.length){
      const next=(this.speed[i+2]-this.speed[i+1])/(this.time[i+2]-this.time[i+1])
      gradient+=(next-a)*clamp((2.45-left)/4.9)
    }
    const target=u*clamp(1+late*.044,.54,1.75)
    if(i===this.speed.length-2){
      // On the last metres v² = 2 a s. Following a negative derivative
      // with a lag controller can settle at zero just before the marker.
      // Use the braking envelope at the current position and let the
      // position integrator clamp the final fractional step to the stop.
      cursor.authority=this.velocity(i,x,this.ceiling)
      return Math.min(cursor.authority,Math.max(target+a*dt,u*.52))
    }
    const demand=gradient+(target-speed)/1.11
    return Math.min(cursor.authority,Math.max(0,speed+demand*dt))
  }
}
