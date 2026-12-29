import { clamp, dist, dist2, mix, smooth, terrain, type Pose, type XZ } from '../core/math.ts'
import type {Link, Network, Station} from '../core/network.ts'
import type {Geography} from './geography.ts'
import {customYard,frontage,quayEnd,streetExtent} from './streetPlan.ts'
import {turns,corner} from './roadTurns.ts'
import {polder} from '../core/crossing.ts'
import atlas from '../data/roads.json' with {type:'json'}

const guides:Record<string,(string|number)[]>=atlas.guides
export type RoadNode=Pose & {d:number,s:number,ground:number,lift:number,wet:boolean,ok:boolean}
export type Flow={start:number,step:number,joinA:boolean,joinB:boolean}
export type RoadRun={nodes:RoadNode[],first:number,last:number,openA:boolean,openB:boolean,flow?:Flow,turnA?:string,turnB?:string,crossAt?:number,sideAt?:number}
type Approach={st:Station,u:number,z:number,at:number,length:number,port:number,point:XZ,target:Pose}
type Plan={side:number,runs:RoadRun[],a?:Approach,b?:Approach,guide:string,other?:Plan}
const plans=new Map<Link,Plan>()
const offset=20.6
// Each gate has a repeatable sequence of four cars. Measure distance in
// intervals with an integer number of complete cycles between station
// origins, so the same vehicle emerges from either end on the same frame.
export const slot=(st:Station)=>st.urban||st.canal?36.7:52.4
function flow(a:Approach|undefined,b:Approach|undefined,x:number,y:number,turnA?:string,turnB?:string):Flow|undefined{
  const gate=(g?:Approach)=>g&&!(g.st.canal&&g.port===1)?g.u/slot(g.st):0
  const left=gate(a),right=gate(b)
  if(!left&&!right&&!turnA&&!turnB)return
  const count=4*Math.ceil((left+right+(y-x)/93)/4)
  const step=(y-x)/(count-left-right)
  return {start:x-left*step,step,joinA:!!left||!!turnA,joinB:!!right||!!turnB}
}
const endpoints=(e:Link,st:Station,d:number)=>e.point(st===e.a?d:e.length-d)
function freeSide(e:Link,st:Station,side:number){
  if(customYard(st))return false
  const score=(l:Link)=>{
    const p=endpoints(l,st,Math.min(l.length*.46,174))
    return st.coords(p.x,p.z).v*side
  }
  const v=score(e)
  // Only the outside branch can meet this street without fouling points.
  return !st.edges.some(l=>l!==e&&l.port(st)===e.port(st)&&(score(l)>v||score(l)===v&&l.id<e.id))
}
function chooseSide(e:Link){
  const score=(side:number)=>{
    let merit=guides[e.code]?.[1]===side?3.6:0
    for(const st of [e.a,e.b]){
      const k=side*(st===e.a?e.portA:-e.portB)
      if(!freeSide(e,st,k))continue
      const p=endpoints(e,st,Math.min(154,e.length*.45))
      const bend=st.coords(p.x,p.z).v*k
      merit+=2+(k>0?.85:0)+clamp(-bend/24,-1,1)
    }
    return merit
  }
  return score(1)>=score(-1)?1:-1
}
function approach(net:Network,geo:Geography,e:Link,side:number,st:Station,inset=0,direct=false):Approach|undefined{
  const port=e.port(st),k=side*(st===e.a?port:-port)
  if(!freeSide(e,st,k)||e.quad&&!direct)return
  const {front,rear,lo,hi}=frontage(st),z=k>0?front:rear
  const back=st.country==='NL'&&k<0&&!st.urban&&!st.canal
  let u=back?99:port>0?hi:-lo
  if(st.canal&&port>0){
    // On the far bank, join the quay at a tee. The narrow arch across
    // the canal is a pedestrian bridge, never the deck of the through road.
    const [a,b]=streetExtent(net,geo,st,-147,quayEnd(st),-106,Math.PI/2,6.935)
    if(z<a+6||z>b-6)return
    u=106
  }else{
    const ends=streetExtent(net,geo,st,back?-99:lo,back?99:hi,z,0,6.935)
    const reach=port*ends[port>0?1:0]
    if(inset){
      // On short city hops both station streets can be longer than the
      // available block. Bring the curve forward on the street itself.
      const minimum=st.urban?74:61
      u=Math.min(reach,Math.max(minimum,Math.min(u-inset,e.length*.5-21-inset*.23)))
      if(u<minimum)return
    }else if(Math.abs(reach-u)>1)return
  }
  if(u>e.length*.5-19)return
  const at=Math.min(e.length*.5,u+(Math.abs(z)>34?108:76))
  const target=e.point(st===e.a?at:e.length-at,side*offset)
  const point=st.local(port*u,z)
  const {u:x,v}=st.coords(target.x,target.z)
  if(!direct&&(x*port<u+14||Math.abs(v-z)>1.08*(x*port-u)+7))return
  const length=dist(point,target)
  if(!direct&&(length>157||Math.abs(terrain(target.x,target.z)-st.ground)>length*.074))return
  return {st,port,u,z,point,target,at,length}
}
function bend(a:Approach,d:number,dir:number):XZ{
  const t=clamp((d-a.u)/(a.at-a.u)),w=1-t,p=a.point,q=a.target
  const lead=a.port*3*w*w*t*a.length*.378,tail=dir*3*w*t*t*a.length*.342
  return {x:mix(p.x,q.x,t*t*(3-2*t))+lead*a.st.axis.x-tail*q.dx,
    z:mix(p.z,q.z,t*t*(3-2*t))+lead*a.st.axis.z-tail*q.dz}
}
function clear(net:Network,e:Link,p:RoadNode,crossing:boolean){
  let safe=true
  net.proximity.visit(p.x,p.z,28,q=>{
    if(!safe)return
    const link=q.link,d=q.s,u=Math.min(d,link.length-d)
    const st=d<link.length*.5?link.a:link.b
    const wide=link.quad?9.09:st.lanes.length===4?9.09*(1-smooth(44,124,u)):0
    if(dist2(p,q)>(11.64+wide)**2+24)return
    if(link!==e){
      if(crossing&&link.code===polder.rail&&Math.abs(d-polder.track)<17)return
      if(p.lift>5&&p.y-link.point(d).y>8.71)return
      if(link.isUnderground(d)&&link.point(d).y<terrain(p.x,p.z)-6.45)return
      if(link.flyovers.some(([lo,hi])=>d>lo+10&&d<hi-10)&&link.point(d).y>terrain(p.x,p.z)+6.66)return
    }
    safe=false
  })
  return safe
}
const apron=(st:Station)=>customYard(st)?st.tunnel?284:186:st.urban||st.canal?182:126
function sampleRoad(e:Link,side:number,a:Approach|undefined,b:Approach|undefined,net:Network,geo:Geography,direct=false){
  const from=a?.u??apron(e.a),end=e.length-(b?.u??apron(e.b))
  if(end-from<27)return []
  const grade=e.code===polder.road&&side===-1
  const count=Math.ceil((end-from)/(direct?3.25:6.13)),nodes:RoadNode[]=[]
  const cuts=grade?Array.from({length:count+1},(_,k)=>mix(from,end,k/count))
    .filter(d=>Math.abs(d-polder.at)>19)
    .concat([-17,-14,-11,-8,-6,0,6,8,11,14,17].map(x=>x+polder.at)).sort((a,b)=>a-b):undefined
  const n=cuts?cuts.length-1:count
  let s=0
  for(let i=0;i<=n;i++){
    const d=cuts?cuts[i]:mix(from,end,i/n),r=e.length-d
    const p=a&&(direct||d<a.at)?bend(a,d,1):b&&r<b.at?bend(b,r,-1):e.point(d,side*offset)
    const ground=terrain(p.x,p.z)
    if(i)s+=dist(nodes[i-1],p)
    nodes.push({x:p.x,z:p.z,y:ground,dx:0,dz:0,grade:0,d,s,ground,lift:0,wet:false,ok:true})
  }
  for(let i=0;i<=n;i++){
    const p=nodes[i],l=nodes[i-1]||p,r=nodes[i+1]||p
    const len=dist(l,r)||1
    p.dx=(r.x-l.x)/len;p.dz=(r.z-l.z)/len
    if(i===0&&a){p.dx=e.portA*a.st.axis.x;p.dz=e.portA*a.st.axis.z}
    if(i===n&&b){p.dx=-e.portB*b.st.axis.x;p.dz=-e.portB*b.st.axis.z}
    const approach=i<n/2?a:b
    for(const z of [0,-4.33*side,6.03*side]){
      const x=p.x-z*p.dz,y=p.z+z*p.dx
      if(!geo.dry(x,y))p.wet=true
      p.y=Math.max(p.y,terrain(x,y)-.043)
    }
    if(approach)p.y=mix(approach.st.ground,p.y,smooth(0,28,i<n/2?p.s:nodes[n].s-p.s))
    const fly=e.flyovers.find(([l,r])=>p.d>l-76&&p.d<r+76)
    if(fly){
      // Where a lower railway crosses the corridor, carry the service
      // road on its own span alongside the existing flying junction.
      const rail=e.point(p.d)
      const ease=1-smooth(0,76,Math.max(fly[0]-p.d,p.d-fly[1]))
      p.lift=Math.max(0,rail.y-terrain(rail.x,rail.z)-1.06)*1.297*ease*smooth(0,98,Math.min(p.s,nodes[n].s-p.s))
      p.y+=p.lift
    }
    const crossing=grade&&Math.abs(p.d-polder.at)<18
    if(crossing)p.y=mix(.884,p.y,smooth(6,17,Math.abs(p.d-polder.at)))
    p.ok=clear(net,e,p,crossing)&&(!i||p.s-l.s>1.3)
    // Exclude radii too tight for the outside bicycle lane on switchbacks.
    if(i&&p.dx*l.dx+p.dz*l.dz<.815)p.ok=false
    if(direct&&i&&Math.hypot(p.dx-l.dx,p.dz-l.dz)>(p.s-l.s)/9.71)p.ok=false
    if(i&&Math.abs(p.y-l.y)>.205*(p.s-l.s)+.04)p.ok=false
  }
  return nodes
}
// Sample both road shoulders against the water mask. Rail and road abutments
// need not be on the same chainage, especially on an oblique river crossing.
function waterSpans(e:Link,nodes:RoadNode[]){
  const n=nodes.length
  for(let i=0;i<n;i++){
    if(!nodes[i].wet)continue
    const a=i
    let b=i
    while(i+1<n&&i-b<5){i++;if(nodes[i].wet)b=i}
    const left=nodes[a].s-5,right=nodes[b].s+5
    const width=right-left,reach=Math.min(93,left-8,nodes[n-1].s-right-8)
    const bridge=e.bridges.find(([u,v])=>nodes[a].d<v+60&&nodes[b].d>u-60)
    const level=width<23?1.28:width<41?2.83:5.54
    // A mast must be able to sail through an open lift bridge. Do not
    // silently add a fixed roadway across the adjacent navigable channel.
    if(reach<level*9.5||width>Math.max(218,e.length*.43)||(bridge&&bridge===e.liftSpan)||
      nodes.slice(Math.max(a-4,0),b+5).some(p=>!p.ok)){
      for(let j=a;j<=b;j++)nodes[j].ok=false
      continue
    }
    for(let j=Math.max(0,a-32);j<Math.min(n,b+33);j++){
      const p=nodes[j],dz=Math.max(left-p.s,p.s-right)
      const h=level*(1-smooth(0,reach,dz))
      if(h>p.lift){p.y+=h-p.lift;p.lift=h}
    }
  }
}
function candidate(net:Network,geo:Geography,e:Link,side:number,inset=0,direct=false):Plan{
  const a=approach(net,geo,e,side,e.a,inset,direct),b=approach(net,geo,e,side,e.b,inset,direct)
  const plan:Plan={side,runs:[],guide:String(guides[e.code]?.[0]||'')}
  if(inset&&(!a||!b))return plan
  if(direct&&a&&b){
    // When the stations share a block, a single curve between the two
    // end tangents avoids a kink caused by returning to the railway axis.
    a.length=dist(a.point,b.point)
    if(a.length<31||a.length>201)return plan
    a.at=e.length-b.u
    a.target={...a.target,...b.point,dx:-b.st.axis.x*b.port,dz:-b.st.axis.z*b.port}
  }
  const nodes=sampleRoad(e,side,a,b,net,geo,direct)
  waterSpans(e,nodes)
  // Keep an elevated section only if there is room to land at both ends.
  // Otherwise the turning head itself would be hanging in mid-air.
  for(let i=0;i<nodes.length;i++){
    if(!nodes[i].ok)continue
    const lo=i
    while(i+1<nodes.length&&nodes[i+1].ok)i++
    for(let j=lo;j<=i&&nodes[j].lift>.02;j++)nodes[j].ok=false
    for(let j=i;j>=lo&&nodes[j].lift>.02;j--)nodes[j].ok=false
  }
  for(let i=0;i<nodes.length;i++){
    if(!nodes[i].ok)continue
    const first=i
    while(i+1<nodes.length&&nodes[i+1].ok)i++
    const last=i,openA=first===0&&!!a,openB=last===nodes.length-1&&!!b
    if(nodes[last].s-nodes[first].s<(openA&&openB?24:openA||openB?41:71))continue
    if(openA)plan.a=a
    if(openB)plan.b=b
    plan.runs.push({nodes,first,last,openA,openB})
  }
  return plan
}
function shortStreet(net:Network,geo:Geography,e:Link,side:number){
  if([e.a,e.b].some(s=>s.canal&&e.port(s)===1))return
  for(const direct of [true,false]){
    if(!direct&&(e.quad||e.a.canal||e.b.canal||e.a.tunnel||e.b.tunnel))break
    for(const gap of [9,36,76,108]){
      const close=candidate(net,geo,e,side,gap,direct)
      if(!close.a||!close.b||close.runs.length!==1)continue
      const r=close.runs[0]
      r.flow=flow(close.a,close.b,r.nodes[r.first].s,r.nodes[r.last].s)
      if(r.flow&&r.flow.step>=16)return close
    }
  }
}
const raw=new WeakMap<Link,Plan>()
function select(net:Network,geo:Geography,e:Link){
  const prior=raw.get(e)
  if(prior)return prior
  const side=chooseSide(e)
  let plan=candidate(net,geo,e,side)
  // If a canal or a spur cuts the preferred route, compare the opposite
  // bank. Reward usable station gates and penalise extra disconnected ends.
  if(!e.quad&&e.length>237&&(!plan.a||!plan.b||plan.runs.length>1)){
    const score=(p:Plan)=>p.runs.reduce((sum,r)=>sum+r.nodes[r.last].d-r.nodes[r.first].d-53,0)
      +83*(Number(!!p.a)+Number(!!p.b))+(guides[e.code]?.[1]===p.side?91:0)
    const other=candidate(net,geo,e,-side)
    if(score(other)>score(plan))plan=other
  }
  if(e.length<470&&!turns.has(e.code)&&!customYard(e.a)&&!customYard(e.b)){
    if(!plan.a||!plan.b)plan=shortStreet(net,geo,e,side)||shortStreet(net,geo,e,-side)||plan
    if(e.length<327&&plan.a&&plan.b)plan.other=shortStreet(net,geo,e,-plan.side)
  }
  if(turns.has(e.code))raw.set(e,plan)
  return plan
}
export function planRoad(net:Network,geo:Geography,e:Link):Plan{
  const prior=plans.get(e)
  if(prior)return prior
  const base=select(net,geo,e)
  const plan={...base,runs:base.runs.map(r=>({...r}))}
  for(const site of turns.get(e.code)||[]){
    const left=e.code===site[0]
    const name=site[left?2:0]
    const adjacent=net.byCode[name.split('–')[0]]?.edges.find(l=>l.code===name)
    if(!adjacent)continue
    const far=select(net,geo,adjacent).runs
    const joined=corner(net,geo,site,left?plan.runs:far,left?far:plan.runs,left)
    if(joined)plan.runs[plan.runs.indexOf(joined.run)]=joined.bent
  }
  // A service road with nowhere to go must turn back before the next
  // forecourt. This includes small stations on an adjacent railway.
  const occupied=(p:RoadNode)=>{
    if(p.lift>.02)return true
    let busy=false
    net.stationGrid.visit(p.x,p.z,216,st=>{
      if(busy||dist2(st,p)>216**2)return
      const {u,v}=st.coords(p.x,p.z)
      if(Math.abs(v)<83&&Math.abs(u)<(st.urban||st.canal?177:113))busy=true
    })
    return busy
  }
  plan.runs=plan.runs.filter(r=>{
    const {nodes}=r
    if(r.openA&&r.openB||r.turnA||r.turnB)return true
    if(!r.openA)while(r.first<r.last&&occupied(nodes[r.first]))r.first++
    if(!r.openB)while(r.last>r.first&&occupied(nodes[r.last]))r.last--
    const keep=nodes[r.last].s-nodes[r.first].s>(r.openA||r.openB?38:68)
    if(!keep){
      if(r.openA)plan.a=undefined
      if(r.openB)plan.b=undefined
    }
    return keep
  })
  for(const r of plan.runs){
    if(e.code===polder.road&&plan.side===-1&&r.nodes[r.first].d<polder.at&&r.nodes[r.last].d>polder.at)
      r.crossAt=r.nodes.find(p=>p.d===polder.at)?.s
    if(e.code===polder.rail&&plan.side===-1){
      const p=r.nodes.find(p=>p.d>=polder.track)
      if(p)r.sideAt=p.s+polder.track+.22-p.d
    }
    r.flow=flow(r.openA?plan.a:undefined,r.openB?plan.b:undefined,r.nodes[r.first].s,r.nodes[r.last].s,r.turnA,r.turnB)
  }
  plans.set(e,plan)
  if(plans.size>67)plans.delete(plans.keys().next().value!)
  return plan
}
export function streetsAt(net:Network,geo:Geography,e:Link){
  const main=planRoad(net,geo,e)
  return main.other?[main,main.other]:[main]
}
export function roadAt(run:RoadRun,s:number,offset=0):Pose{
  const {nodes,first,last}=run
  let lo=first,hi=last
  while(lo+1<hi){
    const m=(lo+hi)>>1
    if(nodes[m].s>s)hi=m
    else lo=m
  }
  const a=nodes[lo],b=nodes[lo+1],len=b.s-a.s,u=clamp((s-a.s)/len)
  const dx=mix(a.dx,b.dx,u),dz=mix(a.dz,b.dz,u)
  return {x:mix(a.x,b.x,u)-dz*offset,z:mix(a.z,b.z,u)+dx*offset,
    y:mix(a.y,b.y,u),dx,dz,grade:(b.y-a.y)/len}
}
