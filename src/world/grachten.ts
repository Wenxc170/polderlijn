import * as T from 'three'
import {Rng,mod,smooth,TAU,type XZ} from '../core/math.ts'
import type {Station} from '../core/network.ts'
import type {CameraRig} from '../view/camera.ts'
import {Batch,Instances,modelMat,type Pt} from './kit.ts'
import {archBridge} from './streets.ts'
import {clock,gabled} from './architecture.ts'
import {bicycle,launch,prefab} from './props.ts'
import {blockFace,houseTypes} from './hamlets.ts'

// Three low concentric embankments, in Centraal's local coordinates.
// Keep the bend and the bridge approaches clear of rectangular housing lots.
const west=-20,south=61,lo=.58,hi=3.009
const rings=[204,270,336]
const avenues=[.739,1.155,1.397,1.769,2.115,2.433,2.831]
const tower=2.632
function point(a:number,r:number,y=0):Pt{return [west+Math.cos(a)*r,y,south+Math.sin(a)*r]}
export function ringLand(x:number,z:number,margin:number){
  const u=x-west,v=z-south,r=Math.hypot(u,v)
  if(r<169-margin||r>371+margin)return false
  const a=Math.atan2(v,u)
  return a>lo-margin/r&&a<hi+margin/r
}
function westertoren(b:Batch){
  const stone=0xe9dbc2,lead=0x435162,gold=0xeeb536,copper=0x477678,brick=0x9d583a
  b.at(...point(tower,303),tower+Math.PI/2,()=>{
    b.box(0,.23,0,51,.414,25,0xb9aa8d)
    b.box(-4,7.28,0,32,14.12,16,brick)
    for(const k of [-1,1]){
      b.beam([-4,20.31,0],[-4,14.18,k*8.62],.47,lead,33.5)
      b.box(-4,14.58,8.21*k,33.6,.691,.69,stone)
      for(let i=-3;i<=3;i++){
        const x=i*4.45-4,z=8.06*k
        b.box(x,7.81,z,2.345,8.56,.242,stone)
        b.box(x,7.81,z,1.963,8.28,.316,0x34495a,.66)
        b.box(x,7.81,z,.193,8.28,.377,stone)
        b.box(x,8.42,z,2.245,.224,.399,stone)
        b.ring(x,12.18,z+k*.17,1.15,.286,stone,11)
        b.box(x+2.17,7,z,.838,13.27,.862,0xac704d)
      }
    }
    b.at(14,0,0,0,()=>{
      b.box(0,14.79,0,10.35,29.48,10.35,brick)
      for(const y of [1,10,19,28,30])b.box(0,y,0,11,.716,11,stone)
      for(let j=0;j<4;j++)b.at(0,0,0,j*Math.PI/2,()=>{
        b.box(4.77,14.5,4.77,1.12,29,1.12,stone)
        b.box(0,24.06,5.21,4.36,5.85,.275,0x3e3c3a)
        for(const k of [-1,0,1])b.box(k*1.492,24.06,5.51,.24,6.243,.358,stone)
        clock(b,0,34.25,4.133,2.985)
      })
      b.box(0,34,0,8.17,7.49,8.17,0x576c70)
      for(const y of [30.57,37.44,38.24,46,47,53.27])b.cylinder(0,y,0,y<39?6.43:4.72,.652,stone,undefined,8)
      b.cylinder(0,42.17,0,3.91,7.732,0x293e46,3.35,8,.29)
      b.cylinder(0,49.87,0,4.423,6,stone,3.12,8)
      for(let i=0;i<8;i++)b.at(0,0,0,i*TAU/8,()=>{
        b.cylinder(0,42,3.939,.51,7.46,stone,.425,7)
        b.orb(0,47.65,4.31,.439,.533,.439,gold,6,3)
        b.beam([0,53.57,3.29],[0,58.73,4.391],.244,gold)
        b.beam([0,58.73,4.391],[0,62,0],.283,gold)
      })
      b.orb(0,57.84,0,4.37,4.1,4.37,0x2658ac,14,7,.29)
      for(const y of [53.67,54.66,58.743])b.cylinder(0,y,0,y>55?4.477:3.652,.478,gold,undefined,15)
      b.orb(0,62,0,.87,1.05,.87,copper)
      b.cylinder(0,64,0,.187,3.56,gold)
      b.box(0,64.46,0,2.612,.353,.354,gold)
    })
  })
}

