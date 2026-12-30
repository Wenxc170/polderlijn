import {ExpressPath} from './express.ts'
import { KM } from './math.ts'
import type { Entry } from './almanac.ts'
import type { Service } from './network.ts'
import { stock } from '../data/services.ts'
import { german } from '../data/region.ts'
import type { Train, Call, Run } from './sim.ts'

/** The game clock, signal deadlines and these instants all use simulation
 * seconds. A service may cross midnight. Never wrap an elapsed deadline. */
export interface Instant {a:number,d:number,index:number}
interface Section {
  start:number
  end:number
  up:number
  down:number
  cost:number
  rate:number
  scale:number
  path?:ExpressPath
  segment:number
}
interface Segment {section:Section,offset:number,distance:number,limit:number,exit:number}
const unit=KM/3600

// When multiple events share a minute (especially tram-trains), assign the
// seconds within that minute in order. Departures with a published dwell
// stay on the minute. A zero-minute stop still opens its doors.
function instants(e:Entry,depart:number){
  const seconds:number[]=[depart]
  const origin=e.calls[0].d
  for(let i=1;i<e.calls.length;i++){
    const stop=e.calls[i]
    seconds.push(depart+(stop.a-origin)*60)
    if(i<e.calls.length-1)seconds.push(depart+(stop.d-origin)*60)
  }
  for(let i=0;i<seconds.length;){
    let j=i+1,weight=0
    while(j<seconds.length&&seconds[j]===seconds[i])weight+=j++%2?34:16
    for(let k=i+1;k<j;k++)seconds[k]=seconds[k-1]+(k%2?34:16)*Math.min(1,55/weight)
    i=j
  }
  return seconds
}

function progress(x:Section,time:number){
  const t=time-x.start,left=x.end-time
  if(t<=0)return 0
  if(left<=0)return x.cost
  if(t<x.up)return x.rate*t*t/(2*x.up)
  if(left<x.down)return x.cost-x.rate*left*left/(2*x.down)
  return x.rate*(t-x.up*.5)
}
function instant(x:Section,cost:number){
  const t=Math.max(0,cost)/x.rate,remaining=Math.max(0,x.cost-cost)/x.rate
  if(t<x.up*.5)return x.start+Math.sqrt(2*t*x.up)
  if(remaining<x.down*.5)return x.end-Math.sqrt(2*remaining*x.down)
  return x.start+t+x.up*.5
}

/** A profile is integrated over the entire distance between passenger
 * calls, including intermediate signals, bypasses and differing limits.
 * Cost is running time at line speed. Model yards deliberately spread some
 * short stops apart, so distance conversion can vary by section. The actual
 * timetable, station calls and speed limits stay in railway units. */
