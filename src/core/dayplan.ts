import { almanac, type Entry } from './almanac.ts'
import { TrainClock } from './clockwork.ts'
import { mod } from './math.ts'
import type { Network, Service, Station } from './network.ts'
import { Train } from './sim.ts'
import {boundaryKey,extend} from './frontier.ts'
import { working } from './working.ts'

const lead=42
const day=86400

/** The service-day clock has one minute-wheel for all countries. A change
 * of date is just another bucket. No timer callbacks and no per-frame scan
 * of the full timetable. Only running trains own blocks or platforms. */
export class DayPlan {
  private bins:Entry[][]=Array.from({length:1440},()=>[])
  private templates=new Map<string,Service>()
  private network:Network
  private stops=new Map<Station,Set<Train>>()
  private booked=new Map<Entry,Train>()
  active=new Map<Entry,Train>()
  private atMinute=0
  private next=0
  lastClock=-1
  constructor(net:Network){
    this.network=net
    for(const e of almanac(net).entries)if(!e.weekend)this.bins[mod(e.reference[1],1440)].push(e)
  }
  get entries(){return almanac(this.network).entries}
  at(st:Station):ReadonlySet<Train>|undefined{return this.stops.get(st)}
  private make(e:Entry,depart:number){
    const gate=boundaryKey(e)
    const key=gate?e.group+'@'+gate:e.group
    let line=this.templates.get(key)
    if(!line){
      line=extend(this.network,working(this.network,[],e).line,gate)
      this.templates.set(key,line)
    }
    const t=new Train(4000000+e.id,line,0,1)
    t.duties=[e]
    t.clock=new TrainClock(line,e,depart)
    t.waitUntil=depart
    t.status='off'
    t.hidden=true
    return t
  }
  // Journey planning can reference a future train before it enters service.
  // Its identity is kept so that a later platform change follows the ticket.
  reserve(e:Entry,depart:number){
    const existing=this.active.get(e)||this.booked.get(e)
    if(existing&&Math.abs(existing.clock!.depart-depart)<1)return existing
    const t=this.make(e,depart)
    this.booked.set(e,t)
    return t
  }
  enlist(t:Train){
    const e=t.duties[0]!
    this.active.set(e,t)
    this.booked.delete(e)
    for(const {st} of e.calls){
      let list=this.stops.get(st)
      if(!list)this.stops.set(st,list=new Set())
      list.add(t)
    }
  }
  retire(t:Train){
    const e=t.duties[0]!
    this.active.delete(e)
    for(const {st} of e.calls)this.stops.get(st)?.delete(t)
    t.clock!.waiting=false
    t.hidden=true
    t.status='off'
  }
  reset(clock:number,elapsed:number,selected?:Entry){
    for(const t of this.booked.values())t.clock!.waiting=false
    this.booked.clear()
    this.stops.clear()
    this.active.clear()
    this.lastClock=clock
    const minute=Math.floor((clock+lead)/60)+1
    this.atMinute=minute%1440
    this.next=elapsed+minute*60-clock-lead
    const trains:Train[]=[]
    for(const e of this.entries){
      if(e.weekend&&e!==selected)continue
      const start=e.reference[1]*60
      const age=mod(clock-start+lead,day)-lead
      const end=e.after.length?e.after[0].a*60-start+(e.after[0].name.startsWith('London')?3600:0):
        e.reference.at(-1)!*60-start
      if(e!==selected&&age>=end+(e.after.length?360:18))continue
      const t=this.make(e,e===selected?elapsed+72:elapsed-age)
      if(e===selected)t.clock!.selected=true
      trains.push(t)
    }
    const score=(t:Train)=>t.clock!.selected?8:t.publicId===837&&t.line.category==='ICE'?6:t.line.fast?2:1
    return trains.sort((a,b)=>score(b)-score(a)||a.id-b.id)
  }
  launch(elapsed:number,add:(train:Train)=>void){
    while(elapsed>=this.next){
      for(const e of this.bins[this.atMinute]){
        if(this.active.has(e))continue
        const t=this.booked.get(e)??this.make(e,this.next+lead)
        this.enlist(t);add(t)
      }
      this.next+=60
      this.atMinute=(this.atMinute+1)%1440
    }
  }
}

