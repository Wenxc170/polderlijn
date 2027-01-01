import * as T from 'three'
import { Batch, Instances, modelMat, DETAIL_LAYER, canStreamBuild, recordStreamBuild, type Pt, release, labelTexture, placard } from './kit.ts'
import { lane, loop, bypass, Link, Network, type Station } from '../core/network.ts'
import { clamp, Grid, KM, mix, smooth, terrain, type Pose, type XZ } from '../core/math.ts'
import { Simulation } from '../core/sim.ts'
import type { CameraRig } from '../view/camera.ts'
import { makeVerge, RoadTraffic, type Verge } from './roadside.ts'
import { Highways,nearHighways } from './highways.ts'
import {RoadHorizon} from './roadHorizon.ts'
import { Crossing, polder } from '../core/crossing.ts'
import { overweg } from './overweg.ts'
import { ringvaart } from './aqueduct.ts'
import type { StationDistricts } from './district.ts'
import type { Geography } from './geography.ts'
import {hasFoyer,concourseY} from '../core/concourse.ts'
import {wells} from './foyer.ts'
import {perforatedSlab} from './berlin.ts'
import { crossing, liftHalf, liftHeight, type RiverMotion } from './bridges.ts'
import {bankEdges} from '../core/stationDesign.ts'
import { clearSide,fouls,railExtent } from '../core/gauge.ts'

