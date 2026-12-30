import * as T from 'three'
import { Batch, type Pt } from './kit.ts'
import { Rng, clamp, mod, smooth, type Pose } from '../core/math.ts'
import type { Link,Network } from '../core/network.ts'
import { clearSide,fouls,railExtent } from '../core/gauge.ts'
import type { Geography } from './geography.ts'
import type { Simulation } from '../core/sim.ts'
import { sailboat } from './coastal.ts'
import { boat } from './props.ts'
import { hohenzollern } from './hohenzollern.ts'
import { koelnerUfer } from './koeln.ts'

const cream=0xebe6cf, iron=0x344e56, teal=0x26706d, pale=0x85aaa7, rail=0x689599
const caisson=0xa99f86, red=0xcf4727
const along=(p:Pose,z:number,y=0):Pt=>[p.x-p.dz*z,p.y+y,p.z+p.dx*z]
const at=(b:Batch,p:Pose,f:()=>void)=>b.at(p.x,p.y,p.z,Math.atan2(p.dz,p.dx),f)
export const liftHalf=14
export type RiverMotion=(sim:Simulation)=>void

function pier(b:Batch,p:Pose,w:number,wide=false){
  const h=p.y+.5
  at(b,p,()=>{
    for(const side of [-1,1]){
      const z=side*w*.68
      b.cylinder(0,-.8-h*.5,z,wide?1.91:1.49,h,0x958d75,wide?1.57:1.29,8)
      b.cylinder(0,-h+.16,z,wide?2.03:1.62,.76,0x696e66,wide?2.03:1.62,8)
    }
    b.box(0,-1.49,0,wide?4.93:3.86,1.19,w*2+2.8,caisson)
    b.box(0,-.886,0,wide?5.06:4.04,.264,w*2+3.1,cream)
    for(const s of [-1,1])b.box(0,-.54,w*s,1.226,.65,.756,iron)
  })
}

// Each arch follows the actual curved centreline and keeps both live wires clear.
function fixedSpan(b:Batch,e:Link,l:number,r:number,w:number,net:Network){
  const n=Math.max(10,Math.ceil((r-l)/4.53))
  const h=clamp((r-l)*.226,10.2,22.8)
  const deep=e.code==='NML–NM'||e.id%3===0
  const dark=deep?0x2a5e61:0x415e74,light=deep?0x50928a:0x91aabc
  const node=(i:number)=>e.point(l+(r-l)*i/n)
  const level=(i:number)=>2.1+h*4*(i/n)*(1-i/n)
  // A truss is a single load-bearing structure. A missing side must not
  // leave a row of crossbeams hanging above a junction. At shared decks
  // or under another viaduct use a shallow plate girder below rail level.
  const arch=r-l>=39&&Array.from({length:n},(_,i)=>i).every(i=>{
    const p=node(i),q=node(i+1),high=Math.max(level(i),level(i+1))+.63
    if(![-1,1].every(k=>clearSide(net,e,l+(r-l)*i/n,p,q,(w+1)*k,1.42,high,-1.04)))return false
    if(high>7.2)for(let d=-w;d<=w;d+=2.46){
      const [x,y,z]=along(p,d)
      if(fouls(net,x,y,z,1.28,high,7.17))return false
    }
    return true
  })
  for(let i=0;i<n;i++){
    const p=node(i),q=node(i+1),a=level(i),c=level(i+1)
    for(const sign of [-1,1]){
      const z=w*sign,u=(w+1.23)*sign
      if(!arch){
        if(!clearSide(net,e,l+(r-l)*i/n,p,q,z,.48,.18,-1.52))continue
        b.beam(along(p,z,-.74),along(q,z,-.74),1.47,dark,.53)
        for(const y of [-1.42,-.08])b.beam(along(p,z,y),along(q,z,y),.14,light,.85)
        b.beam(along(p,z+sign*.29,-.08),along(p,z+sign*.29,-1.43),.16,iron,.28)
        continue
      }
      b.beam(along(p,z,-.43),along(q,z,-.43),1.17,dark,.64)
      b.beam(along(p,z,.137),along(q,z,.137),.122,pale,.76)
      b.beam(along(p,z,a),along(q,z,c),.77,dark,.68)
      b.beam(along(p,z,a+.38),along(q,z,c+.38),.126,light,.868)
      b.beam(along(p,z,a-.39),along(q,z,c-.39),.104,light,.86)
      b.beam(along(p,z,.0),along(p,z,a),.278,light,.316)
      if(i<n/2)b.beam(along(p,z,a),along(q,z,.06),.244,dark,.194)
      else b.beam(along(p,z,.06),along(q,z,c),.244,dark,.194)
      if(i===n-1)b.beam(along(q,z,.0),along(q,z,c),.278,light,.316)
      b.beam(along(p,z+sign*.122,a),along(p,z+sign*.122,a+.02),.42,light,.541)
      b.beam(along(p,u,.08),along(q,u,.08),.22,0xb19e80,1.83)
      b.beam(along(p,(w+2)*sign,.21),along(p,(w+2)*sign,1.39),.106,iron)
      for(const height of [.62,1.38])b.beam(along(p,(w+2)*sign,height),along(q,(w+2)*sign,height),.079,cream)
      b.beam(along(p,(w+1.92)*sign,.01),along(p,z,-.89),.206,dark)
      if(i===2||i===n-2)at(b,p,()=>{
        b.box(0,2.14,u,.082,4.28,.082,iron)
        b.box(0,4.27,u,.65,.285,.411,cream,1.23)
      })
    }
    if(!arch)continue
    if(a>8.34)b.beam(along(p,w,a-.13),along(p,-w,a-.13),.41,dark,.46)
    if(a>8.34&&c>8.34){
      b.beam(along(p,w,a-.13),along(q,-w,c-.13),.19,light)
      b.beam(along(p,-w,a-.13),along(q,w,c-.13),.19,light)
    }
    if(i%5===0&&i>1&&i<n-1){
      b.beam(along(p,w,7.44),along(p,-w,7.44),.151,iron)
      for(const s of [-1,1])b.beam(along(p,2.24*s,7.43),along(p,2.24*s,5.97),.083,iron)
    }
  }
}

