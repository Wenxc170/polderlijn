import * as T from 'three'
import { Grid, deg, mix, smooth, terrain, type Pose, type XZ } from '../core/math.ts'
import type { Network, Link } from '../core/network.ts'
import atlas from '../data/roads.json' with {type:'json'}
import {german} from '../data/region.ts'
import { Batch, canStreamBuild, labelTexture, placard, recordStreamBuild, release, type Pt } from './kit.ts'
import {roadAt,type RoadNode,type RoadRun} from './roadPlan.ts'
import type {Geography} from './geography.ts'
import type {CameraRig} from '../view/camera.ts'

const sites:Record<string,(number|string)[][]>=atlas.crossings
const registries=new WeakMap<Network,Highways>()
const line=0xedead6,concrete=0xaaa99d,steel=0x49636b
const pt=(p:Pose,z:number,h:number):Pt=>[p.x-p.dz*z,p.y+h,p.z+p.dx*z]
const rect=(b:Batch,p:Pose,q:Pose,z:number,w:number,h:number,c:number)=>{
  const a=z+w*.5,k=z-w*.5
  b.face(pt(p,a,h),pt(q,a,h),pt(q,k,h),pt(p,k,h),c)
}
export type Viaduct=XZ & {id:number,link:Link,at:number,route:string,dx:number,dz:number,width:number,angle:number,
    deck:number,lo:number,hi:number,wide:boolean,seen:number,root?:T.Group,run?:RoadRun}