const sleeper=new Batch()
sleeper.box(0,-.247,0,.235,.18,2.83,0x908b81,0,false)
const sleeperGeo=sleeper.geometry(true)
const plank=new Batch()
plank.slab(0,-.157,0,.235,2.83,0x908b81)
const plankGeo=plank.geometry(true)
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
// Use the same normal and width on both sides of every joint, rather
// than terminating a rectangular beam at the angle of each chord.
// The difference is especially visible under a curving elevated turnout.
function trackBed(b:Batch,p:Pose,q:Pose,w:number,v:number,top:number,h:number,col:number){
  const a=offset(p,w,top),d=offset(p,-w,top),e=offset(q,w,top),f=offset(q,-w,top)
  const bottom=top-h
  const l=offset(p,w,bottom),r=offset(p,-w,bottom),u=offset(q,w,bottom),t=offset(q,-w,bottom)
  b.face(a,e,f,d,col)
  b.face(l,u,e,a,col,0,.93)
  b.face(t,r,d,f,col,0,.93)
  b.face(r,l,a,d,col,0,.93)
  b.face(u,t,f,e,col,0,.93)
  b.face(r,t,u,l,col)
}
function post(b:Batch,p:Pose,wide:number,both=true,quad=false){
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
    for(const z of quad?[lane,-lane,loop,-loop]:both?[lane,-lane]:[0]){
      b.box(0,6.75,z+.51,.13,.97,.11,iron)
      b.box(0,6.73,z+.51,.25,.44,.24,0x4d5249)
      b.beam([0,6.38,z+.5],[0,5.94,z],.077,iron)
    }
  })
}
function rails(b:Batch,ties:Instances,p:Pose,q:Pose,distance:number,doTies:boolean){
  for(const z of [-.758,.758]){
    // Share the rail cross-section at each sample. Separate capped bars
    // made hairline gaps on curves and drew many invisible end faces.
    const l=z-.067,r=z+.067
    b.face(offset(p,l,.009),offset(q,l,.009),offset(q,r,.009),offset(p,r,.009),0xd8d2bc)
    for(const s of [l,r])b.face(offset(p,s,.009),offset(q,s,.009),offset(q,s,-.188),offset(p,s,-.188),0x66574d)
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
// HSL-Zuid has cab signalling. The blue marker identifies the block
// boundary and a pair of transponders sits between the rails.
function stopMarker(b:Batch,p:Pose){
  b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx),()=>{
    b.box(0,-.042,-.16,.76,.59,.88,0x9ca5a2)
    b.box(0,1.96,0,.135,3.68,.135,0x828e92)
    b.box(0,3.76,0,.135,.99,.96,0xf2f4ef)
    b.box(-.076,3.76,0,.035,.901,.87,0x074aa3)
    b.face([-.099,3.46,.324],[-.099,4.06,.324],[-.099,3.76,-.355],null,0xffd019)
    b.box(0,3.03,0,.146,.28,.64,0xe2ebec)
    for(const d of [-4,-1.5])b.box(d,-.09,-2.66,.48,.162,.74,0xd0ab39)
  })
}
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
  return st.canal&&side>0&&p>70&&p<124
}
function splitBlock(e:Link,s:number) {
  for(const [a,b]of e.bridges)if(s>a&&s<b)return [a,b]
  return undefined
}
function commonStem(e:Link,st:Station,d:number) {
  if(d>=e.lead(st))return false
  // Draw a shared fan once, using the most complete route at this end.
  // Prefer the four-track layout over a branch which loses its outer pair.
  let master=e
  for(const root of st.edges)for(const link of root.variants?.values()||[root]){
    if(link.floor(st)!==st||link.port(st)!==e.port(st))continue
    if(link.quad!==master.quad?link.quad:link.id<master.id)master=link
  }
  return master!==e
}
// At a tunnel junction the two inner walls end at the point where the
// bores overlap. Keep the outside walls and a continuous common ceiling.
function sharedBore(st:Station,e:Link,dist:number,halfWidth:number,sign:number){
  if(!st.tunnel||st.edges.length<=2||dist>355)return false
  const side=e.floorA===st?1:-1
  const p=e.point(side===1?dist:e.length-dist)
  // Compare the edges of the excavations, not the tracks. In a fan
  // a narrow pair can run outward while still inside a four-track box.
  const x=p.x-p.dz*halfWidth*sign,z=p.z+p.dx*halfWidth*sign
  for(const root of st.edges)for(const link of root.variants?.values()||[root]){
    if(link===e||link.floor(st)!==st||link.port(st)!==e.port(st))continue
    const dir=link.floorA===st?1:-1
    // Project the lip onto the other curve, including the length gained
    // on the outside of the bend. A centreline chainage can differ by
    // several metres between the two branches.
    let s=dir===1?dist:link.length-dist
    if(s<=0||s>=link.length)continue
    let q=link.point(s)
    s+=(x-q.x)*q.dx+(z-q.z)*q.dz
    if(s<=0||s>=link.length)continue
    q=link.point(s)
    if(Math.abs(q.y-p.y)>6.48||link.isUnderground(s)!==e.isUnderground(side===1?dist:e.length-dist))continue
    const r=Math.max(link.quad?16.34:0,st.tunnelRadius(dir===1?s:link.length-s))
    const depth=r-Math.hypot(x-q.x,z-q.z)
    if(depth>.083||depth>=-.083&&(link.quad!==e.quad?link.quad:link.id<e.id))return true
  }
  return false
}
// The bored tube under the Groene Hart has a dividing wall with escape
// doors every 144 m. The cut-and-cover Rotterdam box has a flat ceiling.
function hslLining(b:Batch,e:Link,p:Pose,q:Pose,d:number,length:number,k:number){
  const tube=e.tunnels.find(v=>d>=v.a&&d<=v.b)!
  const round=tube.name==='Groene Harttunnel'
  const from=d-length/2,to=d+length/2
  const spacing=KM*(round?.144:.21)
  const door=tube.a+(Math.floor((from-tube.a)/spacing)+1)*spacing
  b.face(offset(p,-.246,-1),offset(q,-.246,-1),offset(q,-.246,7.72),offset(p,-.246,7.72),0x747f84)
  b.face(offset(q,.246,-1),offset(p,.246,-1),offset(p,.246,7.72),offset(q,.246,7.72),0x747f84)
  for(const side of [-1,1]){
    parallel(b,p,q,side*.27,1.86,.07,.101,0xe5d49b,-.42)
    parallel(b,p,q,side*.32,.06,.36,.33,0x4c5357)
    parallel(b,p,q,side*.262,5.06,.086,.136,0x36414b)
    if(round){
      const z=(n:number)=>side*(6.712-2.96*n*n)
      const pt=(r:Pose,n:number)=>offset(r,z(n),4.56+3.104*n)
      for(let j=0;j<4;j++){
        const f=j/4,g=f+.25
        b.face(pt(p,f),pt(q,f),pt(q,g),pt(p,g),j<2?0x57636c:0x49545e)
        if(k%2===0)b.beam(pt(p,f),pt(p,g),.068,0x394958)
      }
    }
  }
  if(door<=to&&door<tube.b-3){
    const r=e.point(door)
    b.at(r.x,r.y,r.z,Math.atan2(r.dz,r.dx),()=>{
      b.box(0,1.59,0,2.04,3.17,.635,0x32444c)
      b.box(0,1.56,0,1.73,2.79,.67,0x277e77)
      b.box(0,1.45,0,1.33,.102,.718,0xe7ebd5)
      b.box(0,3.59,0,1.4,.6,.77,0x28dda1,-1.63)
      b.box(0,3.59,0,.91,.129,.81,0xf6fff9,-2)
      for(const x of [-.94,.94])b.box(x,3.65,0,.12,1.23,.706,0xb8cfb9,-.58)
    })
  }
}

