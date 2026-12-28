import { lane, loop, Link, Network, Station, type Service } from './network.ts'
import { clamp, clock, KM, mod, Rng, type Pose } from './math.ts'
import { stock, type Model } from '../data/services.ts'
import { working } from './working.ts'
import { Weather } from './weather.ts'
import { Roster,type Entry } from './almanac.ts'
import { PlatformControl,hasTrack,published,trackFor,fixedRoad } from './platforms.ts'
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
export type Call={st:Station,index:number,arrive:number,depart:number,platform:number,rule:number}
export type Run={train:Train,dir:number,number:string,schedule:Call[],trip:number}
export type BoardEntry={train:Train,number:string,wait:number,time:string,platform:number,road:string,headsign:string,to:Station,via:Station[],estimated:boolean}
const u=KM/3600
export const carLength=17.3
const halfBlock=53
const brake=.215, accel=.162
export const waitReasons={red:'等待信号',hold:'调度扣车',switch:'等待进路',fault:'区间封锁',dwell:'停站',run:'运行中',layover:'待发',off:'待命'}
export type RunStatus=keyof typeof waitReasons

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
  private _hidden=false
  get hidden(){return this._hidden}
  set hidden(v:boolean){if(this._hidden!==v){this._hidden=v;hiddenEpoch++}}
  _platCleared=false
  _prio=0
  _seq=0
  finished=false
  extra?:{source:string,depart:number,times:({a:number,d:number}|undefined)[]}
  get singleRun(){return !!this.extra||this.sleeper}
  lastSlot=0
  pendingSlot=0
  recallAt=0
  get sleeper(){return this.model==='NIGHTJET'||this.model==='SLEEPER'}
  retire=24
  resume=5
  hold=false
  priority=false
  waitUntil=0
  delay=0
  status:RunStatus='run'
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
  readonly half:number
  constructor(id:number,line:Service,index:number,dir:number){
    this.id=id;this.line=line;this.index=index;this.dir=dir
    this.model=line.model
    this.stock=stock[this.model]
    this.half=this.stock.cars*carLength/2
    const phase=(id*379%997)/997
    this.retire=23+phase*1.38
    this.resume=4.8+phase*1.85
    this.defaultLanes()
  }
  base(dir=this.dir){return this.line.references[dir===1?0:1][this.slot]}
  profile(dir=this.dir){return this.duties[dir>0?0:1]?.reference??this.base(dir)}
  get publicId(){return this.profile()?.[0]??this.id}
  numberIn(dir:number){return this.line.category+' '+(this.profile(dir)?.[0]??this.id)}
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
  get target(){return this.line.nodes[this.index+(this.finished?-this.dir:this.dir)]}
  get to(){return this.dir>0?this.line.nodes.at(-1)!:this.line.nodes[0]}
  get origin(){return this.dir>0?this.line.nodes[0]:this.line.nodes.at(-1)!}
  get kmh(){return Math.round(this.speed/u)}
  get remaining(){return this.link.length-this.pos}
  get reversed(){return this.from===this.link.b}
  get atStation(){return this.pos<.01 && !this.departed}
  get waitText(){return waitReasons[this.status]}
  get punctual(){return this.delay<180}
  calls(i:number,dir=this.dir){
    return this.pattern(dir)[i]||(!this.extra&&!this.line.fast&&this.line.nodes[i].eventStop)
  }
  get calling(){return this.atStation&&this.lastCalled===this.from}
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
    return Math.abs(this.line.offset[this.index]-this.line.offset[this.nextIndex])-this.pos
  }
  get maxSpeed(){return Math.min(this.stock.max,this.link.speed)}
}