export function underRoad(road:Viaduct,x:number,z:number,r:number){
  const u=x-road.x,v=z-road.z,s=u*road.dx+v*road.dz
  if(s<road.lo-14-r||s>road.hi+14+r)return false
  const end=Math.min(s-road.lo,road.hi-s)<34+r
  return Math.abs(road.dx*v-road.dz*u)<road.width+(end?20:2.5)+r
}
export function nearHighways(net:Network,x:number,z:number,r:number){
  const result:Viaduct[]=[]
  registries.get(net)?.grid.visit(x,z,r+758,o=>{if(underRoad(o,x,z,r))result.push(o)})
  return result
}
// A shared portal at the edge of the miniature landscape lets traffic
// disappear inside a covered cutting instead of vanishing on open pavement.
function cover(b:Batch,p:Pose,w:number,dir:number){
  b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx)+(dir===1?0:Math.PI),()=>{
    for(const k of [-1,1]){
      b.box(3,2.3,k*w,25,5.18,.78,0x878b82)
      b.box(3,2.28,k*(w+1.26),25,5.31,2.07,0x988a6e)
      b.beam([3,5.66,k*(w+.8)],[3,-.58,k*(w+19)],1.25,0x85a64e,25.6)
      b.box(-9.76,2.36,k*w,1.53,5.47,1.37,concrete)
      b.box(-10.1,4.06,k*(w-.8),.34,.182,.293,0xffd174,-.98)
    }
    b.box(3,5.05,0,25.7,.81,w*2+2.42,concrete)
    b.box(3,5.59,0,25.7,.44,w*2+3.1,0x8cae5c)
    b.box(14.9,2.448,0,.87,5.2,w*2,0x1a262d)
    for(let j=-3;j<=3;j++){
      b.orb(j%2*4+2,6.32,w*j*.42,3.45,1.73,2.43,j%2?0x62974a:0x527b36,6,4)
      b.box(-10,6.16,j*w*.34,.09,.918,.085,steel)
    }
    b.box(-10,6.54,0,.12,.097,w*2.19,steel)
  })
}
function board(parent:T.Group,b:Batch,p:Pose,r:Viaduct,dir:number){
  const angle=r.angle+(dir===1?0:Math.PI),w=r.width
  b.at(p.x,p.y,p.z,angle,()=>{
    for(const k of [-1,1]){
      b.box(0,3.01,k*w,.26,6.12,.252,steel)
      b.box(0,.512,k*w,.47,.914,.47,concrete)
    }
    b.box(0,6.14,0,.29,.417,2*w+.73,steel)
    b.box(-.3,6.18,w*.5,.238,2.521,w*.922,0x9eaaa3)
  })
  const route=r.route
  const texture=labelTexture(384,128,g=>{
    if(r.link.a.country==='DE'){
      const freeway=route.startsWith('A')
      g.fillStyle=freeway?'#00519b':'#ffc928';g.fillRect(0,0,384,128)
      g.strokeStyle=g.fillStyle=freeway?'#fff':'#141925'
      g.lineWidth=4;g.strokeRect(4,4,376,120)
      g.beginPath()
      g.moveTo(106,27);g.lineTo(192,14);g.lineTo(278,27);g.lineTo(278,101)
      g.lineTo(192,114);g.lineTo(106,101);g.closePath();g.stroke()
      g.font='bold 73px Arial';g.textAlign='center';g.fillText(route.slice(1),192,89,151)
      g.font='bold 85px Arial';g.fillText('↑',54,93);g.fillText('↑',328,93)
      return
    }
    g.fillStyle='#135399';g.fillRect(0,0,384,128)
    g.strokeStyle='#f5f3e8';g.lineWidth=4;g.strokeRect(5,5,374,118)
    g.fillStyle=route.startsWith('A')?'#c22c32':route.startsWith('N')?'#ffd644':'#138259'
    g.fillRect(91,19,202,90)
    g.fillStyle=route.startsWith('N')?'#202c3c':'#fff'
    g.font='bold 63px Arial';g.textAlign='center';g.fillText(route,192,86,184)
    g.fillStyle='#fff';g.font='bold 84px Arial';g.fillText('↑',51,89);g.fillText('↑',333,89)
  })
  const [x,y,z]=pt(p,dir*w*.5,6.18)
  placard(parent,texture,x-.438*r.dx*dir,y,z-.438*r.dz*dir,w*.914,2.46,angle+Math.PI/2)
}
function build(r:Viaduct){
  const w=r.width,root=r.root=new T.Group(),b=new Batch(),nodes:RoadNode[]=[]
  // Keep the complete overhead and wire envelope clear. The ramp joins
  // a level crown at zero slope on either side of the railway.
  const step=8
  for(let d=r.lo;d<=r.hi;d+=step){
    const x=r.x+d*r.dx,z=r.z+d*r.dz
    const ground=Math.max(terrain(x,z),terrain(x-r.dz*w,z+r.dx*w),terrain(x+r.dz*w,z-r.dx*w))
    const y=mix(r.deck,ground,smooth(48,229,Math.abs(d)))
    nodes.push({x,y,z,d,dx:r.dx,dz:r.dz,grade:0,s:d,ground,lift:y-ground,wet:false,ok:true})
  }
  r.run={nodes,first:0,last:nodes.length-1,openA:true,openB:true}
  for(let i=0;i<nodes.length-1;i++){
    const p=nodes[i],q=nodes[i+1],s=Math.abs(p.d+4)
    const beam=(z:number,h:number,height:number,width:number,c:number)=>b.beam(pt(p,z,h),pt(q,z,h),height,c,width)
    rect(b,p,q,0,w*2,.19,0x555e62)
    for(const k of [-1,1]){
      rect(b,p,q,k*(w-.832),.141,.23,line)
      if(r.wide){
        rect(b,p,q,k*.94,.161,.232,line)
        rect(b,p,roadAt(r.run,p.s+4),k*(w*.5),.145,.239,line)
      }
      if(s<220||i%2===0)b.beam(pt(p,k*(w-.163),.108),pt(p,k*(w-.163),.986),.124,steel)
      beam(k*(w-.163),.924,.227,.189,0xb0b5aa)
      if(s<112){
        beam(k*w,-.253,.88,.627,0xc4bda9)
        beam(k*w,-.606,.225,.708,0x427379)
        beam(k*w,1.28,.146,.151,0x477274)
        b.beam(pt(p,k*w,.16),pt(p,k*w,1.28),.111,steel)
      }else{
        // A low vegetated embankment supports the sloping approaches.
        const base=(node:RoadNode):Pt=>{
          const z=k*(w+1.2+node.lift*1.07)
          const v=pt(node,z,0)
          v[1]=terrain(v[0],v[2])-.55;return v
        }
        b.face(pt(p,k*w,.178),pt(q,k*w,.178),base(q),base(p),0x859e52)
      }
    }
    if(r.wide)beam(0,.399,.511,.655,0xaba899)
    else rect(b,p,roadAt(r.run,p.s+4),0,.137,.226,line)
    if(s<112){
      beam(0,-.482,1.25,w*2.002,concrete)
      for(const k of [-1,1])beam(k*.52*w,-1.103,.628,1.472,steel)
    }else if(Math.max(p.lift,q.lift)>.15){
      for(const k of [-1,1])beam(k*(w-.19),.184,.297,.434,concrete)
    }
  }
  for(const k of [-1,1]){
    const bank=roadAt(r.run,k*112)
    b.at(bank.x,bank.y,bank.z,r.angle+(k===1?0:Math.PI),()=>{
      const h=Math.max(.43,bank.y-terrain(bank.x,bank.z))
      b.box(.07,-h/2,0,1.65,h+.21,2*w+.36,concrete)
      for(const g of [-1,1]){
        b.box(-.286,-h/2,g*(w-.127),2.47,h+.263,.835,0x948f80)
        b.beam([0,.065,g*w],[0,-h-.31,g*(w+1.25+h*1.07)],.32,0xaba899,.74)
        b.face([0,.062,g*w],[0,-h-.31,g*(w+1.25+h*1.07)],[0,-h-.51,g*w],null,0x8e8577)
      }
    })
    for(const s of [56,88]){
      const p=roadAt(r.run,k*s)
      b.at(p.x,p.y,p.z,r.angle,()=>{
        b.box(0,-1.61,0,2.026,.883,w*1.92,0xb2afa5)
        for(const g of [-1,1]){
          const h=Math.max(1,p.y-terrain(p.x,p.z))
          b.cylinder(0,-1.955-h*.5,g*w*.506,1.099,h+.11,concrete,1.346,8)
          b.box(0,-h+.155,g*w*.506,3.79,.96,3.81,0x878e86)
        }
      })
    }
    if(r.route)board(root,b,roadAt(r.run,k*141),r,-k)
    cover(b,roadAt(r.run,k===1?r.hi-7:r.lo+7),w,k)
  }
  b.add(root)
  return root
}