function machinery(b:Batch,e:Link,mid:number,w:number,root:T.Group){
  const weight=new Batch(),lamps=new Batch()
  for(const side of [-1,1]){
    const p=e.point(mid+side*(liftHalf+1.91))
    pier(b,p,w+.82,true)
    at(b,p,()=>{
      for(const sign of [-1,1]){
        const z=(w+1.38)*sign
        b.box(0,11.17,z,3.66,23.76,1.86,teal)
        b.box(0,11.43,z+sign*1.02,2.26,22.85,.25,iron)
        for(const j of [-1,1]){
          b.box(j*1.45,11.32,z+sign*.94,.37,23.93,.55,pale)
          b.box(-side*1.921,11.5,z+.49*j,.144,23.42,.136,0xc6d0be)
        }
        for(let j=0;j<=7;j++){
          const y=j*3.23
          b.box(0,y,z+sign*1.214,3.39,.224,.221,rail)
          if(j<7)b.beam([-1.33,y,z+sign*1.22],[1.33,y+3.23,z+sign*1.22],.22,rail)
          if(j>0&&j%2===0)b.box(0,y-.453,z+sign*1.36,1.42,.15,.17,cream,1.22)
        }
        b.box(0,23.65,z,4.4,1.42,2.66,teal)
        b.box(0,24.35,z,4.55,.22,2.84,cream)
        b.box(0,23.19,z+sign*1.31,3.826,.762,.093,0x28546a,.73)
        b.cylinder(0,24.91,z,.167,.886,iron,.167,6)
        for(let j=0;j<2;j++){
          const x=side*(2.303+j*.894)
          b.box(x,1.92,z,.21,4.22,.21,iron)
          b.box(x,3.67,z,.26,.713,.39,0x19282b)
        }
        // Wheel rims and supports on the outside face of the headgear.
        b.orb(0,23.68,z+sign*1.51,.884,.884,.243,iron,10,5)
        b.orb(0,23.68,z+sign*1.65,.614,.614,.207,0xf6b329,10,5)
        b.orb(0,23.68,z+sign*1.861,.211,.211,.132,teal,7,4)
      }
      b.box(0,22.94,0,4.11,1.91,w*2+1.52,teal)
      b.box(0,23.89,0,4.42,.196,w*2+1.58,cream)
      b.box(side*2.09,23.128,0,.154,1.064,w*1.77,0x354d5c,.443)
      for(let j=-4;j<5;j++)b.box(side*2.21,23.166,j*w*.199,.162,1.243,.125,pale)
      b.box(side*2.22,22.226,0,.199,.24,w*1.77,0xffcf40,-.37)
      for(let j=-5;j<=5;j++)b.box(0,24.41,j,.125,.952,.119,iron)
      b.box(0,24.89,0,.089,.091,11.92,iron)
    })
    at(weight,p,()=>{
      for(const sign of [-1,1]){
        const z=sign*(w+2.89)
        weight.box(0,17.51,z,2.58,3.25,.896,0x4a5151)
        for(let j=-1;j<=1;j++)weight.box(0,17.43+j*.72,z+.48*sign,2.588,.18,.177,0xf9c043)
      }
    })
    at(lamps,p,()=>{
      for(const sign of [-1,1]){
        lamps.orb(0,25.56,(w+1.38)*sign,.29,.29,.29,0xff3105,7,4,-3.1)
        for(let j=0;j<2;j++)lamps.orb(side*(2.45+j*.894),3.67,(w+1.38)*sign,.1,.179,.173,0xff2505,7,4,-2.54)
      }
    })
  }
  const mass=weight.mesh(),warning=lamps.mesh(undefined,false)
  root.add(mass,warning)
  return (height:number,moving:boolean,elapsed:number)=>{
    mass.position.y=-height
    warning.visible=moving&&mod(elapsed,2.4)<1.69
  }
}

