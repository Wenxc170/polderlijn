import * as T from 'three'
import { Batch, Instances, modelMat, DETAIL_LAYER, canStreamBuild, recordStreamBuild, type Pt, release } from './kit.ts'
import { lane, loop, Link, Network, type Station } from '../core/network.ts'
import { clamp, Grid, mix, smooth, terrain, type Pose, type XZ } from '../core/math.ts'
import { Simulation } from '../core/sim.ts'
import type { CameraRig } from '../view/camera.ts'
import { makeVerge, RoadTraffic, type Verge } from './roadside.ts'
import { Highways } from './highways.ts'
import { Crossing, polder } from '../core/crossing.ts'
import { overweg } from './overweg.ts'
import type { StationDistricts } from './district.ts'
import type { Geography } from './geography.ts'
import { crossing, liftHalf, liftHeight, type RiverMotion } from './bridges.ts'

const sleeper=new Batch()
sleeper.box(0,-.247,0,.235,.18,2.83,0x908b81,0,false)
const sleeperGeo=sleeper.geometry(true)
const iron=0x495459, grey=0x7f8887, chalk=0xd5d7cc
const wire=0x38404a
const signals=[0xff251a,0xffb619,0x57f584]
const signalGeos=signals.map(col=>{
  const disc=new Batch()
  disc.orb(0,0,0,.105,.164,.163,col,9,4,-2.5)
  return disc.geometry(true)
})
const poleMetal=0x617775
const span=314
const offset=(p:Pose,z:number,h=0):Pt=>[p.x-p.dz*z,p.y+h,p.z+p.dx*z]
function parallel(b:Batch,p:Pose,q:Pose,z:number,y:number,w:number,h:number,col:number,lit=0) {
  b.beam(offset(p,z,y),offset(q,z,y),h,col,w,lit)
}
function post(b:Batch,p:Pose,wide:number,both=true){
  const angle=Math.atan2(p.dz,p.dx)
  b.at(p.x,p.y,p.z,angle,()=>{
    for(const k of both?[-1,1]:[1]){
      b.box(0,.12,wide*k,.62,.82,.61,0x999b95)
      b.box(0,3.77,wide*k,.16,7.34,.27,poleMetal)
      b.box(0,3.72,(wide-.137)*k,.19,7.27,.038,0x839590)
      b.beam([0,5.6,(wide-.03)*k],[0,7.15,(wide-1.54)*k],.13,poleMetal)
      b.box(0,7.59,wide*k,.27,.22,.4,iron)
    }
    b.box(0,7.33,0,.225,.22,wide*2+.29,poleMetal)
    for(const z of both?[lane,-lane]:[0]){
      b.box(0,6.75,z+.51,.13,.97,.11,iron)
      b.box(0,6.73,z+.51,.25,.44,.24,0x4d5249)
      b.beam([0,6.38,z+.5],[0,5.94,z],.077,iron)
    }
  })
}
function rails(b:Batch,ties:Instances,p:Pose,q:Pose,distance:number,doTies:boolean){
  for(const z of [-.758,.758]){
    parallel(b,p,q,z,-.108,.153,.15,0x63534a)
    parallel(b,p,q,z,-.019,.11,.055,0xd8d2bc)
  }
  if(doTies){
    const n=Math.round(distance/.78)
    const angle=Math.atan2(q.z-p.z,q.x-p.x)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n
      ties.put(mix(p.x,q.x,t),mix(p.y,q.y,t),mix(p.z,q.z,t),angle)
    }
  }
}
type Signal={mats:[T.Matrix4,T.Matrix4,T.Matrix4],e:Link,from:Station,block:number,bay:number}
function signal(b:Batch,arr:Signal[],p:Pose,e:Link,from:Station,block=0,bay=lane){
  const angle=Math.atan2(p.dz,p.dx)
  let mats!:[T.Matrix4,T.Matrix4,T.Matrix4]
  b.at(p.x,p.y,p.z,angle,()=>{
    b.box(0,.14,0,.52,.5,.56,0x878471)
    b.cylinder(0,1.9,0,.104,3.72,0xfef9ed,.104,8)
    for(let i=0;i<3;i++)b.cylinder(0,.89+i*.89,0,.112,.43,0x2e383e,.112,8)
    b.box(0,4.04,0,.33,1.7,.67,0x1b292a)
    b.box(0,3.02,0,.17,.43,.38,0xede9cf)
    const list:T.Matrix4[]=[]
    for(let i=0;i<3;i++){
      const h=3.52+i*.49
      b.box(-.18,h+.195,0,.52,.075,.49,0x1d242a)
      const pos=b.transform(-.174,h,0)
      list.push(new T.Matrix4().makeRotationY(-angle).setPosition(pos[0],pos[1],pos[2]))
    }
    mats=list as [T.Matrix4,T.Matrix4,T.Matrix4]
  })
  arr.push({mats,e,from,block,bay})
}
function truss(b:Batch,a:Pose,c:Pose,w:number,distance:number,h:number){
  for(const k of [-1,1]){
    const z=k*w
    parallel(b,a,c,z,-.47,.46,.96,0x335866)
    parallel(b,a,c,z,h,.32,.44,0x447687)
    b.beam(offset(a,z,-.24),offset(a,z,h),.38,0x557b83)
    b.beam(offset(a,z,.05),offset(c,z,h),.3,0x346677)
    b.beam(offset(a,z,h),offset(c,z,-.2),.24,0x7a9ba0)
    b.beam(offset(a,z*.995,1.1),offset(c,z*.995,1.1),.091,chalk)
  }
  b.beam(offset(a,-w,h),offset(a,w,h),.33,0x315e6c)
  b.beam(offset(a,-w,h),offset(c,w,h),.16,0x5f878c)
  if(distance>5)b.beam(offset(a,w,h),offset(c,-w,h),.16,0x5f878c)
}
function viaduct(st:Station,p:number,side:number) {
  return st.canal&&side>0&&p>70&&p<106
}
function splitBlock(e:Link,s:number) {
  for(const [a,b]of e.bridges)if(s>a&&s<b)return [a,b]
  return undefined
}
function commonStem(e:Link,st:Station,d:number) {
  const first=st.edges.find(l=>l.port(st)===e.port(st))
  return first!==e && d<(st.canal?66:44)
}
// At a tunnel junction the two inner walls end at the point where the
// bores overlap. Keep the outside walls and a continuous common ceiling.
function sharedBore(st:Station,e:Link,dist:number,halfWidth:number,sign:number){
  if(!st.tunnel||st.edges.length<=2||dist>355)return false
  const side=e.a===st?1:-1
  for(const link of st.edges){
    if(link===e||link.port(st)!==e.port(st))continue
    let inner=false,tie=true
    for(const d of [dist,dist+3]){
      const p=e.point(side===1?d:e.length-d)
      const q=link.point(st===link.a?d:link.length-d)
      const across=((-p.dz)*(q.x-p.x)+p.dx*(q.z-p.z))*sign
      if(Math.abs(across)>.002)tie=false
      if(across>.002&&across<halfWidth+4.73)inner=true
    }
    if(inner||tie&&e.id>link.id)return true
  }
  return false
}
function tunnel(b:Batch,p:Pose,q:Pose,st:Station,e:Link,ds:number,d:number,roof:boolean,k:number,buried=false,dist=0){
  const u=st.tunnelRadius(d-ds/2),v=st.tunnelRadius(d+ds/2)
  const w=(u+v)*.5
  if(st.tunnel&&st.edges.length>2&&d<301){
    b.face(offset(p,-u-7,-1.16),offset(q,-v-7,-1.16),offset(q,v+7,-1.16),offset(p,u+7,-1.16),0x514e47)
  }
  b.face(offset(p,-u-1.2,-.6),offset(q,-v-1.2,-.6),offset(q,v+1.2,-.6),offset(p,u+1.2,-.6),0x444949)
  for(const sign of [-1,1]){
    if(sharedBore(st,e,d,w,sign))continue
    const ceil=buried?7.76:8.35
    const floorA=-1, floorB=-1, ceilA=roof?ceil:Math.max(1,terrain(p.x,p.z)+.563-p.y),ceilB=roof?ceil:Math.max(1,terrain(q.x,q.z)+.563-q.y)
    const a=(inset:number,h:number)=>offset(p,(u+inset)*sign,h)
    const c=(inset:number,h:number)=>offset(q,(v+inset)*sign,h)
    b.face(a(-.61,floorA),c(-.61,floorB),c(-.61,ceilB),a(-.61,ceilA),roof?0x687078:0x969385)
    b.face(a(1.52,floorA),c(1.52,floorB),c(1.52,ceilB),a(1.52,ceilA),0x9ca094)
    b.face(a(-.61,ceilA),c(-.61,ceilB),c(1.52,ceilB),a(1.52,ceilA),0xd8d4c2)
    b.face(a(-.61,floorA),a(-.61,ceilA),a(1.52,ceilA),a(1.52,floorA),0x787a75)
    b.beam(a(-.758,roof?2.24:.717),c(-.758,roof?2.24:.717),.174,0xe0b84b,.125,-.507)
    b.beam(a(-.68,.03),c(-.68,.03),.55,0x53585b,.72)
    b.beam(a(-.645,.14),a(-.645,ceilA-.1),.084,roof?0x384452:0x767976)
    if(roof){
      b.beam(a(-.7,4.29),c(-.7,4.29),.168,0x9eb9bc,.152)
      if(k%2===0)b.beam(a(-.84,4.372),c(-.84,4.372),.158,0xffefbf,.19,-1.71)
      if(k%11===4){
        b.at(...a(-.75,.32),Math.atan2(p.dz,p.dx),()=>{
          b.box(0,1.45,0,1.94,3.14,.32,0x273745)
          b.box(0,1.27,-.18*sign,1.64,2.82,.16,0x788a93)
          b.box(0,3.34,-.06*sign,1.5,.55,.64,0x23daac,-1.61)
          b.box(0,3.34,-.4*sign,.89,.126,.06,0xefffff,-2.5)
          b.box(.39,1.15,-.28*sign,.46,.08,.11,0xe0e8dc)
          b.box(1.53,1.16,0,.74,1.14,.51,0xc73727,-.511)
          b.box(1.53,1.16,-.29*sign,.28,.52,.082,0xeeeece,-.932)
        })
      }
    }
  }
  if(roof){
    const topA=buried?7.82:Math.max(7.82,.195-p.y),topB=buried?7.82:Math.max(7.82,.195-q.y)
    b.face(offset(p,-u-1.45,topA),offset(q,-v-1.45,topB),offset(q,v+1.45,topB),offset(p,u+1.45,topA),0x889187)
    b.face(offset(p,-u,7.664),offset(q,-v,7.664),offset(q,v,7.664),offset(p,u,7.664),0x404d55)
    for(const sign of [-1,1]){
      parallel(b,p,q,w*.4*sign,7.22,.6,.32,0x50595f)
      if(k%5!==3)parallel(b,p,q,w*.4*sign,6.974,.312,.167,0xffefc2,-1.171)
    }
    for(const [r,side,radius] of [[p,-1,u],[q,1,v]] as const){
      if(!buried||e.isUnderground(dist+side*Math.abs(ds)))continue
      b.at(r.x,r.y,r.z,Math.atan2(r.dz,r.dx),()=>{
        const hh=Math.max(8.22,.44-r.y)
        b.box(0,(7.54+hh)/2,0,1.24,hh-7.54,radius*2+3.1,0xaba694)
        b.box(.7*side,7.78,0,.24,.28,radius*2+2,0x475b63)
        for(const sign of [-1,1]){
          b.box(0,hh/2-.217,sign*radius,1.8,hh+.434,1.57,0xbcb5a1)
          b.box(.951*side,3.72,sign*radius,.098,.41,1.28,0xdc6723)
        }
      })
    }
  }
}
interface TrackTile extends XZ {
  e:Link
  start:number
  end:number
  seen:number
  root?:T.Group
  verge?:Verge
  signals:Signal[]
  lifts:T.Object3D[]
  waterways:RiverMotion[]
}
function buildTile(tile:TrackTile,geo:Geography,net:Network,gate:Crossing){
  const {start,end,e}=tile
  const root=tile.root=new T.Group()
  if(e===gate.rail&&start<=polder.track&&end>polder.track)tile.waterways.push(overweg(root,gate))
  const b=new Batch(),ballast=new Batch(),cable=new Batch(),ties=new Instances(sleeperGeo)
  const steps=Math.max(1,Math.ceil((end-start)/6.1))
  const cuts=Array.from({length:steps+1},(_,i)=>start+i*(end-start)/steps)
  for(const side of e.bridges){
    const [a,bound]=side,mid=(a+bound)*.5
    if(start<=mid&&end>mid)tile.waterways.push(crossing(root,b,e,side,geo))
    const breaks=side===e.liftSpan?[a,mid-liftHalf,mid+liftHalf,bound]:[a,bound]
    for(const s of breaks)if(s>start+.01&&s<end-.01){
      const k=cuts.findIndex(x=>Math.abs(x-s)<.33&&x!==start&&x!==end)
      if(k>-1)cuts[k]=s
      else cuts.push(s)
    }
  }
  cuts.sort((a,b)=>a-b)
  const single=e.mode==='single'
  let last:Pose|undefined
  let anchor=0
  for(let i=0;i<cuts.length-1;i++){
    const s=cuts[i],t=cuts[i+1],ds=t-s,d=s+ds*.5,other=e.length-d
    if(ds<.006)continue
    const origin=d<other,st=origin?e.a:e.b
    const approach=Math.min(d,other)
    if(commonStem(e,st,approach)){last=undefined;continue}
    const p=e.point(s),q=e.point(t)
    const bridge=splitBlock(e,d)
    const flyover=e.flyovers.find(([a,b])=>d>=a&&d<=b)
    const canal=viaduct(st,approach,e.port(st))
    const elevated=bridge||canal||flyover
    const four=st.lanes.length>2 && approach<124
    const underground=e.isUnderground(d)
    const wide=e.quad?loop:(four?loop:lane)*(1-smooth(44,124,approach))+smooth(44,124,approach)*(single?0:lane)
    const width=wide+2.32
    const lift=bridge && e.liftSpan && Math.abs(d-(bridge[0]+bridge[1])*.5)<liftHalf
    const part=lift?new Batch():b
    const sl=lift?new Instances(sleeperGeo):ties
    const bed=lift?part:ballast
    const base=elevated?.81:underground?.86:Math.max(1.12,p.y+.22)
    parallel(bed,p,q,0,-.31-base*.5,width*2,base,elevated?0x5c7477:0x978e7b)
    parallel(bed,p,q,0,-.44,width*2-.3,.21,0x645f5d)
    if(flyover){
      for(const k of [-1,1]){
        parallel(part,p,q,k*width,.14,.34,1.1,0xb6b7b0)
        parallel(part,p,q,k*width,.76,.22,.19,0x365866)
      }
      if(Math.abs(s-(flyover[0]+flyover[1])*.5)>28&&i%4===0){
          let room=true
          net.proximity.visit(p.x,p.z,31,r=>{
            if(r.link!==e&&(r.x-p.x)**2+(r.z-p.z)**2<30**2)room=false
          })
          if(room){
            part.cylinder(p.x,(p.y-1.4)*.5,p.z,1.24,p.y-.6,0xadafae,1.35,8)
            parallel(part,p,e.point(s+2),0,-1.54,width*1.62,1.09,0x9c9d96)
          }
      }
    }
    if(!elevated && !underground && approach>55) {
      for(const sign of [-1,1]){
        const z=sign*width
        bed.face(offset(p,z,-.38),offset(q,z,-.38),offset(q,z+sign*1.9,-1.38),offset(p,z+sign*1.9,-1.38),0x818054)
      }
    }
    const splitS=Math.min(124,e.length*.495)
    for(const k of [-1,1]){
      if(single&&approach>splitS&&k===-1)continue
      const draw=(side0:number,side1:number,doTies=true,outer=false)=>{
        const x=e.point(s,e.trackOffset(s,k,side0,side1,outer)),y=e.point(t,e.trackOffset(t,k,side0,side1,outer))
        rails(part,sl,x,y,ds,doTies)
        if(e.wired){
          parallel(lift?part:cable,x,y,0,5.91,.039,.035,wire)
          parallel(lift?part:cable,x,y,.01,6.35,.033,.034,wire)
        }
      }
      draw(k*lane,k*lane)
      if(e.quad){
        draw(k*loop,k*loop,true,true)
        if(approach>44&&approach<splitS){
          draw(k*loop,k*loop,false)
          draw(k*lane,k*lane,false,true)
        }
      }else if(four&&approach<splitS)draw(k*loop,k*loop,approach<splitS-21)
      const reverse=st.edges.some(other=>other.handed!==e.handed)||st.services.some(l=>{
        const j=l.nodes.indexOf(st)
        return j===0||j===l.nodes.length-1||l.links[j-1].port(st)===l.links[j].port(st)
      })
      if(reverse && approach>=43&&approach<splitS &&!single){
        draw(-k*lane,-k*lane,false)
        if(four)draw(-k*loop,-k*loop,false,e.quad)
      }
    }
    if((st.canal&&approach<136)||bridge){
      for(const sign of [-1,1]){
        parallel(part,p,q,sign*width,.44,.084,.1,0xc3c7be)
        parallel(part,p,q,sign*width,-.15,.2,.29,0x485553)
        part.beam(offset(p,sign*width,-.15),offset(p,sign*width,.48),.095,iron)
      }
    }
    const bore=e.tunnels.find(v=>d>=v.lo-10&&d<=v.hi+10)
    const face=st.tunnel?st:e.a.tunnel&&d<346?e.a:e.b.tunnel&&other<346?e.b:st
    if((face.tunnel||bore)&&(underground||p.y<terrain(p.x,p.z)+.91||q.y<terrain(q.x,q.z)+.91)){
      const at=face===e.a?d:other
      const buried=!!bore&&(!face.tunnel||at>95)
      if(at>51||!face.tunnel)tunnel(part,p,q,face,e,face===e.a?ds:-ds,buried?Math.max(134,at):at,underground&&at>60,i,buried,d)
    } else if(bridge) {
      if(e.liftSpan){
        if(lift)truss(part,p,q,width+.13,ds,8.14)
        else for(const k of [-1,1]){
          parallel(part,p,q,k*width,.261,.321,1.481,0x285c5d)
          parallel(part,p,q,k*width,1.021,.369,.161,0x8bad98)
        }
      }
    }else if(e.wired&&approach>119) {
      if((!last || s-anchor>33)&&(gate.rail!==e||Math.abs(s-polder.track)>8.4)){
        post(part,p,width+.31,!single)
        last=p;anchor=s
      }
    }
    if(lift){
      const pl=new T.Group()
      part.add(pl);sl.add(pl)
      root.add(pl)
      tile.lifts.push(pl)
    }
  }
  for(const from of [e.a,e.b]){
    const sign=from===e.a?1:-1
    for(let i=0;i<e.blocks;i++){
      const d=i===0?54:i*e.span-1
      const s=sign===1?d:e.length-d
      if(s<start||s>=end||commonStem(e,from,d))continue
      if(e.liftSpan&&Math.abs(s-(e.liftSpan[0]+e.liftSpan[1])/2)<19)continue
      const pos=e.point(s,sign*e.handed*((i===0||!single?lane:0)+2.03))
      pos.dx*=sign;pos.dz*=sign
      signal(b,tile.signals,pos,e,from,i)
      if(e.quad){
        const outer=e.point(s,sign*e.handed*(loop+2.03))
        outer.dx*=sign;outer.dz*=sign
        signal(b,tile.signals,outer,e,from,i,loop)
      }
    }
  }
  ballast.add(root,undefined,false)
  b.add(root)
  const tieMesh=ties.add(root,undefined,false)
  if(tieMesh)tieMesh.layers.set(DETAIL_LAYER)
  cable.add(root,undefined,false)
}
export class Railway {
  group=new T.Group()
  grid=new Grid<TrackTile>(380)
  active=new Set<TrackTile>()
  lamps=signalGeos.map(g=>{
    const m=new T.InstancedMesh(g,modelMat,1024)
    m.castShadow=false;m.receiveShadow=false;m.frustumCulled=false;m.count=0
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return m
  })
  frame=0
  geo:Geography
  traffic:RoadTraffic
  gate:Crossing
  highways:Highways
  water:T.Material
  constructor(net:Network,scene:T.Scene,geo:Geography,water:T.Material){
    this.geo=geo;this.water=water
    this.traffic=new RoadTraffic(scene)
    this.gate=new Crossing(net)
    this.highways=new Highways(net,geo,this.group)
    for(const l of this.lamps)this.group.add(l)
    for(const e of net.links){
      const count=Math.ceil(e.length/span)
      for(let i=0;i<count;i++){
        const start=i*e.length/count,end=(i+1)*e.length/count
        const {x,z}=e.point((start+end)*.5)
        this.grid.insert(x,z,{x,z,e,start,end,seen:-1,signals:[],lifts:[],waterways:[]})
      }
    }
    scene.add(this.group)
  }
  update(sim:Simulation,rig:CameraRig,life:number,districts:StationDistricts) {
    const center=rig.center
    const frame=++this.frame
    const radius=rig.inside?886:717
    const lampCounts=[0,0,0]
    if(rig.distance<835){
      if((this.gate.center.x-center.x)**2+(this.gate.center.z-center.z)**2<970**2)this.gate.update(sim,life)
      const distance=(t:TrackTile)=>(t.x-center.x)**2+(t.z-center.z)**2
      const visible:TrackTile[]=[]
      this.grid.visit(center.x,center.z,radius,t=>{if(distance(t)<radius*radius)visible.push(t)})
      visible.sort((a,b)=>distance(a)-distance(b))
      let added=0
      for(const t of visible){
        if(!t.root){
          const dSq=distance(t)
          if(added>=1&&(dSq>320**2||!canStreamBuild(false)))continue
          const t0=performance.now()
          buildTile(t,this.geo,sim.net,this.gate)
          added++
          t.verge=makeVerge(t.root!,sim.net,this.geo,this.water,t.e,t.start,t.end)
          this.group.add(t.root!)
          this.active.add(t)
          recordStreamBuild(t0)
        }
        t.seen=frame
        t.root!.visible=true
        for(const sig of t.signals){
          const cur=sim.signal(sig.e,sig.from,sig.block,sig.bay)
          const lm=this.lamps[cur],idx=lampCounts[cur]
          if(idx<lm.instanceMatrix.count){
            lm.setMatrixAt(idx,sig.mats[cur])
            lampCounts[cur]=idx+1
          }
        }
        for(const update of t.waterways)update(sim)
        if(t.lifts.length){
          const h=liftHeight(sim,t.e)
          for(const part of t.lifts)part.position.y=h
        }
      }
    }
    for(let i=0;i<3;i++){
      const lm=this.lamps[i],n=lampCounts[i]
      lm.count=n;lm.visible=n>0
      if(n){
        lm.instanceMatrix.clearUpdateRanges()
        lm.instanceMatrix.addUpdateRange(0,n*16)
        lm.instanceMatrix.needsUpdate=true
      }
    }
    for(const t of this.active){
      if(t.seen===frame)continue
      t.root!.visible=false
      if(t.seen<frame-184||this.active.size>43){
        release(t.root!);t.root=undefined;t.verge=undefined;t.signals=[];t.lifts=[];t.waterways=[];this.active.delete(t)
      }
    }
    this.highways.update(rig)
    this.traffic.update(this.active,life,rig,sim.weather.wind,this.highways.visible,districts,this.gate)
  }
}

