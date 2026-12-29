import * as T from 'three'
import {Grid, Rng, dist2, gridKey, hash, smooth, terrain, TAU, type XZ} from '../core/math.ts'
import {streetsAt} from './roadPlan.ts'
import {nearHighways,underRoad,type Viaduct} from './highways.ts'
import {type Station, type Network} from '../core/network.ts'
import type {CameraRig} from '../view/camera.ts'
import {type Geography, regionAt, wood} from './geography.ts'
import {Batch, Instances, release, modelMat, canStreamBuild, recordStreamBuild, type Pt} from './kit.ts'
import {prefab} from './props.ts'
import {Grachten,ringLand} from './grachten.ts'
import {barn,cow,foliage,hayroll,midrise,terrace,windRotor,blockFace,sapling,houseTypes} from './hamlets.ts'

const step=224,lot=step/4
const leaves=[0x679742,0x568742,0x84a146,0x6a9b45,0x519253,0x90a93b,0x89a443,0x749a3e]
const pine=[0x47845c,0x2f7351,0x417751,0x5e8956,0x34715a]
const woods=Array.from({length:4},(_,i)=>prefab('grove'+i,()=>foliage(i)))
const smallWoods=Array.from({length:4},(_,i)=>prefab('sapling'+i,()=>sapling(i)))
const cows=prefab('cow',cow),hay=prefab('hay',hayroll),rotor=prefab('far-turbine',windRotor)
type Rotor={x:number,y:number,z:number,angle:number,init:number,speed:number}
type House={matrix:T.Matrix4,key:number}
type Cell={x:number,z:number,root:T.Group,rotors:Rotor[],homes:House[],plants:[T.InstancedMesh,number][],touched:number,near?:T.Mesh,empty:boolean}
type Site={x:number,z:number,power:number,st:Station,city:boolean}
const lotStone=0x999783
const bridgeClear=(st:Station,x:number,z:number,r:number)=>{
  const c=st.coords(x,z)
  const u=c.u,v=c.v
  if(st.code==='ASD'&&ringLand(u,v,r))return false
  if((st.code==='SHL'||st.code==='BFBNL')&&Math.abs(u+(st.code==='BFBNL'?84:0))<286+r&&Math.abs(v)<252+r)return false
  if(['ZVT','BLZS','BFSD','BFBK'].includes(st.code)&&Math.abs(u)<224+r&&Math.abs(v)<223+r)return false
  if(st.code==='LPFK'&&Math.abs(u)<125+r&&Math.abs(v)<168+r)return false
  if(st.code==='BFNR'&&Math.abs(u)<143+r&&v<-48&&v>-152-r)return false
  if((st.code==='LCLV'||st.code==='LBU'||st.code==='LWB')&&Math.abs(u)<107+r&&v>-122-r&&v<72+r)return false
  if((st.code==='HIL'||st.code==='ZZS')&&Math.abs(u)<145+r&&Math.abs(v)<148+r)return false
  if(['VS','EKZ','STV','HLGH','HDR'].includes(st.code)&&Math.abs(u)<162+r&&Math.abs(v)<156+r)return false
  if(st.canal||st.urban){
    const limit=(st.code==='RTD'||st.code==='SDM')?186:106
    if(u>-174-r&&u<149+r&&v>-limit-r&&v<83+r)return false
    if(st.canal&&Math.abs(u-95)<39+r&&Math.abs(v)<180+r)return false
  }else if(Math.abs(u)<110+r&&Math.abs(v)<72+r)return false
  return true
}
const heightAt=(x:number,z:number,dy:number):Pt=>[x,terrain(x,z)+dy,z]