export function fairway(p:Pose,g:Geography,beam=5):{angle:number,a:number,b:number,score:number}{
  let best={angle:0,a:0,b:0,score:-1}
  for(let step=-14;step<=14;step++){
    const angle=Math.atan2(p.dz,p.dx)+Math.PI/2+step*.072
    const x=Math.cos(angle),z=Math.sin(angle)
    const reach=(sign:number)=>{
      for(let i=0;i<=354;i+=3){
        for(const side of [-beam,0,beam]){
          if(g.dry(p.x+sign*i*x-side*z,p.z+sign*i*z+side*x))return Math.max(0,i-4)
        }
      }
      return 351
    }
    const a=reach(-1),b=reach(1)
    const score=Math.min(a,b)*1.4+a+b-Math.abs(step)*2.1
    if(score>best.score)best={angle,a,b,score}
  }
  if(beam===5&&best.a+best.b<56)return fairway(p,g,2.35)
  return best
}

function shipping(root:T.Group,p:Pose,g:Geography,lift:boolean,id:number){
  const {angle,a,b}=fairway(p,g)
  const long=a+b>148&&Math.min(a,b)>26
  const x=Math.cos(angle),z=Math.sin(angle)
  const hull=boat(long?3:2)
  if(long){
    for(let k=0;k<6;k++){
      const u=k*6.9-12.34
      for(const side of [-1,1])hull.box(u,2.52,side*3.64,.091,2.39,.106,0x868276)
    }
    hull.box(22,1.72,0,.117,1.54,.115,iron)
    hull.box(22,2.55,0,.29,.31,.38,cream,-1.589)
    hull.box(-20,3.56,3.621,.32,.27,.15,0x2bc979,-1.203)
    hull.box(-20,3.56,-3.621,.32,.27,.15,red,-1.203)
    hull.box(-19,4.135,0,4.51,.117,.25,cream,-1.293)
    for(let j=-3;j<=3;j++)hull.box(-18,2.89,j,6.19,1.22,.106,cream)
  }
  const freighter=hull.mesh(),yacht=lift?sailboat(id%3).mesh():undefined
  root.add(freighter)
  if(yacht)root.add(yacht)
  const apply=(m:T.Mesh,d:number,shift:number,width:number,height:number,depth:number,dir=1)=>{
    const min=Math.min(d+a,b-d)
    const scale=smooth(0,width*1.31+6,min)
    m.visible=scale>.014
    if(!m.visible)return
    m.position.set(p.x+d*x-z*shift,-.369,p.z+d*z+x*shift)
    m.rotation.y=-angle+(dir<0?Math.PI:0)
    m.scale.set(width*scale,height*scale,depth*scale)
  }
  return (sim:Simulation,cycle:number)=>{
    const full=a+b
    if(full<35){freighter.visible=false;if(yacht)yacht.visible=false;return}
    const dir=id%2===0?1:-1
    const phase=mod(sim.sceneTime*(long?.92:1.14)+a+(id%4===0?-26:33),full)-a
    const dist=dir===1?phase:b-a-phase
    const len=long?clamp(full/382,.49,.88):.796
    const scale=smooth(0,len*(long?40:14),Math.min(dist+a,b-dist))
    const lane=lift?dir*3.06:0
    apply(freighter,dist,lane,scale*len,scale*(long?.688:.84),scale*(long?.71:.961),dir)
    if(yacht){
      if(cycle<0){yacht.visible=false;return}
      // Only a tall vessel needs the lifting sequence. It enters between the
      // fenders once the complete rail deck has cleared the masthead.
      const d=cycle<64?(cycle-64)*clamp(a/59,.58,3.36):(cycle-64)*clamp(b/59,.58,3.36)
      apply(yacht,d,-dir*3.02,1.25,1.29,1.17)
    }
  }
}