export class Simulation {
  net:Network
  roster:Roster
  extras=new Set<Train>()
  private finishedExtras=new Set<Train>()
  private nextExtra=3000000
  tracks:PlatformControl
  weather=new Weather()
  rng=new Rng(25644)
  elapsed=0
  trains:Train[]=[]
  blocks=new Map<number, Train>()
  platforms=new Map<Station,Map<number,Train>>()
  passages=new Map<Station,Passage[]>()
  departureSlots=new Map<Service,number[]>()
  switches=new Map<Station,Switch>()
  issues:Incident[]=[]
  faultFor=new Map<Link,Incident>()
  incidentId=0
  due=210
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
    for(const s of net.stations){
      this.platforms.set(s,new Map())
      this.passages.set(s,[])
    }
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
    for(const svc of net.services){
      for(const e of new Set(svc.links)){
        let list=this._linkSvcs.get(e)
        if(!list){list=[];this._linkSvcs.set(e,list)}
        list.push(svc)
      }
    }
    this.syncServices()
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
    this.log((t.calling?t.from:t.next).code+'　'+message)
    return message
  }
  notice(text:string,i?:Incident){
    if(i||text.includes('铁路桥')||text.includes('开桥'))this.log(text)
    this.onNotice?.(text,i)
  }
  private bridgeClear(e:Link){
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
    const able=(e:Link)=>!e.closed&&!this.faultFor.has(e) && (type!=='bridge'||!!e.liftSpan) && (type!=='change'||e.b.lanes.length>2)&&(type!=='wire'||e.wired)
    if(!link) {
      const busy=type==='bridge'?this.net.links.filter(e=>able(e)&&this.bridgeClear(e)):this.running.filter(t=>able(t.link)).map(t=>t.link)
      const pool=busy.length?busy:this.net.links.filter(able)
      if(!pool.length)return
      link=this.rng.pick(pool)
    }
    if(link.closed||this.faultFor.has(link)||type==='bridge'&&!link.liftSpan||type==='wire'&&!link.wired)return
    const start=this.elapsed
    const it:Incident={id:++this.incidentId,type,link,start,end:start+(type==='bridge'?128:this.rng.range(340,820))}
    if(type==='bridge'&&this.bridgeClear(link))it.openedAt=start
    this.issues.push(it);this.faultFor.set(link,it)
    if(announce)this.notice(incidents[type][0]+' · '+link.a.name+' → '+link.b.name,it)
    return it
  }
  setSwitch(st:Station,e?:Link){
    if(e&&!e.closed && st.edges.includes(e)) this.switches.set(st,{link:e,until:this.elapsed+360})
    else this.switches.delete(st)
    const locked=this.switches.get(st)
    this.log(st.code+(locked?' · 锁定 '+locked.link.other(st).code+' 方向':' · 已恢复自动联锁'))
  }
  private factor(t:Train,issue=this.faultFor.get(t.link)) {
    const cap=issue && !(issue.type==='bridge'&&t.departed) ? incidents[issue.type][3] : 300
    // A train already inside a disabled section crawls to the next station.
    const limit=cap===0?(issue?.type==='wire'&&!t.line.electric?80:25):cap
    return Math.min(t.maxSpeed*this.weather.factor,limit)*u
  }
  speedLimit(t:Train){
    const limit=this.factor(t)/u
    if(t.finished||t.status==='hold'||t.status==='switch'||t.status==='fault'||t.status==='red')return 0
    return Math.round(Math.min(t.pos<157||t.remaining<157?104:200,limit))
  }
  // A block remains reserved until the last bogie has cleared its signal.
  private claim(t:Train,b:number) {
    const key=t.link.blockKey(t.from,b,t.platform)
    const owner=this.blocks.get(key)
    if(owner&&owner!==t)return false
    if(!owner){
      this.blocks.set(key,t)
      t.occupied.push(key)
    }
    return true
  }
  private release(t:Train,all=false){
    const e=t.link
    for(let i=t.occupied.length-1;i>=0;i--){
      const k=t.occupied[i],b=k%500
      if(all || t.pos>(b+1)*e.span+halfBlock){
        if(this.blocks.get(k)===t)this.blocks.delete(k)
        t.occupied.splice(i,1)
      }
    }
    if(all || !t._platCleared && t.pos>halfBlock){
      t._platCleared=!all&&t.pos>halfBlock
      const pf=this.platforms.get(t.from)!
      if(pf.get(t.platform)===t){pf.delete(t.platform);this.tracks.release(t,t.from)}
    }
    if(t.leaving&&(all||t.pos>e.turnoutEnd(t.from)+t.half+3))this.leaveRoute(t,t.from,false)
    if(all&&t.entering)this.leaveRoute(t,t.target,true)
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
  private routeClear(t:Train,st:Station,e:Link,bay:number,inbound:boolean){
    const port=e.port(st)
    for(const r of this.passages.get(st)!){
      if(r.train===t||port!==r.link.port(st))continue
      // Two opposing trains can pass on separate main tracks. A crossover,
      // converging branch or single-line points require an exclusive route.
      if(e.mode==='single'||r.link.mode==='single')return false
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
    this.passages.get(st)!.push({train:t,link:t.link,bay:inbound?t.entry:t.platform,inbound})
    if(inbound)t.entering=true
    else t.leaving=true
  }
  private leaveRoute(t:Train,st:Station,inbound:boolean){
    const arr=this.passages.get(st)!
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
  private choice(t:Train,st:Station,e:Link,checkRoute:boolean){
    if((st.code==='BFBMZ'||st.code==='BFSR')&&!this.terminalSlot(t,st))return 0
    const platform=this.platforms.get(st)!
    const side=-e.departingSide(st), normal=lane*side, alternate=loop*side
    const more=st.lanes.length>2
    const change=this.faultFor.get(e)?.type==='change'
    const idx=t.index+t.dir*(t.link===e?1:2),after=t.line.links[t.dir>0?idx:idx-1]
    const reversing=!after||after.port(st)===e.port(st)
    const junction=more&&st.edges.some(d=>d.port(st)!==e.port(st))
    // A reversing service uses a loop, leaving one through path per direction.
    // This applies to long approaches too. Otherwise opposite turnbacks can
    // fill the entire Brussels North–South corridor at the morning peak.
    const order=this.tracks?.requested(t,st)
    const diverted=order&&!hasTrack(order,published(t,st))
    const straight=e.quad?Math.abs(t.link===e?t.platform:t.entry)===loop:!t.line.fast&&more
    const preferred=(change||diverted||straight)?alternate:normal
    // A single-track approach books a bay before entering the section.
    // Its long occupation belongs on a loop, never on both through tracks.
    // Large through hubs can still have a full terminal's worth of local
    // trains reversing. Share their two loops but keep both mains available.
    const terminal=st.turnbacks>=8||st.turnbacks>=4&&st.turnbacks*2>st.services.length
    const lanes=reversing&&junction?(terminal?[alternate,-alternate]:[alternate]):
      more?[preferred,preferred===normal?alternate:normal]:
      [normal]
    if(st.edges.length===1||st.edges.every(d=>d.port(st)===e.port(st)))lanes.push(...(more?[-alternate,-normal]:[-normal]))
    for(const l of lanes)if(!platform.has(l)&&(!checkRoute||this.routeClear(t,st,e,l,true)))return l
    return 0
  }
  private reserveStation(t:Train,lock=true){
    if(t.entering||t.hasEntry&&!lock)return true
    if(t.hasEntry){
      if(!this.routeClear(t,t.target,t.link,t.entry,true))return false
    }else{
      const slot=this.choice(t,t.target,t.link,lock)
      if(!slot)return false
      this.platforms.get(t.target)!.set(slot,t)
      t.entry=slot;t.hasEntry=true
      this.tracks?.receive(t,t.target)
    }
    if(lock)this.setRoute(t,true)
    return true
  }
  private short(e:Link,t:Train){
    return e.length<e.clearA+e.clearB+2*t.half+34
  }
  private reserveInitial(t:Train){
    const leaving=t.pos<t.link.turnoutEnd(t.from)+t.half+3
    const entering=t.remaining<t.link.turnoutEnd(t.target)+t.half+65
    if(leaving&&!this.routeClear(t,t.from,t.link,t.platform,false))return false
    if((entering||t.link.mode==='single')&&!this.reserveStation(t,entering))return false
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
    if(t.hasEntry){this.platforms.get(t.target)!.delete(t.entry);this.tracks.release(t,t.target)}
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
    const issue=this.faultFor.get(t.link),sw=this.switches.get(t.from)
    if(this.elapsed<this.departureTime(t)){t.status=t.calling?'dwell':'layover';return false}
    if(t.hold){t.status='hold';return false}
    if(sw && sw.link!==t.link){t.status='switch';return false}
    if(issue && !incidents[issue.type][3] && !(issue.type==='wire'&&!t.line.electric)){
      if(issue.type==='turn' && this.turnAtStation(t))return false
      t.status='fault';return false
    }
    const key=t.link.blockKey(t.from,0,t.platform)
    if(this.blocks.has(key)&&this.blocks.get(key)!==t){t.status='red';return false}
    if(!this.routeClear(t,t.from,t.link,t.platform,false)){t.status='red';return false}
    // A short section cannot hold a complete train clear of both station
    // throats. Take both routes atomically there. Long passing loops only
    // reserve a free bay in advance so the opposing train can still depart.
    const short=this.short(t.link,t)
    if((t.link.mode==='single'||short)&&!this.reserveStation(t,short)){t.status='red';return false}
    this.setRoute(t,false)
    this.claim(t,0)
    if(t.from===t.origin){
      const slots=this.departureSlots.get(t.line)||[0,0]
      slots[t.dir===1?0:1]=this.elapsed+Math.min(1150,t.line.headway*(t.priority?.45:.65))
      this.departureSlots.set(t.line,slots)
    }
    t.departed=true
    return true
  }
  signal(e:Link,from:Station,b=0,bay=lane){
    if(e.closed)return 0
    const sw=this.switches.get(from)
    const issue=this.faultFor.get(e)
    if(!b && (sw && sw.link!==e || issue && !incidents[issue.type][3]))return 0
    const owner=this.blocks.get(e.blockKey(from,b,bay))
    if(owner&&(owner.from!==from||owner.pos+owner.half>=(b?b*e.span-1:54)))return 0
    if(!b&&this.passages.get(from)!.some(r=>r.link.port(from)===e.port(from)&&r.train!==owner&&
      (r.link!==e||!r.inbound&&(!e.quad||Math.abs(r.bay)===Math.abs(bay)))))return 0
    if(issue||this.blocks.has(e.blockKey(from,b+1,bay)))return 1
    return 2
  }
  private needsStop(t:Train){
    const i=t.index+t.dir
    if(t.calls(i)||t.hold||!t.extra&&t.model==='NACHT'&&!this.weather.nightTrain&&t!==this.watching)return true
    const next=t.line.links[t.dir>0?i:i-1]
    if(!next||next.port(t.target)===t.link.port(t.target))return true
    if(this.blocks.has(next.blockKey(t.target,0,t.entry)))return true
    const sw=this.switches.get(t.target),fault=this.faultFor.get(next)
    if(sw&&sw.link!==next||fault&&!incidents[fault.type][3])return true
    if(!this.routeClear(t,t.target,next,t.entry,false))return true
    const short=this.short(next,t)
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
      t.speed=0
      t.lastCalled=st;t.callTime=this.elapsed
      t.status='dwell'
      const layover=end ? 76 : st.rank===3 ? 54 : st.rank===2?36:24
      const recover=clamp(t.delay,0,end?layover*.7:layover*.32)
      t.stops++
      this.arrivals++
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
    }else if(port===t.link.port(st)){
      t.speed=0;t.waitUntil=this.elapsed+16;t.status='layover'
    }else if(!this.canDepart(t))t.speed=0
    // Finish the run before returning to the depot. A player travelling
    // onboard may stay past the last departure. Freight also runs overnight.
    if(t.finished){t.waitUntil=Math.max(t.waitUntil,this.elapsed+60);return}
    if(!t.extra&&(end||t.model==='NACHT'&&planned)&&!t.hold&&t!==this.watching&&this.offDuty(t)){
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
    const reserved=this.roster.owner(e)||this.trains.find(t=>t.duties.includes(e))
    if(reserved?.sleeper||reserved?.model==='NACHT'&&reserved.hidden)return reserved.hidden&&!reserved.pendingSlot
    if(this.extras.size>=6||reserved?.extra)return false
    if(reserved&&!reserved.hidden&&reserved.duties[reserved.dir>0?0:1]===e)return false
    return !reserved||this.roster.spare(e)!==undefined
  }
  summon(e:Entry){
    if(!this.canSummon(e))return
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
  private advance(t:Train,dt:number){
    if(t.extra&&this.finishedExtras.has(t))return
    if(t.finished){
      if(t.waitUntil>this.elapsed||t.hold)return
      this.onAlight?.(t)
      this.release(t,true)
      t.finished=false;t.hidden=true;t.status='off';t.priority=false
      if(t.extra){this.finishedExtras.add(t);return}
      if(t.profile(-t.dir))t.dir*=-1
      else t.index=0
      t.stalled=t.delay=0;t.lastCalled=undefined
      t.defaultLanes()
      return
    }
    if(t.hidden){
      const wait=t.recallAt?t.recallAt-this.elapsed:t.extra?t.extra.depart-this.elapsed:t.sleeper?this.sleeperWindow(t):48
      if(wait===undefined||!t.singleRun&&!t.recallAt&&this.offDuty(t))return
      if(t.recallAt&&wait< -1200){t.pendingSlot=t.recallAt=0;return}
      if(t.extra&&wait< -1200){t.pendingSlot=0;this.finishedExtras.add(t);return}
      if(this.faultFor.get(t.link)?.type==='bridge')return
      if(t.atStation){
        const pp=this.platforms.get(t.from)!
        // A depot move places the full consist in the bay immediately.
        // Wait for the previous train's tail, even after the departure
        // signal has allowed a normal inbound train to begin its approach.
        const junction=t.from.edges.some(e=>e.port(t.from)!==t.link.port(t.from))
        const full=(bay:number)=>pp.has(bay)||this.passages.get(t.from)!.some(r=>r.bay===bay)
        // A requested train can miss every gap at a through hub. After
        // a long wait it can queue on a spare platform behind a departing
        // set. Never take this exception on short links or single track.
        const busyTerminal=t.from.turnbacks>=10&&wait< -240
        const relief=!!(t.extra||t.recallAt)&&wait< -90&&t.from.lanes.length===4&&
          t.link.mode==='double'&&(t.link.blocks>1||busyTerminal)&&!this.short(t.link,t)&&
          !this.faultFor.has(t.link)&&!this.switches.has(t.from)
        let bay=t.platform
        if(t.singleRun&&t.from.lanes.length>2&&!full(loop*Math.sign(bay)))bay=loop*Math.sign(bay)
        if(relief&&full(bay)&&!full(-loop*Math.sign(bay)))bay=-loop*Math.sign(bay)
        if(full(bay)){
          // At a terminal a train may be called up from either siding.
          // Elsewhere a spare loop must not consume a directional main.
          if(junction&&(Math.abs(bay)!==loop||t.from.turnbacks<10)||full(-bay))return
          bay=-bay
        }
        if(junction){
          // A depot movement is optional. Do not occupy the last receiving
          // path or dispatch a second set into an already blocked departure.
          const ahead=this.blocks.get(t.link.blockKey(t.from,0,bay))
          // At a high-turnover terminal directly beside its junction
          // (Antwerpen / Berchem), preserve both through main tracks.
          if(relief&&t.link.blocks===1&&Math.abs(bay)!==loop)return
          if(!relief&&pp.size>=t.from.lanes.length-1)return
          if(ahead&&(ahead.speed<.5||ahead.pos<halfBlock+18||!relief&&pp.size>1))return
          for(const other of pp.values())if(other.atStation&&other.from===t.from&&other.link===t.link){
            if(!relief||other.hold||other.stalled>45||this.readyIn(other)>65)return
          }
        }
        // Multiple sets can be recalled together after moving the exhibition
        // clock past dawn. Start the depot moves before each nominal slot.
        const lead=junction?420:540
        if(t.from===t.origin&&(this.departureSlots.get(t.line)?.[t.dir===1?0:1]||0)>this.elapsed+lead)return
        t.platform=bay
        pp.set(t.platform,t)
        t.waitUntil=this.elapsed+Math.max(32,wait)
        if(t.singleRun){
          t.lastSlot=t.dir;t.pendingSlot=0
          t.delay=Math.max(0,32-wait)
        }
        t.lastCalled=t.from;t.callTime=this.elapsed
      }else{
        const first=Math.floor((t.pos-halfBlock)/t.link.span),last=Math.floor((t.pos+halfBlock+48)/t.link.span)
        for(let b=first;b<=last;b++)if(this.blocks.has(t.link.blockKey(t.from,b,t.platform)))return
        if(!this.reserveInitial(t))return
        for(let b=first;b<=last;b++)this.claim(t,b)
      }
      if(t.recallAt)t.recallAt=t.pendingSlot=0
      else if(!t.extra)this.roster.restart(t,this.weather.clock/60)
      if(t.atStation){t._platCleared=false;this.tracks.receive(t,t.from)}
      if(t.hasEntry)this.tracks.receive(t,t.target)
      t.hidden=false;t.status='run'
    }
    if(!t.departed){
      if(this.elapsed<t.waitUntil){t.status=t.calling?'dwell':'layover';return}
      if(!this.canDepart(t)){
        if(t.status!=='dwell'&&t.status!=='layover'){
          t.delay+=dt
          t.stalled+=dt
        }
        return
      }
    }
    const e=t.link,rem=e.length-t.pos,target=t.target
    const issue=this.faultFor.size?this.faultFor.get(e):undefined
    const limit=this.factor(t,issue), brakeDist=t.speed*t.speed/(2*brake)
    let obstacle=1e8
    const b=Math.floor(t.pos/e.span)
    const nextBoundary=(b+1)*e.span-t.pos
    if(b+1<e.blocks && nextBoundary<brakeDist+halfBlock+50 && !this.claim(t,b+1)){
      obstacle=nextBoundary-halfBlock
    }
    const stopLine=e.turnoutEnd(target)+t.half+5
    if(rem<stopLine+brakeDist+24&&!this.reserveStation(t)){
      // A train at the home signal can queue for a platform while the
      // points are still locked for a different movement. This prevents
      // trains on more distant branches repeatedly taking its path.
      if(!t.hasEntry&&t.stalled>110&&e.mode!=='single')this.reserveStation(t,false)
      obstacle=Math.min(obstacle,rem-stopLine)
    }
    const stop=rem<286 && this.needsStop(t)
    const available=Math.min(obstacle,stop?rem:1e9)
    const cap=Math.sqrt(2*brake*Math.max(0,available))
    let v=Math.min(limit,cap)
    if(t.extra){
      const due=(t.extra.times[t.nextIndex]?.a||0)-this.elapsed
      if(due>24)v=Math.min(v,Math.max(3.1,t.distanceToStop/(due-21)*1.06))
    }
    if(rem<157||t.pos<157)v=Math.min(v,5.55)
    const v0=t.speed
    t.speed=clamp(v,Math.max(0,v0-brake*dt),v0+accel*dt)
    const delta=clamp((t.speed+v0)*.5*dt,0,Math.max(0,Math.min(rem,obstacle)))
    t.pos+=delta;t.meters+=delta/KM*1000
    t.status=obstacle<=.15?'red':'run'
    if(t.status==='red'){
      t.speed=0;t.delay+=dt;t.stalled+=dt
    }else {
      t.stalled=0
      const weatherMargin=issue?1:.38
      const extra=weatherMargin*Math.max(0,1-limit/(Math.min(t.stock.max,e.speed)*u)-.102)
      t.delay=Math.max(0,t.delay+dt*(extra-(extra?.008:.058)))
    }
    this.release(t)
    if(e.length-t.pos<.025 && (t.entering||this.reserveStation(t)))this.arrive(t)
  }
  update(dt:number){
    if(dt<=0)return
    this.weather.update(dt)
    this._curHour=this.weather.hour
    this._nightOff=this._curHour>=6&&this._curHour<23
    this._clockDirty=false
    for(const [st,sw] of this.switches)if(sw.until<=this.elapsed)this.setSwitch(st)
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
    if(this.events && this.due<=this.elapsed){
      this.due=this.elapsed+this.rng.range(158,350)
      if(this.issues.length<5)this.incident(this.weather.mode==='wind'?'wind':undefined)
    }
    let left=dt
    if(this.nextMeeting<=this.elapsed){
      this.nextMeeting=this.elapsed+2.5
      for(const t of this.trains){
        t._prio=(t.priority?720:0)+t.stalled+(t.line.fast?8:0)+(t.hidden&&t.extra?clamp(this.elapsed-t.extra.depart,0,360):0)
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
        const issue=this.faultFor.get(e),sw=this.switches.get(st)
        const moving=first&&!initial
        const distance=e.length-(first?t.pos:0)
        const lineSpeed=Math.min(e.speed,t.stock.max)
        const meanAt=wait+distance/(lineSpeed*u*1.77)
        let cap=lineSpeed*this.weather.forecastFactor(meanAt)
        if(!moving&&sw&&sw.link!==e)wait=Math.max(wait,sw.until-this.elapsed)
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
    this.syncServices()
    const items:(BoardEntry&{_seq:number})[]=[]
    const collect=(t:Train)=>{
      if(t.hidden||t.model==='CARGO')return
      const i=t.line.nodes.indexOf(st)
      if(i<0||!t.line.overrides.size&&!t.calls(i))return
      for(const run of this.forecast(t)){
        const j=run.schedule.findIndex(c=>c.st===st&&c.rule!==1)
        if(j<0||j===run.schedule.length-1)continue
        const {depart:wait,platform,index}=run.schedule[j]
        const via=run.schedule.slice(j+1).map(c=>c.st)
        const duty=t.duties[run.dir>0?0:1]
        const road=run.trip===t.trips?trackFor(this,st,t,index):published(t,st,run.dir,index)||fixedRoad(st,duty?.number||0)
        const headsign=duty?.after.at(-1)?.name||via.at(-1)!.name
        items.push({train:t,number:run.number,wait,time:clock(this.weather.clock+wait),platform,road,headsign,
          to:via.at(-1)!,via,estimated:!(st===t.from&&t.atStation),_seq:t._seq})
        break
      }
    }
    for(const svc of st.services){
      const list=this._svcMap.get(svc)
      if(list)for(const t of list)collect(t)
    }
    for(const t of this.extras)if(!st.services.includes(t.line))collect(t)
    return items.sort((a,b)=>a.wait-b.wait||a._seq-b._seq).slice(0,n)
  }
}

