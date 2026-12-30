import * as T from 'three'
import {BridgeGate} from '../core/drawbridge.ts'
import type {Link,Network} from '../core/network.ts'
import {terrain,type Pose} from '../core/math.ts'
import {clearSide} from '../core/gauge.ts'
import type {RoadSpace} from './roadSpace.ts'
import type {Geography} from './geography.ts'
import {Batch,type Pt} from './kit.ts'
import {roadAt,type RoadRun} from './roadPlan.ts'
import {fairway} from './bridges.ts'
import {covered,lowered} from './roadProfile.ts'

const concrete=0xcec5b4,green=0x216962,iron=0x36525a,white=0xf2eeda,red=0xce3c30
const vertex=(p:Pose,w:number,y:number):Pt=>[p.x-p.dz*w,p.y+y,p.z+p.dx*w]

// The foot of a ramp sits in the landscape. Keep the higher, open part
// of the span free, even where the railway approaches at a shallow angle.
export function rampShoulder(b:Batch,e:Link,run:RoadRun,i:number,side:number,net:Network,geo:Geography,space:RoadSpace){
  const {nodes,first,last}=run,p=nodes[i],q=nodes[i+1]
  if(p.wet||q.wet||i<=first+2||i>=last-3||lowered(run.work))return
  const lift=Math.max(p.lift,q.lift)
  if(lift>3.24)return
  const entry=lift>.37?0:nodes[i+2].lift>.37?1:nodes[i-1].lift>.37?-1:0
  if(!entry&&lift<.15)return
  for(const k of [-1,1]){
    const w=side*.88+5.28*k
    if(!clearSide(net,e,p.d,p,q,w,.36,2.23,-.95))continue
    if(entry){
      const a=entry>0?p:q,z=entry>0?q:p
      const x=vertex(a,w,.17),y=vertex(z,w,.76)
      if(!space.free(x[0],x[2],.4,e)||!space.free(y[0],y[2],.4,e))continue
      b.beam(x,y,.287,0x869491,.139)
      b.beam(vertex(z,w,.08),vertex(z,w,.83),.138,0x596767)
      const mid:Pt=[(x[0]+y[0])*.5,(x[1]+y[1])*.5,(x[2]+y[2])*.5]
      b.beam([mid[0],mid[1]-.486,mid[2]],mid,.113,0x646f71)
      if(k===entry)b.at(y[0],z.y,y[2],Math.atan2(z.dz,z.dx)+entry*Math.PI*.5,()=>{
        b.box(0,1.317,0,.321,1.08,.087,0xeee8da)
        for(const h of [.971,1.329,1.687])b.beam([-.149,h-.072,.05],[.149,h+.072,.05],.139,0xb82928,.029)
      })
    }
    if(lift<.15)continue
    const foot=(v:typeof p)=>w+k*Math.min(3.1,.7+v.lift)
    const width=lift===p.lift?foot(p):foot(q),a=vertex(p,foot(p),0),z=vertex(q,foot(q),0)
    const u=(a[0]+z[0])*.5,v=(a[2]+z[2])*.5
    if(!geo.dry(u,v)||!geo.dry(a[0],a[2])||!geo.dry(z[0],z[2])||
      !space.free(u,v,2.7,e)||!space.free(a[0],a[2],1.1,e)||!space.free(z[0],z[2],1.1,e)||
      !clearSide(net,e,p.d,p,q,width,.67,.36,-lift-.75))continue
    a[1]=terrain(a[0],a[2])-.073
    z[1]=terrain(z[0],z[2])-.073
    const l=vertex(p,w,.047),r=vertex(q,w,.047)
    b.face(k>0?a:l,k>0?z:r,k>0?r:z,k>0?l:a,lift<1.88?0x83905c:0x97947d)
  }
}