export function liftHeight(sim:Simulation,e:Link){
  const event=sim.faultFor.get(e)
  if(event?.openedAt===undefined)return 0
  return 12.33*Math.min(smooth(0,17,sim.elapsed-event.openedAt),smooth(0,17,event.end-sim.elapsed))
}

export function crossing(root:T.Group,b:Batch,e:Link,span:[number,number],g:Geography,net:Network):RiverMotion {
  const [a,c]=span,mid=(a+c)/2
  const w=Math.max(e.mode==='single'?3.04:4.91,railExtent(e,a)+2.57,railExtent(e,c)+2.57)
  const lifting=span===e.liftSpan
  const p=e.point(mid)
  const r=new Rng('water-'+e.id+'-'+Math.round(mid))
  if(e.hohenzollern){
    hohenzollern(b,e,a,c)
    if(e.floorA.rhinePair)return ()=>{}
    const alongRhine=shipping(root,p,g,false,e.id)
    const riverfront=koelnerUfer(root,e)
    return sim=>{alongRhine(sim,-1);riverfront(sim.sceneTime)}
  }
  const boatMove=shipping(root,p,g,lifting,e.id)
  if(e.closed)worksite(b,e,a,c)
  const run= lifting ? machinery(b,e,mid,w,root) : undefined
  if(!lifting){
    const count=Math.max(1,Math.ceil((c-a)/106))
    const step=(c-a)/count
    // Keep the central shipping lane free of intermediate foundations.
    const sections=count%2?count:step>43?count+1:1
    for(let j=0;j<=sections;j++){
      const start=a+(c-a)*j/sections
      const q=e.point(start)
      // Test the whole cap, including both columns. Ignore this deck,
      // whose rail centre is above the top of the pier.
      let free=true
      for(let z=-w-1;z<=w+1;z+=1.6){
        const [x,y,v]=along(q,z)
        if(fouls(net,x,y,v,2.61,-1.05,-y-1.3)){free=false;break}
      }
      if(free)pier(b,q,w,true)
      if(j<sections)fixedSpan(b,e,start,start+(c-a)/sections,w,net)
    }
  }else{
    for(const side of [-1,1]){
      const x=mid+side*liftHalf
      const pos=e.point(x+side*3.61)
      for(const k of [-1,1])at(b,pos,()=>{
        const z=(w+4.12)*k
        for(let j=-1;j<=1;j++){
          b.cylinder(.58*j,-pos.y+.36,z-.52*Math.abs(j)*k,.212,2.62,0x4c4132,.21,7)
          b.cylinder(.58*j,-pos.y+1.51,z-.52*Math.abs(j)*k,.228,.45,cream,.228,7)
        }
      })
    }
    if(c-a>49)for(const s of [a,c])pier(b,e.point(s),w)
  }
  // Riprap and reed clumps follow the same coastline test as the banks.
  for(let i=0;i<211;i++){
    const u=mid+r.range(-(c-a)*.51-12,(c-a)*.51+12)
    if(u<0||u>e.length)continue
    const pos=e.point(u,(i%2?1:-1)*r.range(8,87))
    const {x,z}=pos
    if(g.dry(x,z))continue
    if(!g.dry(x+2.6,z)&&!g.dry(x-2.6,z)&&!g.dry(x,z+2.6)&&!g.dry(x,z-2.6))continue
    const h=r.range(.337,.78)
    b.orb(x,-.381,z,r.range(.92,1.49),h,r.range(.661,1.27),r.pick([0x847967,0x73766e,0xb59b76,0x716044]),6,3)
    if(i%3)for(let j=0;j<6;j++){
      const dx=x+r.range(-.5,.5),dz=z+r.range(-.59,.59)
      b.beam([dx,-.34,dz],[dx+.22,r.range(.41,1.41),dz-.11],.132,r.pick([0x668c3c,0xb6b33f,0x9a9931]))
    }
  }
  return sim=>{
    const event=sim.faultFor.get(e)
    const t=event?.openedAt===undefined?-1:sim.elapsed-event.openedAt
    if(run)run(liftHeight(sim,e),t>=0,sim.sceneTime)
    boatMove(sim,t)
  }
}

