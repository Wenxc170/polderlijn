import * as T from 'three'
import { Rng, terrain, clamp, mod, smooth, mix, TAU, type Pose } from '../core/math.ts'
import type { Link, Network, Station } from '../core/network.ts'
import {frontage,gardenWalk,streetExtent,gradedStreet,streetLevel} from './streetPlan.ts'
import {fouls} from '../core/gauge.ts'
import {ordinaryStation} from '../core/stationDesign.ts'
import { Batch, Instances, modelMat, type Pt } from './kit.ts'
import { car,bicycle,prefab } from './props.ts'
import { landings, regionAt, type Geography } from './geography.ts'
import { foliage } from './hamlets.ts'
import type { CameraRig } from '../view/camera.ts'
import {TrackGarden,rustle} from './margins.ts'
import {planRoad,roadAt,slot,type RoadNode,type RoadRun} from './roadPlan.ts'
import {nearHighways,underRoad,type Viaduct} from './highways.ts'
import {roadLandmarks} from './roadBridges.ts'
import {headway,polder,sideStreet,type Crossing} from '../core/crossing.ts'
import type {StationDistricts} from './district.ts'
import type {Simulation} from '../core/sim.ts'
import type {BridgeGate} from '../core/drawbridge.ts'
import {lowered} from './roadProfile.ts'
import {cutWalls,leaves,rampShoulder} from './roadStructures.ts'
import {RoadSpace,type LocalRoad} from './roadSpace.ts'