// Retaining walls follow both the terrain and the actual road grade.
export function cutWalls(b:Batch,run:RoadRun,i:number,side:number,germany=false){
  const {nodes,work}=run
  if(!work||i<work.left||i>=work.right)return
  const {lo,hi}=work,p=nodes[i],q=nodes[i+1],c=.88*side
  const buried=covered(work)&&i>=lo&&i<hi
  const wall=germany?0x898b7e:concrete,cap=germany?0x485952:green
  const u=buried?4.84:Math.max(.21,p.ground-p.y+.23)
  const v=buried?4.84:Math.max(.21,q.ground-q.y+.23)
  b.face(vertex(p,c+5.42,.062),vertex(q,c+5.42,.062),vertex(q,c-5.42,.062),vertex(p,c-5.42,.062),0xaaa396)
  for(const k of [-1,1]){
    const w=c+k*5.222
    b.face(vertex(p,w,.039),vertex(p,w,u),vertex(q,w,v),vertex(q,w,.039),buried?0x514e44:germany?i%2?0x929082:0x8c897d:i%2?0xc2bcae:0xbcb8ac)
    b.beam(vertex(p,w,.243),vertex(q,w,.243),.308,germany?0xb3b3a2:0xe5dcca,.301)
    if(buried){
      b.beam(vertex(p,w*.892,4.47),vertex(q,w*.892,4.47),.125,0xffdf91,.18,1.4)
      continue
    }
    b.beam(vertex(p,w,u),vertex(q,w,v),.327,wall,germany?.798:1.621)
    b.beam(vertex(p,w,u+.886),vertex(q,w,v+.886),.085,cap,.103)
    b.beam(vertex(p,w,u+.554),vertex(q,w,v+.554),.057,cap,.067)
    for(const t of [0,.5]){
      const a=vertex(p,w,u),d=vertex(q,w,v)
      b.box(a[0]+t*(d[0]-a[0]),a[1]+t*(d[1]-a[1])+.437,a[2]+t*(d[2]-a[2]),.101,.89,.111,iron)
    }
    if(u>1.91){
      b.beam(vertex(p,w,.368),vertex(p,w,u-.12),.101,0x8f8f81,.155)
      b.beam(vertex(p,w-.095*k,1.01),vertex(q,w-.095*k,.99),.127,0x418781,.148)
    }
  }
  if(!buried)return
  b.face(vertex(p,c+5.3,4.72),vertex(q,c+5.3,4.72),vertex(q,c-5.3,4.72),vertex(p,c-5.3,4.72),0x4c493c)
  for(const dir of [-1,1]){
    // A curved underpass spans two independently streamed roads. Only
    // the two daylight ends get a lintel and portal lights.
    if(dir===-1?i!==lo||lo===0:i!==hi-1||hi===nodes.length-1)continue
    const r=dir===-1?p:q
    b.at(r.x,r.y,r.z,Math.atan2(r.dz,r.dx),()=>{
      const top=r.ground-r.y
      b.box(0,(4.4+top)/2,c,2.164,top-3.82,12.45,wall)
      b.box(0,top+.26,c,2.232,.265,12.46,cap)
      b.box(0,top+.406,c,2.252,.091,12.474,germany?0x7e865d:white)
      b.box(1.126*dir,4.476,c,.187,.535,10.52,cap)
      b.box(1.209*dir,4.284,c,.042,.06,10.496,white)
      for(const k of [-1,1]){
        const z=c+5.544*k
        b.box(0,2.311,z,2.027,4.539,.86,germany?0x848476:0xbeb7a6)
        b.box(.676*dir,top+.718,z,.14,1.464,.108,iron)
        b.box(1.214*dir,4.988,c+2.26*k,.12,.598,1.031,0x19373b)
        b.box(1.291*dir,4.979,c+2.26*k,.068,.282,.305,0x75ff85,1.37)
      }
      for(let j=-2;j<=2;j++)b.box(.67*dir,top+.742,c+1.884*j,.115,.894,.099,iron)
      for(const y of [.741,1.186])b.box(.67*dir,top+y,c,.127,.108,11.139,iron)
    })
  }
}

