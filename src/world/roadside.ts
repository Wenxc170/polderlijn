import * as T from 'three'
import { Rng, terrain, clamp, mod, smooth, mix, TAU, type Pose } from '../core/math.ts'
import type { Link, Network } from '../core/network.ts'
import { Batch, Instances, modelMat, type Pt } from './kit.ts'
import { car,bicycle,prefab } from './props.ts'
import { regionAt, type Geography } from './geography.ts'
import { foliage } from './hamlets.ts'
import type { CameraRig } from '../view/camera.ts'
import {TrackGarden,rustle} from './margins.ts'
import {planRoad,roadAt,slot,type RoadNode,type RoadRun} from './roadPlan.ts'
import {nearHighways,underRoad,type Viaduct} from './highways.ts'
import {roadLandmarks} from './roadBridges.ts'
import {headway,polder,sideStreet,type Crossing} from '../core/crossing.ts'
import type {StationDistricts} from './district.ts'

const lanePaint=0xfffae3
const convoy=[5,0,2,1]
type Lane={a:number,b:number,side:number,openA:boolean,openB:boolean,run:RoadRun}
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
function deck(b:Batch,p:RoadNode,q:RoadNode,side:number,e:Link,i:number,net:Network){
  const width=5.3,center=side*.88
  const moerdijk=e.code==='DDZD–ZLW'&&p.d<1400
  for(const k of [-1,1]){
    const z=center+k*width
    const l=sidePoint(p,z,.122),r=sidePoint(q,z,.122)
    b.face(l,r,sidePoint(q,z,-.721),sidePoint(p,z,-.721),0x9e9c8c)
    b.beam(sidePoint(p,z,.153),sidePoint(q,z,.153),.274,0xd3d0bd,.278)
    b.beam(sidePoint(p,z,1.122),sidePoint(q,z,1.122),.132,0x416472,.14)
    b.beam(sidePoint(p,z,.724),sidePoint(q,z,.724),.089,0x729190,.097)
    b.beam(l,sidePoint(p,z,1.126),.113,0x384f54)
    if(p.lift>1){
      if(moerdijk)b.beam(sidePoint(p,z,-.755),sidePoint(q,z,-.755),1.092,0x3c6b80,.297)
      else b.beam(sidePoint(p,z,-.633),sidePoint(q,z,-.633),.281,0x337371,.178)
    }
  }
  strip(b,q,p,center,width*2,0x665d51,-.702)
  if(e.code==='GDM–ZBM'&&Math.abs(p.d-1312)<77)return
  if(i%7!==0||p.lift<1.04||e.bridges.some(([a,c])=>Math.abs(p.d-(a+c)*.5)<32)||!net.clear(p.x,p.z,14.2))return
  b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx),()=>{
    const h=p.lift+1.4
    b.box(0,-.899,center,2.073,.728,9.742,0xb5ad99)
    for(const k of [-1,1]){
      b.cylinder(0,-1.03-h/2,center+3.079*k,.825,h,0x97968c,1.017,8)
      b.cylinder(0,-p.lift-.457,center+3.079*k,1.217,.88,0x63736d,1.21,8)
    }
  })
}
function layRoad(b:Batch,e:Link,run:RoadRun,side:number,start:number,end:number,paths:Lane[],woods:boolean,net:Network){
  const {first,last,nodes}=run
  const left=run.openA||!!run.turnA,right=run.openB||!!run.turnB
  const transverse=e.code===polder.rail
  if(nodes[first].d>=end||nodes[last].d<start)return
  let lo=-1,hi=0
  for(let i=first;i<last;i++){
    const p=nodes[i],q=nodes[i+1],mid=(p.d+q.d)/2
    if(mid<start)continue
    if(mid>=end)break
    if(lo<0)lo=i
    hi=i+1
    const elevated=p.lift>.37||q.lift>.37
    const tail=!left&&i===first||!right&&i===last-1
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
    strip(b,p,q,0,8.273,0xc0b68b,.092)
    strip(b,p,q,0,6.927,0x555c5e,.135)
    if(transverse&&Math.abs(mid-polder.track)<7)continue
    if(run.crossAt!==undefined&&Math.abs(mid-polder.at)<6){
      strip(b,p,q,4.88*side,1.982,0x555c5e,.135)
      continue
    }
    if(taper>.56){
      strip(b,p,roadAt(run,mix(p.s,q.s,.55)),0,.117,lanePaint,.174)
      for(const k of [-1,1])strip(b,p,q,3.134*k,.115,lanePaint,.163)
    }
    strip(b,p,q,4.84*side,1.884,0xae5340,.135)
    strip(b,p,q,5.825*side,.117,lanePaint,.165)
    if(elevated)deck(b,p,q,side,e,i,net)
    else{
      if(woods||p.lift||q.lift||p.y-p.ground>.035||q.y-q.ground>.035)for(const k of [-1,1]){
        const w=k*(k===side?5.896:4.113)
        b.face(sidePoint(p,w,.1),sidePoint(q,w,.1),sidePoint(q,w,-1.07),sidePoint(p,w,-1.07),0x918863)
      }
      if(i%2===0&&taper>.85)barrier(b,{...p,x:shoulder[0],z:shoulder[2]},i%4)
    }
  }
  if(lo>=0)paths.push({run,side,a:nodes[lo].s,b:nodes[hi].s,openA:lo>first,openB:hi<last})
}
export function makeVerge(parent:T.Group,net:Network,geo:Geography,mat:T.Material,e:Link,start:number,end:number):Verge{
  const middle=e.point((start+end)*.5)
  const r=new Rng(e.id*731+Math.floor(start)*19)
  const region=regionAt(middle.x,middle.z)
  const woods=['vel','east','ardennes','luxe','minette','moselle','walloon','hills'].includes(region)
  const wet=['gron','fries','delta','noord','bulb','flevo','dam','flCoast','scheldt'].includes(region)
  const plan=planRoad(net,geo,e),road=plan.side
  const b=new Batch(),ditch=new Batch(),shrubs=new Instances(hedge),trees=new Instances(woods?roadsideTree:poplar)
  const paths:Lane[]=[]
  const n=Math.ceil((end-start)/6.2),step=(end-start)/n
  for(const run of plan.runs){
    layRoad(b,e,run,road,start,end,paths,woods,net)
    roadLandmarks(parent,b,e,run,road,start,end)
  }
  if(plan.other)for(const run of plan.other.runs)layRoad(b,e,run,-road,start,end,paths,woods,net)
  const a=e.a.tunnel?258:e.a.canal||e.a.urban?177:124
  const z=e.length-(e.b.tunnel?258:e.b.canal||e.b.urban?177:124)
  const crossings=nearHighways(net,middle.x,middle.z,250),atCrossing=e.code===polder.rail
  const clear=(p:Pose,w:number)=>geo.dry(p.x,p.z)&&net.clear(p.x,p.z,w)&&!crossings.some(o=>underRoad(o,p.x,p.z,2.5))
  const garden=new TrackGarden(e,region,start,-road,clear)
  for(let i=0;i<n;i++){
    const d=start+i*step,m=d+.5*step
    if(atCrossing&&Math.abs(m-polder.track)<27)continue
    if(plan.other||m<a||m>z||e.isUnderground(m)||e.bridges.some(([lo,hi])=>m>lo-14&&m<hi+14))continue
    const ok=plan.runs.some(({nodes,first,last})=>m>=nodes[first].d&&m<=nodes[last].d)
    if(ok&&(i%4===0||!wet&&i%3===1)){
      const t=edgePoint(e,d,road*13.1)
      if(clear(t,9.17)){
        const h=r.range(.72,1.48)
        trees.put(t.x,t.y-.132,t.z,r.range(0,TAU),h,h,h,r.pick(grasses))
      }
    }
    const canal=-(wet?17.2:14.4)*road
    const l=edgePoint(e,d,canal),u=edgePoint(e,d+step,canal)
    const drained=!woods&&clear(l,10)&&clear(u,10)
    if(drained){
      const half=wet?4.19:1.809
      strip(ditch,l,u,0,half*2,0xffffff,.117)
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
        if(clear(t,10.17))trees.put(t.x,t.y-.21,t.z,0,r.range(.65,1.3),r.range(.79,1.56),r.range(.61,1.28),r.pick(grasses))
      }
    }
    if(i%18===2){
      const p=edgePoint(e,m,-6.71*road)
      if(clear(p,5.45))railMarker(b,p,Math.floor(m))
    }
    if(i===12&&ok&&e.mode!=='single'){
      const p=edgePoint(e,m,9.841*road)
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
    for(let j=0;j<10;j++){
      const geo=prefab(j<7?'auto'+j:'bike'+(j-7),()=>j<7?car(j):bicycle(j-7,true))
      const mesh=new T.InstancedMesh(geo,modelMat,196)
      mesh.castShadow=j<7;mesh.receiveShadow=true
      mesh.count=0;mesh.frustumCulled=false
      this.pool.push(mesh);scene.add(mesh)
    }
  }
  update(active:Iterable<{root?:T.Group,verge?:Verge,x:number,z:number}>,time:number,rig:CameraRig,wind:number,roads:Viaduct[],districts:StationDistricts,gate:Crossing){
    rustle(time,wind)
    const {matrix:m,pool,lights}=this
    for(const it of pool)it.count=0
    lights.length=0
    for(const [st,district] of districts.visible){
      const dx=st.axis.x,dz=st.axis.z,angle=Math.atan2(dz,dx),stride=slot(st)
      for(const road of district.props.avenues)for(const k of [-1,1]){
        const {lo,hi,left,right}=road,head=k*time*stride/headway
        for(let i=Math.ceil((lo-head)/stride);i<(hi-head)/stride;i++){
          const u=head+i*stride,p=st.local(u,road.z+k*1.567)
          const size=smooth(0,5,Math.min(left?6:u-lo,right?6:hi-u))
          m.makeRotationY(-angle+(k===1?0:Math.PI))
          m.scale(this.vector.setScalar(size));m.setPosition(p.x,road.y,p.z)
          const mesh=pool[convoy[mod(i*k,4)]]
          if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,m)
          if(size>.66)lights.push({x:p.x,y:road.y+.822,z:p.z,dx:dx*k,dz:dz*k})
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
          const mesh=pool[mod(n*3+dir*13+j+h.id,7)]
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
          const first=Math.ceil((l.a-head)/spacing)
          for(let index=first;index<(l.b-head)/spacing;index++){
            const raw=index*spacing+head
            let d=raw
            if(l.run.crossAt!==undefined)d=gate.distance(raw,l.run.crossAt,dir,flow?spacing/headway:3.91,spacing,time,bike)
            if(l.run.sideAt!==undefined&&flow)d=sideStreet(raw,l.run.sideAt,dir,spacing,flow.start)
            const p=roadAt(l.run,d,shift)
            const dist=(p.x-rig.center.x)**2+(p.z-rig.center.z)**2
            if(dist>(bike?315:595)**2)continue
            const gap=Math.min(l.openA||flow?.joinA?9:raw-l.a,l.openB||flow?.joinB?9:l.b-raw)
            const scale=smooth(1.5,7.4,gap)
            const angle=Math.atan2(p.dz,p.dx)
            m.makeRotationY(-angle+(dir<0?Math.PI:0))
            m.multiply(this.slope.makeRotationZ(Math.atan(p.grade*dir)))
            m.scale(this.vector.setScalar(scale))
            m.setPosition(p.x,p.y+.15,p.z)
            const mesh=pool[bike?7+mod(index,3):flow?convoy[mod(index*dir,4)]:mod(index*5+dir*9+e.id,7)]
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