import {locality,reflector} from './germanRoads.ts'
const lanePaint=0xfffae3
const convoy=[5,0,2,1]
type Lane={a:number,b:number,side:number,openA:boolean,openB:boolean,run:RoadRun,gate?:BridgeGate,animate?:(time:number)=>void}
export type Verge={paths:Lane[],link:Link,garden:T.Group}
const hedge=prefab('shrub-row',()=>{
  const b=new Batch()
  b.orb(0,.663,0,1.287,.841,1.152,0xe2edc3,6,4)
  b.orb(.72,.64,.18,.862,.69,.82,0xf1facb,5,3)
  return b
})
const roadsideTree=prefab('road-willow',()=>foliage(3))
const poplar=prefab('road-birch',()=>foliage(1))
const grasses=[0x91a642,0x879841,0x61974c,0xa8ad52,0x74953a,0x5b8b40]
const strip=(b:Batch,p:Pose,q:Pose,z:number,w:number,c:number,y=.1)=>{
  const a=z-.5*w,d=z+.5*w
  const pt=(base:Pose,z:number):Pt=>[base.x-base.dz*z,base.y+y,base.z+base.dx*z]
  b.face(pt(p,d),pt(q,d),pt(q,a),pt(p,a),c)
}
function edgePoint(e:Link,d:number,z:number){
  const p=e.point(d,z)
  p.y=terrain(p.x,p.z)
  return p
}
function hedgePlant(p:Pose,r:Rng,shrubs:Instances,low=true){
  shrubs.put(p.x,p.y-.14,p.z,r.range(0,TAU),r.range(.97,1.38),r.range(.67,low?1.17:1.56),r.range(.81,1.32),r.pick(grasses))
}
function barrier(b:Batch,p:Pose,x:number=0){
  b.box(p.x,p.y+.428,p.z,.103,.966,.14,0xe3d6ba)
  b.box(p.x,p.y+.77,p.z,.117,.16,.146,0x373c36)
  b.box(p.x,p.y+.777,p.z,.124,.075,.097,x?0xff5118:lanePaint,-.47)
}
function railMarker(b:Batch,p:Pose,dist:number){
  const ang=Math.atan2(p.dz,p.dx)
  b.at(p.x,p.y,p.z,ang+Math.PI*.5,()=>{
    b.box(0,1.02,0,.12,2.04,.1,0x827f6a)
    b.box(0,1.89,0,.93,.54,.13,0xf6f5df)
    for(let j=0;j<3;j++){
      const x=-.235+j*.218
      const n=Math.floor(dist/10**j)%10
      b.panel(x,1.898,.082,.047,.271,0x212923)
      b.panel(x+.041,1.99,.083,.102,.052,0x212923)
      if(n%2===0)b.panel(x+.063,1.809,.083,.117,.054,0x212923)
    }
  })
}
const sidePoint=(p:Pose,z:number,h=0):Pt=>[p.x-p.dz*z,p.y+h,p.z+p.dx*z]
// Leave a few narrow farm entrances among the paved turning heads. All
// furniture fits inside the original road reserve, including the hedge.
function farmGate(b:Batch,p:Pose,dir:number,side:number){
  b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx)+(dir<0?Math.PI:0),()=>{
    const oak=0x795735,rail=0xb29468
    for(const k of [-1,1]){
      b.box(-.84,.63,2.16*k,.246,1.63,.242,oak)
      b.box(-.84,1.433,2.16*k,.267,.089,.258,0x8b8674)
      b.orb(-.947,.56,3.336*k,1.179,.886,.925,k===side?0x738b42:0x567b39,7,4)
      b.orb(-2.06,.392,3.34*k,.958,.621,.758,0x86a24e,6,3)
    }
    for(const y of [.495,.833,1.158])b.box(-.84,y,0,.136,.118,4.194,rail)
    b.beam([-.939,.476,2.03*side],[-.939,1.144,-2.03*side],.116,oak,.094)
    b.box(-1.04,1.067,0,.076,.414,.577,0xebe5ca)
    b.box(-1.082,1.067,0,.025,.196,.417,0xb73a2e)
  })
}
function farmLane(b:Batch,p:RoadNode,q:RoadNode,side:number,s:number){
  const edge=(a:RoadNode)=>{
    const d=Math.abs(a.s-s),u=smooth(0,15,d)
    const w=2.079+1.385*u,outer=w+.335+.337*u
    // Keep the verge wide enough for the last bicycle before the gate.
    const trail=outer+1.72*smooth(0,6,d)
    return [sidePoint(a,w,.135),sidePoint(a,-w,.135),sidePoint(a,outer,.091),sidePoint(a,-outer,.091),
      sidePoint(a,outer*side,.139),sidePoint(a,trail*side,.139)]
  }
  const l=edge(p),r=edge(q)
  b.face(l[2],r[2],r[3],l[3],0xa09274)
  const gravel=Math.abs((p.s+q.s)*.5-s)<6
  b.face(l[0],r[0],r[1],l[1],gravel?0x827967:0x545958)
  if(gravel)for(const k of [-1,1])strip(b,p,q,k*.936,.37,0x9c8f75,.149)
  b.face(l[5],r[5],r[4],l[4],0x797d6c)
}
function turningPlace(b:Batch,p:Pose,dir:number,shore:boolean){
  const tilt=Math.atan2(p.dz,p.dx)+(dir===1?0:Math.PI)
  b.at(p.x,p.y,p.z,tilt,()=>{
    // A paved turning head and a low fence on the bank, clear of the track.
    b.cylinder(-5.65,-.079,0,5.74,.452,shore?0x99836c:0xc6bfa6,5.74,16)
    b.cylinder(-5.65,.143,0,5.1,.047,shore?0x897765:0x676b69,5.1,16)
    for(const z of [-3.6,-1.23,1.23,3.6]){
      b.box(-1.37-Math.abs(z)*.53,.561,z,.21,.976,.21,0x5b5241)
      b.box(-1.37-Math.abs(z)*.53,1.054,z,.233,.137,.236,0xf8eed1)
    }
    if(shore)for(const k of [-1,1]){
      b.box(-2.46,.793,1.944*k,.101,.146,3.84,0x986b46)
      b.box(-2.46,.949,1.944*k,.12,.097,3.84,0xe9d7ad)
    }
    b.box(-8,1.131,-3.93,.097,2.224,.096,0x8d9290)
    b.box(-8,2.069,-3.93,.117,.798,.721,0x1a6491)
    b.box(-8.07,2.04,-3.93,.034,.483,.103,0xf8f4df)
    b.box(-8.076,2.245,-3.93,.041,.129,.51,0xf25a41)
  })
}
function deck(b:Batch,p:RoadNode,q:RoadNode,side:number,e:Link,i:number,net:Network,run:LocalRoad,space:RoadSpace){
  const width=5.3,center=side*.88
  const moerdijk=e.code==='DDZD–ZLW'&&p.d<1400
  for(const k of [-1,1]){
    const z=center+k*width
    const l=sidePoint(p,z,.122),r=sidePoint(q,z,.122)
    b.face(l,r,sidePoint(q,z,-.721),sidePoint(p,z,-.721),0x9e9c8c)
    // Clip each edge independently at the opposing pavement. A centre
    // cut would leave a guardrail across one lane at an oblique junction.
    let a=0,c=1
    for(const m of run.crossings??[]){
      if(Math.abs(p.s-m.s)>m.reach+48)continue
      const x=(l[0]-m.x)*m.nx+(l[2]-m.z)*m.nz
      const y=(r[0]-m.x)*m.nx+(r[2]-m.z)*m.nz
      if(Math.min(x,y)>5.39||Math.max(x,y)<-5.39)continue
      if(Math.abs(x)>5.39)c=(Math.abs(x)-5.39)/Math.abs(x-y)
      else if(Math.abs(y)>5.39)a=(5.39-Math.sign(y)*x)/Math.abs(y-x)
      else c=0
    }
    if(c-a>.026){
      const at=(u:number,y:number):Pt=>[mix(l[0],r[0],u),mix(p.y,q.y,u)+y,mix(l[2],r[2],u)]
      b.beam(at(a,.153),at(c,.153),.274,0xd3d0bd,.278)
      b.beam(at(a,1.122),at(c,1.122),.132,0x416472,.14)
      b.beam(at(a,.724),at(c,.724),.089,0x729190,.097)
      b.beam(at(a,.122),at(a,1.126),.113,0x384f54)
      if(c<1)b.beam(at(c,.122),at(c,1.126),.113,0x384f54)
    }
    if(p.lift>1){
      if(moerdijk)b.beam(sidePoint(p,z,-.755),sidePoint(q,z,-.755),1.092,0x3c6b80,.297)
      else b.beam(sidePoint(p,z,-.633),sidePoint(q,z,-.633),.281,0x337371,.178)
    }
  }
  strip(b,q,p,center,width*2,0x665d51,-.702)
  if(e.code==='GDM–ZBM'&&Math.abs(p.d-1312)<77)return
  if(e.code==='HFD–RTD'&&e.length-p.d<540&&(p.wet||q.wet))return
  if(i%7!==0||p.lift<1.04||e.liftSpan&&p.wet||e.bridges.some(([a,c])=>Math.abs(p.d-(a+c)*.5)<32))return
  // Check both column feet against the lower street and its cycle path.
  // On the long skew spans into Midi, move a pier within its own bay
  // if the nominal position lands on the road below.
  const skew=e.code==='BFGSP–BFBMZ'
  const site=(j:number)=>{
    if(j<run.first||j>=run.last)return false
    const v=run.nodes[j]
    if(v.lift<1.04)return false
    const near=!net.clear(v.x,v.z,14.2)
    if(near&&(!skew||fouls(net,v.x,v.y-1.27,v.z,5.82,.81)))return false
    for(const k of [-1,1]){
      const [x,,z]=sidePoint(v,center+3.079*k)
      if(!space.free(x,z,1.46,e)||near&&fouls(net,x,v.ground,z,1.46,v.lift-1.15))return false
    }
    return true
  }
  if(!site(i)){
    if(!skew)return
    const step=[1,-1,2,-2,3,-3].find(d=>site(i+d))
    if(!step)return
    p=run.nodes[i+step]
  }
  b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx),()=>{
    const h=p.lift+1.4
    b.box(0,-.899,center,2.073,.728,9.742,0xb5ad99)
    for(const k of [-1,1]){
      b.cylinder(0,-1.03-h/2,center+3.079*k,.825,h,0x97968c,1.017,8)
      b.cylinder(0,-p.lift-.457,center+3.079*k,1.217,.88,0x63736d,1.21,8)
    }
  })
}
// Ease from the two sidewalks, kerbs and cycle strips at the station to
// the smaller cross-section of a country road. The cars keep their lane.
function throat(b:Batch,e:Link,r:RoadRun,side:number,p:RoadNode,q:RoadNode){
  const l=r.openA?p.s-r.nodes[r.first].s:Infinity
  const h=r.openB?r.nodes[r.last].s-q.s:Infinity
  const cut=lowered(r.work)?r.work:undefined
  const reach=cut?Math.min(21,l<h?r.nodes[cut.left].s-r.nodes[r.first].s:r.nodes[r.last].s-r.nodes[cut.right].s):21
  if(Math.min(l,h)>=reach)return false
  const st=l<h?e.a:e.b
  if(st.canal&&e.port(st)>0)return false
  const bikes=st.language==='nl'||side*(l<h?e.portA:-e.portB)>0
  const de=st.country==='DE'
  // The harbour and terminal roads have no red cycle strip. At the
  // flower fields the track follows only the canal side.
  const id=st.code
  const fields=id==='HIL'||id==='ZZS',museum=id==='UTM',airport=id==='SHL'||id==='BFBNL'
  const coast=st.country==='NL'&&!!landings[id]
  const narrow=fields||airport||coast||museum
  const [half,y]=fields?[3.68,.193]:airport?[3.552,.193]:museum?[3.1,.081]:
    coast?[id==='ZVT'?3.62:3.168,.132]:[3.181,.138]
  const [pathCentre,halfPath,pathY]=fields?[5.139,1.115,.182]:museum?[4,.86,.101]:
    narrow?[half,0,y]:[4.301,bikes?.963:0,.239]
  const section=(x:RoadNode)=>{
    const d=l<h?x.s-r.nodes[r.first].s:r.nodes[r.last].s-x.s
    const t=smooth(0,reach,d),width=mix(half,3.464,t)
    const v=(k:number,z:number,height:number)=>sidePoint(x,k*z,height)
    const kerb=mix(narrow?y-.013:.215,.092,t),path=mix(pathY,.135,t)
    return (k:number)=>{
      const out=k===side,apron=out?pathCentre+halfPath:half
      const edge=mix(narrow?apron:6.25,out?5.894:4.137,t)
      const u=mix(narrow&&!out?half:pathCentre,out?4.84:4.013,t)
      const w=mix(narrow&&!out?0:halfPath,out?.942:0,t)
      return [v(k,width,mix(y,.138,t)),v(k,width,kerb),v(k,edge,kerb),v(k,u-w,path),v(k,u+w,path),v(k,edge,-.374)]
    }
  }
  const a=section(p),z=section(q)
  b.face(a(1)[0],z(1)[0],z(-1)[0],a(-1)[0],de?0x4d5259:0x545c5e)
  for(const k of [-1,1]){
    const u=a(k),v=z(k)
    const face=(i:number,j:number,c:number)=>b.face(u[i],v[i],v[j],u[j],c)
    face(0,1,0xd8ceb9);face(1,2,de?0xaaa99e:0xbdb3a2);face(2,5,0x928b74)
    if(bikes||k===side)face(3,4,de?0x757775:0xb25a45)
    strip(b,p,q,3.073*k,.111,lanePaint,.164)
  }
  return true
}
function layRoad(base:Batch,e:Link,run:LocalRoad,side:number,start:number,end:number,paths:Lane[],woods:boolean,net:Network,parent:T.Group,geo:Geography,space:RoadSpace){
  const {first,last,nodes}=run
  const left=run.openA||!!run.turnA,right=run.openB||!!run.turnB
  const transverse=e.code===polder.rail
  if(nodes[first].d>=end||nodes[last].d<start)return
  const bascule=run.work?.kind==='bascule'?leaves(parent,base,e,geo,run,side,start,end):undefined
  const germany=e.a.country==='DE'&&e.b.country==='DE'
  const farm=(dir:number)=>{
    const st=dir<0?e.a:e.b,i=dir<0?first:last,p=nodes[i]
    if((Math.round(e.length)+dir)%3!==2||p.d<start-29||p.d>end+29||st.urban&&!st.junction||st.tunnel||
      nodes[i+dir]?.wet||nodes[last].s-nodes[first].s<66)return false
    for(let j=0;j<4;j++){
      const a=nodes[i-j*dir]
      if(Math.abs(a.lift)>.02||Math.abs(a.ground-p.ground)>.31)return false
    }
    return net.clear(p.x,p.z,6.62)&&space.free(p.x,p.z,4.6,e)
  }
  const farmA=germany&&!left&&farm(-1),farmB=germany&&!right&&farm(1)
  if(germany&&nodes[last].s-nodes[first].s>151&&e.length>356){
    for(const dir of [-1,1]){
      const sign=dir===-1?nodes[first]:nodes[last]
      if(!(dir<0?run.openA:run.openB))continue
      const at=sign.s-dir*48
      const v=roadAt(run,at,dir*(dir===side?6.411:4.966))
      const d=dir<0?sign.d+48:sign.d-48
      if(d>=start&&d<end&&net.clear(v.x,v.z,5.1)&&geo.dry(v.x,v.z))
        locality(parent,base,v,dir,dir<0?e.a:planRoad(net,geo,e).b?.st??e.b)
    }
  }
  let lo=-1,hi=0
  for(let i=first;i<last;i++){
    const p=nodes[i],q=nodes[i+1],mid=(p.d+q.d)/2
    if(mid<start)continue
    if(mid>=end)break
    const b=bascule?.batch(i)??base
    if(lo<0)lo=i
    hi=i+1
    const elevated=p.lift>.37||q.lift>.37
    const tail=!left&&i===first||!right&&i===last-1
    if(farmA&&i-first<3||farmB&&last-i<=3){
      const begin=i-first<3,edge=nodes[begin?first:last]
      farmLane(b,p,q,side,edge.s)
      if(tail)farmGate(b,edge,begin?-1:1,side)
      continue
    }
    if(tail){
      const begin=i===first
      const edge=begin?p:q,dir=begin?-1:1
      const pad=roadAt(run,edge.s-dir*5.53)
      turningPlace(b,{...pad,x:pad.x+dir*5.53*pad.dx,z:pad.z+dir*5.53*pad.dz},dir,!!nodes[i+(begin?-1:2)]?.wet)
      continue
    }
    const taper=Math.min(left?1:(i-first)/3,right?1:(last-1-i)/3,1)
    const shoulder=sidePoint(p,-side*3.688)
    if(run.crossAt!==undefined&&mid>polder.at-26.7&&mid<polder.at-15){
      strip(b,p,q,0,7.1,0x555c5e,.179)
      continue
    }
    if(throat(b,e,run,side,p,q)){
      strip(b,p,roadAt(run,mix(p.s,q.s,.55)),0,.114,lanePaint,.175)
      if(elevated)deck(b,p,q,side,e,i,net,run,space)
      continue
    }
    if(run.crossings?.some(m=>Math.abs((p.s+q.s)*.5-m.s)<m.reach+1)){
      strip(b,p,q,.88*side,10.47,0x4b5157,.139)
      if(elevated)deck(b,p,q,side,e,i,net,run,space)
      continue
    }
    strip(b,p,q,0,8.273,germany?0x948d77:0xc0b68b,.092)
    strip(b,p,q,0,6.927,germany?0x4b5157:0x555c5e,.135)
    if(transverse&&Math.abs(mid-polder.track)<7)continue
    if(run.crossAt!==undefined&&Math.abs(mid-polder.at)<6){
      strip(b,p,q,4.88*side,1.982,0x555c5e,.135)
      continue
    }
    if(taper>.56){
      if(germany){
        // 4 m paint / 8 m gap, independent of road tessellation.
        for(let d=Math.floor(p.s/12)*12;d<q.s;d+=12)if(d+4>p.s){
          strip(b,roadAt(run,Math.max(d,p.s)),roadAt(run,Math.min(d+4,q.s)),0,.151,0xf0f1ec,.167)
        }
      }else strip(b,p,roadAt(run,mix(p.s,q.s,.55)),0,.117,lanePaint,.174)
      for(const k of [-1,1])strip(b,p,q,(germany?3.236:3.134)*k,germany?.136:.115,lanePaint,.163)
    }
    if(germany){
      strip(b,p,q,4.884*side,1.941,0x747871,.136)
      strip(b,p,q,3.852*side,.622,0x889361,.144)
      if(p.lift||q.lift||nodes[i+2]?.lift||nodes[i-1]?.lift)rampShoulder(b,e,run,i,side,net,geo,space)
    }else{
      strip(b,p,q,4.84*side,1.884,0xae5340,.135)
      strip(b,p,q,5.825*side,.117,lanePaint,.165)
    }
    if(lowered(run.work)&&i>=run.work!.left&&i<run.work!.right)cutWalls(b,run,i,side,germany)
    else if(elevated)deck(b,p,q,side,e,i,net,run,space)
    else{
      if(woods||p.lift||q.lift||p.y-p.ground>.035||q.y-q.ground>.035)for(const k of [-1,1]){
        const w=k*(k===side?5.896:4.113)
        b.face(sidePoint(p,w,.1),sidePoint(q,w,.1),sidePoint(q,w,-1.07),sidePoint(p,w,-1.07),0x918863)
      }
      if(germany){
        if(taper>.85&&Math.floor(p.s/45)!==Math.floor(q.s/45))for(const dir of [-1,1]){
          const z=dir*3.696,v=sidePoint(p,z)
          reflector(b,{...p,x:v[0],z:v[2]},dir)
        }
      }else if(i%2===0&&taper>.85)barrier(b,{...p,x:shoulder[0],z:shoulder[2]},i%4)
    }
  }
  if(lo>=0)paths.push({run,side,a:nodes[lo].s,b:nodes[hi].s,openA:lo>first,openB:hi<last,gate:bascule?.gate,animate:bascule?.finish()})
}
export function makeVerge(parent:T.Group,net:Network,geo:Geography,mat:T.Material,e:Link,start:number,end:number):Verge{
  const middle=e.point((start+end)*.5)
  const r=new Rng(e.id*731+Math.floor(start)*19)
  const region=regionAt(middle.x,middle.z)
  const woods=['vel','east','ardennes','luxe','minette','moselle','walloon','hills','alps','harz','forest','black','bayern'].includes(region)
  const wet=['gron','fries','delta','noord','bulb','flevo','dam','flCoast','scheldt','deCoast'].includes(region)
  const swale=!wet&&e.a.country==='DE'&&e.b.country==='DE'
  const plan=planRoad(net,geo,e),road=plan.verge??plan.side
  const b=new Batch(),ditch=new Batch(),shrubs=new Instances(hedge),trees=new Instances(woods?roadsideTree:poplar)
  const paths:Lane[]=[]
  const n=Math.ceil((end-start)/6.2),step=(end-start)/n
  const space=new RoadSpace(net,geo,middle.x,middle.z,(end-start)*.5+47)
  for(const run of plan.runs){
    layRoad(b,e,space.crossings(e,run,start,end),plan.side,start,end,paths,woods,net,parent,geo,space)
    roadLandmarks(parent,b,e,run,plan.side,start,end)
  }
  if(plan.other)for(const run of plan.other.runs)layRoad(b,e,space.crossings(e,run,start,end),plan.other.side,start,end,paths,woods,net,parent,geo,space)
  const a=e.a.tunnel?258:e.a.canal||e.a.urban?177:124
  const z=e.length-(e.b.tunnel?258:e.b.canal||e.b.urban?177:124)
  const crossings=nearHighways(net,middle.x,middle.z,250),atCrossing=e.code===polder.rail
  // A parallel or crossing line can bring its ditch or shrubs right
  // through a neighbouring station's clipped forecourt.
  const aprons:{st:Station,lo:number,hi:number,z:number,garden:boolean}[]=[]
  const reach=(end-start)*.5+178
  net.stationGrid.visit(middle.x,middle.z,reach,st=>{
    if(st===e.a||st===e.b||(st.x-middle.x)**2+(st.z-middle.z)**2>reach*reach)return
    const halt=ordinaryStation(st)
    if(!halt&&st.country!=='DE')return
    const {lo,hi,front,rear}=frontage(st)
    // The cutting on a neighbouring route must not bury the entrance.
    // Keep the footpaths clear even where no parallel road fits at all.
    if(halt)for(const v of [front,rear]){
      const half=halt.length/2+3.6
      aprons.push({st,lo:-half,hi:half,z:v,garden:true})
    }
    for(const v of [front,rear]){
      const [a,b]=streetExtent(net,geo,st,lo,hi,v,0,6.935)
      if(b-a>=18&&(halt||a> -21||b<21))aprons.push({st,lo:a,hi:b,z:v,garden:gardenWalk(a,b)})
    }
  })
  // In the open cuts all ground props need to clear the wall cap, not
  // just the rails beneath it. Include the radius of the shrub or hut.
  let wall=0
  const clear=(p:Pose,w:number,r=1.35)=>geo.dry(p.x,p.z)&&net.clear(p.x,p.z,Math.max(w,wall+r))&&space.free(p.x,p.z,r)&&
    !crossings.some(o=>underRoad(o,p.x,p.z,Math.max(2.5,r)))&&!aprons.some(a=>{
      const {u,v}=a.st.coords(p.x,p.z)
      if(a.garden&&v*a.z>0&&Math.abs(v)<Math.abs(a.z)+r+6.48&&
        u>=Math.min(a.lo,-4)-r&&u<=Math.max(a.hi,4)+r)return true
      return u>=a.lo-r&&u<=a.hi+r&&Math.abs(v-a.z)<6.48+r
    })
  const garden=new TrackGarden(e,region,start,-road,clear)
  for(let i=0;i<n;i++){
    const d=start+i*step,m=d+.5*step
    if(e.causeway&&m>285&&m<e.length-280)continue
    if(e.code==='HFD–RTD'&&Math.abs(m-e.length*.217)<13)continue
    if(atCrossing&&Math.abs(m-polder.track)<27)continue
    if(plan.other||m<a||m>z||e.isUnderground(m)||e.bridges.some(([lo,hi])=>m>lo-14&&m<hi+14))continue
    wall=e.tunnels.some(t=>m>=t.lo-12&&m<=t.hi+12)||e.a.tunnel&&m<346||e.b.tunnel&&e.length-m<346?e.boreRadius(m)+1.67:0
    const ok=plan.runs.some(({nodes,first,last})=>m>=nodes[first].d&&m<=nodes[last].d)
    if(ok&&(i%4===0||!wet&&i%3===1)){
      const t=edgePoint(e,d,road*13.1)
      if(clear(t,9.17,2.63)){
        const h=r.range(.72,1.48)
        trees.put(t.x,t.y-.132,t.z,r.range(0,TAU),h,h,h,r.pick(grasses))
      }
    }
    const canal=-(wet?17.2:14.4)*road
    const l=edgePoint(e,d,canal),u=edgePoint(e,d+step,canal)
    const drained=!woods&&clear(l,10,wet?4.62:2.31)&&clear(u,10,wet?4.62:2.31)
    if(drained){
      const half=wet?4.19:1.809
      // Inland cuts drain into grassy swales. Keep the open water for
      // the coastal plains and the polders.
      if(swale){
        strip(b,l,u,0,half*2,0x899944,.085)
        strip(b,l,u,0,.72,0x647537,.117)
      }else strip(ditch,l,u,0,half*2,0xffffff,.117)
      for(const k of [-1,1])strip(b,l,u,half*k,.664,0x739047,.159)
    }
    garden.plant(d,step,drained?(wet?4.19:1.809):0)
    for(const k of [-1,1]){
      if(r.chance(.52)){
        for(let j=0;j<3;j++){
          const at=edgePoint(e,d+step*j/3,k*r.range(7.61,8.61))
          if(clear(at,6.46))hedgePlant(at,r,shrubs)
        }
      }
      if(k===1&&i%3===0&&r.chance(garden.flowerFields?.196:.69)){
        const t=edgePoint(e,m,-road*r.range(23.97,26.14))
        if(clear(t,10.17,2.74))trees.put(t.x,t.y-.21,t.z,0,r.range(.65,1.3),r.range(.79,1.56),r.range(.61,1.28),r.pick(grasses))
      }
    }
    if(i%18===2){
      const p=edgePoint(e,m,-6.71*road)
      if(clear(p,5.45))railMarker(b,p,Math.floor(m))
    }
    if(i===12&&ok&&e.mode!=='single'){
      const p=edgePoint(e,m,9.841*road)
      if(!clear(p,8.12,3.18))continue
      b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx),()=>{
        b.box(0,.3,0,4.864,.66,3.06,0xa29d8e)
        b.box(0,1.518,0,4.19,2.17,2.73,0x949466)
        b.box(0,2.695,0,4.54,.222,3.115,0x474743)
        for(const k of [-1,1])b.box(k,1.481,1.378,1.728,2.05,.069,0x698173)
        b.box(.966,1.696,1.424,.528,.31,.032,0xf3be1a)
      })
    }
  }
  b.add(parent);ditch.add(parent,mat,false)
  trees.add(parent);shrubs.add(parent,modelMat,false)
  return {paths,link:e,garden:garden.finish(parent)}
}