function worksite(b:Batch,e:Link,a:number,c:number){
  const yellow=0xffb016,black=0x27363e
  for(const [s,side]of [[a-10,-1],[c+10,1]]){
    const v=e.point(s)
    at(b,v,()=>{
      for(const sign of [-1,1]){
        for(const k of [-1,1])b.box(0,.956,sign*2.428+k*1.438,.156,2.184,.15,iron)
        b.box(0,1.549,sign*2.428,.197,.536,3.877,cream)
        for(let j=-2;j<=2;j++)b.box(0,1.553,sign*2.428+j*.786,.224,.543,.387,red)
        b.box(0,2.358,sign*2.428,.297,1.167,1.217,0xb83525,-.64)
        b.box(0,2.352,sign*2.428,.331,.172,.852,cream,-1.716)
        b.box(0,2.353,sign*2.428,.332,.851,.184,cream,-1.716)
      }
      // Compact tracked crane and temporary work deck.
      const z=side*10.743
      b.box(0,-1.213,z,19.63,.867,13.59,0x8a7055)
      for(const k of [-1,1])for(const d of [-1,1])b.cylinder(k*7.671,-4.031,z+d*5.14,.471,6.473,0x605442,.537,7)
      for(const k of [-1,1]){
        b.box(0,-.377,z+k*1.48,6.391,.921,1.111,black)
        for(let j=-3;j<=3;j++)b.orb(j*.787,-.339,z+k*2.054,.294,.312,.067,greyWheel,7,4)
      }
      b.box(0,.479,z,6.34,1.129,4.16,yellow)
      b.box(1.725*side,1.938,z,2.881,2.712,3.96,yellow)
      b.box(1.927*side,2.297,z,2.484,1.421,4.018,black,.422)
      const high:Pt=[-side*15.662,20.443,z-side*4.494]
      for(const dz of [-.643,.642]){
        b.beam([-.76*side,.741,z+dz],[high[0],high[1],high[2]+dz],.553,yellow)
        b.beam([2.546*side,3.329,z+dz],[high[0],high[1],high[2]+dz],.088,black)
        b.beam([high[0],high[1],high[2]+dz],[high[0],8.091,high[2]],.082,black)
      }
      for(let k=0;k<10;k++){
        const t=k/10,x=-.76*side*(1-t)+high[0]*t,y=.741*(1-t)+high[1]*t,d=z*(1-t)+high[2]*t
        b.beam([x,y,d-.68],[x-side*1.52,y+2.028,d+.27],.224,yellow)
        b.beam([x,y,d-.68],[x,y,d+.68],.246,yellow)
      }
      b.box(high[0],8.081,high[2],.769,1.267,.75,yellow)
      b.box(high[0],6.818,high[2],8.089,.375,.536,iron)
      for(const k of [-1,1])b.beam([high[0],8.183,high[2]],[high[0]+3.33*k,6.948,high[2]],.106,black)
      for(const x of [4,6.76]){
        b.box(x,-.34,z,.516,.896,.295,black)
        b.box(x,.432,z,.628,.912,.458,0xf5671b)
        b.box(x,.396,z,.639,.133,.481,cream,-.434)
        b.orb(x,1.106,z,.261,.31,.252,0xbd8c6a)
        b.cylinder(x,1.289,z,.371,.192,yellow,.231,8)
      }
    })
  }
}
const greyWheel=0x858277

