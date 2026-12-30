import rates from '../data/reliability.json' with {type:'json'}
import { clamp, Rng } from './math.ts'
import type { Link, Station } from './network.ts'
import type { Train, Fault } from './sim.ts'
import type { Climate } from './weather.ts'

export type Frequency='real'|'low'|'normal'|'high'
export interface Profile {
  late:number
  start:number[] // cumulative probabilities at 3/6/15/30 minutes
  fresh:number // newly accumulated >=6 minutes per operating hour
  cross?:number // incurs >=6 minutes, including accumulated smaller losses
  minor?:number
  long:number
  peak:number
  normal:number
  night?:number
}
type State={S:Profile,R:Profile,F:Profile,local:number}
const de:Record<string,State>=rates.de,nl:Record<string,Profile>=rates.nl
const sites:Record<string,number>=rates.sites
// Belgium and Luxembourg publish different measures. The absolute arrival
// figures are real. Their event timing is a proxy, never a per-stop die roll.
const proxy=(late:number,factor:number):Profile=>{
  const x=Math.sqrt(late/nl.all.late)*factor
  return {...nl.all,late,start:nl.all.start.map(p=>p*x),fresh:nl.all.fresh*x,cross:nl.all.fresh*x*x,minor:nl.all.minor!*x}
}
const be=proxy(rates.be,1.21),lu=proxy(rates.lu,1.52)

// The survey observes threshold crossings during movement. The tabletop
// injects new losses at passenger calls only, losing some exposure at
// origins and between widely spaced calls. Rescale that residual per
// product, leaving observed origin and single-event rates untouched.
export const residual={S:1,R:1.4,F:3.15}
function threshold(st:Station,p:Profile){
  if(st.country!=='DE')return p.cross??p.fresh
  const state=de[st.state]??de.DE
  const factor=p===state.S?residual.S:p===state.R?residual.R:residual.F
  return p.fresh+Math.max(0,(p.cross??0)-p.fresh)*factor
}
export const observations={de,nl,be,lu}
export function observed(st:Station){
  if(st.country==='DE')return (de[st.state]??de.DE).local
  if(sites[st.code]!=null)return sites[st.code]/10000
  return st.country==='LU'?lu.late:undefined
}

export function profile(st:Station,category:string):Profile{
  if(st.country==='NL')return nl[category]??nl[category==='ES'||category==='NJ'?'N':'RS']
  if(st.country==='BE')return be
  if(st.country==='LU')return lu
  const region=de[st.state]??de.DE
  return /^S\d*$/.test(category)?region.S:/^(?:ICE?|EST|EC[ED]?|TGV|RJX?|WB|FLX|E[NS]|NJ)$/.test(category)?region.F:region.R
}
export function exposure(st:Station,h:number,p:Profile){
  const baseline=st.country==='BE'?be.late:nl.all.late
  const area=sites[st.code]!=null?clamp(Math.sqrt((sites[st.code]/10000+.02)/(baseline+.02)),.65,1.65):1
  const hour=h>=7&&h<9||h>=16&&h<19?p.peak:h<6||h>=22?p.night??p.normal:p.normal
  return area*clamp(hour,.6,1.6)
}
function severity(r:Rng,long:number){
  return r.chance(long)?r.range(15,29):r.range(6,15)
}
function kind(e:Link,s:Station,w:Climate,r:Rng):Fault{
  // Allow for operational interventions separately from the asset mix.
  const x=r.next()
  if(w==='wind'&&x<.6)return 'wind'
  if(e.liftSpan&&x<.48)return 'bridge'
  if(x<.08)return 'turn'
  if(x<.16&&s.lanes.length>2)return 'change'
  if(x<(w==='rain'||w==='storm'?.31:.21))return 'leaves'
  // German parliamentary returns count lost minutes, not fault counts.
  const [signals,points,wire,works]=s.country==='DE'?[3426,1861,294,690]:rates.tech.mix
  const v=r.next()*(signals+points+works+(e.overhead?wire:0))
  return v<signals?'signal':v<signals+points?'switch':v<signals+points+works?'works':'wire'
}

// The arrival series is a measure of *existing* delays, never the incident
// probability. Aggregate exposure over actual calls of trains in service.
// Keep the three random streams independent of frame rate and camera motion.
export class Reliability {
  private starts=new Rng(960312)
  private stops=new Rng(370258)
  private faults=new Rng(700223)
  private budget=-Math.log(1-this.faults.next())
  private after=0
  inherited=0
  fresh=0
  recovered=0
  // An inherited delay is spent in the depot. Holding a busy platform
  // until a late unit appears would block unrelated through trains.
  origin(t:Train,hour:number){
    const p=profile(t.from,t.line.category),d=p.start
    const x=this.starts.next()/exposure(t.from,hour,p)
    if(x>=d[0])return 0
    this.inherited++
    const minutes=x<d[3]?this.starts.range(30,43):x<d[2]?this.starts.range(15,30):
      x<d[1]?this.starts.range(6,15):this.starts.range(3,6)
    return Math.floor(60*minutes)
  }
  // Draw only at a real passenger call. A train which is already late
  // carries its delay forward without drawing another delay at every stop.
  dwell(t:Train,hour:number){
    const c=t.clock!,mark=c.marks[t.index]!
    const p=profile(t.from,t.line.category)
    const hours=clamp((c.legs[t.index].section.end-mark.d)/3600,.01,1.6)
    const q=exposure(t.from,hour,p)*hours
    const major=t.delay<360?threshold(t.from,p):0,minor=t.delay<180?p.minor??p.fresh*1.45:0
    if(!this.stops.chance(-Math.expm1(-(major+minor)*q)))return 0
    this.fresh++
    const x=this.stops.next()*(major+minor)
    const min=x>=major?this.stops.range(3,6):x<p.fresh?severity(this.stops,p.long):
      Math.max(.5,this.stops.range(6.75,11.5)-t.delay/60)
    return Math.floor(min*60)
  }
  fault(t:Train,st:Station,w:Climate,hour:number,now:number){
    if(now<this.after||t.link.closed||t.link.scenic||t.model==='CARGO')return
    const p=profile(st,t.line.category)
    const weather=w==='storm'||w==='snow'||w==='wind'?1.55:w==='rain'?1.14:1
    const factor=Math.sqrt((p.fresh+.02)/(nl.all.fresh+.02))
    this.budget-=rates.tech.rate*clamp(factor,.55,2.1)*exposure(st,hour,p)*weather
    if(this.budget>0)return
    this.budget=-Math.log(1-this.faults.next())
    // Only selected network-scale incidents enter the control desk.
    // Suppress overlapping new bulletins for 20 simulated minutes.
    this.after=now+1200
    return kind(t.link,st,w,this.faults)
  }
}
