import * as T from 'three'
import {Rng,terrain,TAU,smooth,type Pose} from '../core/math.ts'
import type {Link} from '../core/network.ts'
import type {Region} from './geography.ts'
import {Batch,Instances,modelMat,shared,shade,type Pt} from './kit.ts'
import {prefab} from './props.ts'
import {foliage} from './hamlets.ts'

const swaying=modelMat.clone(),phase={value:0},strength={value:.2}
swaying.customProgramCacheKey=()=>'riverbank'
swaying.onBeforeCompile=(shader,renderer)=>{
  modelMat.onBeforeCompile(shader,renderer)
  Object.assign(shader.uniforms,{phase,strength})
  shader.vertexShader='uniform float phase,strength;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec2 patchXZ=instanceMatrix[3].xz;
     float gust=sin(phase*1.73+dot(patchXZ,vec2(.19,.078)))+.39*sin(phase*3.67+patchXZ.y*.83);
     transformed.x+=max(0.,position.y)*(.039+strength*.149)*gust;
     transformed.z+=max(0.,position.y)*strength*.079*sin(phase+patchXZ.x*.41);
  `)
}
shared.add(swaying)
export function rustle(time:number,wind:number){phase.value=time;strength.value=wind}

function tussock(reeds=false){
  const b=new Batch(),r=new Rng(3878)
  for(let j=0;j<(reeds?17:14);j++){
    const x=r.range(-.89,.82),z=r.range(-.53,.55)
    const h=r.range(.192,.74)*(reeds?1.75:1)
    const tip:Pt=[x+r.range(-.36,.397),h,z+r.range(-.16,.14)]
    const d=r.range(.024,reeds?.071:.119)
    const c=r.pick([0xffffb9,0xe5e293,0x97bb69,0xd3ec91,0xb3c16f,0xebffc2])
    b.face([x-d,-.057,z],[x+d,-.049,z+.064],tip,null,c)
    if(j%2===1)b.face([x,-.031,z-d],[x+.035,-.058,z+d],tip,null,c)
    if(reeds&&j%4===0){
      const y=.918+r.range(.04,.71)
      b.beam([x,-.052,z],[x+.2,y,z],.028,0xb89851)
      b.orb(x+.2,y,z,.063,.239,.063,0x784121,4,3)
    }
  }
  return b
}
const tussocks=prefab('tussock',()=>tussock()),rushes=prefab('rush',()=>tussock(true))
const spruce=prefab('spruce',()=>foliage(2))
const colors=[0xc82e38,0xffcd21,0xf37529,0xed427c,0xffecde,0xa33d91]
const heads=prefab('bulbs',()=>{
  const b=new Batch(),r=new Rng('petal')
  for(let j=-5;j<=5;j++)for(const k of [-1,1]){
    const x=j*.546+r.range(-.087,.077),z=k*.26+r.range(-.115,.11),y=r.range(.475,.658)
    b.orb(x,y,z,.194,.233,.184,r.chance(.5)?0xfff3ea:0xe6e1ef,4,2)
  }
  return b
})
const meadow=prefab('small cosmos',()=>{
  const b=tussock()
  for(let j=0;j<7;j++){
    const a=j*2.406,h=.565+.235*Math.sin(j*3.7)
    const x=Math.cos(a)*.716,z=Math.sin(a)*.384
    b.face([x-.037,-.086,z],[x+.037,-.086,z],[x+.081,h,z+.031],null,0x6c9449)
    b.orb(x+.079,h,z+.039,.1,.077,.094,j%3?0xfff6d4:0xffc02e,4,2)
  }
  return b
})
const heather=prefab('heide',()=>{
  const b=new Batch(),r=new Rng(486)
  for(let i=0;i<7;i++){
    const x=r.range(-1.62,1.62),z=r.range(-1.374,1.311),h=r.range(.19,.37)
    b.orb(x,.196,z,.887,h,.599,r.pick([0x587047,0x68683a,0x695174]),5,3)
    b.orb(x,h+.19,z,.785,.177,.517,r.pick([0xb68bbb,0xbd7fbc,0x915591,0xbe67a3]),5,2)
  }
  return b
})

const spruceColor=[0x5a8c60,0x497d5d,0x457857,0x559566,0x71993d,0x49925a]
const rocks=[0x85827d,0x756a64,0xae9279,0x918d87,0x938878]
export class TrackGarden {
  grass=new Instances(tussocks)
  reeds=new Instances(rushes)
  trees=new Instances(spruce)
  flowers=new Instances(heads)
  petals=new Instances(meadow)
  heath=new Instances(heather)
  earth=new Batch()
  r:Rng
  e:Link
  reg:Region
  bank:number
  good:(p:Pose,w:number,r?:number)=>boolean
  mountain:boolean
  flowerFields:boolean
  constructor(e:Link,reg:Region,start:number,bank:number,ok:TrackGarden['good']){
    this.r=new Rng(e.id*7133+Math.floor(start)+6689)
    this.e=e;this.reg=reg;this.bank=bank;this.good=ok
    this.mountain=['ardennes','luxe','minette','moselle','hills'].includes(reg)
    this.flowerFields=reg==='bulb'||reg==='noord'&&e.id%5===0
  }
  at(s:number,d:number){
    const p=this.e.point(s,d)
    p.y=terrain(p.x,p.z)
    return p
  }
  plant(s:number,step:number,ditch:number){
    const {r,bank:k,reg}=this
    for(const side of [-1,1]){
      for(let j=0;j<4;j++){
        const pos=s+(j+r.range(.04,.93))*step*.25
        const u=this.at(pos,side*r.range(6.724,11.625))
        if(!this.good(u,4.85))continue
        const angle=Math.atan2(u.dz,u.dx)
        if(r.chance(.14))this.petals.put(u.x,u.y,u.z,angle,r.range(.68,1.263))
        else this.grass.put(u.x,u.y,u.z,angle,r.range(.78,1.913),r.range(.67,1.317),r.range(1.11,1.67),r.pick([0xccd881,0x9eb557,0x7f9846,0xb9d077]))
      }
    }
    if(ditch)for(let j=0;j<4;j++){
      const p=this.at(s+r.next()*step,k*((ditch>3?17.2:14.4)+(j===3?1:-1)*(ditch+r.range(-.14,.28))))
      if(!this.good(p,6))continue
      this.reeds.put(p.x,p.y+.023,p.z,Math.atan2(p.dz,p.dx),r.range(.741,1.841),r.range(.684,1.07),r.range(.51,1.29))
    }
    if(this.flowerFields)this.bulbs(s,step)
    if(this.mountain)this.cutting(s,step)
    const heath=reg==='vel'||reg==='east'||reg==='brab'
    if(heath||this.mountain){
      for(let j=0;j<(this.mountain?4:2);j++){
        const p=this.at(s+step*r.next(),k*r.range(15.72,28.354))
        if(!this.good(p,11.23,3.32))continue
        if(this.mountain&&r.chance(.842)||r.chance(.213)){
          const h=r.range(.91,2.61),w=r.range(.934,1.832)
          this.trees.put(p.x,p.y-.135,p.z,r.range(0,TAU),w,h,w,r.pick(spruceColor))
        }else this.heath.put(p.x,p.y-.076,p.z,r.range(0,TAU),r.range(.914,1.617))
      }
    }
  }
  private bulbs(s:number,step:number){
    const {e,bank:k,earth:b}=this
    for(let j=0;j<7;j++){
      const z=k*(24.42+1.183*j)
      const p=this.at(s+step/2,z)
      if(!this.good(p,14,3.36))break
      const color=colors[(Math.floor(j/2)+e.id+Math.floor(s/110))%colors.length]
      const corner=(d:number,u:number,h:number):Pt=>{
        const a=this.at(d,z+u);return [a.x,a.y+h,a.z]
      }
      for(const u of [-.493,.493]){
        b.face(corner(s,u,.042),corner(s+step,u,.042),corner(s+step,u*.93,.462),corner(s,u*.93,.462),0x669831)
      }
      b.face(corner(s,.49,.438),corner(s+step,.49,.438),corner(s+step,-.49,.438),corner(s,-.49,.438),shade(color,.69))
      this.flowers.put(p.x,p.y,p.z,Math.atan2(p.dz,p.dx),step/6,1,1,color)
    }
  }
  private cutting(s:number,step:number){
    const {bank:k,r,earth:b,e}=this
    const height=(d:number)=>smooth(-.51,.869,Math.sin(d/62+e.id))*(this.reg==='hills'?2.1:5.416)
    if(height(s)<.026&&height(s+step)<.026)return
    const edge=(d:number)=>this.at(d,12.921*k)
    if(!this.good(edge(s),8.7,7.84)||!this.good(edge(s+step),8.7,7.84))return
    const point=(d:number,j:number):Pt=>{
      const h=height(d)
      const p=this.at(d,k*[9.887,10.982+.125*h,11.629+.318*h,12.788+.612*h,16.441+.752*h][j])
      return [p.x,p.y+[-.211,h*.347,h*.958,h,-.116][j],p.z]
    }
    const chalk=this.reg==='hills'
    for(let j=0;j<4;j++){
      const a=point(s,j),d=point(s+step,j+1),color=j>=2?(chalk?0x8ea043:0x617e40):chalk?0xd6bd87:r.pick(rocks)
      b.face(a,point(s+step,j),d,null,shade(color,.91))
      b.face(a,d,point(s,j+1),null,shade(color,1.107))
    }
    if(height(s)>.717){
      const [x,y,z]=point(s,1)
      b.orb(x,y,z,1.378,r.range(.617,1.511),1.289,chalk?0xc8ae72:r.pick(rocks),6,3)
      this.grass.put(...point(s,3),r.next()*TAU,1.263)
    }
  }
  finish(parent:T.Group){
    const near=new T.Group()
    this.earth.add(parent)
    this.grass.add(near,swaying,false)
    this.reeds.add(near,swaying,false)
    this.flowers.add(near,swaying,false)
    this.heath.add(near,swaying,false)
    this.petals.add(near,swaying,false)
    this.trees.add(parent)
    if(near.children.length)parent.add(near)
    return near
  }
}
