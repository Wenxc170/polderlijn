import * as T from 'three'
import { Rng, terrain, clamp, mod, smooth, mix, TAU, type Pose } from '../core/math.ts'
import type { Link, Network } from '../core/network.ts'
import { Batch, Instances, modelMat, type Pt } from './kit.ts'
import { car,bicycle,prefab } from './props.ts'
import { regionAt, type Geography } from './geography.ts'
import { foliage } from './hamlets.ts'
import type { CameraRig } from '../view/camera.ts'
import {TrackGarden,rustle} from './margins.ts'

const lanePaint=0xfffae3
const sign=(l:Link)=>l.id%2===0?1:-1
type Lane={a:number,b:number,x:number,z:number,side:number,openA:boolean,openB:boolean}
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
export function makeVerge(parent:T.Group,net:Network,geo:Geography,mat:T.Material,e:Link,start:number,end:number):Verge{
  const middle=e.point((start+end)*.5)
  const r=new Rng(e.id*731+Math.floor(start)*19)
  const region=regionAt(middle.x,middle.z)
  const woods=['vel','east','ardennes','luxe','minette','moselle','walloon','hills'].includes(region)
  const wet=['gron','fries','delta','noord','bulb','flevo','dam','flCoast','scheldt'].includes(region)
  const road=sign(e),roadZ=road*20.6
  const b=new Batch(),ditch=new Batch(),shrubs=new Instances(hedge),trees=new Instances(woods?roadsideTree:poplar)
  const paths:Lane[]=[]
  const n=Math.ceil((end-start)/6.2),step=(end-start)/n
  let active:Lane|undefined
  const a=e.a.tunnel?258:e.a.canal||e.a.urban?177:124
  const z=e.length-(e.b.tunnel?258:e.b.canal||e.b.urban?177:124)
  const clear=(p:Pose,w:number)=>geo.dry(p.x,p.z)&&net.clear(p.x,p.z,w)
  const garden=new TrackGarden(e,region,start,-road,clear)
  for(let i=0;i<n;i++){
    const d=start+i*step,m=d+.5*step
    if(m<a||m>z||e.isUnderground(m)||e.bridges.some(([lo,hi])=>m>lo-14&&m<hi+14)){active=undefined;continue}
    const p=edgePoint(e,d,roadZ),q=edgePoint(e,d+step,roadZ)
    const ok=clear(p,11.4)&&clear(q,11.4)&&geo.dry(p.x-p.dz*road*5,p.z+p.dx*road*5)
    if(ok){
      if(!active){active={a:d,b:d+step,x:p.x,z:p.z,side:road,openA:i===0,openB:false};paths.push(active)}
      active.b=d+step
      active.openB=i===n-1
      const c=0x555c5e
      strip(b,p,q,0,8.273,0xc0b68b,.092)
      strip(b,p,q,0,6.927,c,.135)
      const halfway=edgePoint(e,d+step*.55,roadZ)
      strip(b,p,halfway,0,.117,lanePaint,.174)
      for(const k of [-1,1])strip(b,p,q,3.134*k,.12,lanePaint,.163)
      strip(b,p,q,4.84*road,1.884,0xae5340,.135)
      strip(b,p,q,5.825*road,.117,lanePaint,.165)
      if(woods)for(const k of [-1,1]){
        const w=k===road?5.896:4.113
        const rim=(u:Pose,h:number):Pt=>[u.x-u.dz*k*w,u.y+h,u.z+u.dx*k*w]
        b.face(rim(p,.081),rim(q,.081),rim(q,-.451),rim(p,-.451),0x8d855e)
      }
      if(i%2===0)barrier(b,edgePoint(e,d,roadZ-3.705*road),i%4)
      if(i%4===0||!wet&&i%3===1){
        const t=edgePoint(e,d,road*13.1)
        if(clear(t,9.17)){
          const h=r.range(.72,1.48)
          trees.put(t.x,t.y-.132,t.z,r.range(0,TAU),h,h,h,r.pick(grasses))
        }
      }
    }else active=undefined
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
  update(active:Iterable<{root?:T.Group,verge?:Verge,x:number,z:number}>,time:number,rig:CameraRig,wind:number){
    rustle(time,wind)
    const {matrix:m,pool,lights}=this
    for(const it of pool)it.count=0
    lights.length=0
    for(const tile of active){
      if(!tile.root?.visible||!tile.verge)continue
      const {link:e,paths}=tile.verge
      tile.verge.garden.visible=rig.distance<330&&(tile.x-rig.center.x)**2+(tile.z-rig.center.z)**2<339*339
      for(const l of paths){
        const len=l.b-l.a
        if(len<22&&!l.openA&&!l.openB)continue
        for(const k of [-1,1,0]){
          const bike=k===0
          const spacing=bike?119:62+e.id%42
          const dir=bike?(e.id%3===0?1:-1):k
          const travel=time*dir*(bike?3.91:12+(e.id+dir)%5)
          const head=travel+e.id*74+dir*32+(bike?51:0)
          const shift=l.side*(bike?25.41:20.6)+dir*(bike?.37:1.567)
          const first=Math.ceil((l.a-head)/spacing)
          for(let index=first;index<(l.b-head)/spacing;index++){
            const d=index*spacing+head
            const p=edgePoint(e,d,shift)
            const dist=(p.x-rig.center.x)**2+(p.z-rig.center.z)**2
            if(dist>(bike?315:595)**2)continue
            const gap=Math.min(l.openA?8:d-l.a,l.openB?8:l.b-d)
            const scale=smooth(0,6,gap)
            const q=edgePoint(e,d+1.85,shift)
            const angle=Math.atan2(q.z-p.z,q.x-p.x)
            m.makeRotationY(-angle+(dir<0?Math.PI:0))
            m.multiply(this.slope.makeRotationZ(Math.atan((q.y-p.y)*dir/1.85)))
            m.scale(this.vector.setScalar(scale))
            m.setPosition(p.x,p.y+.15,p.z)
            const mesh=pool[bike?7+mod(index,3):mod(index*5+dir*9+e.id,7)]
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

