import * as T from 'three'
import {Rng,project,TAU,smooth,terrain} from '../core/math.ts'
import type {Network} from '../core/network.ts'
import {Batch,modelMat,type Pt} from './kit.ts'
import {type Geography,wood,regionAt} from './geography.ts'
import {windRotor} from './hamlets.ts'
import {benelux} from '../data/region.ts'

// Exaggerated national-scale models, like relief symbols on a railway table.
const roof=[0xb84f33,0xd06040,0x983f2e,0x484f59,0xcc623c]
function house(b:Batch,r:Rng,x:number,z:number,h:number,urban:boolean,de=false){
  const w=r.range(121,239),d=w*.697
  if(de){
    const size=w*1.46,depth=d*.67,level=h*(urban?1.29:.914)
    const tone=r.pick([0xeddaa8,0xd0bda4,0xac593b,0xdfc390,0xeedac6])
    b.box(x,level*.5,z,size,level,depth*2,tone,0,false)
    if(!urban||level<314){
      const c=r.pick([0x914633,0x824737,0x544e4d,0x51586a])
      for(const sign of [-1,1])b.beam([x,level,z+sign*depth],[x,level+.671*depth,z],29,c,size*1.03)
    }else b.box(x,level,z,size*1.04,27,depth*2.1,0x72675e,0,false)
    for(let j=62;j<level;j+=126)b.panel(x,j,z+depth+6,size*.764,53,0x506574,r.range(.21,.86))
    return
  }
  const color=r.pick([0xebba76,0xc28a60,0xd6ba99,0xeecca3,0xdccab7])
  b.box(x,h*.5,z,w,h,d*2,color,0,false)
  if(urban){
    b.box(x,h,z,w*1.06,38,d*2.12,0xe7ddbd,0,false)
    for(let i=89;i<h;i+=126){
      b.panel(x,i,z+d+6,w*.79,51,0x597380,r.range(.25,.85))
    }
  }else{
    const c=r.pick(roof)
    b.beam([x-w*.52,h,z],[x,h+.543*w,z],48,c,d*2.16)
    b.beam([x+w*.52,h,z],[x,h+.543*w,z],48,c,d*2.16)
    b.panel(x,h*.51,z+d+8,w*.49,62,0x746553,r.range(.35,.63))
  }
}
function miniatureMill(b:Batch,wind:boolean){
  const l=new Batch()
  if(wind){
    b.cylinder(0,656,0,59,1312,0xf9f7df,27,8)
    b.box(0,1324,-32,110,109,245,0xfaf7e6)
    b.cylinder(0,84,0,91,180,0xe9aa33,91,8)
    return windRotor()
  }
  b.cylinder(0,294,0,254,588,0xb35035,181,9)
  b.cylinder(0,590,0,275,66,0xfbeaca,275,9)
  b.cylinder(0,803,0,192,406,0x30584c,133,9)
  b.cylinder(0,1054,0,196,179,0x2a3746,77,8)
  b.panel(0,286,239,106,196,0xfcd384,.82)
  for(let i=0;i<4;i++){
    const a=i*TAU/4
    const at=(x:number,y:number):Pt=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),0]
    l.beam(at(-43,0),at(-43,657),61,0x553529)
    l.beam(at(38,107),at(38,653),135,0xffedc8,69)
  }
  l.orb(0,0,74,92,92,83,0xe9612d,6,4)
  return l
}
function vessel(n:number){
  const b=new Batch()
  const half=n%2?265:536,w=n%2?92:127
  b.box(0,43,0,half*2,172,w*2,0x263c52)
  for(const k of [-1,1]){
    b.face([half*k,138,w],[half*k,138,-w],[(half+w)*k,143,0],null,0xffefd7)
    b.face([half,138,k*w],[half+w,142,0],[half+w,-10,0],[half,-12,k*w],0xce553c)
    b.box(0,106,w*k,half*2,64,29,0xf8e5bc)
    for(let j=0;j<3;j++){
      const x=-half-178-220*j
      b.face([x,8,w*k],[x-351,9,k*(w+155)],[x-391,10,k*(w+198)],[x-64,8,k*w],0xb5e1d9)
    }
  }
  if(n%2){
    b.box(0,398,0,36,752,36,0x614b38)
    b.face([0,174,0],[0,798,0],[-335,206,83],null,0xfffae4)
    b.face([33,223,9],[33,685,9],[255,243,21],null,0xffe8af)
  }else{
    b.box(-383,252,0,172,255,218,0xfaf3d9)
    b.box(-402,396,0,106,94,183,0x254460,.66)
    for(let j=0;j<4;j++){
      b.box(-124+j*175,189,0,151,153,204,[0xdd5739,0xffbe35,0x4463a0,0xa8462c][j])
    }
  }
  return b.mesh(undefined,false)
}
export class AtlasScenery {
  root=new T.Group()
  cities=new T.Group()
  density={value:1}
  mills:{root:T.Group,blade:T.Mesh,offshore:boolean,phase:number}[]=[]
  ships:{ship:T.Mesh,x:number,z:number,course:number,offset:number}[]=[]
  constructor(net:Network,geo:Geography){
    const b=new Batch(),dots=new Batch(),r=new Rng(14866)
    const anchors:number[]=[],ground:number[]=[]
    const pivot=(x:number,z:number)=>{
      while(anchors.length<2*b.light.length)anchors.push(x,z)
      while(ground.length<2*dots.light.length)ground.push(x,z)
    }
    const clump=(x:number,z:number,n:number,spread:number)=>{
      for(let i=0;i<n;i++){
        const u=x+r.range(-spread,spread),v=z+r.range(-spread,spread)
        if(!geo.dry(u,v))continue
        const size=r.range(71,178)
        b.cylinder(u,159,v,size,337,r.pick([0x45835b,0x51874d,0x669c4b,0x307553]),0,6)
        dots.cylinder(u+35,56,v+51,size*1.13,3,0x324326,size*1.14,6)
        pivot(x,z)
      }
    }
    for(const st of net.stations){
      if(st.tram)continue
      if(st.rank===0&&r.chance(.68))continue
      const city=st.rank>1
      const count=[2,4,9,17][st.rank]
      for(let j=0;j<count;j++){
        const a=j*2.39,d=(.347+j/count)*r.range(348,city?843:594)
        const u=st.x+d*Math.cos(a),v=st.z+d*Math.sin(a)
        if(!geo.dry(u,v))continue
        const h=(city?1.359:1)*r.range(112,304)*(st.code==='RTD'||st.code==='GVC'?1.65:1)
        house(b,r,u,v,h,city&&r.chance(.41),st.country==='DE')
        dots.slab(u+43,83,v+71,274,362,0x493715)
        pivot(st.x,st.z)
      }
    }
    for(let i=0;i<504;i++){
      const x=r.range(-22700,23500),z=r.range(-27980,27990)
      if(!geo.dry(x,z))continue
      const forest=wood(x,z)
      const patch=['vel','east','hills','brab','maas'].includes(regionAt(x,z))
      if(r.chance(patch?.7:.37))clump(x,z,r.int(3,patch?13:6)+Math.floor(forest*31),r.range(286,861))
    }
    for(let i=0;i<49;i++)clump(r.range(3133,9064),r.range(-3946,2012),r.int(7,17),r.range(440,842))
    if(benelux)for(let i=0;i<346;i++){
      const x=r.range(-35000,15500),z=r.range(17600,59070)
      if(geo.dry(x,z))clump(x,z,r.int(2,7)+Math.floor(wood(x,z)*29),r.range(535,1022))
    }
    const mat=modelMat.clone()
    mat.customProgramCacheKey=()=>'atlas-houses'
    const shadow=new T.MeshBasicMaterial({vertexColors:true,opacity:.26,transparent:true,depthWrite:false})
    for(const [batch,material,data] of [[b,mat,anchors],[dots,shadow,ground]] as const){
      const mesh=batch.add(this.cities,material,false)!
      mesh.geometry.setAttribute('anchor',new T.Float32BufferAttribute(data,2))
      material.onBeforeCompile=(shader,renderer)=>{
        if(material===mat)modelMat.onBeforeCompile(shader,renderer)
        shader.uniforms.density=this.density
        shader.vertexShader='attribute vec2 anchor;uniform float density;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          transformed.xz=mix(anchor,position.xz,density);
        `)
      }
    }
    this.root.add(this.cities)
    const mill=(lon:number,lat:number,offshore=false)=>{
      const st=project(lon,lat)
      const root=new T.Group(),m=new Batch(),blade=miniatureMill(m,offshore).mesh(undefined,false)
      m.add(root,undefined,false)
      if(offshore){blade.position.set(0,1333,81);blade.scale.setScalar(31)}
      else blade.position.set(0,961,253)
      root.add(blade)
      root.rotation.y=-.32;root.position.set(st.x,0,st.z)
      this.root.add(root)
      this.mills.push({root,blade,phase:r.next()*TAU,offshore})
    }
    for(const [x,z] of [[4.8,52.78],[5.7,52.55],[6.23,53.274],[5.81,53.03],[4.57,52.279],[4.13,51.68],[4.88,51.97],[6.566,52.41],[5.08,51.606],[5.865,50.867]])mill(x,z)
    for(const [x,z]of [[4.0,52.464],[3.719,51.99],[5.312,52.758]]){
      for(let j=0;j<3;j++)mill(x+j*.104,z+j*.019,true)
    }
    const ports=[[3.94,52.29,.44],[3.47,51.85,-.62],[4.44,52.78,-1.26],[5.299,52.51,.08],[5.53,52.834,.4],[3.65,52.95,-.426],[3.48,51.71,.61],[4.79,53.36,-.12],[6.444,53.672,-.08]]
    ports.forEach(([lon,lat,course],i)=>{
      const ship=vessel(i),p=project(lon,lat)
      ship.rotation.y=-course
      this.ships.push({ship,...p,course,offset:r.next()*TAU})
      this.root.add(ship)
    })
  }
  update(d:number,wind:number,time:number,sea:number){
    const fade=smooth(5150,9100,d)*Math.min(1.19,d/88200)
    this.root.visible=fade>.001
    if(!this.root.visible)return
    this.cities.scale.y=fade
    this.density.value=fade
    for(const {root,blade,phase,offshore}of this.mills){
      const f=smooth(10300,19400,d)*Math.min(1.1,d/64700)
      root.visible=f>.025
      if(!root.visible)continue
      root.position.y=offshore?sea:0
      root.scale.setScalar(f*(offshore?.92:1))
      blade.rotation.z=phase-wind*(offshore?.77:.4)
    }
    for(const {ship,x,z,course,offset}of this.ships){
      const f=smooth(14200,26700,d)*Math.min(1.14,d/73600)
      ship.visible=f>.026
      if(!ship.visible)continue
      const slide=Math.sin(time*.027+offset)*1390
      ship.scale.setScalar(f*1.09)
      ship.position.set(x+slide*Math.cos(course),sea+32,z+slide*Math.sin(course))
    }
  }
}

