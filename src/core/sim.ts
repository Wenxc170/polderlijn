import { lane, loop, bypass, Link, Network, Station, type Service } from './network.ts'
import { clamp, clock, KM, mod, Rng, smooth, type Pose } from './math.ts'
import { stock, type Model } from '../data/services.ts'
import { working } from './working.ts'
import { Weather, secondsPerTick } from './weather.ts'
import { Roster,publicNumber,type Entry } from './almanac.ts'
import { germany } from '../data/region.ts'
import { DayPlan } from './dayplan.ts'
import { adhesion,driveSpeed,metre,traction, type Traction } from './traction.ts'
import { TrainClock,forecastClock } from './clockwork.ts'
import { Reliability, type Frequency } from './reliability.ts'
import { PlatformControl,hasTrack,published,trackFor,fixedRoad,splitHall } from './platforms.ts'
import publication from '../data/almanac.json' with {type:'json'}
const access:Record<string,Record<string,number>>=publication.access

export const incidents = {
  switch: ['道岔故障','Wisselstoring','道岔锁闭，列车在站内待避',0],
  signal: ['信号故障','Seinstoring','按目视信号运行，限速 35 km/h',35],
  leaves: ['轨面落叶','Blaadjes op het spoor','轮轨附着力降低，限速 65 km/h',65],
  wire: ['接触网故障','Bovenleiding defect','暂停电力列车通行',0],
  bridge: ['铁路桥开启','Brug open','等待船舶通过后合桥',0],
  works: ['轨道施工','Werkzaamheden','慢行通过施工点，限速 40 km/h',40],
  change: ['临时换台','Spoorwijziging','优先进入备用站台',160],
  wind: ['横风预警','Harde wind','桥上阵风，限速 70 km/h',70],
  turn: ['临时折返','Keert eerder','接近区间的列车提前折返',0],
} as const
export type Fault=keyof typeof incidents
export type Incident={id:number,link:Link,type:Fault,start:number,end:number,openedAt?:number}
export type Switch={link:Link,until:number}
type Passage={train:Train,link:Link,bay:number,inbound:boolean}
type Direction={from:Station,trains:Set<Train>,next?:Direction}
export type Call={st:Station,index:number,arrive:number,depart:number,platform:number,rule:number}
export type Run={train:Train,dir:number,number:string,schedule:Call[],trip:number}
export type BoardEntry={train:Train,floor:Station,index:number,dir:number,number:string,wait:number,time:string,platform:number,road:string,headsign:string,to:Station,via:Station[],estimated:boolean}
const u=KM/3600
export const carLength=17.3
export const doorCutoff=.6 // seconds before departure when the doors are shut
const halfBlock=53
const brake=.215, accel=.162
export const waitReasons={red:'等待信号',hold:'调度扣车',switch:'等待进路',fault:'区间封锁',dwell:'停站',run:'运行中',layover:'待发',off:'待命'}
export type RunStatus=keyof typeof waitReasons
const conflictNames={block:'前方闭塞占用',throat:'进路交叉',bay:'接车股道占用',
  onward:'下一区间占用',opposing:'单线会车',overtake:'待避快车',exit:'出站进路优先',
  berth:'终到股道待清空',points:'道岔锁定',works:'前方封锁',connecting:'后续进路占用'}
type Conflict=keyof typeof conflictNames
type Obstruction={kind:Conflict,at:Station,by?:Train}

export let hiddenEpoch=0

export class Train {
  id:number
  slot=0
  duties:(Entry|undefined)[]=[]
  line:Service
  index:number
  dir:number
  pos=0
  speed=0
  acceleration=0
  readonly drive:Traction
  private _hidden=false
  get hidden(){return this._hidden}
  set hidden(v:boolean){if(this._hidden!==v){this._hidden=v;hiddenEpoch++}}
  _platCleared=false
  nextRelease=0
  through?:{next:Link,key:number,slot:number,short:boolean}
  _prio=0
  _seq=0
  finished=false
  clock?:TrainClock
  extra?:{source:string,depart:number,times:({a:number,d:number}|undefined)[]}
  get singleRun(){return !!this.clock||!!this.extra||this.sleeper}
  lastSlot=0
  pendingSlot=0
  recallAt=0
  get sleeper(){return this.line.category==='EN'||this.model==='NIGHTJET'||this.model==='SLEEPER'}
  retire=24
  resume=5
  hold=false
  priority=false
  waitUntil=0
  delay=0
  status:RunStatus='run'
  obstruction?:Obstruction
  cautionAt=0
  cautionEnd=0
  cautionLink?:Link
  platform=lane
  entry=lane
  hasEntry=false
  occupied:number[]=[]
  trips=0
  stops=0
  meters=0
  stalled=0
  departed=false
  entering=false
  leaving=false
  lastCalled?:Station
  callTime=-Infinity
  readonly model:Model
  readonly stock:(typeof stock)[Model]
  readonly tier:number
  readonly half:number
  constructor(id:number,line:Service,index:number,dir:number){
    this.id=id;this.line=line;this.index=index;this.dir=dir
    this.model=line.model
    this.stock=stock[this.model]
    this.drive=traction(this.model)
    this.tier=/^(EST|ICE|TGV)$/.test(line.category)?4:
      /^(ECD|ICD|EC|ECE|RJ|RJX|FLX|WB)$/.test(line.category)?3:
      /^(IC|NJ|EN|ES|N)$/.test(line.category)?2:line.fast?1:0
    this.half=this.stock.cars*carLength/2
    const phase=(id*379%997)/997
    this.retire=23+phase*1.38
    this.resume=4.8+phase*1.85
    this.defaultLanes()
  }
  base(dir=this.dir){return this.line.references[dir===1?0:1][this.slot]}
  profile(dir=this.dir){return this.duties[dir>0?0:1]?.reference??this.base(dir)}
  get publicId(){return this.profile()?.[0]??this.id}
  numberIn(dir:number){
    const e=this.duties[dir>0?0:1]
    return e?publicNumber(e):this.line.category+' '+(this.profile(dir)?.[0]??this.id)
  }
  get number(){return this.numberIn(this.dir)}
  usage(st:Station,dir=this.dir,visit=st===this.from?this.index:-1){
    const e=this.duties[dir>0?0:1]
    if(e){
      if(!e.hasRules)return 0
      if(visit<0)return e.calls.find(c=>c.st===st)?.rule||0
      const mask=this.pattern(dir)
      if(!mask[visit])return 0
      let call=0
      for(let i=dir>0?0:mask.length-1;i!==visit;i+=dir)if(mask[i])call++
      return e.calls[call]?.rule||0
    }
    return access[this.numberIn(dir)]?.[st.code]??0
  }
  pattern(dir=this.dir){
    if(this.line.overrides.size){
      const mask=this.line.overrides.get(this.base(dir)?.[0])
      if(mask)return mask
    }
    return this.line.calls
  }
  referenceAt(s:Station,dir=this.dir,visit=-1){
    const profile=this.profile(dir)
    if(!profile)return ''
    let offset=1
    for(let i=dir>0?0:this.line.nodes.length-1;i>=0&&i<this.line.nodes.length;i+=dir){
      if(!this.pattern(dir)[i])continue
      if(this.line.nodes[i]===s&&(visit<0||visit===i))return clock(profile[offset]*60)
      offset++
    }
    return ''
  }
  get link(){return this.line.links[(this.dir>0)!==this.finished?this.index:this.index-1]}
  get from(){return this.line.nodes[this.index]}
  get floor(){return this.link.floor(this.from)}
  get target(){return this.line.nodes[this.index+(this.finished?-this.dir:this.dir)]}
  get to(){return this.dir>0?this.line.nodes[this.line.onward?.index??this.line.nodes.length-1]:this.line.nodes[0]}
  get crossing(){
    const b=this.line.onward
    return !!b&&(this.index>b.index||this.index===b.index&&this.departed)
  }
  get visibleFraction(){
    const b=this.line.onward
    return b?1-smooth(b.fade,b.end,this.line.offset[this.index]+this.pos):1
  }
  // Station shortcuts cannot address a synthetic outlet node.
  get publicStop(){return this.crossing?this.to:this.calling?this.from:this.next}
  get nextName(){return this.crossing?this.duties[0]?.after[0]?.name||this.headsign:this.next.name}
  get headsign(){return this.duties[this.dir>0?0:1]?.after.at(-1)?.name||this.to.name}
  get origin(){return this.dir>0?this.line.nodes[0]:this.line.nodes.at(-1)!}
  get kmh(){return Math.round(this.speed/u/(this.clock?.legs[this.index]?.section.scale||1))}
  get remaining(){return this.link.length-this.pos}
  get reversed(){return this.from===this.link.b}
  get atStation(){return this.pos<.01 && !this.departed}
  get waitText(){
    if(this.status==='red'&&this.obstruction)return conflictNames[this.obstruction.kind]
    if(this.status==='dwell'&&this.clock?.extraStop)return '延长停站'
    if(this.status==='dwell'&&this.index===0&&this.clock?.supply)return '车组晚到'
    return this.status==='layover'&&!this.calls(this.index)?'换向':waitReasons[this.status]
  }
  get motion(){
    if(this.status!=='run')return this.waitText
    if(this.acceleration>.048)return '牵引加速'
    if(this.acceleration<-.105)return '制动减速'
    if(this.acceleration<-.011)return '惰行'
    return this.kmh?'巡航':'起步'
  }
  get signalDetail(){
    const o=this.obstruction
    if(this.status!=='red'||!o)return ''
    const name=o.at.junction?'线路分岔处':o.at.name
    const blocker=o.by&&!o.by.hidden&&o.by!==this?' · '+o.by.number:''
    return name+' · '+conflictNames[o.kind]+blocker+' · 已等 '+Math.floor(this.stalled)+' 秒'
  }
  get punctual(){return this.delay<180}
  calls(i:number,dir=this.dir){
    return this.pattern(dir)[i]||(!this.clock&&!this.extra&&!this.line.fast&&this.line.nodes[i].eventStop)
  }
  get calling(){return this.atStation&&this.lastCalled===this.from&&this.calls(this.index)}
  get previousIndex(){
    for(let i=this.index;i>=0&&i<this.line.nodes.length;i-=this.dir)if(this.calls(i))return i
    return this.dir>0?0:this.line.nodes.length-1
  }
  // A slower working takes the parallel track without adding a dwell.
  useLoop(i:number){
    const cap=this.line.links[i]?.regionalLimit
    return cap?this.tier<2&&this.stock.max<=cap:!!this.clock?.passing?.includes(i)
  }
  get nextIndex(){
    const {nodes}=this.line
    for(let i=this.index+this.dir;i>=0&&i<nodes.length;i+=this.dir)if(this.calls(i))return i
    return this.dir>0?nodes.length-1:0
  }
  get next(){return this.line.nodes[this.nextIndex]}
  defaultLanes(){
    this.platform=this.link.departingSide(this.from)*lane
    this.entry=-this.link.departingSide(this.target)*lane
  }
  pose(offset=0):Pose{
    if(this.finished)return this.link.travel(this.link.length+offset,this.target,this.entry,this.platform)
    return this.link.travel(this.pos+offset,this.from,this.platform,this.entry)
  }
  get trackPos(){return this.reversed?this.remaining:this.pos}
  get underground(){return this.link.isUnderground(this.trackPos)}
  get distanceToStop(){
    if(this.crossing)return this.line.onward!.end-this.line.offset[this.index]-this.pos
    return Math.abs(this.line.offset[this.index]-this.line.offset[this.nextIndex])-this.pos
  }
  speedOn(e:Link){
    const limit=e.regionalLimit&&Math.abs(this.platform)===loop?e.regionalLimit:
      e.zones?e.speedAt(this.from===e.b?e.length-this.pos:this.pos):e.limit
    return Math.min(this.stock.max,limit)
  }
  get maxSpeed(){return this.speedOn(this.link)}
}