export class RoadTraffic {
  pool:T.InstancedMesh[]=[]
  matrix=new T.Matrix4()
  slope=new T.Matrix4()
  vector=new T.Vector3()
  lights:{x:number,y:number,z:number,dx:number,dz:number}[]=[]
  constructor(scene:T.Scene){
    for(let j=0;j<17;j++){
      const geo=j>=10?prefab('da'+(j-10),()=>car(j-10,true)):prefab(j<7?'auto'+j:'bike'+(j-7),()=>j<7?car(j):bicycle(j-7,true))
      const mesh=new T.InstancedMesh(geo,modelMat,196)
      mesh.castShadow=j<7||j>=10;mesh.receiveShadow=true
      mesh.count=0;mesh.frustumCulled=false
      this.pool.push(mesh);scene.add(mesh)
    }
  }
  update(active:Iterable<{root?:T.Group,verge?:Verge,x:number,z:number}>,time:number,rig:CameraRig,sim:Simulation,roads:Viaduct[],districts:StationDistricts,gate:Crossing){
    rustle(time,sim.weather.wind)
    const {matrix:m,pool,lights}=this
    for(const it of pool)it.count=0
    lights.length=0
    for(const [st,district] of districts.visible){
      const dx=st.axis.x,dz=st.axis.z,angle=Math.atan2(dz,dx),stride=slot(st)
      for(const road of district.props.avenues)for(const k of [-1,1]){
        const {lo,hi,left,right}=road,head=k*time*stride/headway
        const graded=gradedStreet(st.code,road.z)
        for(let i=Math.ceil((lo-head)/stride);i<(hi-head)/stride;i++){
          const u=head+i*stride,p=st.local(u,road.z+k*1.567)
          const size=smooth(0,5,Math.min(left?6:u-lo,right?6:hi-u))
          m.makeRotationY(-angle+(k===1?0:Math.PI))
          const y=graded?streetLevel(st,u,road.z)+.157:road.y
          if(graded){
            const grade=(streetLevel(st,u+1.5,road.z)-streetLevel(st,u-1.5,road.z))/3
            m.multiply(this.slope.makeRotationZ(Math.atan(grade*k)))
          }
          m.scale(this.vector.setScalar(size));m.setPosition(p.x,y,p.z)
          const mesh=pool[(st.country==='DE'?10:0)+convoy[mod(i*k,4)]]
          if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,m)
          if(size>.66)lights.push({x:p.x,y:y+.822,z:p.z,dx:dx*k,dz:dz*k})
        }
      }
    }
    for(const h of roads)for(const k of [-1,1]){
      const dir=k
      for(let j=0;j<(h.wide?2:1);j++){
        const gap=67+h.id%26+14*j
        const shift=k*(j?2.453:h.wide?6.064:2.286)
        const head=time*dir*(h.wide?20.8+5.5*j:16.5)+h.id*21+k*17+42*j
        for(let n=Math.ceil((h.lo-head)/gap);n<(h.hi-head)/gap;n++){
          const p=roadAt(h.run!,n*gap+head,shift)
          if((p.x-rig.center.x)**2+(p.z-rig.center.z)**2>609**2)continue
          const mesh=pool[(h.link.a.country==='DE'?10:0)+mod(n*3+dir*13+j+h.id,7)]
          m.makeRotationY(-h.angle+(dir===1?0:Math.PI))
          m.multiply(this.slope.makeRotationZ(Math.atan(p.grade*dir)))
          m.setPosition(p.x,p.y+.204,p.z)
          if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,m)
          lights.push({x:p.x,y:p.y+1.046,z:p.z,dx:p.dx*dir,dz:p.dz*dir})
        }
      }
    }
    for(const tile of active){
      if(!tile.root?.visible||!tile.verge)continue
      const {link:e,paths}=tile.verge
      tile.verge.garden.visible=rig.distance<330&&(tile.x-rig.center.x)**2+(tile.z-rig.center.z)**2<339*339
      for(const l of paths){
        if(l.gate){
          l.gate.update(sim.faultFor.get(e),time,sim.elapsed)
          l.animate?.(time)
        }
        const len=l.b-l.a
        if(len<22&&!l.openA&&!l.openB)continue
        for(const k of [-1,1,0]){
          const bike=k===0
          const flow=bike?undefined:l.run.flow
          const spacing=flow?.step??(bike?119:62+e.id%42)
          const dir=bike?(e.id%3===0?1:-1):k
          const travel=time*dir*(bike?3.91:12+(e.id+dir)%5)
          const head=flow?flow.start+dir*time*spacing/headway:travel+e.id*74+dir*32+(bike?51:0)
          const shift=(bike?l.side*4.84:0)+dir*(bike?.37:1.567)
          const speed=flow?spacing/headway:bike?3.91:12+(e.id+dir)%5
          const back=l.gate?.busy?l.gate.backtrack*speed+41:0
          const first=Math.ceil((l.a-back-head)/spacing)
          for(let index=first;index<(l.b+back-head)/spacing;index++){
            const raw=index*spacing+head
            let d=raw
            if(l.gate?.busy){
              d=l.gate.distance(raw,dir,speed,spacing,bike)
              if(d<l.a||d>=l.b)continue
            }
            if(l.run.crossAt!==undefined)d=gate.distance(raw,l.run.crossAt,dir,flow?spacing/headway:3.91,spacing,time,bike)
            if(l.run.sideAt!==undefined&&flow)d=sideStreet(raw,l.run.sideAt,dir,spacing,flow.start)
            const p=roadAt(l.run,d,shift)
            const dist=(p.x-rig.center.x)**2+(p.z-rig.center.z)**2
            if(dist>(bike?315:595)**2)continue
            const gap=Math.min(l.openA||flow?.joinA?9:d-l.a,l.openB||flow?.joinB?9:l.b-d)
            const scale=smooth(1.5,7.4,gap)
            const angle=Math.atan2(p.dz,p.dx)
            m.makeRotationY(-angle+(dir<0?Math.PI:0))
            m.multiply(this.slope.makeRotationZ(Math.atan(p.grade*dir)))
            m.scale(this.vector.setScalar(scale))
            m.setPosition(p.x,p.y+.15,p.z)
            const mesh=pool[bike?7+mod(index,3):(e.a.country==='DE'?10:0)+(flow?convoy[mod(index*dir,4)]:mod(index*5+dir*9+e.id,7))]
            if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,m)
            if(!bike&&scale>.66)lights.push({x:p.x,y:p.y+.97,z:p.z,dx:p.dx*dir,dz:p.dz*dir})
          }
        }
      }
    }
    for(const mesh of pool){
      mesh.visible=mesh.count>0
      if(mesh.count)mesh.instanceMatrix.needsUpdate=true
    }
  }
}