// Surface details sit on the covered side of the opening, clear of the
// trench, rails and overhead equipment. The ventilation grilles face out.
function hslHouse(b:Batch,side:number,hh:number){
  b.at(-side*7.9,hh,0,side<0?0:Math.PI,()=>{
    b.box(0,-.6,0,14.3,1.44,16.57,0xa6aaa4)
    b.box(0,1.64,0,11.8,3.18,14.12,0x8f9998)
    b.box(0,3.35,0,12.32,.29,14.66,0xede8d6)
    b.box(0,3.51,0,11.5,.12,13.84,0x637273)
    b.box(-5.93,1.6,0,.19,2.88,13.41,0x273e4c)
    for(let j=0;j<8;j++)b.box(-6.07,.44+j*.326,0,.232,.083,13.32,0x76908e)
    for(const z of [-6.74,-1.4,1.4,6.74])b.box(-6.18,1.62,z,.28,3.2,.26,0xe2e1d5)
    for(const z of [-3.9,3.9]){
      b.box(1.48,3.98,z,5.53,.88,4.2,0x455761)
      for(let i=0;i<5;i++)b.box(i*.91-.39,4.43,z,.66,.15,4.33,0x9caba6)
    }
    for(const s of [-1,1]){
      b.box(0,2,s*7.11,10.96,1.23,.2,0x234052)
      for(let j=0;j<7;j++)b.box(j*1.7-5.11,1.97,s*7.26,.097,1.47,.11,0xb7c1c1)
    }
    b.cylinder(4.42,6.3,5.75,.078,6.02,0x555e63)
    b.cylinder(4.42,9.4,5.75,.153,.25,0xf6452f,.153,8,-1.16)
  })
}
function tunnel(root:T.Group,b:Batch,p:Pose,q:Pose,st:Station,e:Link,ds:number,d:number,roof:boolean,k:number,buried=false,dist=0,net?:Network){
  const hsl=buried&&e.code==='HFD–RTD'
  const radius=(m:number)=>Math.max(e.quad?16.34:0,st.tunnelRadius(m))
  const u=buried?e.boreRadius(dist-Math.abs(ds)/2):radius(d-ds/2)
  const v=buried?e.boreRadius(dist+Math.abs(ds)/2):radius(d+ds/2)
  const w=(u+v)*.5
  if(st.tunnel&&st.edges.length>2&&d<301){
    b.face(offset(p,-u-7,-1.16),offset(q,-v-7,-1.16),offset(q,v+7,-1.16),offset(p,u+7,-1.16),0x514e47)
  }
  b.face(offset(p,-u-1.2,-.6),offset(q,-v-1.2,-.6),offset(q,v+1.2,-.6),offset(p,u+1.2,-.6),0x444949)
  for(const sign of [-1,1]){
    const ceil=buried?7.76:7.81
    const floorA=-1,floorB=-1
    // Uphill and downhill sides of a cutting need different heights.
    let ceilA=roof?ceil:Math.max(1,terrain(p.x-p.dz*u*sign,p.z+p.dx*u*sign)+.563-p.y)
    let ceilB=roof?ceil:Math.max(1,terrain(q.x-q.dz*v*sign,q.z+q.dx*v*sign)+.563-q.y)
    // Beside a ramp the retaining wall stops at street level. A full
    // eight-metre test punched holes under bridges (notably München Ost).
    if(!buried&&sharedBore(st,e,d,w,sign))continue
    if(net){
      const free=(h:number)=>clearSide(net,e,dist,p,q,w*sign,1.031+Math.abs(u-v)*.5,h,-.83)
      let hi=Math.max(ceilA,ceilB)
      if(!free(hi)){
        // Omit a wall only at a true junction. Under a crossing keep the
        // wall up to the bridge soffit even when the coping does not fit.
        let lo=roof?6.59:.86
        if(!free(lo))continue
        for(let i=0;i<6;i++){
          const mid=(hi+lo)/2
          if(free(mid))lo=mid
          else hi=mid
        }
        ceilA=Math.min(ceilA,lo)
        ceilB=Math.min(ceilB,lo)
      }
    }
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
      if(!hsl&&k%11===4){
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
    const twin=e.code==='BREG–DAH'
    if(hsl)hslLining(b,e,p,q,dist,Math.abs(ds),k)
    if(twin){
      // The Aachen crossing has two separate bores. Keep the compressed
      // parallel alignment and split the lining between the two tracks.
      parallel(b,p,q,0,3.48,.53,7.96,0x43494f)
      for(const k of [-1,1]){
        parallel(b,p,q,k*.31,1.06,.103,.196,0xe6d9a4)
        for(const [z1,z2,y1,y2] of [[.24,1.42,5.63,7.58],[5.34,6.78,7.58,5.28]]){
          b.face(offset(p,k*z1,y1),offset(q,k*z1,y1),offset(q,k*z2,y2),offset(p,k*z2,y2),0x58585a)
        }
      }
    }
    b.face(offset(p,-u-1.45,7.82),offset(q,-v-1.45,7.82),offset(q,v+1.45,7.82),offset(p,u+1.45,7.82),0x889187)
    b.face(offset(p,-u,7.664),offset(q,-v,7.664),offset(q,v,7.664),offset(p,u,7.664),0x404d55)
    for(const sign of [-1,1]){
      parallel(b,p,q,w*.4*sign,7.22,.6,.32,0x50595f)
      if(k%5!==3)parallel(b,p,q,w*.4*sign,6.974,.312,.167,0xffefc2,-1.171)
    }
    for(const [r,side,radius] of [[p,-1,u],[q,1,v]] as const){
      const at=dist+side*Math.abs(ds)*.5
      const bore=buried&&e.tunnels.find(t=>Math.abs((side<0?t.a:t.b)-at)<.02)
      const mouth=e.mouth&&(side<0?e.floorB:e.floorA).tunnel&&Math.abs(e.mouth.edge-at)<.02
      if(!bore&&!mouth)continue
      const angle=Math.atan2(r.dz,r.dx),hh=Math.max(9.07,terrain(r.x,r.z)+.52-r.y)
      const cut=bore&&(hsl||twin||bore.name==='Tunnel de Soumagne'||e.a.country==='DE')
      if(cut){
        const tex=labelTexture(512,80,g=>{
          g.fillStyle=twin?'#203752':'#19524c';g.fillRect(0,0,512,80)
          g.strokeStyle='#eef5ee';g.lineWidth=3;g.strokeRect(3,3,506,74)
          g.fillStyle='#fff';g.textAlign='center';g.font='bold 48px Arial'
          g.fillText(bore!.name,256,57,490)
        })
        placard(root,tex,r.x+.69*r.dx*side,r.y+8.474,r.z+.69*r.dz*side,6.17,.96,angle-side*Math.PI/2)
      }
      b.at(r.x,r.y,r.z,angle,()=>{
        if(hsl){
          b.box(.075*side,3.51,0,.8,8.12,.64,0xa8aeaa)
          b.box(.512*side,2.17,0,.132,.64,.63,0xf9eaa2,-.7)
          if(bore&&bore.name==='Groene Harttunnel')hslHouse(b,side,hh)
        }
        b.box(0,(7.54+hh)/2,0,1.24,hh-7.54,radius*2+3.1,twin?0x846654:0xaba694)
        b.box(0,hh+.075,0,1.85,.202,radius*2+3.57,0xc1bbaa)
        if(cut)for(let i=-8;i<=8;i+=2)b.box(0,hh+.69,i,.065,1.19,.061,0x435060)
        if(cut)for(const y of [.65,1.27])b.box(0,hh+y,0,.068,.062,16.1,0x435060)
        if(twin){
          b.box(.04*side,3.65,0,1.65,8,.73,0xb8afa1)
          for(const k of [-1,1])for(let j=0;j<10;j++){
            const arc=(f:number,h:number):Pt=>[.84*side,5.09+Math.sin(f*Math.PI/10)*(2.34+h),k*(3.47-Math.cos(f*Math.PI/10)*(3.14+h))]
            const a=arc(j,0),c=arc(j+1,0)
            b.face(a,c,[c[0],7.61,c[2]],[a[0],7.61,a[2]],0x514643)
            b.beam(arc(j,.17),arc(j+.98,.17),.39,j%2?0xbfb7a1:0xa89f8c,.32)
          }
        }
        b.box(.7*side,7.78,0,.24,.28,radius*2+2,0x475b63)
        for(const sign of [-1,1]){
          const x=r.x-r.dz*sign*radius,z=r.z+r.dx*sign*radius
          if(net&&fouls(net,x,r.y,z,1.36,hh,-.52,e))continue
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
  sleepers?:T.InstancedMesh
  wires?:T.Mesh
  fixtures?:T.Mesh
  covered?:boolean
  signals:Signal[]
  lifts:T.Object3D[]
  waterways:RiverMotion[]
}
// Keep a plain lining behind the detailed concourse. In a compact city
// only one of two neighbouring districts may be in memory, but a cab can
// already see both stations. Tie the lining to the track's own lifetime.
function stationLining(b:Batch,e:Link,st:Station){
  if(!st.tunnel||st.below&&!st.annex&&['BFN','DBHBF'].includes(st.code)||bankEdges(st)[0]!==e)return
  const r=st.tunnelRadius(0)+.91
  b.at(st.x,st.y,st.z,Math.atan2(st.axis.z,st.axis.x),()=>{
    for(const k of [-1,1])b.box(0,3.54,k*r,113.62,9.97,.302,0x596467)
    b.box(0,-1.321,0,113.62,.34,2*r+.37,0x46484a)
    // The track tile remains visible inside the detailed station. Its
    // safety lining must have the same openings as the station floor,
    // including the low mezzanines at Hamburg and Harburg.
    if(hasFoyer(st)){
      const top=Math.min(8.092,concourseY(st)-st.y-.137)
      if(st.code!=='DKFKB')perforatedSlab(b,top,.229,[-56.81,56.81,-r-.185,r+.185],wells(st),0x3a454b)
    }else if(st.code!=='DKFKB')b.box(0,7.978,0,113.62,.229,2*r+.37,0x3a454b)
    for(const k of [-1,1]){
      if(bankEdges(st).some(l=>l.port(st)===k))continue
      b.box(55.817*k,3.438,0,.408,9.07,2*r+.37,0x596467)
    }
  })
}
export function buildTile(tile:TrackTile,geo:Geography,net:Network,gate:Crossing){
  const {start,end,e}=tile
  const root=tile.root=new T.Group()
  if(e===gate.rail&&start<=polder.track&&end>polder.track)tile.waterways.push(overweg(root,gate))
  const b=new Batch(),ballast=new Batch(),cable=new Batch(),ties=new Instances(sleeperGeo)
  if(!start)stationLining(b,e,e.floorA)
  if(end>=e.length-.01)stationLining(b,e,e.floorB)
  const steps=Math.max(1,Math.ceil((end-start)/6.1))
  const cuts=Array.from({length:steps+1},(_,i)=>start+i*(end-start)/steps)
  // Start the roof at the same cross-section as the ground opening.
  const portals=e.tunnels.flatMap(t=>[t.a,t.b])
  for(const from of [e.floorA,e.floorB]){
    const start=e.switchStart(from),end=e.switchEnd()
    for(const cut of [e.lead(from),start,mix(start,end,.39),mix(start,end,.61),end])
      portals.push(from===e.floorA?cut:e.length-cut)
    if(from.code==='ASD'||from.code==='BFN'||from.raisedConcourse||from.deck||from.crossingDeck&&from===from.main){
      const len=from.code==='ASD'?55.9:from.raisedConcourse||from.deck||from.crossingDeck&&from===from.main?50:51.7
      portals.push(from===e.floorA?len:e.length-len)
    }
  }
  if(e.mouth)portals.push(e.mouth.edge)
  for(const s of portals){
    if(s>start+.01&&s<end-.01){
      const i=cuts.findIndex(x=>Math.abs(x-s)<1.1&&x!==start&&x!==end)
      if(i<0)cuts.push(s)
      else cuts[i]=s
    }
  }
  for(const side of e.bridges){
    const [a,bound]=side,mid=(a+bound)*.5
    if(start<=mid&&end>mid)tile.waterways.push(crossing(root,b,e,side,geo,net))
    const breaks=side===e.liftSpan?[a,mid-liftHalf,mid+liftHalf,bound]:[a,bound]
    for(const s of breaks)if(s>start+.01&&s<end-.01){
      const k=cuts.findIndex(x=>Math.abs(x-s)<.33&&x!==start&&x!==end)
      if(k>-1)cuts[k]=s
      else cuts.push(s)
    }
  }
  cuts.sort((a,b)=>a-b)
  const single=e.mode==='single'
  const south=e.code==='HFD–RTD'
  const masts:number[]=[]
  let last:Pose|undefined
  let anchor=0
  for(let i=0;i<cuts.length-1;i++){
    const s=cuts[i],t=cuts[i+1],ds=t-s,d=s+ds*.5,other=e.length-d
    if(ds<.006)continue
    const origin=d<other,st=origin?e.floorA:e.floorB
    const approach=Math.min(d,other)
    if(commonStem(e,st,approach)){last=undefined;continue}
    const p=e.point(s),q=e.point(t)
    const bridge=splitBlock(e,d)
    const flyover=(!st.deck||approach>=50)&&e.flyovers.find(([a,b])=>d>=a&&d<=b)
    const canal=viaduct(st,approach,e.port(st))
    const arcade=!bridge&&!flyover&&st.onArches&&p.y-terrain(p.x,p.z)>3.8
    const elevated=bridge||canal||flyover||arcade
    const four=st.runningLanes.length>2 && approach<124
    const underground=e.isUnderground(d)
    const leftWidth=railExtent(e,s)+2.43,rightWidth=railExtent(e,t)+2.43
    const width=Math.max(leftWidth,rightWidth),wide=width-2.43
    const lift=bridge && e.liftSpan && Math.abs(d-(bridge[0]+bridge[1])*.5)<liftHalf
    const part=lift?new Batch():b
    const sl=lift?new Instances(sleeperGeo):ties
    const bed=lift?part:ballast
    const base=elevated?.81:underground?.86:Math.max(1.12,p.y-terrain(p.x,p.z)+.22)
    // These halls supply a continuous deck with actual openings for stairs.
    if(!(st.code==='ASD'&&approach<55.9||st.code==='BFN'&&st.main.lower&&approach<51.7||
         (st.raisedConcourse||st.deck||st.crossingDeck&&st===st.main)&&approach<50)){
      // Ballast continues over the bridge. Only the fascia and soffit
      // change material, so the deck no longer paints a blue rectangle
      // across a brown switch fan each time it leaves an embankment.
      trackBed(bed,p,q,leftWidth,rightWidth,-.48,Math.max(.31,base-.17),elevated?0x7d8c8e:0x827b6b)
      trackBed(bed,p,q,leftWidth-.087,rightWidth-.087,-.31,.18,0x80776c)
    }
    if(arcade&&approach>58){
      for(const k of [-1,1]){
        parallel(part,p,q,k*width,-.895,.26,1.14,0x804b38)
        parallel(part,p,q,k*width,-.422,.362,.237,0xc3ae93)
      }
      if(i%2===0){
        const floor=terrain(p.x,p.z)-.19,h=p.y-floor-1.145
        for(const j of [-1,1]){
          const [x,,z]=offset(p,j*(width-1.173),0)
          if(fouls(net,x,floor,z,1.82,h))continue
          part.at(x,floor,z,Math.atan2(p.dz,p.dx),()=>{
            part.box(0,h*.5,0,1.872,h,1.794,0x904e39)
            part.box(0,.511,0,2.341,1.021,2.267,0x695948)
            part.box(0,h-.578,0,3.96,1.19,2.041,0xb39878)
            for(const k of [-1,1])part.beam([0,h-1.864,0],[k*3.916,h-.531,0],.94,0x934f39,1.621)
          })
        }
      }
    }
    if(flyover&&!bridge){
      const bleiswijk=south&&d/e.length>.62&&d/e.length<.79
      const blijdorp=south&&d/e.length>.95||e.code==='RTN–RTD'
      for(const k of [-1,1]){
        if(!clearSide(net,e,d,p,q,k*width,.37))continue
        parallel(part,p,q,k*width,.14,.34,1.1,0xb6b7b0)
        parallel(part,p,q,k*width,.76,.22,.19,0x365866)
        if(blijdorp){
          parallel(part,p,q,k*(width-.21),-.954,.76,1.04,0xcdc9bd)
          parallel(part,p,q,k*width,1.326,.162,1.04,0x8ea4a6)
          for(const u of [0,.5]){
            const [x,y,z]=offset(e.point(s+u*ds),k*width)
            part.box(x,y+1.17,z,.136,1.58,.218,0xe9e4d3)
          }
          parallel(part,p,q,k*width,1.906,.226,.13,0x415769)
        }
        if(bleiswijk){
          parallel(part,p,q,k*(width-.31),-.787,1.02,1.19,0xe0dbcb)
          parallel(part,p,q,k*(width-.74),-1.41,.58,.61,0x969793)
          parallel(part,p,q,k*width,.487,.082,.068,0x536a73)
          for(const u of [0,.5]){
            const [x,y,z]=offset(e.point(s+u*ds),k*width)
            part.box(x,y+.624,z,.109,.48,.112,0x3a5764)
          }
        }
      }
      if(blijdorp){
        const pier=flyover[0]+9.5+19*Math.ceil((s-flyover[0]-9.5)/19)
        if(pier<t){
          const m=e.point(pier),floor=terrain(m.x,m.z),h=m.y-floor
          if(!fouls(net,m.x,floor,m.z,4.82,h-2.1))part.at(m.x,m.y,m.z,Math.atan2(m.dz,m.dx),()=>{
            part.box(0,-1.42,0,2.18,.76,width*1.86,0xb7b6ad)
            for(const k of [-1,1]){
              part.box(0,-(h+1.66)*.5,k*2.62,1.46,h-1.66,2.11,0xc2bdaf)
              part.box(0,-h+.24,k*2.62,2.1,.64,2.71,0x908e85)
            }
          })
        }
      }else if(bleiswijk){
        // The real precast spans are carried by twin-column portals
        // at 33 m centres. Keep the lower Gouda line free of piers.
        const pier=Math.ceil(s/33)*33
        if(pier<t){
          const m=e.point(pier),floor=terrain(m.x,m.z),h=m.y-floor
          if(h>3.24&&!fouls(net,m.x,floor,m.z,5.4,h-2.38)&&!nearHighways(net,m.x,m.z,5.4).length){
            part.at(m.x,m.y,m.z,Math.atan2(m.dz,m.dx),()=>{
              part.box(0,-1.598,0,1.87,.974,width*1.965,0xc3c4ba)
              part.box(0,-2.11,0,2.687,.46,width*1.965,0xb3b1a6)
              for(const k of [-1,1]){
                const a=k*(width-2.22)
                part.cylinder(0,-(h+2.32)*.5,a,.866,h-1.97,0xb0b1a6,.88,10)
                part.box(0,-h+.18,a,2.26,.79,2.36,0x938f81)
              }
            })
          }
        }
      }else if(Math.abs(s-(flyover[0]+flyover[1])*.5)>28&&i%4===0){
          let room=true
          net.proximity.visit(p.x,p.z,31,r=>{
            if(r.link!==e&&(r.x-p.x)**2+(r.z-p.z)**2<30**2)room=false
          })
          if(room){
            const floor=terrain(p.x,p.z)
            part.cylinder(p.x,(p.y-1.4+floor)*.5,p.z,1.24,Math.max(.5,p.y-floor-.6),0xadafae,1.35,8)
            parallel(part,p,e.point(s+2),0,-1.54,width*1.62,1.09,0x9c9d96)
          }
      }
    }
    if(!elevated && !underground && approach>55) {
      for(const sign of [-1,1]){
        const z=sign*width
        if(e.causeway){
          // Ballast, narrow inspection path, turf and stone revetment.
          for(const [l,r,h,k,c] of [[0,1.16,-.38,-.67,0x888573],[1.16,3.1,-.67,-.7,0xbab39c],[3.1,6.8,-.7,-1.52,0x819044],[6.8,10.7,-1.52,-2.53,0x869959],[10.7,16,-2.53,-4.25,0x716f5e]]){
            bed.face(offset(p,z+sign*l,h),offset(q,z+sign*l,h),offset(q,z+sign*r,k),offset(p,z+sign*r,k),c)
          }
          if(approach>132&&i%4===0){
            const [x,y,w]=offset(p,z+sign*3.55,-.21)
            part.box(x,y,w,.18,1.24,.18,0xe8e7d9)
            part.box(x,y+.29,w,.19,.28,.19,0x283532)
          }
        }else{
          const u=sign*leftWidth,v=sign*rightWidth
          bed.face(offset(p,u,-.39),offset(q,v,-.39),offset(q,v+sign*1.62,-1.37),offset(p,u+sign*1.62,-1.37),0x89865e)
        }
      }
    }
    const splitS=e.switchEnd(),begin=e.switchStart(st)
    const drawn=d>splitS&&other>splitS?undefined:new Set<number>()
    for(const k of [-1,1]){
      if(single&&approach>splitS&&k===-1)continue
      const draw=(side0:number,side1:number,doTies=true,outer=false)=>{
        const from=e.trackOffset(s,k,side0,side1,outer),to=e.trackOffset(t,k,side0,side1,outer)
        if(drawn){
          // All routes using this interval of a switch share the same
          // sleepers, rails and overhead wires, including the facing move.
          const id=Math.round(from*1000)*65536+Math.round(to*1000)
          if(drawn.has(id))return
          drawn.add(id)
        }
        const x=e.point(s,from),y=e.point(t,to)
        // A darker strip of compacted stone follows each pair, including
        // through a switch throat. Keep one bed underneath the crossing.
        if(!underground&&!e.scenic&&doTies&&(!st.deck||approach>=50)&&(!south||approach<=180)){
          bed.face(offset(x,-1.718,-.289),offset(y,-1.718,-.289),offset(y,1.718,-.289),offset(x,1.718,-.289),0x706960)
        }
        if(south&&approach>180&&doTies)parallel(bed,x,y,0,-.324,3.32,.156,0xb5b5aa)
        if(e.scenic){
          // Embedded rail slab is part of the street model. No sleepers,
          // catenary, signals or moving stock on dedicated tram sections.
          parallel(bed,x,y,0,-.172,3.63,.261,0x9b9c92)
          rails(bed,sl,x,y,ds,false)
          return
        }
        rails(bed,sl,x,y,ds,doTies)
        if(e.rack&&doTies&&!(approach>38&&approach<splitS+4)){
          parallel(bed,x,y,0,.002,.159,.113,0x524a45)
          const count=Math.ceil(ds/.387)
          for(let j=0;j<count;j++){
            const f=(j+.5)/count
            sl.put(mix(x.x,y.x,f),mix(x.y,y.y,f)+.175,mix(x.z,y.z,f),Math.atan2(y.z-x.z,y.x-x.x),.57,.43,.052)
          }
        }
        const conductor=e.mixedPower?outer:e.thirdRail
        if(conductor&&doTies&&(approach<41||approach>splitS+3)){
          // The cover board and the conductor rail end before points.
          const z=k*1.272
          if(!clearSide(net,e,d,x,y,z,.18,.24,-.05,true))return
          parallel(part,x,y,z,.082,.148,.148,0x424b54)
          parallel(part,x,y,z,.183,.264,.067,0xcebfa2)
        }else if(!conductor&&e.overhead){
          const c=lift?part:cable
          for(const h of [5.91,6.35]){
            c.face(offset(x,-.021,h),offset(y,-.021,h),offset(y,.021,h),offset(x,.021,h),wire)
            c.face(offset(x,0,h-.019),offset(y,0,h-.019),offset(y,0,h+.019),offset(x,0,h+.019),wire)
          }
        }
      }
      if(st.fastPair&&approach<splitS){
        draw(k*bypass,k*bypass)
        if(e.quad&&approach>=begin)draw(k*bypass,k*bypass,false,true)
      }
      draw(k*lane,k*lane,!st.fastPair||approach<begin||approach>=splitS||!e.quad)
      if(e.quad){
        draw(k*loop,k*loop,true,true)
        if(approach>=begin&&approach<splitS){
          draw(k*loop,k*loop,false)
          draw(k*lane,k*lane,false,true)
        }
      }else if(four&&approach<splitS)draw(k*loop,k*loop,approach<splitS-21)
      if(e.scenic)continue
      const reverse=st.turnbacks>0||st.edges.length>2||st.edges.some(other=>other.handed!==e.handed)||st.services.some(l=>{
        const j=l.nodes.indexOf(st.main)
        return j<=0||j===l.nodes.length-1||l.links[j-1].port(st)===l.links[j].port(st)
      })
      if(reverse && approach>=begin&&approach<splitS &&!single){
        draw(-k*lane,-k*lane,false)
        if(four){
          draw(-k*loop,-k*loop,false)
          if(e.quad){
            draw(-k*lane,-k*lane,false,true)
            draw(-k*loop,-k*loop,false,true)
          }
        }
      }
    }
    if((st.canal&&approach<136)||arcade||bridge){
      for(const sign of [-1,1]){
        if(!clearSide(net,e,d,p,q,sign*width))continue
        parallel(part,p,q,sign*width,.44,.084,.1,0xc3c7be)
        parallel(part,p,q,sign*width,-.15,.2,.29,0x485553)
        part.beam(offset(p,sign*width,-.15),offset(p,sign*width,.48),.095,iron)
      }
    }
    const bore=e.tunnels.find(v=>d>=v.lo-10&&d<=v.hi+10)
    const face=st.tunnel?st:e.floorA.tunnel&&d<(e.mouth?.end??346)?e.floorA:e.floorB.tunnel&&d>(e.mouth?.end??e.length-346)?e.floorB:st
    if((face.tunnel||bore)&&(underground||p.y<terrain(p.x,p.z)+.91||q.y<terrain(q.x,q.z)+.91)){
      const at=face===e.floorA?d:other
      const buried=!!bore&&(!face.tunnel||at>95)
      if(at>51||!face.tunnel)tunnel(root,part,p,q,face,e,face===e.floorA?ds:-ds,buried?Math.max(134,at):at,underground&&(at>60||!!e.mouth),i,buried,d,net)
    } else if(bridge) {
      if(e.liftSpan){
        if(lift)truss(part,p,q,width+.13,ds,8.14)
        else for(const k of [-1,1]){
          if(!clearSide(net,e,d,p,q,k*width,.35))continue
          parallel(part,p,q,k*width,.261,.321,1.481,0x285c5d)
          parallel(part,p,q,k*width,1.021,.369,.161,0x8bad98)
        }
      }
    }else if(!e.scenic&&e.overhead&&approach>119) {
      if((!last || s-anchor>33)&&(gate.rail!==e||Math.abs(s-polder.track)>8.4)){
        const w=width+.31
        // A portal's cross-beam also spans the space between its feet.
        // An adjacent ramp can climb into that space without touching
        // either column. Share the catenary on that part of the turnout.
        if(!fouls(net,p.x,p.y,p.z,w+.331,7.82,7.038,e)&&clearSide(net,e,s,p,p,w,.42,7.78)&&
          (single||clearSide(net,e,s,p,p,-w,.42,7.78))){
          post(part,p,w,!single,e.quad)
          masts.push(s)
          last=p;anchor=s
        }
      }
    }
    if(lift){
      const pl=new T.Group()
      part.add(pl);sl.add(pl)
      root.add(pl)
      tile.lifts.push(pl)
    }
  }
  if(!e.scenic)for(const from of [e.a,e.b]){
    const sign=from===e.a?1:-1
    for(let i=0;i<e.blocks;i++){
      const d=i===0?e.signalPost(from):i*e.span-1
      const s=sign===1?d:e.length-d
      if(s<start||s>=end||commonStem(e,e.floor(from),d))continue
      if(e.liftSpan&&Math.abs(s-(e.liftSpan[0]+e.liftSpan[1])/2)<19)continue
      const peg=(road:number)=>{
        let side=sign*e.handed*(road+2.66)
        const throat=Math.min(s,e.length-s)<e.turnoutEnd(from)
        if(throat&&road===lane&&e.floor(from).lanes.length>2&&d>46){
          if(e.quad)return
          side=sign*e.handed*(railExtent(e,s)+2.66)
        }
        const pos=e.point(s,side)
        if(masts.some(u=>Math.abs(s-u)<1.1)||fouls(net,pos.x,pos.y,pos.z,.49,5.4))return
        pos.dx*=sign;pos.dz*=sign
        if(south&&s>e.length*.04&&s<e.length*.96){stopMarker(b,pos);return}
        signal(b,tile.signals,pos,e,from,i,road===loop?loop:lane)
      }
      peg(i===0||!single?lane:0)
      if(e.quad){
        peg(loop)
      }
    }
  }
  ballast.add(root,undefined,false)
  tile.fixtures=b.add(root)
  const tieMesh=ties.add(root,undefined,false)
  if(tieMesh)tieMesh.layers.set(DETAIL_LAYER)
  tile.sleepers=tieMesh
  tile.wires=cable.add(root,undefined,false)
  tile.covered=e.isUnderground(start)&&e.isUnderground(end)&&
    !portals.some(s=>s>=start-21&&s<=end+21)&&start>76&&end<e.length-76
}
export class Railway {
  private horizon=new RoadHorizon()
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
    for(const e of net.physical.concat([...net.outlets.values()])){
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
          if(t.e.main===t.e)t.verge=makeVerge(t.root!,sim.net,this.geo,this.water,t.e,t.start,t.end)
          if(t.e.code==='HFD–RTD'&&t.start<=t.e.length*.217&&t.end>t.e.length*.217)
            t.waterways.push(ringvaart(t.root!,this.water,t.e))
          this.group.add(t.root!)
          this.active.add(t)
          recordStreamBuild(t0)
        }
        t.seen=frame
        t.root!.visible=true
        const camera=rig.camera.position
        const range=(t.x-camera.x)**2+(t.z-camera.z)**2+(t.e.point((t.start+t.end)*.5).y-camera.y)**2
        if(t.sleepers){
          t.sleepers.geometry=range<216**2?sleeperGeo:plankGeo
          t.sleepers.visible=range<551**2
        }
        if(t.wires)t.wires.visible=range<371**2
        if(t.fixtures){
          t.fixtures.visible=!t.covered||rig.inside||rig.tunnelCam||rig.eyeLevel||range<208**2
          t.fixtures.castShadow=!t.covered&&range<366**2
        }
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
        release(t.root!);t.root=undefined;t.verge=undefined;t.sleepers=undefined;t.fixtures=undefined;t.wires=undefined
        t.signals=[];t.lifts=[];t.waterways=[];this.active.delete(t)
      }
    }
    this.highways.update(rig)
    this.horizon.update(this.group,sim.net,this.geo,rig,districts,this.grid,frame)
    this.traffic.update(this.active,life,rig,sim,this.highways.visible,districts,this.gate)
  }
}