export class Simulation {
  net:Network
  roster:Roster
  extras=new Set<Train>()
  private finishedExtras=new Set<Train>()
  private nextExtra=3000000
  tracks:PlatformControl
  day?:DayPlan
  onRebase?:(train:Train)=>void
  private ending=new Set<Train>()
  weather=new Weather()
  rng=new Rng(25644)
  elapsed=0
  // Physical scenery, pedestrian and road animations use model seconds.
  get sceneTime(){return this.elapsed/secondsPerTick}
  trains:Train[]=[]
  blocks=new Map<number, Train>()
  platforms=new Map<Station,Map<number,Train>>()
  private aheadBays=new Map<Station,Set<number>>()
  private directions=new Map<Link,Direction>()
  passages=new Map<Station,Passage[]>()
  departureSlots=new Map<Service,number[]>()
  switches=new Map<Station,Switch>()
  issues:Incident[]=[]
  faultFor=new Map<Link,Incident>()
  incidentId=0
  due=1860
  frequency:Frequency='real'
  reliability=new Reliability()
  get realistic(){return this.events&&this.frequency==='real'}
  arrivals=0
  onTime=0
  tour=0
  watching?:Train
  events=true
  recent:string[]=[]
  onAlight?:(t:Train)=>void
  onNotice?:(s:string,i?:Incident)=>void
  nextMeeting=0
  private specialStops=false
  private _running:Train[]=[]
  private _runH=-1
  private _runLen=-1
  private _runRef?:Train[]
  private _runLast?:Train
  private _svcMap=new Map<Service,Train[]>()
  private _linkSvcs=new Map<Link,Service[]>()
  private _svcLen=-1
  private _svcRef?:Train[]
  private _svcLast?:Train
  private _curHour=9
  private _nightOff=true
  private _clockDirty=true
  set eventsOpen(value:boolean){
    this.specialStops=value
    for(const st of this.net.stations)if(st.special)st.eventStop=value
  }
  get eventsOpen(){return this.specialStops}
  initial:Train
  constructor(net:Network) {
    this.net=net
    for(const s of net.controlPoints.flatMap(q=>q.groups).concat([...net.outlets.values()].map(e=>e.b))){
      this.platforms.set(s,new Map())
      this.passages.set(s,[])
    }
    if(germany){
      this.weather.clock=9*3600+4*60+28
      this.day=new DayPlan(net)
      this.roster=new Roster(net,[],this.weather.clock/60)
      this.tracks=new PlatformControl(this)
      this.initial=this.resetTraffic()
    }else{
    this.initial=this.seedStop(2700,'ASD',1,loop,108)
    this.seedStop(4900,'ASD',-1,-lane,15)
    this.seedStop(2000,'ASD',1,-loop,167)
    this.seedStop(2800,'UT',1,loop,52)
    this.seedStop(2200,'RTD',1,lane,67)
    this.seedStop(3500,'EHV',-1,-lane,70)
    this.seedStop(1500,'GVC',1,lane,55)
    this.seedStop(4200,'LEDN',-1,-lane,28)
    this.seedStop(3600,'AH',1,lane,40)
    this.seedStop(500,'AMF',1,lane,32)
    this.seedStop(1800,'SHL',1,lane,20)
    this.seedStop(2100,'HLM',1,lane,37)
    this.seedStop(37300,'GN',-1,-lane,62)
    this.seedStop(32000,'HRL',-1,-lane,20)
    this.seedStop(4800,'AMR',1,lane,32)
    if(net.byCode.BFN){
      // Place a few of the real morning diagrams on exhibition platforms.
      // A diagram already in a station consumes one of its normal fleet slots.
      const pose=(series:number,code:string,dir:number,outer:boolean,dwell:number)=>{
        const st=net.byCode[code],line=st.services.find(s=>s.series===series)!
        const i=line.nodes.indexOf(st)
        const side=line.links[dir>0?i:i-1].departingSide(st)
        let bay=side*(outer&&st.lanes.length>2?loop:lane)
        if(this.platforms.get(st)!.has(bay))bay*=-1
        this.seedStop(series,code,dir,bay,dwell)
      }
      this.seedStop(100014,'BFN',1,loop,92)
      pose(100024,'BFN',1,false,43)
      pose(100022,'BFM',1,true,37)
      pose(100007,'BFBCL',-1,false,27)
      pose(100020,'BFBCL',1,true,64)
      this.seedStop(9300,'BFBMZ',-1,loop,124)
      this.seedStop(100034,'BFL',1,loop,75)
      pose(100043,'BFL',1,false,31)
      pose(100027,'BFR',1,false,48)
      this.seedStop(100010,'BFGSP',-1,loop,76)
      pose(100079,'BFNR',1,true,35)
      pose(100056,'BFCR',1,false,60)
      pose(100023,'BFBNL',1,false,29)
      pose(100045,'BFMS',1,true,41)
      pose(100015,'BFLV',-1,false,37)
      pose(100097,'LUX',1,false,44)
      pose(100077,'LUX',-1,true,84)
      pose(100107,'LCLV',1,false,51)
      pose(100104,'LBU',-1,false,31)
      pose(100095,'LETT',-1,true,38)
      pose(102310,'DAH',-1,false,123)
      pose(18900,'DAH',1,true,82)
      pose(9100,'FLE',-1,false,114)
      pose(102800,'FTH',-1,true,102)
      pose(102064,'DGR',-1,false,65)
    }
    for(const line of net.services){
      const n=this.trains.filter(t=>t.line===line).length
      for(let i=n;i<line.fleet;i++){
        const dir=i%2===0?1:-1
        let id=line.references[dir===1?0:1][i]?.[0]??line.series+i+1
        while(this.trains.some(t=>t.id===id))id+=1000000
        if(line.category==='ES'||line.category==='NJ'){
          const waiting=new Train(id,line,0,1)
          waiting.hidden=true;waiting.status='off'
          this.trains.push(waiting)
          continue
        }
        let ratio=(Math.floor(i/2)+this.rng.range(.15,.86))/Math.ceil(line.fleet/2)
        if(dir===-1)ratio=1-ratio
        for(let k=0;k<120;k++){
          const d=line.length*mod(ratio+k*.381966,1)
          let j=line.offset.findIndex(x=>x>=d)-1
          if(j<0)j=0
          const train=new Train(id,line,dir===1?j:j+1,dir)
          train.slot=i
          const e=train.link
          train.pos=clamp(Math.abs(d-line.offset[train.index]),Math.min(e.length*.4,104),Math.max(e.length*.57,e.length-152))
          if(e.length<258)continue
          const first=Math.floor((train.pos-halfBlock)/e.span), last=Math.floor((train.pos+halfBlock+48)/e.span)
          let ok=true
          for(let b=first;b<=last;b++)if(this.blocks.has(e.blockKey(train.from,b,train.platform)))ok=false
          if(!ok)continue
          if(line.model!=='NACHT'&&!this.reserveInitial(train))continue
          train.speed=Math.min(train.maxSpeed*u,Math.sqrt(2*brake*(train.remaining-78)))
          train.departed=true
          this.trains.push(train)
          if(line.model==='NACHT'){train.hidden=true;train.status='off'}
          else for(let b=first;b<=last;b++)this.claim(train,b)
          break
        }
      }
    }
    this.roster=new Roster(net,this.trains,this.weather.clock/60)
    this.tracks=new PlatformControl(this)
    }
    for(const svc of net.services){
      for(const e of new Set(svc.links)){
        let list=this._linkSvcs.get(e)
        if(!list){list=[];this._linkSvcs.set(e,list)}
        list.push(svc)
      }
    }
    this.syncServices()
  }
  /** Seek only on an explicit time change. The default scene is built from
   * the public clock, including overnight trains that began the previous day. */
  private resetTraffic(selected?:Entry){
    const day=this.day!
    for(const t of this.trains){t.hidden=true;if(t.clock)t.clock.waiting=false}
    for(const bays of this.platforms.values())bays.clear()
    for(const moves of this.passages.values())moves.length=0
    this.originQueue.clear();this.expressApproach.clear();this.pathRequests.clear();this.waitingExit.clear();this.waitingBranch.clear();this.aheadBays.clear();this.blocks.clear();this.directions.clear();this.departureSlots.clear()
    this.trains=[];this.extras.clear();this.ending.clear()
    this.tracks=new PlatformControl(this)
    this.arrivals=this.onTime=0
    this.reliability=new Reliability()
    let featured:Train|undefined
    for(const t of day.reset(this.weather.clock,this.elapsed,selected)){
      const plan=t.clock!
      if(plan.arrival<=this.elapsed)continue
      if(!this.restore(t,0)){
        // A conflict in the initial snapshot is not a service cancellation.
        // Queue it at its scheduled position until interlocking permits entry.
        plan.pending={snapshot:this.elapsed,retry:this.elapsed+2}
      }
      day.enlist(t)
      this.trains.push(t)
      if(t.clock!.selected){
        this.extras.add(t)
        featured=t
      }else if(!featured&&!t.hidden&&t.from.code==='DBHBF'&&t.calling&&t.line.fast)featured=t
    }
    // Freight has no passenger timetable. Fill genuine free paths only.
    for(const l of this.net.services)if(l.model==='CARGO'){
      for(let i=0;i<l.fleet;i++){
        const distance=l.length*(i+.45)/l.fleet
        const at=l.offset.findIndex(d=>d>distance)-1
        const t=new Train(l.series+i+1,l,at,1)
        if(this.placeMoving(t,distance-l.offset[at],t.maxSpeed*u*.8))this.trains.push(t)
      }
    }
    this._svcRef=undefined;this._runRef=undefined
    this.syncServices()
    return featured||this.running.find(t=>t.calling&&t.from.country==='DE'&&t.line.fast)||this.running[0]
  }
  seek(hour:number,selected?:Entry){
    this.weather.set(hour,this.weather.mode,true)
    this._clockDirty=true
    if(!this.day)return
    this.initial=this.resetTraffic(selected)
    this.onRebase?.(this.initial)
    return this.initial
  }
  private restore(t:Train,backlog:number){
    for(const delta of [0,9,25,49,75]){
      if(!this.place(t,backlog+delta))continue
      t.clock!.pending=undefined
      return true
    }
    return false
  }
  private place(t:Train,late:number){
    const plan=t.clock!,now=this.elapsed-late
    if(now>=plan.arrival)return false
    const position=plan.locate(now)
    t.index=position.index;t.defaultLanes()
    if(!position.stopped){
      if(this.faultFor.get(t.link)?.type==='bridge')return false
      if(!this.placeMoving(t,position.pos,position.speed))return false
      t.delay=late
      const prev=plan.calls.findLast(p=>p.index<=t.index)!
      t.lastCalled=t.line.nodes[prev.index];t.callTime=prev.a+late
    }else{
      const st=t.from,floor=t.floor,pp=this.platforms.get(floor)!,sign=t.link.departingSide(st)
      const pass=(t.link.regionalLimit||t.line.fast)&&!t.useLoop(t.index)
      const primary=t.link.mixedPower?(/^S\d*$/.test(t.line.category)?loop:lane):pass?lane:loop,spare=primary===lane?loop:lane
      const ways=t.link.regionalLimit?[sign*primary]:floor.lanes.length>2?[sign*primary,sign*spare,-sign*loop,-sign*lane]:[sign*lane,-sign*lane]
      // Split and join workings often leave a pair of night trains in a
      // hub for an hour. Use the two loops first to preserve both mains.
      const long=(plan.marks[t.index]?.d??0)-now>=900&&floor.lanes.length>2&&!t.link.regionalLimit
      const bay=(long?[sign*loop,-sign*loop,sign*lane,-sign*lane]:ways).find(
        b=>(!st.directional||b*sign>0)&&!pp.has(b)&&!this.aheadBays.get(floor)?.has(b)&&!this.passages.get(floor)!.some(r=>r.bay===b))
      if(bay===undefined)return false
      t.platform=bay;t.pos=0;t.departed=false
      const slot=plan.marks[t.index]!
      t.waitUntil=Math.max(this.elapsed,slot.d);t.delay=Math.max(0,this.elapsed-slot.d)
      const call=plan.calls.findLast(c=>c.index<=t.index)!
      t.lastCalled=t.line.nodes[call.index];t.callTime=call.a+late
      t.status='dwell'
      pp.set(bay,t)
      this.tracks.receive(t,st)
    }
    t.hidden=false;plan.waiting=false
    return true
  }
  private placeMoving(t:Train,pos:number,speed:number){
    const e=t.link
    if(!e||pos<0||pos>=e.length)return false
    t.pos=pos
    const first=Math.max(0,Math.floor((pos-halfBlock)/e.span))
    const last=Math.min(e.blocks-1,Math.floor((pos+halfBlock+Math.min(52,speed*2.2))/e.span))
    const side=e.departingSide(t.from)
    const ways=e.quad&&t.floor.centreIsland?[side*(t.calls(t.index)?lane:loop)]:
      e.regionalLimit?[side*(t.useLoop(t.index)?loop:lane)]:
      e.mixedPower?[side*(/^S\d*$/.test(t.line.category)?loop:lane)]:
      e.quad?(t.line.fast&&!t.useLoop(t.index)?[side*lane,side*loop]:[side*loop,side*lane]):[side*lane]
    for(const bay of ways){
      let ok=true
      for(let i=first;i<=last;i++)if(this.blocks.has(e.blockKey(t.from,i,bay)))ok=false
      const station=this.platforms.get(t.floor)!
      if(!ok||pos<=halfBlock&&(station.has(bay)||this.aheadBays.get(t.floor)?.has(bay)))continue
      t.platform=bay
      if(!this.reserveInitial(t))continue
      if(pos<=halfBlock)station.set(bay,t)
      else t._platCleared=true
      for(let i=first;i<=last;i++)this.claim(t,i)
      t.departed=true;t.speed=Math.min(speed,this.factor(t)*(t.clock?.legs[t.index].section.scale??1));t.hidden=false;t.status='run'
      return true
    }
    return false
  }
  syncServices(){
    if(this.trains===this._svcRef&&this.trains.length===this._svcLen&&this.trains.at(-1)===this._svcLast)return
    this._svcMap.clear()
    for(let i=0;i<this.trains.length;i++){
      const t=this.trains[i]
      t._seq=i
      let arr=this._svcMap.get(t.line)
      if(!arr){arr=[];this._svcMap.set(t.line,arr)}
      arr.push(t)
    }
    this._svcRef=this.trains;this._svcLen=this.trains.length;this._svcLast=this.trains.at(-1)
  }
  trainsForService(svc:Service):readonly Train[]{
    this.syncServices()
    return this._svcMap.get(svc)||[]
  }
  private seedStop(series:number,code:string,dir:number,platform:number,dwell:number) {
    const line=this.net.services.find(s=>s.series===series)!
    let id=line.references[dir===1?0:1][0][0]
    while(this.trains.some(t=>t.id===id))id+=1000000
    const st=this.net.byCode[code]
    const t=new Train(id,line,line.nodes.indexOf(st),dir)
    this.trains.push(t)
    t.status='dwell'; t.waitUntil=dwell;t.platform=platform;t.lastCalled=st;t.callTime=0
    this.platforms.get(st)!.set(t.platform,t)
    return t
  }
  get running(){
    if(this._runH!==hiddenEpoch||this.trains!==this._runRef||this.trains.length!==this._runLen||this.trains.at(-1)!==this._runLast){
      this._running=this.trains.filter(t=>!t.hidden)
      this._runH=hiddenEpoch;this._runRef=this.trains;this._runLen=this.trains.length;this._runLast=this.trains.at(-1)
    }
    return this._running
  }
  get punctuality(){return this.arrivals ? Math.round(this.onTime*100/this.arrivals) : 100}
  // Successive turns of a series must be spaced even when several sets
  // reach the terminus together. Space is left for delay recovery.
  private departureTime(t:Train) {
    if(t.clock)return t.waitUntil
    if(t.from!==t.origin)return t.waitUntil
    const slot=this.departureSlots.get(t.line)?.[t.dir===1?0:1]||0
    // The model has no separate siding at an island platform. Keep the
    // headway where possible, but release a busy bay before the queue backs
    // through the preceding junction. Blocks are checked independently.
    const busy=t.from.edges.length>2||t.from.services.length>4
    const grace=t.priority?24:busy?136:352
    return Math.max(t.waitUntil,Math.min(t.waitUntil+grace,slot))
  }
  readyIn(t:Train){return t.atStation?Math.max(0,this.departureTime(t)-this.elapsed):0}
  log(text:string){
    this.recent.unshift(clock(this.weather.clock)+'  '+text)
    this.recent=this.recent.slice(0,20)
  }
  order(t:Train,kind:'hold'|'priority'){
    t[kind]=!t[kind]
    this.nextMeeting=0
    const text=kind==='hold'?(t.hold?'已申请扣车':'已解除扣车'):(t.priority?'优先放行':'恢复正常顺序')
    const message=t.number+' · '+text
    this.log(t.publicStop.code+'　'+message)
    return message
  }
  notice(text:string,i?:Incident){
    if(i||text.includes('铁路桥')||text.includes('开桥'))this.log(text)
    this.onNotice?.(text,i)
  }
  private bridgeClear(e:Link){
    if(this.day)return !this.running.some(t=>t.link.main===e.main&&t.departed||t.through?.next.main===e.main)
    this.syncServices()
    const svcs=this._linkSvcs.get(e)
    if(svcs)for(const svc of svcs){
      const list=this._svcMap.get(svc)
      if(list)for(const t of list)if(!t.hidden&&t.link===e&&t.departed)return false
    }
    for(const t of this.extras)if(!t.hidden&&t.link===e&&t.departed)return false
    return true
  }
  incident(type?:Fault,link?:Link,announce=true) {
    type=type||this.rng.pick(Object.keys(incidents) as Fault[])
    const able=(e:Link)=>!e.scenic&&!e.closed&&!this.faultFor.has(e) && (type!=='bridge'||!!e.liftSpan) && (type!=='change'||e.b.lanes.length>2)&&(type!=='wire'||e.overhead)
    if(!link) {
      const busy=type==='bridge'?this.net.routes.filter(e=>able(e)&&this.bridgeClear(e)):this.running.filter(t=>able(t.link)).map(t=>t.link)
      const pool=busy.length?busy:this.net.routes.filter(able)
      if(!pool.length)return
      link=this.rng.pick(pool)
    }
    if(link.scenic||link.closed||this.faultFor.has(link)||type==='bridge'&&!link.liftSpan||type==='wire'&&!link.overhead)return
    const start=this.elapsed
    const it:Incident={id:++this.incidentId,type,link,start,end:start+(type==='bridge'?128:this.rng.range(340,820))}
    if(type==='bridge'&&this.bridgeClear(link))it.openedAt=start
    this.issues.push(it);this.faultFor.set(link,it)
    if(announce)this.notice(incidents[type][0]+' · '+link.a.name+' → '+link.b.name,it)
    return it
  }
  // A direction order is local to the actual departure bank. At Berlin
  // the dedicated S-Bahn pair and S15 track have no main-line switches.
  switchFor(st:Station,e:Link,t?:Train){
    if(!this.switches.size||st.code==='DBHBF'&&t&&/^S\d*$/.test(t.line.category))return
    return this.switches.get(splitHall(st)?e.floor(st):st.main)
  }
  setSwitch(st:Station,e?:Link){
    if(!e){
      for(const bank of st.main.groups)this.switches.delete(bank)
      this.log(st.code+' · 已恢复自动联锁')
      return
    }
    if(e.closed||e.scenic||!st.main.edges.includes(e.main))return
    const key=splitHall(st)?e.floor(st):st.main
    this.switches.set(key,{link:e,until:this.elapsed+360})
    this.log(st.code+' · 锁定 '+e.other(st).code+' 方向')
  }
  private factor(t:Train,e=t.link) {
    const issue=this.faultFor.size?this.faultFor.get(e):undefined
    if(!issue)return t.speedOn(e)*this.weather.factor*u
    const cap=issue.type==='bridge'&&t.departed?Infinity:incidents[issue.type][3]
    // A train already inside a disabled section crawls to the next station.
    const limit=cap===0?(issue.type==='wire'&&!t.line.electric?80:25):cap
    return Math.min(t.speedOn(e)*this.weather.factor,limit)*u
  }
  speedLimit(t:Train){
    const limit=this.factor(t)/u
    if(t.finished||t.status==='hold'||t.status==='switch'||t.status==='fault'||t.status==='red')return 0
    return Math.round(!t.clock&&(t.pos<157||t.remaining<157)?Math.min(5.55/u,limit):limit)
  }
  // A block remains reserved until the last bogie has cleared its signal.
  // Report the blocking movement, not just the colour of the signal.
  // Keep this only for the actual failed request, never for a free route
  // found on a later candidate track or a past movement.
  private blocked(t:Train,kind:Conflict,at:Station,by?:Train){
    const old=t.obstruction
    if(!old||old.kind!==kind||old.at!==at||old.by!==by)t.obstruction={kind,at,by}
    return false
  }
  private claim(t:Train,b:number) {
    const key=t.link.blockKey(t.from,b,t.platform)
    const owner=this.blocks.get(key)
    if(owner&&owner!==t)return this.blocked(t,'block',t.target,owner)
    if(!owner){
      this.blocks.set(key,t)
      t.occupied.push(key)
      t.nextRelease=Math.min(t.nextRelease,(b+1)*t.link.span+t.half+2)
    }
    return true
  }
  private release(t:Train,all=false){
    const e=t.link
    let next=Infinity
    if(all&&e.mode==='single'){
      const lock=this.directions.get(e)
      if(lock&&lock.trains.delete(t)&&!lock.trains.size){
        if(lock.next)this.directions.set(e,lock.next)
        else this.directions.delete(e)
      }
    }
    for(let i=t.occupied.length-1;i>=0;i--){
      const k=t.occupied[i],edge=(k%500+1)*e.span+t.half+2
      if(all || t.pos>edge){
        if(this.blocks.get(k)===t)this.blocks.delete(k)
        t.occupied.splice(i,1)
      }else next=Math.min(next,edge)
    }
    const clear=t.clock?t.half+3:halfBlock
    if(all || !t._platCleared && t.pos>clear){
      t._platCleared=!all&&t.pos>clear
      const pf=this.platforms.get(t.floor)!
      if(pf.get(t.platform)===t){pf.delete(t.platform);this.tracks.release(t,t.from)}
    }
    if(!t._platCleared)next=Math.min(next,clear)
    if(t.leaving){
      const edge=e.turnoutEnd(t.from)+t.half+3
      if(all||t.pos>edge)this.leaveRoute(t,t.from,false)
      else next=Math.min(next,edge)
    }
    if(all&&t.entering)this.leaveRoute(t,t.target,true)
    // Identical strict inequalities to the resource checks above. A new
    // reservation or a link change may bring the next release closer.
    t.nextRelease=all?0:next
  }
  private compatible=new Map<string,boolean>()
  // Opposing moves on different branches can clear simultaneously only
  // when their complete loaded paths use independent points. Sample the
  // actual turnout curves including the loops, then cache the static test.
  private separated(st:Station,arr:Link,inBay:number,dep:Link,outBay:number){
    const key=arr.id+':'+inBay+'/'+dep.id+':'+outBay
    const hit=this.compatible.get(key)
    if(hit!==undefined)return hit
    const path=[]
    for(let s=0;s<=dep.turnoutEnd(st)+12;s+=2)path.push(dep.travel(s,st,outBay,-lane*dep.departingSide(dep.other(st))))
    const from=arr.other(st)
    for(let s=0;s<=arr.turnoutEnd(st)+12;s+=2){
      const p=arr.travel(arr.length-s,from,lane*arr.departingSide(from),inBay)
      for(const q of path)if((p.x-q.x)**2+(p.z-q.z)**2<4.72**2){
        this.compatible.set(key,false);return false
      }
    }
    this.compatible.set(key,true);return true
  }
  // Sectional route release. At a complex throat the last shared turnout
  // can be much closer than the end of the whole protected area. Cache
  // where the rear of an existing train must pass before granting a
  // particular second move. Measure the actual swept paths in both levels.
  private releaseAt=new Map<number,number>()
  // Both ends and the direction matter. Each path uses 20 bits for
  // the physical link, one for the end, three for the road and two for
  // outgoing / incoming main / incoming outer. The pair fits in 52 bits.
  private routeKey(st:Station,link:Link,b:number,arriving:boolean,from:number){
    const laneKey=(b<0?0:1)+(Math.abs(b)===loop?2:Math.abs(b)===bypass?4:0)
    return link.id*64+(link.a===st?32:0)+laneKey*4+(arriving?link.quad&&Math.abs(from)===loop?2:1:0)
  }
  private independent(st:Station,e:Link,bay:number,inbound:boolean,approach:number,r:Passage){
    const ahead=r.train.link!==r.link,source=ahead?r.train.entry:r.train.platform
    const id=this.routeKey(st,e,bay,inbound,approach)*67108864+this.routeKey(st,r.link,r.bay,r.inbound,source)
    const tail=ahead?-1e8:(r.inbound?-r.train.remaining:r.train.pos)-r.train.half
    const known=this.releaseAt.get(id)
    if(known!==undefined)return tail>known
    const sample=(link:Link,b:number,arriving:boolean,from:number,u:number)=>{
      const far=link.other(st)
      return arriving?link.travel(link.length-u,far,from,b):link.travel(u,st,b,-lane*link.departingSide(far))
    }
    // On a short section both ends are locked independently. Sampling
    // past the midpoint on the same link would invent a crossover at
    // the opposite throat even for two perfectly parallel paths.
    const limit=(link:Link)=>Math.min(link.length-40,link.turnoutEnd(st)+17,e===r.link?link.length*.5:Infinity)
    const path:Pose[]=[]
    for(let d=0;d<=limit(e);d+=1.8)path.push(sample(e,bay,inbound,approach,d))
    let release=-Infinity
    const end=limit(r.link)
    scan: for(let d=0;d<=end;d+=1.8){
      const u=r.inbound?d:end-d
      const p=sample(r.link,r.bay,r.inbound,source,u)
      for(const q of path)if(Math.abs(p.y-q.y)<6.8&&(p.x-q.x)**2+(p.z-q.z)**2<4.52**2){
        release=(r.inbound?-u:u)+7.8
        break scan
      }
    }
    this.releaseAt.set(id,release)
    return tail>release
  }
  private routeClear(t:Train,st:Station,e:Link,bay:number,inbound:boolean){
    const port=e.port(st)
    if(inbound&&!t.hasEntry&&!t.priority&&this.waitingExit.size&&t.calls(t.index+1)){
      const r=this.waitingExit.get(st)
      if(r&&r.train!==t&&!r.train.departed&&r.train.from===st&&r.train._prio>t._prio&&r.link.port(st)===port&&
         !this.independent(st,e,bay,true,t.link===e?t.platform:t.entry,r))return this.blocked(t,'exit',st,r.train)
    }
    if(inbound&&this.waitingBranch.size&&t.clock&&e===t.link&&!t.entering&&!t.priority&&
       !t.calls(t.index+1)&&e.mode!=='single'&&!this.short(e,t)){
      const q=this.waitingBranch.get(st),exit=t.line.links[t.index+1]
      if(q&&q!==t&&q.target===st&&!q.entering&&q._prio>t._prio&&q.link.floor(st)===e.floor(st)&&
         exit&&exit!==q.link&&exit.port(st)===q.link.port(st)&&exit.port(st)!==port&&exit.mode!=='single'){
        const side=-q.link.departingSide(st),pf=this.platforms.get(q.link.floor(st))!
        // A train with no free road cannot use the gap. Don't block an
        // independently routed express, or a train clearing the junction.
        const take=(!pf.has(side*lane)?side*lane:!pf.has(side*loop)?side*loop:0)
        if(take&&!this.independent(st,q.link,take,true,q.platform,{train:t,link:exit,bay,inbound:false}))
          return this.blocked(t,'connecting',st,q)
      }
    }
    // Adjacent banks may have separate platforms yet their running lines
    // cross just outside the station. Test the full 3-D path, so a tunnel
    // or flying junction which is really clear stays independent.
    if(this.day&&(st.lower||st.wing)){
      for(const group of st.groups)if(group!==e.floor(st)){
        for(const r of this.passages.get(group)!){
          if(r.train!==t&&!this.independent(st,e,bay,inbound,t.link===e?t.platform:t.entry,r))return this.blocked(t,'throat',st,r.train)
        }
      }
    }
    for(const r of this.passages.get(e.floor(st))!){
      if(r.train===t)continue
      if(port!==r.link.port(st)){
        // At a fork two opposing non-stop trains may enter on different
        // branches, then wait on one another's onward points. Preserve
        // the first train's exit across the fan until it can lock its
        // next block. A parallel arrival still has its own clear path.
        if(this.day&&inbound&&r.inbound&&r.train.clock&&!st.junction&&
           !t.calls(t.index+(t.link===e?1:2))&&e.floor(st).edges.length>2){
          const q=r.train,leg=q.index+(r.link===q.link?1:2)
          const exit=q.line.links[leg]
          if(exit&&exit!==e&&exit.port(st)===port&&!q.calls(leg)&&
             !this.independent(st,e,bay,true,t.link===e?t.platform:t.entry,{train:q,bay:r.bay,link:exit,inbound:false}))return this.blocked(t,'connecting',st,q)
        }
        continue
      }
      // Two opposing trains can pass on separate main tracks. A crossover,
      // converging branch or single-line points require an exclusive route.
      if((e.mode==='single'||r.link.mode==='single')&&(!this.day||e===r.link))return this.blocked(t,'opposing',st,r.train)
      if(this.day){
        if(!this.independent(st,e,bay,inbound,t.link===e?t.platform:t.entry,r))return this.blocked(t,'throat',st,r.train)
        continue
      }
      if((bay*port*e.handed>0)===inbound||(r.bay*port*r.link.handed>0)===r.inbound)return false
      if(r.inbound===inbound){
        // Side by side is safe only for two straight routes. A change
        // between the two roads must lock the scissors until tail clear.
        if(!e.quad||r.link!==e||r.bay===bay)return false
        if(inbound&&(Math.abs(r.bay)!==Math.abs(r.train.platform)||Math.abs(bay)!==Math.abs(t.link===e?t.platform:t.entry)))return false
      }
      if(r.link!==e&&(e.quad||r.link.quad||!(inbound?this.separated(st,e,bay,r.link,r.bay):this.separated(st,r.link,r.bay,e,bay))))return false
    }
    return true
  }
  private setRoute(t:Train,inbound:boolean){
    if(inbound?t.entering:t.leaving)return
    const st=inbound?t.target:t.from
    this.passages.get(t.link.floor(st))!.push({train:t,link:t.link,bay:inbound?t.entry:t.platform,inbound})
    if(inbound)t.entering=true
    else {t.leaving=true;t.nextRelease=0}
  }
  private leaveRoute(t:Train,st:Station,inbound:boolean){
    const arr=this.passages.get(t.link.floor(st))!
    const i=arr.findIndex(r=>r.train===t&&r.inbound===inbound)
    if(i>=0)arr.splice(i,1)
    if(inbound)t.entering=false
    else t.leaving=false
  }
  // Brussels has four very short inter-station sections in succession.
  // Meter trains *terminating* at the far end before they acquire a path
  // through the tunnel. Otherwise two queues for reversing bays can trap
  // the trains on those very bays. Through traffic keeps its normal path.
  private terminalSlot(t:Train,st:Station){
    const end=t.to
    if(st.code==='BFBMZ'?end.code!=='BFSR':end.code!=='BFBMZ')return true
    let free=end.code==='BFSR'?1:3
    this.syncServices()
    const check=(q:Train)=>{
      if(q===t||q.hidden)return true
      if(q.from===end&&q.atStation&&q.origin===end){
        if(--free===0)return false
      }else if(q.to===end){
        if(q.target===end&&q.departed&&q.hasEntry)return true
        const i=q.line.nodes.indexOf(st)
        if(i>=0&&((q.index-i)*q.dir>=0||q.hasEntry&&q.target===st)&&--free===0)return false
      }
      return true
    }
    for(const svc of end.services){
      const list=this._svcMap.get(svc)
      if(list)for(const q of list)if(!check(q))return false
    }
    for(const q of this.extras)if(!this._svcMap.get(q.line)||!end.services.includes(q.line))if(!check(q))return false
    return true
  }
  // A fast working can claim a path before a stopping train leaves
  // a loop. Never ask a train occupying that path to wait for its own
  // follower, and never pre-empt a block that has already been granted.
  // Give an overdue departure a chance to clear the crossover. Do not
  // borrow a block or displace an opposing train that already owns a path.
  private waitingExit=new Map<Station,Passage>()
  private waitingBranch=new Map<Station,Train>()
  private pathRequests=new Map<Station,Train[]>()
  private originQueue=new Map<number,Train>()
  // At the last passing loop, a local can leave several minutes before
  // an express but still delay it for the rest of an entire corridor.
  // Look through intervening junctions to the next overtaking opportunity.
  // This is a request only: never grant or cancel an occupied block.
  private expressApproach=new Map<number,{train:Train,due:number}>()
  private avoidCatch(t:Train,e:Link,bay:number){
    if(!t.clock||e.quad||t.tier>=3||t.stalled>258||Math.abs(bay)!==loop)return false
    const departure=t.clock.marks[t.index],q=this.expressApproach.get(e.blockKey(t.from,0))?.train
    if(!departure||!q?.clock||q.dir!==1||t.dir!==1||q.hidden||q.finished||q.from===t.from)return false
    const f=q.line.nodes.indexOf(t.from,q.index+1)
    if(f<0||q.line.links[f]!==e||q.calls(f))return false
    // The fast train must actually have a clear path past the waiting set.
    const incoming=q.line.links[f-1],floor=e.floor(t.from)
    const main=-incoming.departingSide(t.from)*lane
    if(incoming.floor(t.from)!==floor||this.platforms.get(floor)!.has(main)&&
      this.platforms.get(floor)!.get(main)!==q)return false
    const due=q.clock.atLeg(f)+q.delay
    if(due-this.elapsed>230||due<this.elapsed-48)return false
    let calls=0
    for(let k=0;k<10;k++){
      const i=t.index+k,j=f+k,track=t.line.links[i]
      if(!track||track!==q.line.links[j]||track.quad||track.mode==='single')break
      const next=t.line.nodes[i+1]
      if(next!==q.line.nodes[j+1]||q.calls(j+1)||!next.junction&&track.floor(next).lanes.length>2)break
      const stop=t.clock.marks[i+1]
      if(!stop)continue
      const lag=Math.max(0,this.elapsed-departure.d)
      if(++calls>=2&&stop.a+lag-q.clock.atLeg(j+1)-q.delay>70)return true
    }
    return false
  }
  private planPriorities(){
    this.originQueue.clear()
    this.expressApproach.clear()
    this.pathRequests.clear();this.waitingExit.clear();this.waitingBranch.clear()
    if(!this.day)return
    for(const t of this.trains){
      // A continuous stream of stopping trains can take the departure loop
      // before the previous tail clears. Give one S-Bahn origin per direction
      // a turn, on open four-track approaches as well as city viaducts.
      if(t.hidden&&t.clock?.waiting&&!t.clock.pending&&t.atStation&&t.link.quad&&t.link.blocks===1&&
          t.line.category==='S'&&t.clock.available<=this.elapsed+24&&!this.faultFor.has(t.link)&&!this.switchFor(t.from,t.link,t)){
        const key=t.link.blockKey(t.from,0,loop),prev=this.originQueue.get(key)
        if(!prev||prev.clock!.available>t.clock.available)this.originQueue.set(key,t)
      }
      if(!t.hidden&&t.clock&&!t.finished&&!t.departed&&t.status==='red'&&t.stalled>(t.tier>=3?100:230)&&
         t.from.rank>=2&&!t.link.quad&&!t.hold&&!t.hasEntry&&t.link.mode!=='single'&&!this.short(t.link,t)&&!this.faultFor.has(t.link)&&
         !this.blocks.has(t.link.blockKey(t.from,0,t.platform))&&!this.waitingExit.has(t.from)){
        this.waitingExit.set(t.from,{train:t,link:t.link,bay:t.platform,inbound:false})
      }
      if(!t.clock||t.hidden||t.finished||!t.departed)continue
      // At an unseparated fork, an endless procession of through moves
      // can book the next exit before the preceding one has cleared. Give
      // one waiting branch the next gap, without cancelling a locked path.
      if(t.stalled>75&&!t.entering&&!t.hasEntry&&t.obstruction?.at===t.target&&
         (t.obstruction.kind==='connecting'||t.obstruction.kind==='throat')&&
         !t.calls(t.index+1)&&t.link.mode!=='single'&&t.link.floor(t.target).edges.length>2&&
         !this.faultFor.has(t.link)&&!this.waitingBranch.has(t.target)){
        this.waitingBranch.set(t.target,t)
      }
      const tier=t.priority?5:t.tier
      if(tier<2)continue
      if(tier>=4&&t.dir===1&&t.stalled<40){
        for(let i=t.index+1;i<t.index+7;i++){
          const e=t.line.links[i],st=t.line.nodes[i]
          if(!e||t.calls(i)||e.mode==='single')break
          if(st.junction||e.quad||e.floor(st).lanes.length<4)continue
          const next=t.line.nodes[i+1]
          if(!next.junction&&e.floor(next).lanes.length>2)continue
          const due=t.clock.atLeg(i)+t.delay
          if(due-this.elapsed>230)break
          const key=e.blockKey(st,0),prior=this.expressApproach.get(key)
          if(!prior||due<prior.due)this.expressApproach.set(key,{train:t,due})
        }
      }
      if(t.speed<.65||t.status==='red')continue
      const eta=t.remaining/t.speed
      if(eta>(tier>=4?135:78)||t.target.junction)continue
      const floor=t.link.floor(t.target)
      if(floor.lanes.length<=2)continue
      let list=this.pathRequests.get(floor)
      if(!list)this.pathRequests.set(floor,list=[])
      list.push(t)
    }
  }
  private yieldFor(t:Train,st:Station,e:Link,bay:number,leaving:boolean){
    if(!t.clock||t.priority||t.tier>=4||e.mode==='single')return false
    if(leaving&&this.avoidCatch(t,e,bay)){
      this.blocked(t,'overtake',st,this.expressApproach.get(e.blockKey(st,0))?.train)
      return true
    }
    if(t.stalled>=150)return false
    const floor=e.floor(st),other=this.pathRequests.get(floor)
    if(!other)return false
    for(const q of other){
      if(q===t||(!q.priority&&q.tier<=t.tier)||q.hidden||q.finished||q.target!==st||q.speed<.6||!q.departed)continue
      const eta=q.remaining/q.speed
      // Look beyond the first block if a local is about to lead an
      // express into a two-track section with no passing platform ahead.
      // One missed pass at Neuss can otherwise last all the way to Aachen.
      const lastLoop=leaving&&q.tier>=4&&!e.quad&&e.floor(t.target).lanes.length===2&&
        t.calls(t.index+1)&&!q.calls(q.index+2)
      if(t.stalled>=100&&!lastLoop)continue
      if(leaving){
        // The fast train must have a free parallel route past our loop.
        if(q.calls(q.index+1)||q.line.links[q.index+1]!==e||q.entry===bay&&q.hasEntry)continue
        const take=q.hasEntry?q.entry:-q.link.departingSide(st)*lane
        if(!q.hasEntry&&this.platforms.get(floor)!.has(take))continue
        if(e.quad&&Math.abs(bay)!==Math.abs(take))continue
        if(eta<(lastLoop?132:Math.min(104,(e.span+halfBlock)/Math.max(2.3,t.maxSpeed*u*.72)+36))){
          this.blocked(t,'overtake',st,q);return true
        }
      }else{
        // If both trains share the inbound track it is the leader that
        // must clear. On different branches protect the imminent crossing.
        if(q.link===e||q.link.port(st)!==e.port(st)||q.hasEntry||this.aheadTrain(q.link,q.from,q.platform,q))continue
        const open=-q.link.departingSide(st)*lane
        if(bay!==open||this.platforms.get(floor)!.has(open))continue
        if(eta<(q.tier===4?75:45)){this.blocked(t,'overtake',st,q);return true}
      }
    }
    return false
  }
  private choice(t:Train,st:Station,e:Link,checkRoute:boolean){
    if((st.code==='BFBMZ'||st.code==='BFSR')&&!this.terminalSlot(t,st)){this.blocked(t,'berth',t.to);return 0}
    const floor=e.floor(st),platform=this.platforms.get(floor)!
    const side=-e.departingSide(st), normal=lane*side, alternate=loop*side
    const more=floor.lanes.length>2
    const change=this.faultFor.get(e)?.type==='change'
    const idx=t.index+t.dir*(t.link===e?1:2),after=t.line.links[t.dir>0?idx:idx-1]
    const reversing=!after||after.port(st)===e.port(st)
    const junction=more&&floor.edges.some(d=>d.port(st)!==e.port(st))
    // A reversing service uses a loop, leaving one through path per direction.
    // This applies to long approaches too. Otherwise opposite turnbacks can
    // fill the entire Brussels North–South corridor at the morning peak.
    const order=this.tracks?.requested(t,st)
    const diverted=order&&!hasTrack(order,published(t,st))
    const straight=e.quad?Math.abs(t.link===e?t.platform:t.entry)===loop:!t.line.fast&&more
    const relief=after?.quad&&t.useLoop(idx)
    const segregated=floor.onArches&&(e.mixedPower||after?.mixedPower)&&more&&!change&&!diverted
    const paired=more&&after?.regionalLimit&&!reversing
    const preferred=floor.crossingDeck?(t.calls(idx)?alternate:normal):
      paired?(relief?alternate:normal):segregated?(/^S\d*$/.test(t.line.category)?alternate:normal):(change||diverted||straight||relief)?alternate:normal
    // A single-track approach books a bay before entering the section.
    // Its long occupation belongs on a loop, never on both through tracks.
    // Large through hubs can still have a full terminal's worth of local
    // trains reversing. Share their two loops but keep both mains available.
    const terminal=st.turnbacks>=8||st.turnbacks>=4&&st.turnbacks*2>st.services.length
    const mark=t.clock?.marks[idx]
    const long=more&&!paired&&mark&&mark.d-Math.max(this.elapsed,mark.a)>=900
    const lanes=long?[alternate,-alternate,normal]:
      t.clock&&reversing&&junction?[preferred,preferred===normal?alternate:normal,-alternate]:
      reversing&&junction?(terminal?[alternate,-alternate]:[alternate]):
      more?[preferred,preferred===normal?alternate:normal]:
      [normal]
    // When a pair of sleepers joins or splits, both loops can be occupied
    // for an hour. A train held at the entrance may use a vacant reversible
    // through track. The crossover still needs its full interlocked route.
    // Never borrow the opposite road inside the short six-track
    // North–South connection. A through arrival on the wrong side can
    // trap a train at the other end of the same pair of points.
    const bidirectional=more&&!!t.clock&&!st.directional&&!segregated&&!paired&&
      e.mode!=='single'&&t.stalled>32&&[...platform.values()].some(q=>q.atStation&&this.readyIn(q)>56)
    if(bidirectional||floor.edges.length===1||floor.edges.every(d=>d.port(st)===e.port(st)))lanes.push(...(more?[-alternate,-normal]:[-normal]))
    if(floor.centreIsland&&!t.calls(idx)&&!reversing&&e.quad)lanes.unshift(alternate)
    if(floor.fastPair&&!t.calls(idx)&&!reversing)lanes.unshift(bypass*side)
    const onward=checkRoute&&after&&!reversing&&!t.calls(idx)&&!segregated
    let fallback=0,occupant:Train|undefined
    for(const l of lanes){
      if(paired&&l!==preferred)continue
      // Give the next free loop to that origin. Preserve existing reservations,
      // all fast paths and any through train already waiting too long.
      if(l===alternate&&!reversing&&after?.quad&&!t.priority&&t.tier<2&&t.stalled<96&&
         this.originQueue.get(after.blockKey(st,0,loop))?.hidden)continue
      if(segregated&&!reversing&&l!==preferred&&t.stalled<14)continue
      const held=platform.get(l)
      if(held||this.aheadBays.get(floor)?.has(l)){
        occupant??=held??this.passages.get(floor)?.find(r=>r.bay===l)?.train
        continue
      }
      if(checkRoute&&!this.routeClear(t,st,e,l,true))continue
      // Do not route a through train behind an occupied departure when
      // the other track and its points are clear.
      if(checkRoute&&e===t.link&&this.yieldFor(t,st,e,l,false))continue
      if(!onward||(!after.quad||!this.blocks.has(after.blockKey(st,0,l)))&&this.routeClear(t,st,after,l,false))return l
      fallback ||= l
    }
    if(!fallback&&!t.obstruction)this.blocked(t,'bay',st,occupant)
    return fallback
  }
  // A long junction can now span more than one block. Do not let a
  // following train lock the arrival throat in front of a train it is
  // still following. The other running pair remains available to pass.
  private aheadTrain(e:Link,from:Station,bay:number,t?:Train){
    for(let i=t?Math.floor(t.pos/e.span):0;i<e.blocks;i++){
      const owner=this.blocks.get(e.blockKey(from,i,bay))
      if(owner&&owner!==t)return owner
    }
  }
  private reserveStation(t:Train,lock=true){
    if(t.entering||t.hasEntry&&!lock)return true
    if(this.day&&t.link.blocks>1){
      const leader=this.aheadTrain(t.link,t.from,t.platform,t)
      if(leader)return this.blocked(t,'block',t.target,leader)
    }
    const st=t.target
    const old=t.hasEntry?t.entry:0
    if(t.hasEntry){
      if(!this.routeClear(t,st,t.link,t.entry,true)){
        // A berth request is not a locked route. Before the train reaches
        // the points it can move to another reachable, unoccupied arrival
        // track. Never drop the original reservation on a failed request.
        if(!t.clock||!t.calls(t.index+1)||t.remaining<=t.half+125||
          this.tracks.requested(t,st)||t.link.mode==='single')return false
        const other=this.choice(t,st,t.link,true)
        if(!other)return false
        t.entry=other
      }
    }else{
      const slot=this.choice(t,st,t.link,lock)
      if(!slot)return false
      t.entry=slot
    }
    // An inbound train must not lock the opposing train's departure and
    // wait for its own. Test the onward movement before setting the points.
    if(lock&&t.clock&&!st.junction&&!t.calls(t.index+1)){
      const after=t.line.links[t.index+1]
      if(after&&after.port(st)!==t.link.port(st)){
        if(!this.routeClear(t,st,after,t.entry,false))return false
        // Where separate platform banks converge into one short link,
        // accepting a non-stop arrival alone can lock both opposing
        // crossovers (e.g. Niederrad between Frankfurt Hbf and Stadion).
        // Reserve the exit as well if neither section can store the train.
        // At a multi-bank fan-out, a train can also be trapped between a
        // long approach and a short departure across the shared throat.
        const funnel=this.short(t.link,t)&&((st.groups.length===1&&(t.link.main.variants?.size??0)>1&&this.short(after,t))||
          (t.link.floor(st).edges.length>2&&st.wing))
        // A seek may place the front already beyond the home signal.
        const pastHome=!t.departed&&t.pos>0&&t.remaining<t.half+70
        if((pastHome||funnel)&&!this.runThrough(t,after))return false
      }
    }
    if(!t.hasEntry||old!==t.entry){
      const berths=this.platforms.get(t.link.floor(st))!
      if(old&&berths.get(old)===t)berths.delete(old)
      berths.set(t.entry,t)
      t.hasEntry=true
      this.tracks?.receive(t,st)
    }
    if(lock)this.setRoute(t,true)
    return true
  }
  // Estimate when an observed train will clear the requested resource.
  // This is an advisory for the driver only. The interlocking still checks
  // the actual tail, fouling point, direction, route and berth at every grant.
  private releaseIn(q:Train,st:Station){
    if(q.finished||q.hold)return q.hold?120:Math.max(0,q.waitUntil-this.elapsed)
    if(!q.departed&&q.calling){
      const unit=metre*(q.clock?.legs[q.index]?.section.scale||1)
      return this.readyIn(q)+Math.sqrt(2*(q.half+4)/(unit*q.drive.starting))
    }
    const d=q.from===st?q.link.turnoutEnd(st)+q.half-q.pos:q.remaining+q.half
    const travel=Math.max(0,d)/Math.max(1.5,q.speed)
    const stop=q.target===st?q.clock?.marks[q.index+1]:null
    return stop?Math.max(travel,stop.d-this.elapsed)+15:travel
  }
  // Read the distant signal before asking for a route. A train approaching
  // a busy junction can roll behind the leader instead of racing to a stop.
  // Probing is infrequent and never acquires a platform or a block.
  private approach(t:Train,d:number,decel:number,unit:number,hard:boolean){
    const e=t.link,st=t.target
    if(e!==t.cautionLink){t.cautionLink=e;t.cautionEnd=t.cautionAt=0}
    if(this.elapsed>=t.cautionAt){
      t.cautionAt=this.elapsed+2
      let q=t.obstruction?.by
      if(!hard){
        if(t.hasEntry?this.routeClear(t,st,e,t.entry,true):this.choice(t,st,e,true))q=undefined
        else q=t.obstruction?.by
      }
      const wait=q&&q!==t&&!q.hidden?Math.min(100,this.releaseIn(q,st)+2):0
      t.cautionEnd=this.elapsed+wait
    }
    const time=t.cautionEnd-this.elapsed
    if(time<=2||d<=0)return Infinity
    // Approach at a useful running speed or brake to a genuine stop.
    // The minimum advisory is 18 km/h, never a sustained crawl at red.
    const v=Math.max(unit*5,d/time)
    return Math.sqrt(v*v+Math.max(0,2*decel*.32*(d-v*5)))
  }
  private short(e:Link,t:Train){
    return e.length<e.clearA+e.clearB+2*t.half+34
  }
  // Long single-line corridors can have a night train booked over several
  // consecutive sections. Use a gap before it reaches this station only
  // for a service which calls here, with a receiving track reserved before
  // departure. Never revoke an occupied block or a cleared running route.
  private canMeet(t:Train,i:number,e:Link,dir:Direction){
    if(!t.clock||dir.next||!t.clock.marks[i+1]||this.blocks.has(e.blockKey(t.line.nodes[i],0)))return false
    // The timetable may put the stopping train and its oncoming express
    // in the same minute. The signals protect the crossover until the
    // stopping train is in its loop, even if the express arrives first.
    const until=this.elapsed+Math.max(0,t.clock.marks[i+1]!.a-t.clock.atLeg(i))-80
    for(const other of dir.trains){
      if(!other.clock||other.link===e||other.through?.next===e)return false
      const j=other.line.links.indexOf(e,other.index+1)
      if(j<0||other.clock.atLeg(j)+other.clock.carry<until)return false
    }
    return true
  }
  // Reserve a later single-track section behind an approaching local.
  // It already holds a platform and stops there. The following direction
  // stays pending until its entire train has physically released that block.
  private afterLocal(t:Train,i:number,e:Link,dir:Direction){
    if(!t.clock||dir.next||dir.trains.size!==1)return false
    for(const q of dir.trains){
      if(!q.clock||q.link!==e||!q.departed||!q.hasEntry||q.status==='red')return false
      const stop=q.clock.marks[q.index+1]
      if(!stop||t.clock.atLeg(i)+t.delay<stop.a+Math.max(q.delay,q.clock.carry)+48)return false
    }
    return true
  }
  // An unadvertised loop cannot be the meeting place for two non-stop
  // workings. Set the direction over consecutive single-track sections
  // as far as the next booked stop or double track. Each block still has
  // its own occupation. Followers can advance behind a cleared tail.
  private direction(t:Train,ahead:boolean,book=false){
    const start=t.index+(ahead?t.dir:0),{links,nodes}=t.line
    for(let i=start;;i+=t.dir){
      const edge=links[t.dir===1?i:i-1]
      if(!edge||edge.mode!=='single')break
      let lock=this.directions.get(edge)
      if(lock?.next&&lock.from===nodes[i]&&!lock.trains.has(t))return this.blocked(t,'opposing',nodes[i],lock.next.trains.values().next().value)
      if(lock&&lock.from!==nodes[i]){
        if(i!==start){
          if(lock.next?.trains.has(t))continue
          if(!this.afterLocal(t,i,edge,lock))return this.blocked(t,'opposing',nodes[i],lock.trains.values().next().value)
          if(book)lock.next={from:nodes[i],trains:new Set([t])}
          continue
        }
        if(!this.canMeet(t,i,edge,lock))return this.blocked(t,'opposing',nodes[i],lock.trains.values().next().value)
        if(book)this.directions.set(edge,lock={from:nodes[i],trains:new Set(),next:lock})
      }
      if(book){
        if(!lock)this.directions.set(edge,lock={from:nodes[i],trains:new Set()})
        lock.trains.add(t)
      }
      if(!t.clock||t.calls(i+t.dir))break
    }
    return true
  }
  private reserveInitial(t:Train){
    if(t.link.mode==='single'&&!this.direction(t,false))return false
    const leaving=t.pos<t.link.turnoutEnd(t.from)+t.half+3
    // A seek must honour the same atomic double-ended lock as departure.
    // Otherwise two opposed movements can both be placed between the
    // overlapping home signals, each holding the other's exit.
    const entering=t.remaining<t.link.turnoutEnd(t.target)+t.half+65||
      !!t.clock&&leaving&&this.short(t.link,t)
    if(leaving&&!this.routeClear(t,t.from,t.link,t.platform,false))return false
    if((entering||t.link.mode==='single')&&!this.reserveStation(t,entering))return false
    if(t.link.mode==='single')this.direction(t,false,true)
    if(leaving)this.setRoute(t,false)
    return true
  }
  private turnAtStation(t:Train){
    if(t.singleRun||t.index===0||t.index===t.line.nodes.length-1)return false
    const reverse=t.line.links[t.dir>0?t.index-1:t.index]
    // Preserve a receiving path. Multiple emergency reversals on the same
    // side can otherwise trap a pair of short, adjacent stations indefinitely.
    const bays=this.platforms.get(t.from)!
    if(bays.size===t.from.lanes.length&&this.blocks.has(reverse.blockKey(t.from,0,t.platform)))return false
    for(const [bay,other] of bays)if(other!==t&&bay*t.platform>0&&other.from===t.from&&
        other.link.port(t.from)===reverse.port(t.from))return false
    if(t.from.lanes.length===2&&reverse.mode==='single'&&this.platforms.get(reverse.other(t.from))!.size>=2)return false
    if(t.hasEntry){this.platforms.get(t.link.floor(t.target))!.delete(t.entry);this.tracks.release(t,t.target)}
    this.tracks.turn(t)
    // A short working consumes its trip just like a normal turnback. Future
    // connections must not wait for a train that has already changed ends.
    t.dir*=-1;t.trips++;t.hasEntry=false
    this.roster.prepare(t,this.weather.clock/60,true)
    t.lastCalled=t.from;t.callTime=this.elapsed
    t.entry=-t.link.departingSide(t.target)*lane
    t.waitUntil=this.elapsed+32;t.delay+=32
    t.status='dwell'
    return true
  }
  private canDepart(t:Train){
    const issue=this.faultFor.get(t.link),sw=this.switchFor(t.from,t.link,t)
    if(this.elapsed<this.departureTime(t)){t.status=t.calling?'dwell':'layover';return false}
    if(t.hold&&t.calling){t.status='hold';return false}
    if(sw && sw.link.main!==t.link.main){t.status='switch';return false}
    if(issue && !incidents[issue.type][3] && !(issue.type==='wire'&&!t.line.electric)){
      if(issue.type==='turn' && this.turnAtStation(t))return false
      t.status='fault';return false
    }
    const key=t.link.blockKey(t.from,0,t.platform)
    const owner=this.blocks.get(key)
    if(owner&&owner!==t){t.status='red';return this.blocked(t,'block',t.from,owner)}
    if(t.link.mode==='single'&&!this.direction(t,false)){t.status='red';return false}
    if(t.calling&&this.yieldFor(t,t.from,t.link,t.platform,true)){t.status='red';return false}
    if(!this.routeClear(t,t.from,t.link,t.platform,false)){t.status='red';return false}
    // A short section cannot hold a complete train clear of both station
    // throats. Take both routes atomically there. Long passing loops only
    // reserve a free bay in advance so the opposing train can still depart.
    const short=this.short(t.link,t)
    if((t.link.mode==='single'||short)&&!this.reserveStation(t,short)){t.status='red';return false}
    if(t.link.mode==='single')this.direction(t,false,true)
    this.setRoute(t,false)
    this.claim(t,0)
    if(t.clock&&t.clock.marks[t.index]&&this.elapsed-t.clock.marks[t.index]!.d>=180)t.clock.wasLate=true
    if(t.clock?.carry&&t.clock.marks[t.index]){
      const c=t.clock,run=c.legs[t.index].section
      c.carry=Math.max(0,c.carry-(run.end-run.start)*.026)
    }
    if(!t.clock&&t.from===t.origin){
      const slots=this.departureSlots.get(t.line)||[0,0]
      slots[t.dir===1?0:1]=this.elapsed+Math.min(1150,t.line.headway*(t.priority?.45:.65))
      this.departureSlots.set(t.line,slots)
    }
    t.departed=true
    return true
  }
  signal(e:Link,from:Station,b=0,bay=lane,suburban=false){
    if(e.closed)return 0
    if(e.mode==='single'&&this.directions.has(e)&&this.directions.get(e)!.from!==from)return 0
    const sw=suburban&&from.code==='DBHBF'?undefined:this.switchFor(from,e)
    const issue=this.faultFor.get(e)
    if(!b && (sw && sw.link.main!==e.main || issue && !incidents[issue.type][3]))return 0
    const owner=this.blocks.get(e.blockKey(from,b,bay))
    if(owner&&(owner.from!==from||owner.pos+owner.half>=(b?b*e.span-1:e.signalPost(from))))return 0
    if(!b){
      const road=owner?.from===from?owner.platform:e.departingSide(from)*Math.abs(bay)
      const floor=e.floor(from)
      for(const group of from.lower||from.wing?from.groups:[floor]){
        for(const r of this.passages.get(group)!){
          if(r.train===owner||group===floor&&r.link.port(from)!==e.port(from))continue
          if(this.day?!this.independent(from,e,road,false,road,r):
            r.link!==e||!r.inbound&&(!e.quad||Math.abs(r.bay)===Math.abs(bay)))return 0
        }
      }
    }
    if(issue||this.blocks.has(e.blockKey(from,b+1,bay)))return 1
    return 2
  }
  // A through working clears BOTH throats before running past the home
  // signal. A slot on the receiving track alone does not authorise passing.
  // Reserve the first outbound block, and on short sections the far route
  // too. The reservations follow the consist across the station centre.
  private runThrough(t:Train,next:Link){
    if(t.through)return true
    const st=t.target,bay=t.entry,key=next.blockKey(st,0,bay)
    const owner=this.blocks.get(key)
    if(owner)return this.blocked(t,'onward',st,owner)
    if(next.mode==='single'&&!this.direction(t,true))return false
    const sw=this.switchFor(st,next,t),issue=this.faultFor.get(next)
    if(sw&&sw.link.main!==next.main)return this.blocked(t,'points',st)
    if(issue&&!incidents[issue.type][3]&&!(issue.type==='wire'&&!t.line.electric))return this.blocked(t,'works',st)
    if(!this.routeClear(t,st,next,bay,false))return false
    const short=this.short(next,t),far=next.other(st)
    let slot=0
    if(short||next.mode==='single'){
      if(short&&next.blocks>1){
        const leader=this.aheadTrain(next,st,bay)
        if(leader)return this.blocked(t,'onward',far,leader)
      }
      slot=this.choice(t,far,next,short)
      if(!slot)return false
      if(short&&!far.junction&&!t.calls(t.index+2)){
        const beyond=t.line.links[t.index+2]
        if(beyond&&beyond.port(far)!==next.port(far)&&!this.routeClear(t,far,beyond,slot,false))return false
      }
      const floor=next.floor(far)
      let held=this.aheadBays.get(floor)
      if(!held)this.aheadBays.set(floor,held=new Set())
      held.add(slot)
      if(short)this.passages.get(floor)!.push({train:t,link:next,bay:slot,inbound:true})
    }
    this.passages.get(next.floor(st))!.push({train:t,link:next,bay,inbound:false})
    if(next.mode==='single')this.direction(t,true,true)
    this.blocks.set(key,t)
    t.through={next,key,slot,short}
    return true
  }
  private enterBlock(t:Train){
    const {key,slot,short}=t.through!
    t.through=undefined
    t.occupied.push(key)
    t.departed=t.leaving=true
    t.nextRelease=0
    if(slot){
      const floor=t.link.floor(t.target)
      this.aheadBays.get(floor)!.delete(slot)
      this.platforms.get(floor)!.set(slot,t)
      t.entry=slot;t.hasEntry=true;t.entering=short
      this.tracks.receive(t,t.target)
    }
  }
  private needsStop(t:Train){
    const i=t.index+t.dir
    if(t.calls(i)||!t.clock&&!t.extra&&t.model==='NACHT'&&!this.weather.nightTrain&&t!==this.watching)return true
    const next=t.line.links[t.dir>0?i:i-1]
    if(!next||next.port(t.target)===t.link.port(t.target))return true
    if(this.blocks.has(next.blockKey(t.target,0,t.entry)))return true
    const sw=this.switchFor(t.target,next,t),fault=this.faultFor.get(next)
    if(sw&&sw.link.main!==next.main||fault&&!incidents[fault.type][3])return true
    if(!this.routeClear(t,t.target,next,t.entry,false))return true
    const short=this.short(next,t)
    if(short&&this.day&&next.blocks>1&&this.aheadTrain(next,t.target,t.entry))return true
    if((next.mode==='single'||short)&&!this.choice(t,next.other(t.target),next,short))return true
    return false
  }
  private offDuty(t:Train,ahead=0){
    if(!ahead&&!this._clockDirty){
      if(t.model==='NACHT')return this._nightOff
      if(t.model==='CARGO')return false
      const hour=this._curHour
      return hour<t.resume?hour+24>=t.retire:hour>=t.retire
    }
    const hour=ahead?mod(this.weather.clock+ahead,86400)/3600:this.weather.hour
    if(t.model==='NACHT')return hour>=6&&hour<23
    if(t.model==='CARGO')return false
    return hour<t.resume?hour+24>=t.retire:hour>=t.retire
  }
  private arrive(t:Train) {
    const planned=t.calls(t.index+t.dir)
    const st=t.target
    if(planned&&this.realistic&&this.issues.length<5&&!this.faultFor.has(t.link)){
      const kind=this.reliability.fault(t,st,this.weather.mode,this._curHour,this.elapsed)
      if(kind)this.incident(kind,t.link)
    }
    const port=t.link.port(st)
    this.release(t,true)
    t.index+=t.dir
    const end=t.index===(t.dir>0?t.line.nodes.length-1:0)
    if(end){
      this.tracks.turn(t)
      if(t.singleRun)t.finished=true
      else t.dir*=-1
      t.trips++
    }
    t.pos=0;t.platform=t.entry
    if(end&&!t.finished)this.roster.prepare(t,this.weather.clock/60,true)
    t.entry=-t.link.departingSide(t.target)*lane
    t.departed=false;t.hasEntry=false
    if(planned){
      t.speed=0;t.acceleration=0
      t.lastCalled=st;t.callTime=this.elapsed
      t.status='dwell'
      const layover=end ? 76 : st.rank===3 ? 54 : st.rank===2?36:24
      const recover=clamp(t.delay,0,end?layover*.7:layover*.32)
      t.stops++
      this.arrivals++
      if(t.clock){
        const slot=t.clock.marks[t.index]!
        t.delay=Math.max(0,this.elapsed-slot.a)
        if(t.punctual)this.onTime++
        if(t.clock.wasLate&&t.punctual)this.reliability.recovered++
        t.clock.wasLate=!t.punctual
        // Never let a late inbound run cancel the next station's minimum
        // dwell. Use slack up to the published departure to recover.
        const dwell=end?32:Math.min(13,slot.d-slot.a)
        t.waitUntil=Math.max(slot.d,this.elapsed+dwell+this.tracks.exchange(t,st))
        if(!end){
          const c=t.clock
          const prev=c.carry
          const lost=Math.min(prev,t.delay)
          const carry=Math.max(0,lost-Math.min(36,(slot.d-slot.a)*.25))

          c.extraStop=this.realistic?this.reliability.dwell(t,this._curHour):0
          t.waitUntil=Math.max(t.waitUntil,slot.d+carry)+c.extraStop
          t.delay=Math.max(0,t.waitUntil-slot.d)
          c.carry=Math.min(t.delay,carry+c.extraStop)
        }
        t.stalled=0
        return
      }
      const schedule=t.extra?.times[t.index]
      if(schedule)t.delay=Math.max(0,this.elapsed-schedule.a)
      if(t.punctual)this.onTime++
      t.waitUntil=this.elapsed+layover-recover+this.tracks.exchange(t,st)
      t.delay=Math.max(0,t.delay-recover)
      if(schedule&&!end){
        // The model cannot store a long layover on a through road.
        // A passenger stop has up to four minutes to recover its slot.
        t.waitUntil=Math.max(t.waitUntil,Math.min(schedule.d,this.elapsed+240))
        t.delay=Math.max(0,t.waitUntil-schedule.d)
      }
      // A new departure works to its own slot. A late inbound set can lose
      // its turn, but a bad morning should not delay every evening service.
      if(end){
        t.delay=Math.min(360,Math.max(0,t.delay-340)*.25)
      }
    }else if(t.through){
      this.enterBlock(t)
    }else if(port===t.link.port(st)){
      t.speed=0;t.waitUntil=this.elapsed+(t.clock?3:16);t.status='layover'
    }else if(!this.canDepart(t))t.speed=0
    // Finish the run before returning to the depot. A player travelling
    // onboard may stay past the last departure. Freight also runs overnight.
    if(t.finished){t.waitUntil=Math.max(t.waitUntil,this.elapsed+60);return}
    if(!t.clock&&!t.extra&&(end||t.model==='NACHT'&&planned)&&!t.hold&&t!==this.watching&&this.offDuty(t)){
      t.hidden=true;t.speed=0;t.status='off';t.stalled=0;t.delay=0
      this.release(t,true)
    }
  }
  // One diagram per direction and day. The unit leaves the representation
  // at the last modelled call instead of immediately running in reverse.
  private sleeperWindow(t:Train){
    for(const dir of [1,-1]){
      const run=t.profile(dir)
      if(!run)continue
      const due=mod(run[1]*60-this.weather.clock+43200,86400)-43200
      if(due>96||due<(t.pendingSlot===dir?-1200:-240))continue
      if(t.lastSlot===dir)return
      t.pendingSlot=dir
      t.dir=dir;t.index=dir>0?0:t.line.nodes.length-1
      t.defaultLanes()
      return due
    }
    t.lastSlot=t.pendingSlot=0
  }
  canSummon(e:Entry){
    if(this.day)return !this.day.active.has(e)
    const reserved=this.roster.owner(e)||this.trains.find(t=>t.duties.includes(e))
    if(reserved?.sleeper||reserved?.model==='NACHT'&&reserved.hidden)return reserved.hidden&&!reserved.pendingSlot
    if(this.extras.size>=6||reserved?.extra)return false
    if(reserved&&!reserved.hidden&&reserved.duties[reserved.dir>0?0:1]===e)return false
    return !reserved||this.roster.spare(e)!==undefined
  }
  summon(e:Entry){
    if(!this.canSummon(e))return
    if(this.day)return this.seek(e.reference[1]/60-72/3600,e)
    const owner=this.roster.owner(e)
    let t=owner&&owner.hidden&&(owner.sleeper||owner.model==='NACHT')?owner:this.trains.find(t=>t.hidden&&(t.sleeper||t.model==='NACHT')&&t.duties.includes(e))
    if(t?.model==='NACHT'){
      t.dir=t.duties[0]===e?1:-1
      t.index=t.dir>0?0:t.line.nodes.length-1
      t.pos=t.speed=0;t.departed=false;t._platCleared=false
      t.pendingSlot=t.dir;t.recallAt=this.elapsed+72
      t.defaultLanes()
    }
    if(!t){
      const {line,source}=working(this.net,this.trains,e)
      if(!this.roster.borrow(e,this.trains))return
      t=new Train(this.nextExtra++,line,0,1)
      const depart=this.elapsed+72,base=depart-e.calls[0].d*60
      let stop=0
      const times=line.calls.map(calling=>{
        if(!calling)return
        const c=e.calls[stop++]
        return {a:base+c.a*60,d:base+c.d*60}
      })
      t.extra={source,depart,times}
      t.hidden=true;t.pendingSlot=1;t.status='off';t.duties=[e]
      this.extras.add(t);this.trains.push(t)
    }
    this.weather.set(e.reference[1]/60-72/3600)
    this._clockDirty=true
    t.lastSlot=0
    this.advance(t,0)
    return t
  }
  // A departure from the yard is uncommon relative to an ordinary step.
  // Keep restoration and berth selection out of the motion integrator.
  private activate(t:Train){
    if(t.clock&&t.hidden&&!t.clock.waiting)return
    if(t.extra&&this.finishedExtras.has(t))return
    if(t.finished){
      if(t.waitUntil>this.elapsed||t.hold)return
      this.onAlight?.(t)
      this.release(t,true)
      if(t.clock){
        this.day!.retire(t);this.ending.add(t)
        return
      }
      t.finished=false;t.hidden=true;t.status='off';t.priority=false
      if(t.extra){this.finishedExtras.add(t);return}
      if(t.profile(-t.dir))t.dir*=-1
      else t.index=0
      t.stalled=t.delay=0;t.lastCalled=undefined
      t.defaultLanes()
      return
    }
    if(t.hidden){
      const pending=t.clock?.pending
      if(pending){
        if(this.elapsed<pending.retry)return
        const backlog=this.elapsed-pending.snapshot
        if(this.restore(t,backlog))return
        t.delay=backlog
        pending.retry=this.elapsed+(backlog>=300?10:2)
        return
      }
      const wait=t.clock?t.clock.available-this.elapsed:t.recallAt?t.recallAt-this.elapsed:t.extra?t.extra.depart-this.elapsed:t.sleeper?this.sleeperWindow(t):48
      if(t.clock?.supply&&wait!==undefined&&wait>42)return
      if(wait===undefined||!t.singleRun&&!t.recallAt&&this.offDuty(t))return
      if(t.clock&&wait< -1200)t.delay=-wait
      if(t.recallAt&&wait< -1200){t.pendingSlot=t.recallAt=0;return}
      if(t.extra&&wait< -1200){t.pendingSlot=0;this.finishedExtras.add(t);return}
      if(this.faultFor.get(t.link)?.type==='bridge')return
      if(t.atStation){
        const floor=t.floor,pp=this.platforms.get(floor)!
        // A depot move places the full consist in the bay immediately.
        // Wait for the previous train's tail, even after the departure
        // signal has allowed a normal inbound train to begin its approach.
        const junction=floor.edges.some(e=>e.port(t.from)!==t.link.port(t.from))
        const full=(bay:number)=>pp.has(bay)||this.aheadBays.get(floor)?.has(bay)||this.passages.get(floor)!.some(r=>r.bay===bay)
        // A requested train can miss every gap at a through hub. After
        // a long wait it can queue on a spare platform behind a departing
        // set. Never take this exception on short links or single track.
        const busyTerminal=t.from.turnbacks>=10&&wait< -(t.tier>=3?28:160)
        // A short, busy throat can be continually occupied for several
        // minutes. A fast working may board on a free directional loop
        // while its predecessor is leaving. Its departure still needs both
        // interlockings and the actual block, just like any through train.
        const stage=!!t.clock&&junction&&floor.lanes.length===4&&
          (t.tier>=3&&t.from.turnbacks>=8||t.tier>=2&&wait< -45&&pp.size<3&&
           t.from.turnbacks<10||
           t.link.quad&&this.originQueue.get(t.link.blockKey(t.from,0,loop))===t)&&
          t.link.mode!=='single'&&!this.faultFor.has(t.link)&&!this.switchFor(t.from,t.link,t)
        const relief=!!(t.extra||t.recallAt||t.clock)&&wait< -(t.tier>=3?24:90)&&floor.lanes.length===4&&
          t.link.mode==='double'&&(t.link.blocks>1||busyTerminal)&&(!this.short(t.link,t)||!!t.clock&&busyTerminal&&t.link.quad)&&
          !this.faultFor.has(t.link)&&!this.switchFor(t.from,t.link,t)
        let bay=t.platform
        if(t.singleRun&&floor.lanes.length>2&&(!t.clock||!t.line.fast||t.useLoop(t.index)||full(bay))&&!full(loop*Math.sign(bay)))bay=loop*Math.sign(bay)
        if(t.link.regionalLimit){
          bay=t.link.departingSide(t.from)*(t.useLoop(t.index)?loop:lane)
          if(full(bay))return
        }
        // While a night service is being joined, a local may have to
        // start on the opposite side. Admit it only when the route ahead
        // is available and normal departure checks will still run.
        let reliefStart=false
        if(t.clock&&wait< -24&&junction&&floor.lanes.length>2&&pp.size>=2&&
           (full(bay)||pp.size>=floor.lanes.length-1)&&!t.link.regionalLimit&&!t.link.mixedPower&&
           t.link.mode!=='single'&&!this.faultFor.has(t.link)&&!this.switchFor(t.from,t.link,t)&&
           [...pp.values()].some(q=>q.atStation&&this.readyIn(q)>135)){
          const free=[bay,Math.sign(bay)*lane,-Math.sign(bay)*loop,-Math.sign(bay)*lane].find(b=>
            !full(b)&&!this.blocks.has(t.link.blockKey(t.from,0,b))&&this.routeClear(t,t.from,t.link,b,false))
          if(free&&(!this.short(t.link,t)||this.choice(t,t.target,t.link,true))){
            bay=free;reliefStart=true
          }
        }
        if(stage&&full(bay))return
        if(relief&&full(bay)&&!full(-loop*Math.sign(bay)))bay=-loop*Math.sign(bay)
        if(full(bay)){
          // At a terminal a train may be called up from either siding.
          // Elsewhere a spare loop must not consume a directional main.
          if(junction&&(Math.abs(bay)!==loop||t.from.turnbacks<10)||full(-bay))return
          bay=-bay
        }
        // A train can already hold the direction over several consecutive
        // single-track sections before it reaches this terminal. Staging
        // another departure on its last receiving track traps both trains.
        if(t.clock&&!junction&&t.link.mode==='single'&&pp.size>=floor.lanes.length-1){
          for(const q of pp.values())if(q.atStation&&q.from===t.from&&q.link===t.link)return
        }
        // A departure from the yard must leave a receiving road for
        // trains which have committed to the last approach. Otherwise a
        // full buffer station can deadlock with a conflicting crossover.
        if(t.clock&&!junction&&t.link.mode!=='single'&&floor.lanes.length>2&&this.short(t.link,t)&&
           pp.size+(this.aheadBays.get(floor)?.size??0)>=floor.lanes.length-1)return
        if(junction&&!stage&&!reliefStart){
          // A depot movement is optional. Do not occupy the last receiving
          // path or dispatch a second set into an already blocked departure.
          const ahead=this.blocks.get(t.link.blockKey(t.from,0,bay))
          // At a high-turnover terminal directly beside its junction
          // (Antwerpen / Berchem), preserve both through main tracks.
          if(relief&&t.link.blocks===1&&Math.abs(bay)!==loop)return
          if(!relief&&pp.size>=floor.lanes.length-1)return
          if(ahead&&(ahead.speed<.5||ahead.pos<halfBlock+18||!relief&&pp.size>1))return
          for(const other of pp.values())if(other.atStation&&other.from===t.from&&other.link===t.link){
            // A joining night service can be occupying the same departure
            // throat for a long stop. Boarding on another free track is
            // safe. The block, points and direction still gate dispatch.
            if(t.clock&&floor.lanes.length>2&&this.readyIn(other)>Math.max(145,wait+118))continue
            if(!relief||other.hold||other.stalled>45||this.readyIn(other)>65)return
          }
        }
        // Multiple sets can be recalled together after moving the exhibition
        // clock past dawn. Start the depot moves before each nominal slot.
        const lead=junction?420:540
        if(t.from===t.origin&&(this.departureSlots.get(t.line)?.[t.dir===1?0:1]||0)>this.elapsed+lead)return
        t.platform=bay
        pp.set(t.platform,t)
        const boarding=t.clock?12:32
        t.waitUntil=this.elapsed+Math.max(boarding,wait)
        if(t.singleRun){
          t.lastSlot=t.dir;t.pendingSlot=0
          t.delay=(t.clock?.supply??0)+Math.max(0,boarding-wait)
        }
        t.lastCalled=t.from;t.callTime=this.elapsed
      }else{
        const first=Math.floor((t.pos-halfBlock)/t.link.span),last=Math.floor((t.pos+halfBlock+48)/t.link.span)
        for(let b=first;b<=last;b++)if(this.blocks.has(t.link.blockKey(t.from,b,t.platform)))return
        if(!this.reserveInitial(t))return
        for(let b=first;b<=last;b++)this.claim(t,b)
      }
      if(t.recallAt)t.recallAt=t.pendingSlot=0
      else if(!t.extra&&!t.clock)this.roster.restart(t,this.weather.clock/60)
      if(t.clock)t.clock.waiting=false
      if(t.atStation){t._platCleared=false;this.tracks.receive(t,t.from)}
      if(t.hasEntry)this.tracks.receive(t,t.target)
      t.hidden=false;t.status='run'
    }
    return true
  }
  private advance(t:Train,dt:number){
    t.obstruction=undefined
    if((t.hidden||t.finished||t.extra&&this.finishedExtras.has(t))&&!this.activate(t))return
    if(!t.departed){
      if(this.elapsed<t.waitUntil){
        if(t.status!=='dwell'&&t.status!=='layover')t.status=t.calling?'dwell':'layover'
        return
      }
      if(!this.canDepart(t)){
        if(t.status!=='dwell'&&t.status!=='layover'){
          t.delay+=dt
          t.stalled+=dt
        }
        return
      }
    }
    const e=t.link,rem=e.length-t.pos,target=t.target
    const program=t.clock,seg=program?.legs[t.index],profile=seg?.section
    const scale=profile?.scale||1,limit=this.factor(t,e)*scale
    const unit=metre*scale
    const grip=adhesion(this.weather.mode,this.faultFor.size>0&&this.faultFor.get(e)?.type==='leaves')
    const decel=unit*t.drive.brake*Math.sqrt(grip)
    const comfortable=decel*.94
    const brakeDist=t.speed*t.speed/(2*comfortable)+t.speed*1.85
    let obstacle=1e8
    const b=Math.floor(t.pos/e.span)
    // At 300 km/h the braking distance can cover several blocks.
    const nose=t.half+3
    for(let j=b+1;j<e.blocks&&j*e.span-t.pos<brakeDist+nose+24;j++){
      if(this.claim(t,j))continue
      obstacle=j*e.span-t.pos-nose
      break
    }
    const stopLine=e.turnoutEnd(target)+t.half+5
    const distance=rem-stopLine
    let caution=Infinity
    const finalStretch=!!t.line.onward&&t.index===t.line.links.length-1
    if(!finalStretch&&program&&!t.entering&&t.speed>2&&distance>brakeDist+24&&
       distance<brakeDist+24+Math.max(t.speed*42,105)&&obstacle===1e8){
      caution=this.approach(t,distance,decel,unit,false)
      t.obstruction=undefined
    }
    if(obstacle===1e8&&program&&!t.hasEntry&&(t.tier>=3||t.priority)&&!target.junction&&program.marks[t.index+1]&&t.speed>1&&
        rem<stopLine+brakeDist+24+t.speed*(t.tier>=4?31:16)&&rem>=stopLine+brakeDist+24&&
        e.floor(target).lanes.length>2)this.reserveStation(t,false)
    if(!finalStretch&&obstacle>=rem-stopLine&&rem<stopLine+brakeDist+24&&!t.entering&&!this.reserveStation(t)){
      // A train at the home signal can queue for a platform while the
      // points are still locked for a different movement. This prevents
      // trains on more distant branches repeatedly taking its path.
      if(!t.hasEntry&&t.stalled>110&&e.mode!=='single'&&(!t.clock||t.calls(t.index+1)))this.reserveStation(t,false)
      obstacle=Math.min(obstacle,rem-stopLine)
    }
    let stop=false
    if(program&&!target.junction){
      const i=t.index+1,next=t.line.links[i]
      stop=!!program.marks[i]||!next||next.port(target)===e.port(target)
      if(!stop&&!t.through&&t.entering){
        const home=Math.min(t.half+66,e.length*.45)
        if(rem<home+brakeDist+35&&!this.runThrough(t,next))obstacle=Math.min(obstacle,rem-home)
      }
    }else stop=rem<Math.max(286,brakeDist+30)&&this.needsStop(t)
    if(obstacle<1e8&&program&&obstacle>5)caution=this.approach(t,obstacle,decel,unit,true)
    const available=Math.min(obstacle,stop?rem:1e9)
    const cap=Math.sqrt(2*decel*Math.max(0,available))
    let v=Math.min(limit,cap,caution)
    if(t.extra){
      const due=(t.extra.times[t.nextIndex]?.a||0)-this.elapsed
      if(due>24)v=Math.min(v,Math.max(3.1,t.distanceToStop/(due-21)*1.06))
    }
    if(program){
      v=Math.min(v,program.command(t.index,t.pos,this.elapsed-program.carry,dt,t.speed))
    }
    else if(rem<157||t.pos<157)v=Math.min(v,5.55)
    const v0=t.speed
    const safe=Math.min(cap,profile?.authority??Infinity,limit)
    t.speed=driveSpeed(t,v0,v,dt,unit,profile?.grade??0,grip,safe)
    const delta=clamp((t.speed+v0)*.5*dt,0,Math.max(0,Math.min(rem,obstacle)))
    t.pos+=delta;t.meters+=delta/KM*1000
    t.status=obstacle<=.15?'red':'run'
    if(t.status!=='red')t.obstruction=undefined
    if(program){
      if(t.status==='red'){t.speed=t.acceleration=0;t.stalled+=dt}else t.stalled=0
      t.delay=program.lag(t.index,t.pos,this.elapsed)
    }else if(t.status==='red'){
      t.speed=t.acceleration=0;t.delay+=dt;t.stalled+=dt
    }else {
      t.stalled=0
      const weatherMargin=this.faultFor.has(e)?1:.38
      const extra=weatherMargin*Math.max(0,1-limit/(Math.min(t.stock.max,e.speed)*u)-.102)
      t.delay=Math.max(0,t.delay+dt*(extra-(extra?.008:.058)))
    }
    if(finalStretch&&t.visibleFraction<=0){
      // Leave the world at line speed. Release any short-block lookahead
      // reservation, but never book an arrival at a fictitious station.
      this.onAlight?.(t)
      this.release(t,true)
      const bay=this.platforms.get(e.floor(target))
      if(bay?.get(t.entry)===t){bay.delete(t.entry);this.tracks.release(t,target)}
      this.day!.retire(t);this.ending.add(t)
      return
    }
    if(t.pos>t.nextRelease)this.release(t)
    if(e.length-t.pos<.025 && (t.entering||this.reserveStation(t))){
      if(program&&this.elapsed+.001<(program.marks[t.index+1]?.a??-Infinity))t.speed=0
      else if(!program||target.junction||stop||t.through)this.arrive(t)
    }
  }
  setFrequency(freq:'off'|Frequency){
    this.events=freq!=='off'
    if(freq!=='off')this.frequency=freq
    this.due=this.elapsed+this.nextEvent()
  }
  private nextEvent(){
    if(this.frequency==='real')return Infinity
    return this.frequency==='low'?this.rng.range(2100,4500):this.frequency==='normal'?this.rng.range(800,1700):this.rng.range(210,440)
  }
  update(dt:number){
    if(this.day&&Math.abs(this.day.lastClock-this.weather.clock)>.05){
      this.initial=this.resetTraffic()
      this.onRebase?.(this.initial)
    }
    if(dt<=0)return
    this.weather.update(dt)
    if(this.day){
      this.day.lastClock=this.weather.clock
      this.day.launch(this.elapsed+dt,t=>{
        if(this.realistic){
          const c=t.clock!
          c.carry=c.supply=t.delay=this.reliability.origin(t,this.weather.hour)
          t.waitUntil=c.available
        }
        this.trains.push(t)
      })
    }
    this._curHour=this.weather.hour
    this._nightOff=this._curHour>=6&&this._curHour<23
    this._clockDirty=false
    for(const [st,sw] of this.switches)if(sw.until<=this.elapsed){
      this.switches.delete(st)
      this.log(st.code+' · '+sw.link.other(st).code+' 方向已恢复自动联锁')
    }
    for(let j=this.issues.length-1;j>=0;j--){
      const i=this.issues[j]
      if(i.type==='bridge'&&i.openedAt===undefined){
        if(this.bridgeClear(i.link))i.openedAt=this.elapsed
        // The bridge keeper may miss the sailing slot if the approach is blocked.
        i.end=this.elapsed+(i.openedAt===undefined&&this.elapsed-i.start>420?0:128)
      }
      if(i.end>this.elapsed)continue
      this.faultFor.delete(i.link);this.issues.splice(j,1)
      if(i.type!=='bridge')this.log(i.link.code+' · '+incidents[i.type][0]+'已解除')
      if(i.type==='bridge')this.notice(i.link.code+(i.openedAt===undefined?' · 取消开桥，恢复行车':' · 铁路桥已合拢'))
    }
    if(this.events && this.frequency!=='real' && this.due<=this.elapsed){
      this.due=this.elapsed+this.nextEvent()
      if(this.issues.length<5)this.incident(this.weather.mode==='wind'?'wind':undefined)
    }
    let left=dt
    if(this.nextMeeting<=this.elapsed){
      this.nextMeeting=this.elapsed+2.5
      this.planPriorities()
      for(const t of this.trains){
        const recovery=t.clock?Math.min(180,t.delay*.45):0
        t._prio=(t.priority?1800:0)+t.stalled+recovery+(t.clock?[0,31,84,195,370][t.tier]:t.line.fast?8:0)+(t.hidden&&t.extra?clamp(this.elapsed-t.extra.depart,0,360):0)
      }
      this.trains.sort((a,b)=>b._prio-a._prio||a.id-b.id)
      this._svcRef=undefined;this._runRef=undefined
    }
    while(left>1e-9){
      const step=Math.min(left,.3)
      this.elapsed+=step
      for(const t of this.trains){
        if(t.hidden&&!t.singleRun&&!t.recallAt&&this.offDuty(t))continue
        this.advance(t,step)
      }
      left-=step
    }
    this._clockDirty=true
    if(this.ending.size){
      this.trains=this.trains.filter(t=>!this.ending.has(t))
      for(const t of this.ending)this.extras.delete(t)
      this.ending.clear()
    }
    for(const t of this.finishedExtras){
      this.extras.delete(t);this.departureSlots.delete(t.line)
      this.roster.returnWorking(t.duties[0]!)
      this.trains.splice(this.trains.indexOf(t),1)
    }
    this.finishedExtras.clear()
  }
  // Forecast from live positions in simulated seconds. Use a trapezoidal
  // speed profile at each call, the approach speed in station throats, and
  // the current weather, switch locks and expected fault clearance times.
  *forecast(t:Train,horizon=Infinity):Generator<Run>{
    if(t.finished)return
    if(t.clock){
      const run=forecastClock(t,this.elapsed,this.readyIn(t))
      if(run&&run.schedule[0].depart<=horizon)yield run
      return
    }
    const line=t.line, last=line.nodes.length-1
    let at=t.index,dir=t.dir,wait=0,first=true
    let start=t.speed,delay=t.delay
    for(let turn=0;turn<32&&wait<horizon;turn++){
      const schedule:Call[]=[]
      const finish=dir===1?last:0
      for(;;){
        const st=line.nodes[at],end=at===finish,atStop=t.calls(at,dir)
        const initial=first&&t.atStation,arrive=wait
        if(end){
          if(schedule.length){
            schedule.push({st,index:at,arrive,depart:Infinity,platform:0,rule:t.usage(st,dir,at)})
            const number=turn<=1?t.numberIn(dir):this.roster.estimate(t,dir,(this.weather.clock+schedule[0].depart)/60)
            yield {train:t,number,dir,schedule,trip:t.trips+turn}
          }
          if(t.singleRun||(horizon===Infinity&&turn>=2)||t!==this.watching&&this.offDuty(t,wait))return
          break
        }
        const e=line.links[dir>0?at:at-1]
        if(initial)wait=this.readyIn(t)
        else if(!first){
          const terminus=at===(dir>0?0:last)
          const dwell=terminus?76:st.rank===3?54:st.rank===2?36:24
          if(atStop){
            const recover=Math.min(delay,dwell*(terminus?.7:.32))
            delay=terminus?0:Math.max(0,delay-recover)
            wait+=dwell-recover
            if(t.extra){const dep=t.extra.times[at]?.d||0;wait=Math.max(wait,Math.min(dep-this.elapsed,arrive+240))}
            if(terminus){
              const slot=(this.departureSlots.get(line)?.[dir>0?0:1]??0)-this.elapsed
              wait=Math.max(wait,Math.min(slot,wait+136))
            }
          }else if(e.port(st)===line.links[dir>0?at-1:at].port(st)){
            wait+=16;start=0
          }
        }
        const issue=this.faultFor.get(e),sw=this.switchFor(st,e,t)
        const moving=first&&!initial
        const distance=e.length-(first?t.pos:0)
        const lineSpeed=Math.min(e.speed,t.stock.max)
        const meanAt=wait+distance/(lineSpeed*u*1.77)
        let cap=lineSpeed*this.weather.forecastFactor(meanAt)
        if(!moving&&sw&&sw.link.main!==e.main)wait=Math.max(wait,sw.until-this.elapsed)
        if(issue&&issue.end>this.elapsed+wait){
          const restriction=incidents[issue.type][3]
          if(restriction>0)cap=Math.min(cap,restriction)
          else if(issue.type==='wire'&&!t.line.electric)cap=Math.min(cap,80)
          else if(!moving)wait=issue.end-this.elapsed
          else if(issue.type!=='bridge')cap=Math.min(cap,25)
        }
        if(!moving&&atStop){
          const side=initial?t.platform:st===t.target&&t.hasEntry&&turn===0?t.entry:
            (line.fast||st.lanes.length<4?lane:loop)*e.departingSide(st)
          schedule.push({st,index:at,arrive,depart:wait,platform:st.platform(side),rule:t.usage(st,dir,at)})
        }
        const d=distance
        const v=cap*u,slow=Math.min(v,5.55)
        const outer=Math.min(d,157+Math.max(0,157-(first?t.pos:0)))
        const stop=t.calls(at+dir,dir)
        const begin=outer<=157&&d>157?v:slow
        const delta=Math.max(0,begin-start)
        wait+=outer/slow+(d-outer)/v+delta*delta/(2*accel*begin)
        if(outer<d)wait+=Math.min((d-outer)/v,(v-slow)**2/(2*v)*(1/brake+1/accel))
        if(stop)wait+=Math.min(d/slow,slow/(2*brake))
        if(t.extra&&stop)wait=Math.max(wait,(t.extra.times[at+dir]?.a||0)-this.elapsed-21)
        start=stop?0:slow
        at+=dir;first=false
      }
      dir*=-1
    }
  }
  board(st:Station,n=7):BoardEntry[]{
    if(st.tram)return []
    this.syncServices()
    const items:(BoardEntry&{_seq:number})[]=[]
    const collect=(t:Train)=>{
      if(t.hidden||t.model==='CARGO')return
      const i=t.line.nodes.indexOf(st)
      if(i<0||!t.line.overrides.size&&!t.calls(i)&&!t.line.nodes.includes(st,i+1))return
      for(const run of this.forecast(t)){
        const j=run.schedule.findIndex(c=>c.st===st&&c.rule!==1)
        if(j<0||j===run.schedule.length-1)continue
        const {depart:wait,platform,index}=run.schedule[j]
        const via=run.schedule.slice(j+1).map(c=>c.st)
        const duty=t.duties[run.dir>0?0:1]
        const road=run.trip===t.trips?trackFor(this,st,t,index):published(t,st,run.dir,index)||fixedRoad(st,duty?.number||0)
        const headsign=duty?.after.at(-1)?.name||via.at(-1)!.name
        const floor=t.line.links[run.dir>0?index:index-1].floor(st)
        items.push({train:t,floor,index,dir:run.dir,number:run.number,wait,time:clock(this.weather.clock+wait),platform,road,headsign,
          to:via.at(-1)!,via,estimated:!(st===t.from&&t.atStation),_seq:t._seq})
        break
      }
    }
    if(this.day){
      for(const t of this.day.at(st)||[])collect(t)
      return items.sort((a,b)=>a.wait-b.wait||a._seq-b._seq).slice(0,n)
    }
    for(const svc of st.services){
      const list=this._svcMap.get(svc)
      if(list)for(const t of list)collect(t)
    }
    for(const t of this.extras)if(!st.services.includes(t.line))collect(t)
    return items.sort((a,b)=>a.wait-b.wait||a._seq-b._seq).slice(0,n)
  }
}

