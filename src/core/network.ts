import { stationData as data, alias, centre, alignments, branches, type Country } from '../data/region.ts'
import {gradeLandscape,terraceYard} from './math.ts'
import { corridors, bends, wired } from '../data/lines.ts'
import { patterns, stock, type Model, type Reference } from '../data/services.ts'
import { Grid, clamp, dist, dot, ease, mix, plus, project, smooth, terrain, unit, type Pose, type XZ } from './math.ts'

export const lane=2.46, loop=11.55
const localLanes=[-lane,lane],expressLanes=[-loop,-lane,lane,loop]
const special=['RTST','HRY','EHST']
const tunnelStations=['SHL','DT','RTB','BFBNL','BFBCL','BFBCO','BFBSM']
const localCities='DTC ZV HTN EDC VTN BTL BRN DMN RTB BFBSM BFBCO BFBL'.split(' ')
for(const [code,row] of Object.entries(data))terraceYard(...centre(code,row),+row[3],tunnelStations.includes(code),localCities.includes(code),code==='BFBNL')
gradeLandscape()
const luxLine5=new Set('BBLL LKB LCPL LMAM LML LBSR LUX'.split(' '))
// Portal locations on the compressed alignments. Inclines ease out into
// the adjoining yard, with at least one carriage between points and portal.
const bores:Record<string,[number,number,string][]> = {
  'ZD–ASS':[[.276,.564,'Hemspoortunnel']],
  'BV–DRH':[[.273,.661,'Velserspoortunnel']],
  'HFD–RTD':[[.387,.547,'Groene Harttunnel']],
  'RLB–BDPB':[[.148,.227,'Tunnel Oude Maas'],[.411,.52,'Dordtsche Kiltunnel']],
  'DRON–KPNZ':[[.592,.72,'Drontermeertunnel']],
  'RTB–RTZ':[[0,.61,'Willemsspoortunnel']],
  'BFCH–BREG':[[.068,.191,'Tunnel de Soumagne']],
  'BREG–DAH':[[.283,.52,'Buschtunnel']],
}
export interface Bore {a:number,b:number,lo:number,hi:number,name:string}
// Constant grade between two short parabolic vertical curves.
function ramp(a:number,b:number,d:number,r=.16){
  const t=clamp((d-a)/(b-a))
  if(t<r)return t*t/(2*r*(1-r))
  if(t>1-r)return 1-(1-t)*(1-t)/(2*r*(1-r))
  return (t-r*.5)/(1-r)
}
const axisAngle:Record<string,number>={ASD:11, UT:55, RTD:1, LEDN:62, GVC:53, AMF:2, AH:1, EHV:1, HLM:-3, ASS:-5, HGL:5, ZL:-4, GN:0, SHL:-33, DVD:50, GV:115, ASB:66, GD:3, ZD:92, BRD:60, ED:1, HT:89, NM:85, LW:2, DTC:-5, APD:0, AMR:27, MT:88}
export type WaterTest=(x:number,z:number,link:Link,s:number)=>boolean
Object.assign(axisAngle,{BFLV:76,BFM:-59,BFBCL:-58,BFBN:-57,BFBMZ:-63,BFBCO:-63,BFBCK:-57,BFN:81,BLK:-36})
// Centre stations of the flying crossings on the compressed model (metres).
const crossings:Record<string,number[]>={
  'GVC–VB':[180],'HFD–RTD':[5971],'RLB–BDPB':[4680],
  'BDPB–BNDK':[381],'BFM–BFSR':[734,2418],'BFBL–BFBSM':[429],
  'BFM–BFBNL':[711],'BFBNL–BGHT':[970],'BGHT–BBUDA':[225],
  'BMOE–BGSO':[261],'BMTB–BFW':[312],'BFET–BLWZ':[526],
  'BFGSP–BFBMZ':[1642,4084,5418,6541],'BFLV–BANS':[8194,11146],
  'BFH–FLE':[598,6568,11250],'BFCH–BREG':[4661,5529]
}
export class Station {
  code:string
  name:string
  country:Country
  aliases:string[]
  lon:number
  lat:number
  x:number
  z:number
  ground:number
  y:number
  rank:number
  axis={x:1,z:0}
  edges:Link[]=[]
  services:Service[]=[]
  turnbacks=0
  special:boolean
  eventStop=false
  urban:boolean
  tunnel:boolean
  canal:boolean
  constructor(code:string,row:(string|number)[]){
    this.code=code
    this.name=row[0] as string
    this.country=(row[4] as Country)||'NL'
    this.aliases=alias[code]||[]
    this.lon=row[1] as number
    this.lat=row[2] as number
    this.rank=row[3] as number
    const p=project(...centre(code,row))
    this.x=p.x;this.z=p.z
    this.ground=terrain(this.x,this.z)
    this.special=special.includes(code)
    this.urban=this.rank>=2 || localCities.includes(code)
    this.tunnel=tunnelStations.includes(code)
    this.canal=!this.tunnel && (['ASD','HLM','LEDN','DTC','ZD','LW','GN','GV','UT','RTD','SDM','HN','AMR','GVC','ZL','GD','APN','SK','HVS','DDR','HLG','EHV','AMF'].includes(code))
    this.y=this.ground+(this.tunnel?-8.45:this.canal?4.15:this.rank===3?2.5:1.06)
  }
  local(u:number,v:number):XZ {
    return {x:this.x+u*this.axis.x-v*this.axis.z,z:this.z+u*this.axis.z+v*this.axis.x}
  }
  coords(x:number,z:number) {
    x-=this.x;z-=this.z
    return {u:x*this.axis.x+z*this.axis.z,v:z*this.axis.x-x*this.axis.z}
  }
  get lanes(){return this.rank>=2 || this.edges.length>2 || this.code==='BFBCO'||this.code==='BFBCK' ? expressLanes : localLanes}
  get language(){
    if(this.country==='DE')return 'de'
    if(this.country==='LU'||this.country==='FR')return 'fr'
    if(this.country==='BE'){
      if(this.lon>6.016&&this.lat<50.704)return 'de'
      if(this.lat<50.729||this.lat<50.8&&this.lon>5.48||this.name.startsWith('Bruxelles'))return 'fr'
    }
    return 'nl'
  }
  platform(side:number){return this.lanes.indexOf(side)+1}
  tunnelRadius(d:number){
    const radius=7.35+(this.lanes.length===4?11.99:2.38)*(1-smooth(55,124,d))
    return this.code==='BFBCL'||this.code==='BFBCO'?Math.max(16.34,radius):radius
  }
}