export class Highways {
  grid=new Grid<Viaduct>(940)
  active=new Set<Viaduct>()
  visible:Viaduct[]=[]
  frame=0
  parent:T.Group
  constructor(net:Network,geo:Geography,parent:T.Group){
    this.parent=parent
    registries.set(net,this)
    let id=0
    for(const e of net.links){
      const candidates=sites[e.code]??german?.motor?.[e.code]?.map(([d,angle,route])=>[e.length*d/1e5,angle,route])??[]
      for(const [chain,bearing,name] of candidates){
        const at=+chain,p=e.point(at),angle=deg(+bearing),dx=Math.cos(angle),dz=Math.sin(angle)
        if(e.isUnderground(at)||e.bridges.some(([a,b])=>a-95<at&&b+95>at))continue
        const route=String(name).split(' ')
        const label=e.a.country==='NL'?route.find(s=>s[0]==='A')||route[0]:route[0]
        const wide=!!label&&!label.startsWith('N')&& !/^B\d/.test(label),width=wide?8.88:5.42
        const deck=Math.max(...[-21,0,21].map(d=>e.point(at+d).y))+9.99
        const approach=(dir:number)=>{
          for(let s=0;s<=704;s+=8){
            const x=p.x+dx*dir*s,z=p.z+dz*dir*s
            for(const k of [-1,0,1]){
              const u=x-k*dz*(width+1),v=z+k*dx*(width+1)
              if(!geo.dry(u,v)||s<230&&Math.abs(terrain(u,v)-deck+11)>4.8)return s-32
            }
            if(s>=48&&!net.clear(x,z,19))return s-32
          }
          return 704
        }
        const lo=-approach(-1),hi=approach(1)
        if(lo> -344||hi<344)continue
        const road:Viaduct={id:id++,x:p.x,z:p.z,angle,dx,dz,link:e,at,wide,width,lo,hi,route:label,deck,seen:0}
        this.grid.insert(p.x,p.z,road)
      }
    }
  }
  update(rig:CameraRig){
    this.frame++;this.visible.length=0
    const c=rig.center
    if(rig.distance<835)this.grid.visit(c.x,c.z,1450,r=>{
      if(!underRoad(r,c.x,c.z,rig.inside?764:605))return
      if(!r.root){
        if(!canStreamBuild(false)&&!underRoad(r,c.x,c.z,264))return
        const start=performance.now()
        this.parent.add(build(r));this.active.add(r);recordStreamBuild(start)
      }
      r.root!.visible=true;r.seen=this.frame;this.visible.push(r)
    })
    for(const r of this.active)if(r.seen!==this.frame){
      r.root!.visible=false
      if(this.frame-r.seen>142){
        release(r.root!);r.root=undefined;r.run=undefined;this.active.delete(r)
      }
    }
  }
}