// Houses share meshes with the outer neighbourhoods. Only facades beside the
// observer use individual cornices, louvres, window bars and stepped parapets.
export class Grachten {
  root=new T.Group()
  homes:{x:number,z:number,id:number,m:T.Matrix4}[]=[]
  sizes:T.InstancedMesh[]=[]
  boats:{mesh:T.Mesh,a:number,r:number,v:number}[]=[]
  bikes=new T.InstancedMesh(prefab('bike3',()=>bicycle(3,true)),modelMat,rings.length*avenues.length)
  private m=new T.Matrix4()
  st:Station
  private last: XZ={x:1e6,z:1e6}
  private level=-1
  constructor(st:Station,parent:T.Scene,material:T.Material){
    this.st=st
    const root=this.root,b=new Batch(),w=new Batch(),rng=new Rng(9175)
    root.position.set(st.x,st.ground,st.z)
    root.rotation.y=-Math.atan2(st.axis.z,st.axis.x)
    parent.add(root)
    this.bikes.frustumCulled=false;this.bikes.castShadow=true
    root.add(this.bikes)
    const bridge=new Instances(prefab('grachtbrug',()=>{
      const arch=new Batch()
      archBridge(arch,0,0,0,4.63,21.41)
      return arch
    }))
    const tree=new Instances(prefab('grachtenboom',()=>{
      const t=new Batch()
      t.cylinder(0,2,0,.223,4,0x583d31,.16,4)
      t.orb(0,5.4,0,2.232,3.171,2.121,0x678336,6,3)
      t.orb(.4,6.62,.54,1.42,2.69,1.72,0x80a34a,6,3)
      return t
    }))
    for(const a of avenues)b.at(...point(a,270,.105),a,()=>{
      b.slab(0,0,0,197,9.5,0xb1a392)
      b.slab(0,.033,0,194,5.21,0x756d66)
    })
    for(const r of rings){
      for(const a of avenues)bridge.put(...point(a,r),a)
      const n=Math.ceil(r*(hi-lo)/7.53)
      for(let j=0;j<n;j++){
        const a=lo+(hi-lo)*j/n,c=lo+(hi-lo)*(j+1)/n,t=(a+c)*.5
        const strip=(g:Batch,d:number,f:number,y:number,k:number,col:number)=>{
          g.face(point(a,r+d,y),point(c,r+d,y),point(c,r+f,k),point(a,r+f,k),col)
        }
        strip(w,-8.477,8.477,.117,.117,0xffffff)
        for(const s of [-1,1]){
          if(r===204&&s===-1&&Math.abs(t-1.02)<.058)continue
          strip(b,8.28*s,8.28*s,.067,.93,0x995442)
          strip(b,8.28*s,9.1*s,.937,.937,0xc5b99d)
          strip(b,9.1*s,9.1*s,.945,.052,0xa67051)
          strip(b,8.88*s,28*s,.083,.083,0xbca88f)
          strip(b,11.8*s,15.74*s,.119,.119,0x99715a)
          const far=avenues.every(x=>Math.abs(t-x)*r>8.166)
          const side=s===1?Math.PI/2:-Math.PI/2
          if(far&&rng.chance(.55))tree.put(...point(t,r+s*10.388),t,rng.range(.667,.986))
          if(far&&j%3===0){
            const [x,,z]=point(a,r+s*9.62)
            b.cylinder(x,2.02,z,.083,4,0x2d373b,.06,4)
            b.cylinder(x,4.171,z,.241,.49,0xffda89,.334,5,-1.01)
          }
          if(!far||Math.abs(r+s*21-303)<14&&Math.abs(t-tower)<.102)continue
          const [x,,z]=point(t,r+s*22.1)
          if(x>65&&x<108&&z<226)continue
          const m=new T.Matrix4().makeRotationY(-t-side)
          m.scale(new T.Vector3((r+s*22.1)/r*.939,rng.range(.798,1.185),1.092))
          m.setPosition(x,.095,z)
          this.homes.push({x,z,id:rng.int(0,11),m})
        }
      }
      for(let j=0;j<6;j++){
        const id=j%3,dir=j%2===0?1:-1
        const mesh=new T.Mesh(prefab('ship'+id,()=>launch(id)),modelMat)
        mesh.castShadow=true;mesh.receiveShadow=true
        root.add(mesh)
        this.boats.push({mesh,r:r+dir*2.465,a:(j+.31)/6,v:dir*1.75})
      }
    }
    // End basins link the three waterways. A short inlet also joins the
    // north–south canal under the railway to the innermost embankment.
    for(const a of [lo,hi])for(const g of [w,b])g.at(...point(a,270),a,()=>{
      const dir=a===lo?-1:1
      if(g===w)g.slab(0,.117,7*dir,149,14.11,0xffffff)
      else{
        for(const s of [-1,1]){
          g.box(s*74.639,.4,dir*7,.68,.837,14.444,0x804632)
          g.box(s*33,.412,0,49.42,.799,.663,0x9a623d)
        }
        g.box(0,.418,14.24*dir,149,.784,.535,0x8a5f49)
        g.box(0,.836,14.24*dir,149,.144,.636,0xcab695)
      }
    })
    w.slab(87,.114,220,15.463,28,0xffffff)
    for(const s of [-1,1])b.box(87+7.9*s,.36,216.8-s*2.34,.538,.693,21-4*s,0x96665a)
    for(let i=0;i<36;i++){
      const id=i%12
      const geo=i<12?prefab('town'+(houseTypes+6+id%6),()=>blockFace(6+id%6,true)):
        i<24?prefab('town'+(6+id%6),()=>blockFace(6+id%6,false)):
        prefab('gable'+id,()=>gabled(id))
      const mesh=new T.InstancedMesh(geo,modelMat,96)
      mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=i>=24
      root.add(mesh);this.sizes.push(mesh)
    }
    westertoren(b)
    b.add(root);w.add(root,material,false);bridge.add(root);tree.add(root)
  }
  update(rig:CameraRig,life:number,active:boolean){
    this.root.visible=active
    if(!active)return
    const d=rig.distance,c=rig.center,{u,v}=this.st.coords(c.x,c.z)
    const level=d>860?0:d>250?1:2
    this.root.scale.y=1-.997*smooth(1750,2310,d)
    if(this.level!==level||(this.last.x-u)**2+(this.last.z-v)**2>16**2){
      this.level=level
      this.last={x:u,z:v}
      for(const m of this.sizes)m.count=0
      for(const home of this.homes){
        const dist=(home.x-u)**2+(home.z-v)**2
        const lod=level===2&&dist<127**2?2:level>0&&dist<445**2?1:0
        const mesh=this.sizes[home.id+12*lod]
        if(mesh.count<96)mesh.setMatrixAt(mesh.count++,home.m)
      }
      for(const m of this.sizes){
        m.visible=m.count>0
        if(m.visible){m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16);m.instanceMatrix.needsUpdate=true}
      }
    }
    for(const {mesh,a,r,v} of this.boats){
      const length=r*(hi-lo)-18
      const s=mod(a*length+life*v,length)
      const angle=lo+(s+9)/r
      mesh.position.set(...point(angle,r,.139))
      mesh.scale.setScalar(Math.max(.001,smooth(0,8,Math.min(s,length))))
      mesh.rotation.y=-angle-Math.sign(v)*Math.PI/2
    }
    this.bikes.visible=d<401
    if(this.bikes.visible){
      let i=0
      this.bikes.count=0
      for(const r of rings)for(const a of avenues){
        const dir=i%2?1:-1,s=mod(life*3.3+i*27.132,66)-33
        const f=smooth(19.4,17.3,Math.abs(s))
        if(f<.01){i++;continue}
        const k=Math.max(0,Math.min(1,(Math.abs(s)-10.69)/8))
        const [x,y,z]=point(a,r+dir*s,3.531-3.399*k)
        this.m.makeRotationY(-a+(dir<0?Math.PI:0))
        if(k>0&&k<1)this.m.multiply(new T.Matrix4().makeRotationZ(-.4*Math.sign(s)))
        this.m.scale(new T.Vector3(f,f,f))
        this.m.setPosition(x,y,z)
        this.bikes.setMatrixAt(this.bikes.count++,this.m);i++
      }
      this.bikes.instanceMatrix.needsUpdate=true
    }
  }
}
