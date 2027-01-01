import {crossingTime} from './frontier.ts'
import {ExpressPath} from './express.ts'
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
  scale:number
  path:ExpressPath
  segment:number
  authority:number
  grade:number
}
interface Segment {section:Section,distance:number}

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

/** A profile is integrated over the entire distance between passenger
 * calls, including intermediate signals, bypasses and differing limits.
 * Model yards deliberately spread some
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
        const path=ExpressPath.forService(line,prev.index,i,top,total)
        const section:Section={start:prev.d,end:cur.a,path,scale:path.scale,segment:0,authority:0,grade:0}
        for(let k=prev.index;k<i;k++)this.legs[k]={section,distance:line.offset[k]-line.offset[prev.index]}
      }
    }
    const last=this.calls.at(-1)!
    this.arrival=last.a
    if(line.onward){
      // Retain the real dwell and departure at the final local stop.
      // The handover is not a call and must never appear in journey data.
      const call=e.calls.at(-1)!
      last.d=Math.max(last.a+16,depart+(call.d-e.calls[0].d)*60)
      const seconds=crossingTime(line,e,top)
      const path=ExpressPath.forService(line,last.index,line.nodes.length-1,top,seconds)
      this.arrival=last.d+path.elapsed(line.onward.end-line.offset[last.index])
      const section:Section={start:last.d,end:last.d+seconds,path,scale:path.scale,segment:0,authority:0,grade:0}
      for(let k=last.index;k<line.links.length;k++)
        this.legs[k]={section,distance:line.offset[k]-line.offset[last.index]}
    }
    if(j!==e.calls.length)throw Error('Inconsistent call mask '+e.id)
  }
  atLeg(index:number){
    const p=this.legs[index]
    return p.section.start+p.section.path.elapsed(p.distance)
  }
  // Used only to place the opening tableau or following an explicit clock
  // change. Afterwards every metre must be cleared by the interlocking.
  locate(now:number){
    for(let i=0;i<this.calls.length;i++){
      const p=this.calls[i]
      if(now>=p.a&&now<p.d||now<p.d&&i===0||i===this.calls.length-1&&!this.legs[p.index])
        return {index:p.index,pos:0,speed:0,stopped:true}
      const next=this.calls[i+1]
      if(next&&now>=next.a)continue
      let j=p.index
      const x=this.legs[j].section
      const {pos,speed}=x.path.sample(now-x.start)
      while(j+1<(next?.index??this.legs.length)&&this.legs[j+1].distance<=pos)j++
      return {index:j,pos:Math.max(0,pos-this.legs[j].distance),speed,stopped:false}
    }
    throw new Error('Empty diagram')
  }
  lag(index:number,pos:number,now:number){
    const p=this.legs[index]
    return Math.max(0,now-p.section.start-p.section.path.elapsed(p.distance+pos,p.section))
  }
  command(index:number,pos:number,now:number,step:number,speed:number){
    const p=this.legs[index],x=p.section
    return x.path.command(p.distance+pos,now-x.start,step,x,speed)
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