class LandParcel {
  net:Network
  geo:Geography
  b=new Batch()
  fine=new Batch()
  water=new Batch()
  spots:Site[]=[]
  approachGrid?:Grid<XZ>
  bridges:Viaduct[]
  trees=woods.map(g=>new Instances(g))
  cattle=new Instances(cows)
  bales=new Instances(hay)
  rotors:Rotor[]=[]
  homes:House[]=[]
  r:Rng
  x:number
  z:number
  reg:ReturnType<typeof regionAt>
  density:number
  wet:boolean
  forest:boolean
  hill:boolean
  windfarm:boolean
  constructor(ix:number,iz:number,net:Network,geo:Geography){
    this.net=net;this.geo=geo
    this.x=ix*step;this.z=iz*step
    this.r=new Rng(hash(ix+iz*65536))
    const x=this.x+step*.5,z=this.z+step*.5
    this.bridges=nearHighways(net,x,z,217)
    this.reg=regionAt(x,z)
    this.wet=['flevo','fries','noord','gron','delta','bulb','flCoast','scheldt'].includes(this.reg)
    this.forest=['vel','east','brab','ardennes','luxe'].includes(this.reg)
    this.hill=['hills','ardennes','luxe','minette','walloon','moselle'].includes(this.reg)
    this.windfarm=this.wet&&this.reg!=='bulb'&&hash(Math.floor(ix/4)*7919+iz)%6===0
    this.density=wood(x,z)*1.13+this.r.range(-.06,.24)
    this.net.stationGrid.visit(x,z,1060,st=>{
      const city=st.urban||st.canal
      const power=st.code==='ASD'?769:st.rank===3?647:city?432:['dam','rand','rot','hague','brux','scheldt'].includes(this.reg)?279:183
      if(dist2(st,{x,z})<(power+317)**2)this.spots.push({x:st.x,z:st.z,power,st,city})
      if((x-st.x)**2+(z-st.z)**2>469**2)return
      for(const e of st.edges)for(const plan of streetsAt(this.net,this.geo,e)){
        for(const {nodes,first,last} of plan.runs){
          const a=st===e.a?first:Math.max(first,last-56)
          const b=st===e.a?Math.min(last,first+56):last
          for(let i=a;i<=b;i++){
            const p=nodes[i]
            if(Math.abs(x-p.x)>213||Math.abs(z-p.z)>213)continue
            this.approachGrid??=new Grid<XZ>(41)
            this.approachGrid.insert(p.x,p.z,p)
          }
        }
      }
    })
  }
  valid(x:number,z:number,margin:number,rail=10){
    if(!this.geo.dry(x,z))return false
    for(const b of this.bridges)if(underRoad(b,x,z,margin))return false
    for(const site of this.spots){
      if((x-site.x)**2+(z-site.z)**2<((site.st.code==='ASD'?534:343)+margin)**2&&!bridgeClear(site.st,x,z,margin))return false
    }
    if(!this.net.clear(x,z,margin+Math.max(rail,28)))return false
    let ok=true
    this.approachGrid?.visit(x,z,margin+8,p=>{
      if((x-p.x)**2+(z-p.z)**2<(margin+6.47)**2+18)ok=false
    })
    return ok
  }
  quadrant(x:number,z:number,w:number,d:number,rail=10){
    if(!this.valid(x,z,Math.max(w,d),rail))return false
    for(const a of [-1,1])for(const k of [-1,1]){
      if(!this.geo.dry(x+a*w,z+k*d))return false
    }
    return true
  }
  town(x:number,z:number){
    let rate=0
    for(const site of this.spots){
      const d=Math.hypot(x-site.x,z-site.z)
      const scale=site.city?1:.68
      rate=Math.max(rate,scale*(1-smooth(site.power*.53,site.power*1.19,d)))
    }
    return rate
  }
  tree(x:number,z:number,size=1,kind=0,free=false) {
    if(!free&&!this.valid(x,z,2.7,11))return
    const r=this.r,k=size*r.range(.84,1.16)
    const y=terrain(x,z)-.21
    this.trees[kind].put(x,y,z,r.range(0,TAU),k*r.range(.84,1.21),k,k,r.pick(kind===2?pine:leaves))
  }
  hedge(x:number,z:number,len:number,angle:number,kind:number,k:number){
    const dx=Math.cos(angle),dz=Math.sin(angle),r=this.r
    for(let j=-len*.5+2.4;j<len*.5-1;j+=kind===1?6.7:4.18){
      this.tree(x+j*dx+r.range(-.39,.39),z+j*dz+r.range(-.39,.39),k*r.range(.73,1.32),kind)
    }
  }
  level(x:number,z:number,w:number,d:number,limit:number){
    const y=terrain(x,z)
    for(const a of [-1,1])for(const b of [-1,1]){
      if(Math.abs(terrain(x+a*w,z+b*d)-y)>limit)return false
    }
    return true
  }
  pave(b:Batch,x:number,z:number,w:number,d:number,lift:number,c:number){
    const p=(i:number,j:number)=>heightAt(x+i*w*.5,z+j*d*.5,lift)
    b.face(p(-1,1),p(1,1),p(1,-1),p(-1,-1),c)
  }
  // Render each grid edge once, shared by the blocks on both sides. The
  // same 56 m grid is used by the distant pavement shader. A street must
  // have a safe, continuous footprint all the way to its next junction.
  streets(){
    const edges=new Map<number,boolean>(),{x,z,b,fine}=this
    const edge=(u:number,v:number,across:number)=>{
      const key=2*(u-x+16*(v-z))+across,cached=edges.get(key)
      if(cached!==undefined)return cached
      const dx=1-across,dz=across
      const t=this.town(u+dx*28,v+dz*28)
      let ok=t>.215
      if(t<.68&&across&&Math.abs(Math.round(u/lot))%2)ok=false
      for(let d=0;ok&&d<=lot;d+=8){
        const X=u+dx*d,Z=v+dz*d
        ok=this.valid(X,Z,5.6)&&this.geo.dry(X+4.6*dz,Z-4.6*dx)&&this.geo.dry(X-4.6*dz,Z+4.6*dx)
      }
      edges.set(key,ok)
      return ok
    }
    const directions=(u:number,v:number)=>[edge(u,v,0),edge(u,v,1),edge(u-lot,v,0),edge(u,v-lot,1)]
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const u=x+i*lot,v=z+j*lot
      const arms=directions(u,v),count=arms.filter(Boolean).length
      if(!count)continue
      if(count===1){
        const k=arms.indexOf(true)
        const du=k===0?1:k===2?-1:0,dv=k===1?1:k===3?-1:0
        if(directions(u+du*lot,v+dv*lot).filter(Boolean).length===1)continue
        if(this.level(u,v,4.1,4.1,.166)){
          b.cylinder(u,terrain(u,v)+.006,v,4.876,.213,0xb4ab96,4.876,12)
          b.cylinder(u,terrain(u,v)+.023,v,3.757,.278,0x616967,3.757,12)
          for(const k of [-1,1])fine.box(u-3*du+k*dv,terrain(u,v)+.534,v-3*dv+k*du,.189,.817,.188,0x36474b)
        }else this.pave(b,u,v,6.4,6.4,.159,0x747268)
      }else{
        this.pave(b,u,v,9.62,9.62,.071,0xb9b09e)
        this.pave(b,u,v,6.24,6.24,.154,0x596467)
      }
      for(let axis=0;axis<=1;axis++){
        if(!arms[axis])continue
        const du=1-axis,dv=axis
        const slab=(d:number,side:number,len:number,width:number,h:number,c:number,small=false)=>
          this.pave(small?fine:b,u+du*d-dv*side,v+dv*d+du*side,axis?width:len,axis?len:width,h,c)
        for(let k=0;k<7;k++){
          const d=4+k*8
          slab(d,0,8,9.62,.074,0xbab3a2)
          slab(d,0,8,6.22,.152,0x596467)
          if(k&&k<6)slab(d,0,2.754,.112,.195,0xe3e3cf,true)
        }
        for(const k of [-1,1])slab(28,3.094*k,46,.112,.18,0xeee4c5,true)
        if(count>2)for(let k=-3;k<=3;k++)slab(5.614,.78*k,1.911,.377,.211,0xece4d0,true)
      }
    }
  }
  cityBlock(x:number,z:number,power:number){
    const {b,r}=this
    const big=['dam','rot','hague','rand','air','flevo','brux','scheldt'].includes(this.reg)
    const high=big&&power>.45&&r.chance(this.reg==='dam'?.086:.327)
    if(high&&this.quadrant(x,z,26.6,25.6)&&this.level(x,z,26.6,25.6,.47)){
      const y=terrain(x,z)
      b.box(x,y-.22,z,45.8,.68,45.8,lotStone,0,false)
      const h=r.int(5,Math.ceil(8+12*power))
      midrise(b,r,x-7,y,z-7,18,r.range(15,22),h)
      midrise(b,r,x+11,y,z+9,14,r.range(11,18),Math.round(h*.63))
      this.hedge(x,z+21,44,0,1,.89)
      return
    }
    const suburb=power<.54||this.reg==='noord'||this.reg==='fries'||this.hill||this.reg==='bulb'
    const flemish=['brux','scheldt','flemish','flCoast'].includes(this.reg)
    const transpose=hash(Math.floor(x/148)+Math.floor(z/156)*1139)%5<2
    const longitudinal=transpose?z:x,lateral=transpose?x:z
    const xy=(a:number,b:number):[number,number]=>transpose?[b,a]:[a,b]
    const waterway=!this.hill&&(this.reg==='dam'||this.reg==='scheldt')&&Math.floor(lateral/lot)%3===0
    for(const k of [-1,1]){
      const row=lateral+15*k
      for(let j=0;j<6;j++){
        const [px,pz]=xy(longitudinal-19+j*7.6,row)
        if(!this.quadrant(px,pz,...xy(5,8),12))continue
        const y=terrain(px,pz)
        this.pave(b,px,pz,...xy(7.62,17.21),.077,lotStone)
        if(r.chance(.79+power*.16)&&this.level(px,pz,...xy(3.7,5.4),.568)){
          const key=r.int(0,5)+(this.hill?12:flemish&&!suburb?18:suburb?0:6)
          const angle=(k===1?Math.PI:0)+(transpose?Math.PI/2:0)
          this.homes.push({key,matrix:new T.Matrix4().makeRotationY(angle).setPosition(px,y,pz)})
        }
        else this.tree(px,pz,1.5,0,true)
        if(r.chance(.64))this.tree(...xy(longitudinal-18.2+j*7.6,row-k*7.88),.82,0,true)
      }
    }
    // Interior courtyards and canals stay inside the outer kerbs. Never
    // sprinkle 8 m fragments of painted asphalt between occupied parcels.
    const [cx,cz]=xy(longitudinal,lateral)
    if(!this.quadrant(cx,cz,...xy(23.1,6.05)))return
    if(waterway){
      for(let i=-2;i<=2;i++){
        const [u,v]=xy(longitudinal+9.47*i,lateral)
        const y=terrain(u,v)
        this.pave(b,u,v,...xy(9.5,13.2),.085,0xb7b19d)
        this.water.slab(u,y+.168,v,...xy(9.51,8.35),0xffffff)
        for(const k of [-1,1])b.box(u+(transpose?k*4.397:0),y+.36,v+(transpose?0:k*4.397),transpose?.43:9.52,.55,transpose?9.52:.43,0x8c6e55,0,false)
      }
    }else{
      this.pave(b,cx,cz,...xy(45.65,12.95),.082,r.pick([0x8ba665,0x9eb171,0x91aa63,0xa1aa78]))
      this.pave(this.fine,cx,cz,...xy(46.62,1.687),.106,0xbfb398)
      for(let j=-2;j<=2;j++)if(r.chance(.59))this.tree(...xy(longitudinal+j*8.2,lateral+r.pick([-3.549,3.549])),r.range(.67,1.24),0,true)
    }
  }
  pasture(x:number,z:number){
    const r=this.r
    if(!this.quadrant(x,z,22,22,17))return
    const pasture=r.chance(this.wet?.83:.54)
    const count=pasture?r.int(5,14):r.int(4,8)
    for(let j=0;j<count;j++){
      const X=x+r.range(-17,17),Z=z+r.range(-18,18)
      const k=r.range(.87,1.17)
      if(pasture)this.cattle.put(X,terrain(X,Z)+.018,Z,r.next()*TAU,k)
      else this.bales.put(X,terrain(X,Z)-.09,Z,0,k)
    }
    if(pasture){
      for(const side of [-1,1]){
        for(const axis of [false,true]){
          const at=(j:number,h:number)=>heightAt(x+(axis?side*21:j),z+(axis?j:side*21),h)
          let last:Pt|undefined
          for(let j=-21;j<=21;j+=4.2){
            const top=at(j,1.06)
            if(last)this.fine.beam(last,top,.081,0xa18e65)
            this.fine.beam(at(j,-.12),at(j,1.19),.171,0x736147)
            last=top
          }
        }
      }
    }
  }
  farm(x:number,z:number){
    if(!this.quadrant(x,z,19,15,22))return
    const b=this.b,r=this.r
    const y=terrain(x,z)
    if(!this.level(x,z,18.4,12.85,.62))return
    b.box(x,y-.38,z,36.8,.94,25.7,0xc6b98d,0,false)
    barn(b,r,x-4,y+.05,z,0)
    terrace(b,r,x+10.5,y+.04,z+1,0,8.57,true)
    this.hedge(x,z-14,35,0,r.chance(.35)?1:0,1.24)
    if(r.chance(.55))this.hedge(x-17,z,22,Math.PI/2,1,1.17)
  }
  turbine(x:number,z:number){
    const {b,r}=this
    if(!this.quadrant(x,z,8,8,24))return
    const y=terrain(x,z)
    const h=42.5
    b.cylinder(x,y+h/2,z,1.02,h,0xf1ede1,.62,10)
    b.cylinder(x,y+1,z,1.58,2.1,0xc6c6b2,1.47,8)
    b.box(x,y+h,z-1.07,2.24,2.08,5.087,0xf7f7ef)
    b.box(x,y+h+1.21,z-2.37,.34,.37,.37,0xff5532,-2.05)
    this.rotors.push({x,y:y+h,z:z+1.84,angle:0,init:r.next()*TAU,speed:r.range(.49,.56)})
  }
  drainage(x:number,z:number){
    // Shallow ditches have the same animated surface as navigable canals.
    const b=this.b,r=this.r
    const width=this.wet?2.11:1.156
    const reed=r.chance(.6)
    for(let j=-3;j<=3;j++){
      const X=x+j*8
      if(!this.quadrant(X,z,4.1,2,14))continue
      const y=terrain(X,z)
      this.water.slab(X,y+.074,z,8.057,width*2,0xffffff)
      for(const k of [-1,1]){
        b.box(X,y+.08,z+k*width,8.029,.3,.45,0x7f934c,0,false)
        if(reed)for(let i=0;i<5;i++){
          const u=X+r.range(-4,4),v=z+k*width
          this.fine.face([u-.63,y,v],[u+r.range(-.3,.3),y+r.range(.52,1.34),v],[u+.47,y,v+.139],null,r.pick([0x629042,0xabac4c,0x727d35]))
        }
      }
    }
  }
  create(ix:number,iz:number,material:T.Material,frame:number){
    const {r,x,z}=this
    const meadow=this.wet||this.hill
    const grove=r.chance(.17+this.density*.77)
    const canal=meadow&&!this.hill&&r.chance(.82)||!this.hill&&!this.forest&&r.chance(.48)
    if(this.spots.length)this.streets()
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const X=x+(i+.5)*lot,Z=z+(j+.5)*lot
      const town=this.town(X,Z)
      const built=town>.215
      if(built){
        if(r.chance(this.hill?.59:this.reg==='bulb'?.38:Math.min(.984,town+.37)))this.cityBlock(X,Z,town)
        else if(this.quadrant(X,Z,22,22))this.hedge(X-16,Z,33,Math.PI*.5,1,1.064)
        continue
      }
      if(canal&&(j===0||j===2&&this.wet))this.drainage(X,Z-25.7)
      const large=grove&&r.chance(.28+this.density*.7)&&!this.windfarm
      if(large){
        const n=r.int(19,52)*(.66+this.density)
        for(let k=0;k<n;k++){
          this.tree(X+r.range(-25,25),Z+r.range(-25,25),r.range(.83,1.64),r.chance(this.forest?.68:.1)?2:0)
        }
      }else if(this.windfarm&&i%2===0&&j===1&&town<.23)this.turbine(X,Z)
      else if(r.chance(.085+town*.23))this.farm(X,Z)
      else if(r.chance(meadow?.16:.087))this.pasture(X,Z)
      else{
        if(r.chance(this.wet?.34:.51))this.hedge(X-23,Z,48,Math.PI*.5,r.chance(.47)?1:this.wet?3:0,r.range(.66,1.09))
        if(r.chance(.47))for(let k=0;k<r.int(2,5);k++)
          this.tree(X+r.range(-15,15),Z+r.range(-20,19),r.range(.92,1.49),r.chance(.87)?0:1)
      }
    }
    const root=new T.Group()
    this.b.add(root)
    const plants:[T.InstancedMesh,number][]=[]
    this.trees.forEach((t,idx)=>{
      const mesh=t.add(root)
      if(mesh)plants.push([mesh,idx])
    })
    this.cattle.add(root);this.bales.add(root)
    const near=this.fine.add(root,modelMat,false)
    this.water.add(root,material,false)
    return {x:x+step*.5,z:z+step*.5,root,rotors:this.rotors,plants,homes:this.homes,touched:frame,near,empty:root.children.length===0}
  }
}