const gates=new WeakMap<Link,BridgeGate>()
// Each half rotates about its real hinge. The cut can straddle a track
// tile seam, so each tile owns its own geometry but shares the same gate.
export function leaves(parent:T.Group,b:Batch,e:Link,geo:Geography,run:RoadRun,side:number,start:number,end:number){
  const span=e.liftSpan!
  const p=e.point((span[0]+span[1])*.5)
  const {angle}=fairway(p,geo),dx=Math.cos(angle),dz=Math.sin(angle)
  const {nodes,work}=run,{lo,hi}=work!
  const distance=(i:number)=>Math.abs((nodes[i].z-p.z)*dx-(nodes[i].x-p.x)*dz)
  let mid=lo+2
  for(let j=mid+1;j<=hi-2;j++)if(distance(j)<distance(mid))mid=j
  const wide=Math.abs(dx*nodes[mid].dz-dz*nodes[mid].dx)<.811
  const a=Math.max(lo,mid-(wide?3:2)),z=Math.min(hi,mid+(wide?3:2))
  const gate=gates.get(e)||new BridgeGate()
  gates.set(e,gate)
  gate.a=nodes[a].s;gate.b=nodes[z].s
  const movers:((time:number)=>void)[]=[]
  const pieces=[new Batch(),new Batch()]
  // Stiffeners run with the leaves. The underside faces the spectator
  // during a lift and needs its own visible frame.
  const v=side*.88
  for(let i=a;i<z;i++){
    const deck=pieces[i<mid?0:1],p=nodes[i],q=nodes[i+1]
    for(const off of [-4.37,-1.44,1.44,4.37]){
      deck.beam(vertex(p,v+off,-.94),vertex(q,v+off,-.94),.593,green,.267)
      deck.beam(vertex(p,v+off,-1.211),vertex(q,v+off,-1.211),.106,0x519188,.535)
    }
    const end=i<mid?q:p
    deck.beam(vertex(end,v-5.22,-.872),vertex(end,v+5.22,-.872),.49,iron,.25)
    for(const k of [-1,1]){
      deck.beam(vertex(p,v+4.32*k,-.835),vertex(q,v,-.834),.155,0x88aaa4,.125)
    }
  }
  for(const dir of [-1,1]){
    const h=nodes[dir===1?a:z]
    if(h.d<start||h.d>=end)continue
    const yaw=Math.atan2(h.dz,h.dx)
    b.at(h.x,h.y,h.z,yaw,()=>{
      b.box(-dir*1.118,-1.27,v,2.83,1.37,11.226,concrete)
      for(const k of [-1,1]){
        const w=v+k*5.446
        b.box(-dir*1.439,-3.514,w,2.07,7.716,1.562,0x9e998c)
        b.box(-dir*1.355,.513,w,2.474,1.315,1.646,green)
        b.box(-dir*1.355,1.22,w,2.696,.141,1.79,white)
      }
    })
    const s=roadAt(run,h.s-dir*4.91),u=v+dir*5.032
    const pivot=vertex(s,u,1.114)
    const wheel=new T.Group()
    wheel.position.set(...pivot);wheel.rotation.y=-Math.atan2(s.dz,s.dx)
    parent.add(wheel)
    const arm=new Batch(),len=Math.abs(u)
    for(let j=0;j<9;j++)arm.box(0,0,-dir*len*(j+.5)/9,.183,.213,len/9,j%2?red:white)
    const bar=arm.add(wheel)!
    const blink=new Batch()
    b.box(s.x-s.dz*u,s.y+1.641,s.z+s.dx*u,.344,3.135,.33,iron)
    for(const k of [-1,1]){
      const y=2.273+.582*k
      b.at(s.x,s.y,s.z,Math.atan2(s.dz,s.dx),()=>{
        b.box(0,y,u,.441,.642,.629,0x161c20)
      })
      const lamp=vertex(s,u,y)
      blink.orb(lamp[0]-.229*s.dx*dir,lamp[1],lamp[2]-.229*s.dz*dir,.195,.199,.181,0xff2912,8,5,2)
    }
    b.box(pivot[0],pivot[1]-.32,pivot[2],.585,1.357,.594,0xf2bf32)
    const flash=blink.add(parent)!
    movers.push(time=>{
      flash.visible=gate.warning&&Math.floor(time*4)%2===0
      bar.rotation.x=dir*(1-gate.barrier)*1.46
    })
  }
  const finish=()=>{
    for(const j of [0,1]){
      const h=nodes[j===0?a:z],mesh=pieces[j].add(parent)
      if(!mesh)continue
      mesh.geometry.translate(-h.x,-h.y,-h.z)
      mesh.position.set(h.x,h.y,h.z)
      const axis=new T.Vector3(-h.dz,0,h.dx).normalize()
      movers.push(()=>mesh.quaternion.setFromAxisAngle(axis,j===0?gate.angle:-gate.angle))
    }
    return (time:number)=>{for(const move of movers)move(time)}
  }
  return {gate,finish,batch:(i:number)=>i<a||i>=z?b:pieces[i<mid?0:1]}
}
