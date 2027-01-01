import type { World } from '../view/renderer.ts'
import type { Station } from './network.ts'
import type { Train } from './sim.ts'
import { atPlatform, lateNotice, onBoard, serviceNote, welcome, type Bulletin } from './announcements.ts'
import { clamp, dist2 } from './math.ts'
import { secondsPerTick } from './weather.ts'

type Environment=Pick<World,'camera'|'sim'|'net'>
interface Options {speech:boolean,platformSpeech:boolean,pace:number}

// Estimate an audible approach in real seconds. Express trains can pass
// several intermediate stations before reaching their actual next stop.
export function approaching(t:Train,pace:number){
  if(t.calling||t.status==='red'||!t.departed||t.target!==t.next)return false
  // At 300 km/h 308 model metres only leave 3.7 real seconds at 1×.
  // Keep room for both languages without announcing a pass-through.
  const horizon=clamp(t.speed*secondsPerTick*pace*(t.next.bilingual?9:7.5),Math.max(83,t.half+41),750)
  return t.distanceToStop<=horizon
}

function concourse(w:Environment,previous?:Station){
  const rig=w.camera,p=rig.center
  if(rig.platform)return rig.platform.st
  // toStation pulls back in portrait to fit the platforms horizontally.
  const zoom=rig.station?Math.max(1,1.19/(rig.camera?.aspect||1.19)):1
  if(rig.mode!=='free'||rig.distance>(previous?293:260)*zoom)return
  if(rig.station&&dist2(p,rig.station)<119**2)return rig.station
  if(previous&&dist2(p,previous)<95**2)return previous
  let nearest:Station|undefined,min=76**2
  w.net.stationGrid.visit(p.x,p.z,76,st=>{
    const d=dist2(p,st)
    if(d<min){min=d;nearest=st}
  })
  return nearest
}

function departure(w:Environment,st:Station,aboard?:Train){
  const {camera:rig,sim}=w
  const rows=sim.board(st.main||st,aboard?24:9)
  const face=rig.platform?.st===st&&st.platform(rig.platform.lane)
  const row=aboard?rows.find(r=>r.train===aboard&&!r.estimated&&r.wait>0):
    rows.find(r=>r.floor===st&&r.platform===face&&r.wait>4&&r.wait<195)||
    rows.find(r=>r.floor===st&&r.wait>4&&r.wait<195)||rows.find(r=>r.wait>4)
  if(!row)return
  const item=atPlatform(st,row)
  // Allow one update when the departure becomes imminent. A reassigned
  // track alone must never replay the same announcement.
  const key=[row.train.id,row.number,row.headsign,item.lines[0].clips.at(-1)].join('/')
  return {item,key,wait:row.wait}
}

// Only mark messages when handed to the PA. A busy PA, horn, pause or
// camera change must not consume the single frame in which stops advances.
export class BroadcastPlanner {
  private channel=''
  private station?:Station
  private next=''
  private arrival=''
  private departure=''
  private terminal=''
  private welcomed=''
  private delayBand=-1
  private blocked=false
  private due=0
  private ready=0
  private boardCheck=0
  private previousStops=-1
  private nearNumber=''
  private interrupted?:Bulletin
  get active(){return !!this.channel}