function cubic(a:XZ,b:XZ,c:XZ,d:XZ,t:number):XZ {
  const u=1-t, x=u*u*u,y=3*u*u*t,z=3*t*t*u,w=t*t*t
  return {x:a.x*x+b.x*y+c.x*z+d.x*w,z:a.z*x+b.z*y+c.z*z+d.z*w}
}
export type PathPoint=Pose & {s:number, wet:boolean}
export type RailSample = {x:number,z:number,link:Link,s:number}

export class Link {
  id:number
  a:Station
  b:Station
  mode:'single'|'double'|'fast'
  pts:PathPoint[]=[]
  knots:XZ[]
  length:number
  portA=1
  portB=-1
  blocks=1
  quad=false
  bridges:[number,number][]=[]
  tunnels:Bore[]=[]
  movable=false
  wired:boolean
  handed=1
  flyovers:[number,number][]=[]
  clearA=129
  clearB=129
  constructor(id:number,a:Station,b:Station,mode:Link['mode']) {
    this.id=id;this.a=a;this.b=b;this.mode=mode
    // Two independent tracks per direction in the Brussels trunk.
    // The real Jonction has three pairs. Two fit the miniature bore.
    this.quad=['BFSR–BFBN','BFBN–BFBCO','BFBCO–BFBCL','BFBCL–BFBCK','BFBCK–BFBMZ'].includes(this.code)
    const international=alignments.get(a.code+' '+b.code)
    this.wired=international?.[0]??wired(a.code,b.code)
    const coordinates=international?.[1]??bends[a.code+' '+b.code]??bends[b.code+' '+a.code]?.slice().reverse()??[]
    if(a.country==='BE'||b.country==='BE'||luxLine5.has(a.code)&&luxLine5.has(b.code))this.handed=-1
    this.knots=coordinates.map(c=>project(c[0],c[1]))
    this.length=dist(a,b)
    a.edges.push(this); b.edges.push(this)
  }
  other(s:Station){return s===this.a?this.b:this.a}
  port(s:Station){return s===this.a?this.portA:this.portB}
  departingSide(s:Station){return this.port(s)*this.handed}
  turnoutEnd(st:Station){return st===this.a?this.clearA:this.clearB}
  protect(st:Station,d:number){
    if(st===this.a)this.clearA=Math.max(d,this.clearA)
    else this.clearB=Math.max(d,this.clearB)
  }
  vec(s:Station){return unit(s,(s===this.a?this.knots[0]:this.knots.at(-1))||this.other(s))}
  get code(){return this.a.code+'–'+this.b.code}
  get closed(){return this.code==='APN–BDG'}
  get liftSpan(){return this.movable?this.bridges.find(([a,b])=>b-a>=30):undefined}
  get span(){return this.length/this.blocks}
  get speed(){return this.mode==='fast'?200:this.mode==='single'?110:140}
  prepare(water:WaterTest) {
    const {a,b}=this, coords:XZ[]=[a]
    const stem=(st:Station,n:number)=>st.local(this.port(st)*Math.min(n*.3,st.canal?105:60),0)
    const start=stem(a,dist(a,this.knots[0]||b)), end=stem(b,dist(b,this.knots.at(-1)||a))
    const path=[start,...this.knots,end]
    const dirs=path.map((_,i)=> i===0 ? unit(a,start) : i===path.length-1 ? unit(end,b) : unit(path[i-1],path[i+1]))
    const line=(u:XZ,v:XZ)=>{
      const steps=Math.ceil(dist(u,v)/7)
      for(let i=1;i<=steps;i++)coords.push({x:mix(u.x,v.x,i/steps),z:mix(u.z,v.z,i/steps)})
    }
    line(a,start)
    for(let i=0;i<path.length-1;i++){
      const u=path[i],v=path[i+1], len=dist(u,v),steps=Math.ceil(len/9)
      const p=plus(u,dirs[i],Math.min(250,len*.35)), q=plus(v,dirs[i+1],-Math.min(250,len*.35))
      for(let j=1;j<=steps;j++)coords.push(cubic(u,p,q,v,j/steps))
    }
    line(end,b)
    let s=0
    this.pts=coords.map(({x,z},i)=>{
      const prev=coords[i-1]||coords[i],next=coords[i+1]||coords[i], dir=unit(prev,next)
      if(i)s+=dist(coords[i],prev)
      return {x,z,s,y:terrain(x,z)+1.06,dx:dir.x,dz:dir.z,grade:0,wet:water(x,z,this,s)}
    })
    this.length=s
    for(const [from,to,name] of bores[this.code]||[]){
      const wetEnd=from===0?this.pts.reduce((far,p)=>p.wet?Math.max(far,p.s+14):far,0):0
      const l=from*s,h=Math.max(to*s,Math.min(s-102,wetEnd))
      const reach=name==='Buschtunnel'?343:212
      this.tunnels.push({a:l,b:h,lo:Math.max(49,l-reach),hi:Math.min(s-49,h+reach),name})
    }
    this.movable=['ZWD–DDR','AMRN–AMR','GW–LW','DEI–LW','LW–MG','LLZM–GD','GD–NWK','WADT–GD','KZ–ZD','HDRZ–ANA'].includes(this.code)
    // Suburban main lines have closer signals. At 140 km/h this leaves
    // a full braking curve and a tail margin in the shortest block. Faster
    // approaches retain longer blocks, single-track sections stay indivisible.
    const dense=this.mode==='double'&&Math.max(a.services.length,b.services.length)>=3
    this.blocks=this.mode==='single'?1:Math.max(1,Math.floor(s/(dense?265:380)))
    // Merge adjacent water samples into navigable spans with room for abutments.
    const bridgeList=this.bridges
    let nearWater=-1
    for(const p of this.pts) {
      if(p.s<66 || s-p.s<66||this.tunnels.some(t=>p.s>t.a-22&&p.s<t.b+22))p.wet=false
      if(p.wet && nearWater<0)nearWater=p.s
      if(!p.wet && nearWater>=0) {
        const prev=bridgeList.at(-1)
        if(prev && nearWater-prev[1]<45)prev[1]=p.s+10
        else bridgeList.push([nearWater-12,p.s+10])
        nearWater=-1
      }
    }
    for(const p of this.pts) {
      const u=p.s
      for(const [start,end] of bridgeList) p.y=Math.max(p.y,terrain(p.x,p.z)+1.06+3.85*smooth(130,0,Math.max(start-u,u-end)))
      for(const st of [a,b]){
        const d=st===a?u:s-u
        const apron=st.tunnel?100:st.canal?104:46
        const reach=st.tunnel?335:st.canal?244:116
        const cap=s*.5
        p.y=mix(p.y,st.y,1-smooth(Math.min(apron,cap*.74),Math.min(reach,cap),d))
      }
      if(!a.tunnel&&!b.tunnel&&s<342&&!bridgeList.length&&(a.canal||b.canal||a.rank===3||b.rank===3)){
        const left=a.canal&&this.portA>0?99:53,right=b.canal&&this.portB>0?99:53
        p.y=mix(a.y,b.y,ramp(left,s-right,u))
      }
      if(a.tunnel&&b.tunnel)p.y=mix(a.y,b.y,u/s)
      else if(a.tunnel||b.tunnel){
        const st=a.tunnel?a:b,other=this.other(st),d=st===a?u:s-u
        const end=Math.min(335,s-(other.lanes.length>2?88:80))
        if(d<end){
          const top=s<=417?other.y:terrain(p.x,p.z)+1.06
          p.y=mix(st.y,top,ramp(s<330?59:71,end,d,s<330?.1:.16))
        }
      }
      for(const t of this.tunnels){
        const k=(t.a===0?1:ramp(t.lo,t.a,u))*(1-ramp(t.b,t.hi,u))
        const bed=t.name==='Buschtunnel'?mix(27,17,clamp((u-t.a)/(t.b-t.a))):
          t.name==='Tunnel de Soumagne'?mix(-9.26,1.7,clamp((u-t.a)/(t.b-t.a))):t.a===0?-8.45:-9.26
        p.y=mix(p.y,bed,k)
      }
    }
    // Flying junctions. Keep a full electric clearance above the lower tracks.
    for(const x of crossings[this.code]||[]){
      const width=this.code==='GVC–VB'?27:Math.min(52,Math.min(x,s-x)*.145)
      for(const p of this.pts){
        const span=Math.min(239,(p.s<x?x:s-x)-width-50)
        const lift=1-ramp(width,width+span,Math.abs(p.s-x),span<165?.112:.16)
        p.y=mix(p.y,10.142+terrain(p.x,p.z),lift)
      }
      this.flyovers.push([x-width-Math.min(239,x-width-50)*.7,x+width-Math.min(239,s-x-width-50)*.7])
    }
    for(let i=0;i<this.pts.length;i++){
      const p=this.pts[i],l=this.pts[i-1]||p,r=this.pts[i+1]||p
      p.grade=(r.y-l.y)/(r.s-l.s)
    }
  }
  // Arc-length lookup is shared by rolling stock, sleepers, bridges and cameras.
  point(s:number,offset=0):Pose {
    const pts=this.pts, end=pts.length-1
    let i=clamp(Math.floor(s/this.length*end),0,end-1)
    while(i>0 && s<pts[i].s)i--
    while(i<end-1 && s>pts[i+1].s)i++
    const a=pts[i],b=pts[i+1], t=(s-a.s)/(b.s-a.s)
    const dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t)
    return {x:mix(a.x,b.x,t)-dz*offset,z:mix(a.z,b.z,t)+dx*offset,y:mix(a.y,b.y,t),dx,dz,grade:mix(a.grade,b.grade,t)}
  }
  trackOffset(s:number,sign:number,exitSide:number,entrySide:number,outer=false) {
    const s0=Math.min(44,this.length*.3)
    const s1=Math.min(this.length*.495,124)
    const open=this.mode==='single'?0:(outer?loop:lane)*sign
    if(s<this.length*.5)return mix(exitSide,open,ease(clamp((s-s0)/(s1-s0))))
    return mix(entrySide,open,ease(clamp((this.length-s-s0)/(s1-s0))))
  }
  travel(s:number,from:Station,fromLane:number,toLane:number):Pose{
    const sign=this.a===from?1:-1
    const u=sign===1?s:this.length-s
    const start=fromLane*this.portA, end=-toLane*this.portB
    const outer=this.quad&&Math.abs(fromLane)===loop
    const side=(d:number)=>this.trackOffset(d,sign*this.handed,sign===1?start:toLane*this.portA,sign===1?end:-fromLane*this.portB,outer)
    const p=this.point(u,side(u))
    const k=(side(u+.2)-side(u-.2))/.4
    const f=sign/Math.sqrt(1+k*k)
    return {...p,dx:(p.dx-k*p.dz)*f,dz:(p.dz+k*p.dx)*f,grade:p.grade*sign}
  }
  isUnderground(s:number) {
    if(this.a.tunnel&&this.b.tunnel)return true
    const cover=Math.min(121,this.length*.298)
    return (this.a.tunnel && s<cover) || (this.b.tunnel && this.length-s<cover)||this.tunnels.some(t=>s>t.a&&s<t.b)
  }
  blockKey(from:Station,i:number,bay=lane){
    const branch=this.quad&&Math.abs(bay)===loop?10000:0
    return (this.id+branch)*1000+(this.a!==from && this.mode!=='single'?500:0)+i
  }
}
export interface Service {
  series:number
  model:Model
  fleet:number
  nodes:Station[]
  links:Link[]
  calls:boolean[]
  overrides:Map<number,boolean[]>
  note?:string
  length:number
  offset:number[]
  fast:boolean
  electric:boolean
  headway:number
  operator:string
  category:string
  references:[Reference[],Reference[]]
}
export function routeFor(graph:Record<string,Station>,codes:string[],hs=false){
  const path:Station[]=[graph[codes[0].toUpperCase()]]
  for(let i=1;i<codes.length;i++){
    const target=graph[codes[i].toUpperCase()],start=path.at(-1)!
    if(!target||!start)throw Error('Unknown station '+codes[i])
    const cost=new Map([[start,0]]),via=new Map<Station,Station>(),done=new Set<Station>(),open=new Set([start])
    while(open.size){
      let best=Infinity, next=start
      for(const s of open) if(cost.get(s)!<best){best=cost.get(s)!;next=s}
      if(next===target)break
      open.delete(next);done.add(next)
      for(const e of next.edges){
        if(e.closed)continue
        if(e.mode==='fast'&&!hs)continue
        const dest=e.other(next)
        if(done.has(dest))continue
        const val=best+e.length*(e.mode==='fast'?.6:e.mode==='single'?1.1:1)
        if((cost.get(dest)??Infinity)>val){
          cost.set(dest,val)
          via.set(dest,next)
          open.add(dest)
        }
      }
    }
    const seg:Station[]=[]
    for(let j=target;j!==start;j=via.get(j)!){
      if(!j)throw Error('No path from '+start.code+' to '+target.code)
      seg.push(j)
    }
    path.push(...seg.reverse())
  }
  return path
}

