import { clamp, dist, dist2, mix, smooth, terrain, type Pose, type XZ } from '../core/math.ts'
import type {Link, Network, Station} from '../core/network.ts'
import type {Geography} from './geography.ts'
import {customYard,frontage,plaza,quayEnd,streetExtent,streetProfile} from './streetPlan.ts'
import {turns,corner,fixedTurns} from './roadTurns.ts'
import {polder} from '../core/crossing.ts'
import {profile,crossings,viaducts,roadClear as clear,type CivilWork} from './roadProfile.ts'
import atlas from '../data/roads.json' with {type:'json'}

const guides:Record<string,(string|number)[]>=atlas.guides
export type RoadNode=Pose & {d:number,s:number,ground:number,lift:number,wet:boolean,ok:boolean}
export type Flow={start:number,step:number,joinA:boolean,joinB:boolean}
export type RoadRun={nodes:RoadNode[],first:number,last:number,openA:boolean,openB:boolean,flow?:Flow,turnA?:string,turnB?:string,crossAt?:number,sideAt?:number,work?:CivilWork}
type Approach={st:Station,u:number,z:number,at:number,length:number,port:number,point:XZ,target:Pose,profile:ReturnType<typeof streetProfile>}
type Plan={side:number,verge?:number,runs:RoadRun[],a?:Approach,b?:Approach,guide:string,other?:Plan}
const plans=new Map<Link,Plan>()
// Leave room for the outer rail pair on four-track approaches into
// Schiphol, Rotterdam and Brussels as well as on the German main lines.
const wideApproaches=new Set([
  'SHL–ASDZ','SHL–HFD','HFD–NVP','LLZM–GD','GD–NWK','SDM–RTD','RTN–RTD',
  'BFWE–BFM','BFSR–BBUDA','BGHZ–BFSR','BFZA–BFDG','BFGSP–BFBMZ','BFO–BFBMZ','BANDL–BFBMZ'
])
const wide=(e:Link)=>e.quad&&(e.a.country==='DE'||e.b.country==='DE'||wideApproaches.has(e.code))
const distanceFromLine=(e:Link)=>wide(e)?25.74:20.6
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
  if(st.junction)return false
  if(customYard(st)&&(side<0||!plaza(st)))return false
  // At the western throat of Rotterdam the two lines exchange sides
  // in the bend. Compare them on the far bank of the dock.
  const reach=st.code==='RTD'&&e.port(st)<0?356:174
  const score=(l:Link)=>{
    const p=endpoints(l,st,Math.min(l.length*.46,reach))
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
const tightInset=124
function approach(net:Network,geo:Geography,e:Link,side:number,st:Station,inset=0,direct=false):Approach|undefined{
  const port=e.port(st),k=side*(st===e.a?port:-port)
  if(!freeSide(e,st,k)||e.quad&&!wide(e)&&!direct)return
  const spec=plaza(st),{front,rear,lo,hi}=frontage(st),z=spec?spec[2]:k>0?front:rear
  const back=st.country==='NL'&&k<0&&!st.urban&&!st.canal
  let u=back?99:port>0?hi:-lo
  // Start the ramp at the inner junction to gain enough distance for
  // the two rail crossings at Hasselt and the Meuse approach at Namur.
  const midi=st.code==='BFBMZ'&&e.code==='BFGSP–BFBMZ'&&side===-1&&e.quad
  const shortRamp=midi||st===e.a&&side===1&&(e.code==='BFHS–BGSU'||e.code==='BFNR–BNJE'||e.code==='BFTY–BGFY')
  if(shortRamp)u=87
  const alkmaar=st===e.a&&side===-1&&e.code==='AMRN–AMR'
  if(alkmaar)u=75
  if(spec)u=port>0?spec[1]:-spec[0]
  else if(st.canal&&port>0){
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
      const minimum=inset===tightInset?(st.lanes.length===4?50:47):(st.urban?74:61)
      u=Math.min(reach,Math.max(minimum,Math.min(u-inset,e.length*.5-21-inset*.23)))
      if(u<minimum)return
    }else if(shortRamp||alkmaar?reach<u-1:Math.abs(reach-u)>1)return
    // An empty extent is represented by [start,start]. It has a plausible
    // left coordinate but no pavement. Also reject a tightly inset gate
    // whose remaining street is shorter than the renderer's turning head.
    if(st.country==='DE'&&u-port*ends[port>0?0:1]<18)return
  }
  if(!direct&&u>e.length*.5-19)return
  // Start the two bends into Rotterdam before the railway turns away.
  // This leaves a landing on the dock road and keeps the cycle lane
  // on the inside of the eastern bend from doubling back.
  const quay=st.code==='RTD'?(e.code==='HFD–RTD'?378:e.code==='RTN–RTD'?258:0):0
  // Swing around the entire station throat at Midi. At Zaventem the
  // road needs to turn before the open cut of the Nossegem branch.
  const airport=st.code==='BFBNL'&&e.code==='BFBNL–BLEM'
  const at=Math.min(e.length*.5,midi?286:quay||u+(airport?63:Math.abs(z)>34?108:76))
  const target=e.point(st===e.a?at:e.length-at,side*distanceFromLine(e))
  const point=st.local(port*u,z)
  const {u:x,v}=st.coords(target.x,target.z)
  if(!direct&&inset!==tightInset&&(x*port<u+14||Math.abs(v-z)>1.08*(x*port-u)+7))return
  const length=dist(point,target)
  if(!direct&&inset!==tightInset&&(length>157||Math.abs(terrain(target.x,target.z)-st.ground)>length*.074))return
  return {st,port,u,z,point,target,at,length,profile:streetProfile(st,z)}
}
function bend(a:Approach,d:number,dir:number):XZ{
  const t=clamp((d-a.u)/(a.at-a.u)),w=1-t,p=a.point,q=a.target
  const lead=a.port*3*w*w*t*a.length*.378,tail=dir*3*w*t*t*a.length*.342
  return {x:mix(p.x,q.x,t*t*(3-2*t))+lead*a.st.axis.x-tail*q.dx,
    z:mix(p.z,q.z,t*t*(3-2*t))+lead*a.st.axis.z-tail*q.dz}
}
// At tight stacked forks the ramps need different curves from the
// railway. Each row describes chainage, lateral offset and easing
// lengths on each side. The original station tangents stay fixed.
const shifts:Record<string,[number,number,number,number]>={
  'DHEBG–DUAR':[212,52,119,512],'DMUGR–DZ40LX':[492,27,165,65],'DWK–DWMOI':[316,-52,512,512],
  'DHHAE–DHLER':[1684,-19,512,512],'DMFHB–DMHMO':[164,-13,71,295],'DFALZ–DFAZS':[150,-19,165,165],
  'DMDT–DMWNS':[256,13,163,165],'DREF–DREI':[547,-19,165,94],'DTF–DTLOE':[199,-13,83,83],
  'DHLEE–DHPAP':[1542,-13,165,165],'DNGM–DNKGM':[199,-27,106,165],'DRHK–QJ164':[446,27,295,295],
  'DEBWE–DEIAV':[164,-19,71,83],'DHWBD–QJ105':[2823,13,165,165],'DRWI–QJ168':[146,-13,53,83],
  'DFAS–DFFG':[781,13,165,58],'DHSB–DHST':[2527,-27,83,83],'DHB–DHBON':[213,-13,83,83],
  'DLGOH–QJ170':[287,52,194,295],'DNOBS–QJ064':[6356,52,165,165],'DZ1EDU–DZD8YT':[137,13,44,44],
  'DFBGN–QJ067':[1024,-13,165,165],'DHMSU–DHR':[1087,-13,83,83],'QJ023–QJ029':[117,13,83,83],
  'DLMGI–DLRW':[879,-13,295,101],'DRMU–DRRA':[704,-19,83,83],'DDKT–DDLAB':[126,13,295,295],
  'DDC–DZDKCL':[182,8,63,63],
  // Ease the cycle verge past the switch fans without moving either gate.
  'DBFIN–QJ023':[302,-.86,37,39],'DFFG–DFGS':[167,.62,33,35],
  // Meet Bietigheim's service road on the level part of the common
  // Rastatt flyover, before the two descending ramps diverge.
  'DROH–DRRA':[349,-7,55,77]
}
const apron=(st:Station)=>st.junction?13:customYard(st)?st.tunnel?284:186:st.urban||st.canal?182:126
// An inside offset can fold over itself on a tight railway bend. Round
// that short pinch between two sound tangents before checking the actual
// shoulders, grades, rail clearances and water crossings.
function roundPinches(nodes:RoadNode[]){
  let changed=false
  for(let i=8;i<nodes.length-8;i++){
    const prev=nodes[i-1],mid=nodes[i],next=nodes[i+1]
    const back=(mid.x-prev.x)*(next.x-mid.x)+(mid.z-prev.z)*(next.z-mid.z)<0
    if(mid.s-prev.s>=1.36&&!back)continue
    const span=Math.min(11,i-1,nodes.length-i-2)
    const lo=i-span,hi=i+span,a=nodes[lo],b=nodes[hi],l=nodes[lo-1],r=nodes[hi+1]
    const chord=dist(a,b),before=dist(a,l),after=dist(b,r)
    if(chord<22||before<1.7||after<1.7)continue
    const reach=chord*.97
    for(let j=lo+1;j<hi;j++){
      const t=(j-lo)/(hi-lo),u=1-t,h=t*t*(3-2*t),p=nodes[j]
      const m=reach*t*u*u/before,n=reach*u*t*t/after
      p.x=mix(a.x,b.x,h)+(a.x-l.x)*m-(r.x-b.x)*n
      p.z=mix(a.z,b.z,h)+(a.z-l.z)*m-(r.z-b.z)*n
      p.ground=p.y=terrain(p.x,p.z)
    }
    changed=true;i=hi
  }
  if(changed)for(let i=1;i<nodes.length;i++)nodes[i].s=nodes[i-1].s+dist(nodes[i-1],nodes[i])
}
function sampleRoad(e:Link,side:number,a:Approach|undefined,b:Approach|undefined,net:Network,geo:Geography,direct=false,bow=0){
  const from=a?.u??apron(e.a),end=e.length-(b?.u??apron(e.b))
  if(end-from<27)return []
  const shift=shifts[e.code]
  const grade=e.code===polder.road&&side===-1
  const port=e.code==='HFD–RTD'&&side===-1
  const count=Math.ceil((end-from)/(direct?3.25:6.13)),nodes:RoadNode[]=[]
  const cuts=grade?Array.from({length:count+1},(_,k)=>mix(from,end,k/count))
    .filter(d=>Math.abs(d-polder.at)>19)
    .concat([-17,-14,-11,-8,-6,0,6,8,11,14,17].map(x=>x+polder.at)).sort((a,b)=>a-b):undefined
  const n=cuts?cuts.length-1:count
  const country=e.a.country==='DE'&&e.b.country==='DE'&&!direct&&!shift&&!crossings[e.code]
  const field=country&&e.length>1080&&!turns.has(e.code)&&!e.bridges.length&&!e.flyovers.length&&
    !e.a.urban&&!e.b.urban&&!e.a.junction&&!e.b.junction
  const lead=Math.max(e.a.edges.length>2?660:242,a?.at||0)
  const tail=Math.max(e.b.edges.length>2?660:242,b?.at||0)
  let s=0
  for(let i=0;i<=n;i++){
    const d=cuts?cuts[i]:mix(from,end,i/n),r=e.length-d
    // Ease the centreline in towards the track at Spa. A constant
    // lateral offset folds back on itself at the tightest bend.
    // At Mannheim leave a strip between the road underpass and the
    // lower railway bore directly below the flying junction.
    const arm=e.code==='BFSS–BFRO'&&side===1?13.64+6.96*smooth(22,61,Math.abs(d-225)):
      e.code==='DRM–QJ164'&&side===-1?31.32-5.58*smooth(13,46,Math.abs(d-229)):distanceFromLine(e)
    // On open land let the verge follow field margins in broad sweeps.
    // Fade to the original alignment before either station throat.
    const drift=field&&d>lead&&r>tail?smooth(0,112,Math.min(d-lead,r-tail))*
      (3.4+2.62*Math.sin(d*.0141+e.id)+.74*Math.sin(d*.0227)):0
    const p=a&&(direct||d<a.at)?bend(a,d,1):b&&r<b.at?bend(b,r,-1):e.point(d,side*(arm+drift))
    if(shift){
      const [peak,offset,l,r]=shift
      // A short approach can start inside a mapped bend (Alzey). Limit
      // the easing to the distance available from each actual gate so
      // neither endpoint nor its station tangent is pushed off the kerb.
      const left=a?Math.min(l,peak-from):l,right=b?Math.min(r,end-peak):r
      const m=left<=0||right<=0?0:offset*(1-smooth(0,d<peak?left:right,Math.abs(d-peak)))
      if(m){
        const u=e.point(d)
        p.x-=m*u.dz
        p.z+=m*u.dx
      }
    }
    if(bow&&a&&b){
      // Ease the centre around a convex railway curve. Both end
      // positions and tangents remain exactly on the station streets.
      const t=i/n,m=side*bow*16*t*t*(1-t)*(1-t)/a.length
      p.x-=m*(b.point.z-a.point.z)
      p.z+=m*(b.point.x-a.point.x)
    }
    const ground=terrain(p.x,p.z)
    if(i)s+=dist(nodes[i-1],p)
    nodes.push({x:p.x,z:p.z,y:ground,dx:0,dz:0,grade:0,d,s,ground,lift:0,wet:false,ok:true})
  }
  if(country)roundPinches(nodes)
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
      if(port&&e.length-p.d<540){
        // The harbour in district.ts is a local water plane; the national
        // coastline alone would run the street across it at ground level.
        const {u,v}=e.b.coords(x,y)
        if(u>=-248&&u<=102&&Math.abs(v+117)<34)p.wet=true
      }
      p.y=Math.max(p.y,terrain(x,y)-.043)
    }
    // Catch a narrow creek between nodes where it clips the outside
    // of a long curve. Test the paved shoulders as actually rendered.
    if(i&&!p.wet&&!l.wet&&e.a.country==='DE'){
      for(const z of [-3.45*side,5.8*side])if(!geo.dry((p.x+l.x-z*(p.dz+l.dz))*.5,(p.z+l.z+z*(p.dx+l.dx))*.5))p.wet=true
    }
    if(approach){
      const d=i<n/2?p.s:nodes[n].s-p.s
      if(approach.profile){
        if(d<3)p.y=approach.profile(approach.port*approach.u)
      }else p.y=mix(approach.st.ground,p.y,smooth(0,28,d))
    }
    const fly=e.flyovers.find(([l,r])=>p.d>l-76&&p.d<r+76)
    if(fly){
      // Where a lower railway crosses the corridor, carry the service
      // road on its own span alongside the existing flying junction.
      const rail=e.point(p.d)
      const ease=1-smooth(0,76,Math.max(fly[0]-p.d,p.d-fly[1]))
      p.lift=Math.max(0,rail.y-terrain(rail.x,rail.z)-1.06)*1.297*ease*smooth(0,98,Math.min(p.s,nodes[n].s-p.s))
      // The E40 crosses the lower line at a shallower angle than the
      // high railway. Carry its deck a little higher on the east ramp.
      if(e.code==='BFGSP–BFBMZ'&&e.quad)p.lift+=1.93*(1-smooth(14,102,Math.abs(p.d-6651)))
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
    const dock=e.code==='HFD–RTD'&&e.length-nodes[a].d<540
    const level=dock?7.91:width<23?1.28:width<41?2.83:5.54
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
function candidate(net:Network,geo:Geography,e:Link,side:number,inset=0,direct=false,insetB=inset,bow=0):Plan{
  const a=approach(net,geo,e,side,e.a,inset,direct),b=approach(net,geo,e,side,e.b,insetB,direct)
  const plan:Plan={side,runs:[],guide:String(guides[e.code]?.[0]||'')}
  if(inset&&!a||insetB&&!b)return plan
  if(direct&&a&&b){
    // When the stations share a block, a single curve between the two
    // end tangents avoids a kink caused by returning to the railway axis.
    a.length=dist(a.point,b.point)
    if(a.length<31||a.length>363||e.length-b.u-a.u<27)return plan
    a.at=e.length-b.u
    a.target={...a.target,...b.point,dx:-b.st.axis.x*b.port,dz:-b.st.axis.z*b.port}
  }
  const nodes=sampleRoad(e,side,a,b,net,geo,direct,bow)
  const work=profile(e,side,nodes,p=>clear(net,e,p,false))
  if(!work)waterSpans(e,nodes)
  else if((work.kind==='aqueduct'||work.kind==='subway')&&crossings[e.code][3]!==undefined){
    // A fixed canal crossing can share a road with a separate lake
    // bridge. Keep its two ramps out of the automatic bridge profile.
    waterSpans(e,nodes.slice(0,work.left+1))
    waterSpans(e,nodes.slice(work.right))
  }
  if(!work&&!direct&&(e.a.country==='DE'&&e.b.country==='DE'||e.code==='BFBNL–BLEM'))viaducts(net,e,nodes)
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
    plan.runs.push({nodes,first,last,openA,openB,work:work&&first<=work.lo&&last>=work.hi?work:undefined})
  }
  return plan
}
function shortStreet(net:Network,geo:Geography,e:Link,side:number,bow=0,tight=false){
  if(!freeSide(e,e.a,side*e.portA)||!freeSide(e,e.b,-side*e.portB))return
  for(const direct of bow||tight?[true]:[true,false]){
    if(!direct&&(e.quad&&!wide(e)||e.a.canal||e.b.canal||e.a.tunnel||e.b.tunnel))break
    const gaps=tight?[[tightInset,9],[9,tightInset],[46,tightInset],[tightInset,46]]:[[9,9],[36,36],[76,76],[108,108]]
    for(const [left,right] of gaps){
      const close=candidate(net,geo,e,side,left,direct,right,bow)
      if(!close.a||!close.b||close.runs.length!==1)continue
      const r=close.runs[0]
      r.flow=flow(close.a,close.b,r.nodes[r.first].s,r.nodes[r.last].s)
      if(r.flow&&r.flow.step>=16)return close
    }
  }
}
// Where the two pavement envelopes would overlap for a full block,
// choose the free bank and move the bend along the station frontage.
const reroute:Record<string,[number,number,number]>={
  'DFFLF–QJ063':[-1,124,0],'DAE–DAEGS':[1,0,44],'DKEU–DKGBU':[-1,0,44],
  'DFFGG–DFSP':[1,10,0],'DEMST–DEWBV':[1,0,44],'DEHGV–DEHOG':[1,0,44],
  'DLPE–QJ126':[1,44,0],'DZA3YW–DZMLR':[1,124,124]
}
const raw=new WeakMap<Link,Plan>()
export function select(net:Network,geo:Geography,e:Link){
  const prior=raw.get(e)
  if(prior)return prior
  const rerouting=reroute[e.code]
  if(rerouting){
    const [bank,a,b]=rerouting
    const change=candidate(net,geo,e,bank,a,false,b)
    if(change.runs.length){
      raw.set(e,change)
      return change
    }
  }
  const side=crossings[e.code]?.[0]??chooseSide(e)
  let plan=candidate(net,geo,e,side)
  // If a canal or a spur cuts the preferred route, compare the opposite
  // bank. Reward usable station gates and penalise extra disconnected ends.
  if((!e.quad||wide(e))&&e.length>237&&(!plan.a||!plan.b||plan.runs.length>1)){
    const score=(p:Plan)=>p.runs.reduce((sum,r)=>sum+r.nodes[r.last].d-r.nodes[r.first].d-53,0)
      +83*(Number(!!p.a)+Number(!!p.b))+(guides[e.code]?.[1]===p.side?91:0)
    const other=candidate(net,geo,e,-side)
    if(score(other)>score(plan))plan=other
  }
  if(e.length<470&&!fixedTurns.has(e.code)&&!crossings[e.code]){
    if(!plan.a||!plan.b){
      for(const bow of [0,6,12,25,46,58]){
        const best=shortStreet(net,geo,e,side,bow)||shortStreet(net,geo,e,-side,bow)
        if(best){plan=best;break}
      }
      // In an S curve only one forecourt needs to end at the platform
      // throat (Muiderpoort, Ede, Ukkel). Test the two ends independently.
      if(!plan.runs.length)plan=shortStreet(net,geo,e,side,0,true)||shortStreet(net,geo,e,-side,0,true)||plan
    }
  }
  if(!fixedTurns.has(e.code)&&!crossings[e.code]&&(!e.quad||wide(e))&&e.length>=238&&e.code!==polder.road&&e.code!==polder.rail){
    // Prefer streets that meet both stations. For a branch on the
    // inside of a fork, one end can still join a station street.
    if(!plan.a||!plan.b){
      let score=Number(!!plan.a)+Number(!!plan.b)
      const length=(p:Plan)=>p.runs.reduce((v,r)=>v+r.nodes[r.last].s-r.nodes[r.first].s,0)
      for(const flank of [plan.side,-plan.side]){
        const a=freeSide(e,e.a,flank*e.portA),b=freeSide(e,e.b,-flank*e.portB)
        if(Number(a)+Number(b)<=score)continue
        const first=flank===plan.side?plan:candidate(net,geo,e,flank)
        for(const inset of [10,28,49,78,tightInset]){
          const alt=candidate(net,geo,e,flank,a&&!first.a?inset:0,false,b&&!first.b?inset:0)
          if(alt.runs.length!==1)continue
          const merit=Number(!!alt.a)+Number(!!alt.b)
          if(merit<=score||merit===1&&length(alt)<length(plan)-12)continue
          plan=alt;score=merit
          if(score===2)break
        }
      }
    }
    if(e.length<498&&plan.a&&plan.b&&!e.a.canal&&!e.b.canal)plan.other=shortStreet(net,geo,e,-plan.side)
  }else if(e.length<327&&plan.a&&plan.b&&!fixedTurns.has(e.code))plan.other=shortStreet(net,geo,e,-plan.side)
  if(turns.has(e.code)||e.length<498)raw.set(e,plan)
  return plan
}
// The road along the Heimeranplatz branch reaches Hirschgarten's southern
// avenue before the railway curves east to Donnersbergerbrücke. Keep its
// actual street exit so that the same cars follow the bend into town.
function hirschgartenGate(net:Network,geo:Geography,e:Link,plan:Plan){
  const st=net.byCode.DMMHG,run=plan.runs[0]
  if(!st||st.rearAnnex>=0||!run?.openA||run.openB||plan.runs.length!==1||run.last-run.first<12)return
  const z=frontage(st).front,u=40.62,point=st.local(u,z)
  const index=run.last-5,target=run.nodes[index],length=dist(point,target)
  if(length<17||length>43||Math.abs(target.y-st.ground)>.2)return
  const gate={st,port:1,u,z,point,target,at:u+length,length,profile:streetProfile(st,z)}
  const nodes=run.nodes.slice(0,index+1),end=run.nodes[run.last].d
  for(let i=1;i<=9;i++){
    const h=gate.at-i*length/9,p=i===9?point:bend(gate,h,-1)
    const next=bend(gate,h-.03,-1),prev=bend(gate,h+.03,-1)
    const len=dist(next,prev),last=nodes[nodes.length-1]
    const dx=(next.x-prev.x)/len,dz=(next.z-prev.z)/len
    const ground=terrain(p.x,p.z),y=Math.max(ground,st.ground)
    const q={...p,y,dx,dz,ground,s:last.s+dist(p,last),d:mix(target.d,end,i/9),grade:0,lift:0,ok:true,wet:false}
    if(!clear(net,e,q,false)||dx*last.dx+dz*last.dz<.95)return
    for(const w of [-6,0,6])if(!geo.dry(p.x-w*dz,p.z+w*dx))return
    nodes.push(q)
  }
  run.nodes=nodes;run.last=nodes.length-1;run.openB=true
  plan.b=gate
}
export function planRoad(net:Network,geo:Geography,e:Link):Plan{
  if(e.rack&&e.a.code!=='DZ6FXQ'||e.causeway||e.hohenzollern||e.main!==e||e.floorA.tunnel&&e.floorB.tunnel&&e.a.country==='DE')return {side:1,runs:[],guide:''}
  const prior=plans.get(e)
  if(prior)return prior
  const base=select(net,geo,e)
  const plan={...base,runs:base.runs.map(r=>({...r}))}
  for(const site of turns.get(e.code)||[]){
    const left=e.code===site[0]
    const name=site[left?2:0]
    const adjacent=net.byCode[name.split('–')[0]]?.edges.find(l=>l.code===name)
    if(!adjacent)continue
    const next=select(net,geo,adjacent),far=next.runs
    // The widened Gouda approaches shift both ends of the E30/E25
    // connection outwards. Keep the original anchors for two tracks.
    const turn=site[0]==='GD–NWK'&&site[2]==='LLZM–GD'&&e.quad&&adjacent.quad
      ?[site[0],231,site[2],2296] as typeof site:site
    const joined=corner(net,geo,turn,left?plan.runs:far,left?far:plan.runs,left)
    if(joined){
      plan.runs[plan.runs.indexOf(joined.run)]=joined.bent
      // The station has cycle lanes on both sides. Carry the outside
      // lane round the bend where our street changes railway alignment.
      if(!left&&(site[4]==='ramp'||e.a.country==='DE'&&plan.side!==joined.match*next.side)){
        if(e.a.country==='DE')plan.verge=plan.side
        plan.side*=-1
      }
    }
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
    // The isolated return spur alongside the flyover would overlay
    // the same through street twice.
    if(e.code==='QJ068–DFGL'&&!r.openA&&!r.openB&&!r.turnA&&!r.turnB)return false
    // Keep both halves of an accepted connection, including its ramps.
    if(r.openA&&r.openB||r.turnA||r.turnB)return true
    if(!r.openA&&!r.turnA)while(r.first<r.last&&occupied(nodes[r.first]))r.first++
    if(!r.openB&&!r.turnB)while(r.last>r.first&&occupied(nodes[r.last]))r.last--
    const keep=nodes[r.last].s-nodes[r.first].s>(r.openA||r.openB?38:68)
    if(!keep){
      if(r.openA)plan.a=undefined
      if(r.openB)plan.b=undefined
    }
    return keep
  })
  if(e.code==='DMHP–DMMDN')hirschgartenGate(net,geo,e,plan)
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