  suspend(item?:Bulletin){
    if(item)this.interrupted=item
  }
  reset(){
    this.channel='';this.station=undefined
    this.interrupted=undefined
    this.next=this.arrival=this.departure=this.terminal=this.nearNumber=this.welcomed=''
    this.delayBand=this.previousStops=-1
    this.blocked=false;this.ready=this.due=this.boardCheck=0
  }
  // null cancels obsolete audio. undefined keeps the current sound running.
  poll(w:Environment,options:Options,now:number,busy?:Bulletin,manual=false,hold=false):Bulletin|null|undefined{
    const {camera:rig,sim}=w,t=rig.train,follow=rig.mode==='follow'
    const passenger=t.model!=='CARGO'&&!t.hidden&&(!t.finished||t.calling)
    const cabin=(follow||rig.inside)&&passenger&&options.speech&&!(rig.mode==='seat'&&rig.quiet)
    const platformChannel=follow&&passenger&&options.platformSpeech
    const stop=platformChannel&&t.calling&&!t.finished
    // A train pulling away should stop receiving new platform calls,
    // but let one already on the loudspeaker finish its last words.
    const finishing=platformChannel&&(busy||this.interrupted)?.zone==='platform'
    const platform=options.platformSpeech&&rig.mode==='free'?concourse(w,this.station):undefined
    const key=platform?'p'+platform.code+'/'+(rig.platform?.lane??''):cabin||stop||finishing?'t'+t.id:''
    if(key!==this.channel){
      this.reset()
      this.channel=key;this.station=platform;this.ready=now+.46
      this.previousStops=t.stops
      if(!manual)return busy?null:undefined
      busy=undefined
    }
    if(!key)return
    const valid=(item:Bulletin)=>item.zone==='platform'?!!platform||platformChannel:cabin
    if(busy){
      if(!valid(busy)){if(!manual)return null}
      else{
        this.ready=now+.68
        return manual?busy:undefined
      }
    }
    if(!manual&&(hold||now<this.ready))return
    if(this.interrupted){
      const previous=this.interrupted
      this.interrupted=undefined
      if(valid(previous)&&(previous.stage!=='halt'||t.status==='red'))return previous
    }
    if(platform){
      if(!manual&&(now<this.due||now<this.boardCheck))return
      const call=departure(w,platform)
      this.boardCheck=now+1.8
      if(!call||!manual&&(call.key===this.departure||call.wait>240&&this.departure))return
      this.departure=call.key;this.due=now+16
      return call.item
    }
    if(t.crossing)return
    const waiting=t.calling,moving=t.departed||t.pos>.01
    const station=waiting?t.from:t.next
    const visit=station.code+'/'+(waiting?t.stops:t.stops+1)
    const approachingStop=approaching(t,options.pace)
    // The last station inside the scene can be an intermediate stop on
    // an international train. Do not tell its passengers to get off.
    // A non-timetabled shuttle flips direction on arrival. A circular
    // service revisiting its origin en route has not made that turn.
    const turned=waiting&&!t.singleRun&&station===t.origin&&t.stops>0&&
      t.index===(t.dir>0?0:t.line.nodes.length-1)&&!t.duties[t.dir>0?1:0]?.after.length
    const terminal=waiting?t.finished?t.headsign===station.name:turned:
      t.to===station&&t.headsign===station.name&&t.nextIndex===(t.dir>0?t.line.nodes.length-1:0)
    const justArrived=waiting&&t.stops>0&&(this.previousStops!==t.stops||sim.elapsed-t.callTime<12)
    if(!waiting)this.previousStops=t.stops
    if(t.status!=='red')this.blocked=false
    // The visit key is identical while braking, at rest and when reversing.
    if(cabin&&(approachingStop||justArrived)&&this.arrival!==visit){
      this.arrival=visit
      const item=onBoard(t,station,true,terminal)
      if(waiting&&this.next===visit&&this.nearNumber)item.number=this.nearNumber
      this.previousStops=t.stops
      this.due=now+4.8
      return item
    }
    if(stop&&(manual||this.departure!==visit)&&
       (manual||sim.readyIn(t)/(secondsPerTick*options.pace)>(station.bilingual?4.2:2.8))){
      const call=departure(w,station,t)
      if(call){
        this.departure=visit;this.due=now+4
        return call.item
      }
      if(!manual)this.departure=visit
    }
    if(!cabin)return
    if(manual&&(waiting&&t.stops>0||approachingStop))return onBoard(t,station,true,terminal)
    if(!manual&&now<this.due)return
    if(waiting&&terminal&&this.terminal!==visit&&!manual){
      this.terminal=visit
      const item=serviceNote(t,true)
      if(item&&sim.readyIn(t)/(secondsPerTick*options.pace)>(item.lines[0]?.voice==='de'?3.5:5.2))return item
    }
    if(t.finished)return
    if(!manual&&t.model==='TER2N'&&t.from===t.origin&&this.welcomed!==t.number&&!approachingStop&&
       t.distanceToStop>240&&
       (t.atStation?sim.readyIn(t)>secondsPerTick*options.pace*5.8:t.pos<114&&t.status!=='red')){
      this.welcomed=t.number
      const item=welcome(t)
      if(item){this.due=now+5.3;return item}
    }
    if(t.status==='red'&&t.stalled>=18&&t.pos>t.half+12&&!this.blocked){
      const item=serviceNote(t,false)
      if(item){this.blocked=true;this.due=now+7;return item}
    }
    const late=lateNotice(t),band=Math.floor(t.delay/300)
    if(!late)this.delayBand=-1
    else if(!approachingStop&&(manual||band>this.delayBand)){
      this.delayBand=band;this.due=now+9;return late
    }
    const next=t.next.code+'/'+(t.stops+1)
    if(!manual&&(this.next===next||this.arrival===next||waiting&&(t.stops>0||follow&&options.platformSpeech)))return
    if(!manual&&moving&&t.stops>0&&t.pos<7&&t.lastCalled===t.from)return
    this.next=next;this.nearNumber=t.number;this.due=now+7
    return onBoard(t,t.next)
  }
}