export class TrainClock {
  marks:(Instant|undefined)[]=[]
  calls:Instant[]=[]
  readonly passing?:number[]
  legs:Segment[]=[]
  depart:number
  arrival:number
  // The published timetable above never moves. Supply is a late unit
  // before departure, carry is the part that cannot be recovered yet.
  supply=0
  carry=0
  extraStop=0
  wasLate=false
  get available(){return this.depart+this.supply}
  waiting=true
  selected=false
  pending?:{snapshot:number,retry:number}
  constructor(line:Service,e:Entry,depart:number){
    this.depart=depart
    const secs=instants(e,depart)
    const top=stock[line.model].max
    this.passing=german?.capacity?.passing?.[e.id]
    let j=0
    for(let i=0;i<line.nodes.length;i++){
      if(!line.calls[i])continue
      // A passing signal, a junction or a request to use a relief track
      // never creates a passenger stop or a dwell in a numbered working.
      if(e.calls[j]?.st!==line.nodes[i])throw Error('Mismatched call '+e.id+' at '+i)
      const cur={index:i,a:secs[Math.max(0,j*2-1)],d:secs[Math.min(secs.length-1,j*2)]}
      if(i===0)cur.a=depart-Math.max(36,Math.min(140,e.calls[0].d*60))
      this.marks[i]=cur
      const prev=this.calls.at(-1)
      this.calls.push(cur)
      j++
      if(prev){
        const total=cur.a-prev.d
        if(total<=0)throw new Error('Non-monotonic train '+e.id+' at '+line.nodes[i].code)
        const section:Section={start:prev.d,end:cur.a,up:0,down:0,cost:0,rate:0,scale:1,segment:0}
        let highSpeed=false,zoned=false
        for(let k=prev.index;k<i;k++){
          const track=line.links[k],limit=Math.min(top,track.speed)*unit
          if(track.zones)zoned=true
          if(track.speed>=180)highSpeed=true
          this.legs[k]={section,limit,offset:section.cost,distance:line.offset[k]-line.offset[prev.index],exit:Infinity}
          section.cost+=track.length/limit
        }
        const avg=(line.offset[i]-line.offset[prev.index])/section.cost
        section.up=Math.min(total*.24,avg/.162)
        section.down=Math.min(total*.215,avg/.215)
        section.rate=section.cost/(total-(section.up+section.down)*.5)
        section.scale=Math.max(1,section.rate/.91)
        if(zoned||highSpeed&&line.offset[i]-line.offset[prev.index]>KM*2.4&&top>=180){
          section.path=ExpressPath.forService(line,prev.index,i,top,total)
          section.scale=section.path.scale
        }else{
          // Conventional trains must also brake before a lower limit,
          // including a sequence of several short inter-station tracks.
          for(let k=i-2;k>=prev.index;k--){
            const next=this.legs[k+1]
            this.legs[k].exit=Math.min(next.limit,Math.sqrt(next.exit**2+.34*line.links[k+1].length/section.scale))
          }
        }
      }
    }
    this.arrival=this.calls.at(-1)!.a
    if(j!==e.calls.length)throw Error('Inconsistent call mask '+e.id)
  }
  atLeg(index:number){
    const p=this.legs[index]
    return p.section.path?p.section.start+p.section.path.elapsed(p.distance):instant(p.section,p.offset)
  }
  // Used only to place the opening tableau or following an explicit clock
  // change. Afterwards every metre must be cleared by the interlocking.
  locate(now:number){
    for(let i=0;i<this.calls.length;i++){
      const p=this.calls[i]
      if(now>=p.a&&now<p.d||now<p.d&&i===0||i===this.calls.length-1)
        return {index:p.index,pos:0,speed:0,stopped:true}
      const next=this.calls[i+1]
      if(now>=next.a)continue
      let j=p.index
      const x=this.legs[j].section
      if(x.path){
        const {pos,speed}=x.path.sample(now-x.start)
        while(j+1<next.index&&this.legs[j+1].distance<=pos)j++
        return {index:j,pos:Math.max(0,pos-this.legs[j].distance),speed,stopped:false}
      }
      const cost=progress(x,now)
      while(j+1<next.index&&this.legs[j+1].offset<=cost)j++
      const {offset,limit,exit}=this.legs[j]
      const pos=Math.max(0,(cost-offset)*limit)
      const rem=((this.legs[j+1]?.section===x?this.legs[j+1].offset:x.cost)-offset)*limit-pos
      // A clock jump can place a conventional train just before a speed
      // board. Start on the same braking curve as continuous running.
      const v=limit*x.rate*Math.min(1,(now-x.start)/x.up,(x.end-now)/x.down)
      const speed=exit<limit?Math.min(v,Math.sqrt((exit*x.scale)**2+.34*x.scale*Math.max(0,rem))):v
      return {index:j,pos,speed,stopped:false}
    }
    throw new Error('Empty diagram')
  }
  lag(index:number,pos:number,now:number){
    const p=this.legs[index]
    if(p.section.path)return Math.max(0,now-p.section.start-p.section.path.elapsed(p.distance+pos,p.section))
    return Math.max(0,now-instant(p.section,p.offset+pos/p.limit))
  }
  command(index:number,pos:number,now:number,step:number){
    const p=this.legs[index],x=p.section
    if(x.path)return x.path.command(p.distance+pos,now-x.start,step,x)
    // Recompute the required cruise speed from the remaining distance,
    // including the triangular braking part. Chasing the last sample after
    // a signal stop would put the train on full power until too late to brake.
    const left=x.end-now+.5*step
    if(left<=0)return p.limit*x.scale
    const distance=(x.cost-p.offset)*p.limit-pos
    const cruise=Math.max(0,distance)/Math.max(.005,left-.5*Math.min(x.down,left))
    if(left<x.down*1.35||left<30)return cruise
    const behind=(progress(x,now-step)-p.offset)*p.limit-pos
    // A delayed express can use its recovery margin on the open line.
    // Do not carry the same deficit through every subsequent junction.
    return Math.max(cruise,Math.min(x.rate*p.limit,cruise)+Math.max(0,behind)*.012)
  }
}

export function forecastClock(t:Train,elapsed:number,ready:number):Run|undefined{
  const c=t.clock!
  if(t.finished||t.hidden&&!c.waiting)return
  const schedule:Call[]=[]
  let slip=t.delay
  for(const p of c.calls){
    // A booked train can still be in the depot. Its origin belongs in
    // the forecast even though no one can board until it is in the bay.
    const pendingOrigin=c.waiting&&t.hidden&&p.index===0&&t.atStation
    if(p.index<t.index||p.index===t.index&&!t.calling&&!pendingOrigin)continue
    const st=t.line.nodes[p.index],here=p.index===t.index
    const end=p.index===t.line.nodes.length-1
    const arrive=here?0:Math.max(0,p.a-elapsed+slip)
    const carried=Math.max(0,Math.min(slip,c.carry)-Math.min(36,(p.d-p.a)*.25))
    const depart=end?Infinity:here?Math.max(ready,(pendingOrigin?c.available:p.d)-elapsed):
      Math.max(arrive+Math.min(13,p.d-p.a),p.d-elapsed+carried)
    if(!end)slip=Math.max(0,depart+elapsed-p.d)
    const bay=here&&!pendingOrigin?t.platform:p.index===t.index+1&&t.hasEntry?t.entry:0
    // Bay offsets belong to the physical group at this end of the link.
    // At Kiel and Sloterdijk two- and four-lane groups share one stop.
    const platform=bay?t.link.floor(st).platform(bay):0
    schedule.push({st,index:p.index,arrive,depart,rule:t.usage(st,1,p.index),platform})
  }
  return schedule.length>1?{train:t,dir:1,number:t.number,schedule,trip:t.trips}:undefined
}