export class Network {
  stations:Station[]=[]
  byCode:Record<string,Station>={}
  links:Link[]=[]
  services:Service[]=[]
  proximity=new Grid<RailSample>(90)
  stationGrid=new Grid<Station>(380)
  constructor(water:WaterTest=()=>false) {
    for(const [k,v] of Object.entries(data)){
      const st=new Station(k,v)
      this.stations.push(st)
      this.stationGrid.insert(st.x,st.z,st)
      this.byCode[k]=st
    }
    for(const chain of [...corridors,...branches]){
      const mode=chain[0]==='+'?'single':chain[0]==='*'?'fast':'double'
      const stops=chain.replace(/^[*+]/,'').split(' ').map(s=>this.byCode[s])
      for(let i=1;i<stops.length;i++){
        const a=stops[i-1],b=stops[i]
        if(!a.edges.some(e=>e.other(a)===b))this.links.push(new Link(this.links.length,a,b,mode))
      }
    }
    for(const [series,model,fleet,route,operator,category,fwd,back,masks,note] of patterns){
      const fast=['ICE','IC','ICD','ECD','EC','N','EST','F','RE','TER','TGV','OTC','NJ','ES'].includes(category)
      const codes=route.split(' ')
      const nodes=model==='CARGO'?routeFor(this.byCode,codes):codes.map(k=>this.byCode[k.toUpperCase()])
      const links=nodes.slice(1).map((st,i)=>st.edges.find(e=>e.other(st)===nodes[i])!)
      const calls=nodes.map((st,i)=>i===0 || i===nodes.length-1 || (model!=='CARGO'&&codes[i]===st.code))
      const overrides=new Map<number,boolean[]>()
      for(const [number,mask] of Object.entries(masks||{}))overrides.set(+number,mask.split(' ').map((v,i)=>v===nodes[i].code))
      const service:Service={series,model,fleet,nodes,links,calls,overrides,note,fast,electric:links.every(e=>e.wired),length:0,offset:[0],headway:0,operator,category,references:[fwd,back]}
      this.services.push(service)
      for(const node of new Set(nodes))node.services.push(service)
      nodes[0].turnbacks++;nodes.at(-1)!.turnbacks++
    }
    this.orient()
    for(const e of this.links){
      e.prepare(water)
      for(const p of e.pts)this.proximity.insert(p.x,p.z,{x:p.x,z:p.z,s:p.s,link:e})
    }
    // The fouling point can be far beyond the ends of the platforms where two
    // routes diverge slowly. Measure it on the generated alignments themselves.
    for(const st of this.stations){
      if(st.edges.length<2)continue
      for(const e of st.edges){
        const port=e.port(st)
        const peers=st.edges.filter(o=>o!==e&&o.port(st)===port)
        if(!peers.length)continue
        const peerSet=new Set(peers),pts=e.pts
        if(e.a===st){
          for(let i=0;i<pts.length;i++){
            const pt=pts[i],d=pt.s
            if(d<115)continue
            if(d>405)break
            this.proximity.visit(pt.x,pt.z,24,p=>{
              if(!peerSet.has(p.link))return
              const safe=e.quad||p.link.quad?22:14
              if((pt.x-p.x)**2+(pt.z-p.z)**2<safe*safe)e.protect(st,d+9)
            })
          }
        }else{
          for(let i=pts.length-1;i>=0;i--){
            const pt=pts[i],d=e.length-pt.s
            if(d<115)continue
            if(d>405)break
            this.proximity.visit(pt.x,pt.z,24,p=>{
              if(!peerSet.has(p.link))return
              const safe=e.quad||p.link.quad?22:14
              if((pt.x-p.x)**2+(pt.z-p.z)**2<safe*safe)e.protect(st,d+9)
            })
          }
        }
      }
    }
    for(const svc of this.services){
      let seconds=0
      for(let i=0;i<svc.links.length;i++){
        const link=svc.links[i]
        seconds+=link.length/(Math.min(stock[svc.model].max,link.speed)*.05333)+(svc.calls[i]?58:0)
        svc.offset.push(svc.length+=link.length)
      }
      svc.headway=Math.round(seconds*2/svc.fleet)
    }
  }
  private orient(){
    // At a junction each branch must enter one throat. Find the two groups that
    // keep the most through services continuous, then fit the platform tangent.
    for(const s of this.stations){
      const es=s.edges,dirs=es.map(e=>e.vec(s)), angle=axisAngle[s.code]
      const fixed=angle!==undefined
      const axis=fixed?{x:Math.cos(angle*Math.PI/180),z:Math.sin(angle*Math.PI/180)}:dirs[0]
      const passes:number[][]=[]
      for(const svc of s.services){
        for(let i=1;i<svc.nodes.length-1;i++)if(svc.nodes[i]===s)
          passes.push([es.indexOf(svc.links[i-1]),es.indexOf(svc.links[i])])
      }
      let best=-Infinity
      for(let mask=0;mask<(1<<es.length);mask++){
        const p=es.map((_,i)=>mask>>i&1?1:-1)
        const sum=dirs.reduce((a,d,i)=>plus(a,d,p[i]),{x:0,z:0})
        const dir=fixed?axis:unit({x:0,z:0},sum)
        if(!fixed && (dir.x<-.001||dir.x===0&&dir.z<0))continue
        const penalty=dirs.reduce((n,d,i)=>n+Math.max(0,-dot(dir,d)*p[i]-.2)*30,0)
        const score=dot(dir,sum)-penalty-passes.filter(([a,b])=>p[a]===p[b]).length*8
        if(score>best){
          best=score;s.axis=dir
          es.forEach((e,i)=>{if(s===e.a)e.portA=p[i];else e.portB=p[i]})
        }
      }
    }
  }
  clear(x:number,z:number,r:number) {
    let ok=true
    this.proximity.visit(x,z,r+14,p=>{
      const radius=p.link.quad?r+loop-lane:r
      if((p.x-x)**2+(p.z-z)**2<radius*radius+22)ok=false
    })
    return ok
  }
}