export class Countryside {
  ring?:Grachten
  cache=new Map<number,Cell>()
  tick=0
  scene:T.Scene
  net:Network
  geo:Geography
  water:T.Material
  frustum=new T.Frustum()
  m=new T.Matrix4()
  bounds=new T.Sphere(new T.Vector3(),177)
  private lot=new T.Sphere(new T.Vector3(),14)
  private reduced=new T.Matrix4()
  private shrink=new T.Vector3()
  rotors=new T.InstancedMesh(rotor,modelMat,224)
  housing:T.InstancedMesh[]=[]
  constructor(s:T.Scene,n:Network,g:Geography,mat:T.Material){
    this.scene=s;this.net=n;this.geo=g;this.water=mat
    this.rotors.frustumCulled=false
    this.rotors.castShadow=true
    this.rotors.count=0
    s.add(this.rotors)
    for(let i=0;i<2*houseTypes;i++){
      const far=i>=houseTypes
      const geo=prefab('town'+i,()=>blockFace(i%houseTypes,far))
      const h=new T.InstancedMesh(geo,modelMat,far?2048:512)
      h.instanceMatrix.setUsage(T.DynamicDrawUsage)
      h.frustumCulled=false;h.castShadow=!far;h.receiveShadow=!far;h.count=0
      s.add(h);this.housing.push(h)
    }
  }
  update(rig:CameraRig,wind:number,quality:number,life:number){
    this.tick++
    const {center:c,distance:d}=rig, camera=rig.camera
    const asd=this.net.byCode.ASD
    const central=d<2310&&dist2(asd,c)<(1340+.65*d)**2
    if(central)this.ring??=new Grachten(asd,this.scene,this.water)
    this.ring?.update(rig,life,central)
    const ix=Math.floor(c.x/step),iz=Math.floor(c.z/step)
    this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    const radius=quality===0?655:rig.inside?1043:Math.min(1130,736+.51*d)
    const candidates:{i:number,j:number,key:number,d:number}[]=[]
    const k=Math.ceil(radius/step)
    let wheels=0
    for(const mesh of this.housing)mesh.count=0
    if(d<2070){
      const flatten=smooth(1470,2070,d)
      this.shrink.set(1-.76*flatten,1-.99*flatten,1-.76*flatten)
      for(let j=iz-k;j<=iz+k;j++)for(let i=ix-k;i<=ix+k;i++){
        const X=(i+.5)*step,Z=(j+.5)*step
        const dist=(c.x-X)**2+(c.z-Z)**2
        if(dist>radius**2)continue
        this.bounds.center.set(X,33,Z)
        if(dist>165**2&&!this.frustum.intersectsSphere(this.bounds))continue
        candidates.push({i,j,key:gridKey(i,j),d:dist})
      }
      candidates.sort((a,b)=>a.d-b.d)
      let builds=0
      for(const u of candidates){
        let cell=this.cache.get(u.key)
        if(!cell){
          if(builds>=(this.tick<3?4:quality===0?1:2)||builds>=1&&!canStreamBuild(false))continue
          const t0=performance.now()
          const parcel=new LandParcel(u.i,u.j,this.net,this.geo)
          cell=parcel.create(u.i,u.j,this.water,this.tick)
          if(!cell.empty)this.scene.add(cell.root)
          this.cache.set(u.key,cell)
          builds++
          recordStreamBuild(t0)
        }
        cell.touched=this.tick
        cell.root.visible=true
        const far=u.d>(quality===0?192:326)**2||d>648
        for(const [mesh,idx] of cell.plants){
          mesh.geometry=far?smallWoods[idx]:woods[idx]
          mesh.castShadow=!far
        }
        for(const {key,matrix} of cell.homes){
          const v=this.lot.center.setFromMatrixPosition(matrix)
          v.y+=8
          const dst=(v.x-c.x)**2+(v.z-c.z)**2
          // Include an apron behind the eye for shadows and canal reflections.
          if(dst>148**2&&!this.frustum.intersectsSphere(this.lot))continue
          const small=d>648||dst>(quality===0?168:quality===1?249:342)**2
          const mesh=this.housing[small?key+houseTypes:key]
          if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,flatten?this.reduced.copy(matrix).scale(this.shrink):matrix)
        }
        if(cell.near)cell.near.visible=u.d<(quality===0?196:387)**2&&d<660
        for(const mill of cell.rotors){
          this.m.makeRotationZ(mill.init-wind*mill.speed)
          this.m.setPosition(mill.x,mill.y,mill.z)
          this.rotors.setMatrixAt(wheels++,this.m)
        }
      }
    }
    this.rotors.count=wheels
    for(const h of this.housing){
      h.visible=h.count>0
      if(h.count){
        h.instanceMatrix.clearUpdateRanges()
        h.instanceMatrix.addUpdateRange(0,h.count*16)
        h.instanceMatrix.needsUpdate=true
      }
    }
    if(wheels)this.rotors.instanceMatrix.needsUpdate=true
    for(const [key,cell] of this.cache){
      if(cell.touched===this.tick)continue
      cell.root.visible=false
      if(this.tick-cell.touched>244||this.cache.size>(quality===0?52:102)){
        release(cell.root);this.cache.delete(key)
      }
    }
  }
}

