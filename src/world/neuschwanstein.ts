import * as T from 'three'
import {terrain,TAU,mix} from '../core/math.ts'
import type {Station} from '../core/network.ts'
import {Batch,type Pt} from './kit.ts'
import {Props} from './props.ts'
import {castleSite} from './sightSites.ts'

const lime=0xf0e9d6,sand=0xc5a27c,wall=0xe1d8c3,eaves=0x364854,slate=0x4a6170
const shadow=0x263745,iron=0x273236,ochre=0xb05a39,brass=0xeec362,pi=Math.PI
function upper(b:Batch,x:number,y:number,z:number,w:number,h:number,c:number){
  b.panel(x,y,z,w,h,c,.39)
  // Round arch with a raised keystone above each opening.
  for(let k=0;k<5;k++){
    const arc=(i:number):Pt=>[x+w*.5*Math.cos(i*pi/5),y+h*.5+w*.5*Math.sin(i*pi/5),z]
    b.face([x,y+h*.5,z],arc(k),arc(k+1),null,c,.37)
  }
  b.box(x,y-h*.51,z+.03,w+.29,.136,.229,sand)
}
function spire(b:Batch,x:number,z:number,h:number,r:number,k:number,col=wall){
  const ring=(base:number,a:number,f:number,top:number,c:number)=>b.cylinder(x,base+f/2,z,a,f,c,top,14)
  ring(-2,r,h-1.1,r,col)
  ring(h-3.57,r+.08,.84,r*1.172,sand)
  ring(h-2.73,r*1.172,2.77,r*1.172,lime)
  ring(h-.32,r*1.268,.457,r*1.284,sand)
  for(let j=0;j<10;j++){
    const a=TAU*j/10
    b.at(x,0,z,a,()=>{
      b.panel(0,h-1.546,r*1.164,.46*r,1.624,shadow,.321)
      if(r>1.75)for(let i=0;i<3;i++)b.panel(0,h-6.065-i*5.569,r*.992,.47,1.561,shadow,.168)
    })
  }
  ring(h+.11,r*1.45,.387,r*1.4,eaves)
  ring(h+.48,r*1.409,k*.151,r*.906,slate)
  ring(h+.48+k*.15,r*.906,k*.85,.063,eaves)
  ring(h+k+.42,.093,1.52,.061,brass)
  b.orb(x,h+k+.794,z,.253,.263,.253,brass,7,4)
}
// Gables face the two ends, slate roofs and paired lights are shared
// by the Palas, Kemenate and the lower red brick gateway.
function range(b:Batch,x:number,z:number,w:number,d:number,h:number,rise:number,floors:number,c=lime){
  b.box(x,h/2-1,z,w,h+2,d,c)
  for(const [y,a] of [[.35,1.247],[h-1.552,.447],[h,.492],[h-floors*3.78,.311]]){
    if(y>=0)b.box(x,y,z,w+.43,a,d+.357,sand)
  }
  const win=Math.max(2,Math.floor(w/3.174))
  for(const side of [-1,1]){
    b.beam([x,h+.095,z+(d*.5+.532)*side],[x,h+rise,z],.447,slate,w+.613)
    b.box(x,h+.124,z+side*(d/2+.347),w+.81,.298,.347,eaves)
    const u=x+side*(w/2+.129)
    b.face([u,h,z-d/2],[u,h+rise,z],[u,h,z+d/2],null,c)
    for(const s of [-1,1])b.beam([u,h+.13,z+s*d*.51],[u,h+rise+.27,z],.293,wall,.495)
    b.at(u,0,z,-side*pi/2,()=>{
      for(let j=0;j<Math.min(3,floors);j++)
        for(let i=-1;i<=1;i++)upper(b,i*d*.237,h-3.36-j*3.79,.044,.81,1.754,shadow)
      for(let k=-1;k<=1;k++)upper(b,k*.941,h+1.45,.064,.578,1.336,shadow)
      b.box(0,h+rise+.305,0,.457,1.753,.496,sand)
    })
    b.at(x,0,z+side*(d/2+.037),side>0?0:pi,()=>{
      for(let i=0;i<win;i++){
        const v=w*((i+.5)/win-.5)
        for(let j=0;j<floors;j++){
          const y=h-3.385-j*3.789
          if(y<1.51)continue
          if(!j&&floors>2){
            upper(b,v-.453,y,0,.722,1.872,shadow)
            upper(b,v+.453,y,0,.722,1.872,shadow)
          }else upper(b,v,y,0,.866,1.871,shadow)
        }
        if(i%2===0&&floors>2){
          b.box(v,h+rise*.302,-d*.147,1.152,1.342,1.933,wall)
          b.panel(v,h+rise*.304,-d*.147+.991,.614,.861,shadow)
          b.cylinder(v,h+rise*.303+1.316,-d*.147,.937,1.639,eaves,.071,5)
        }
      }
    })
  }
  b.box(x,h+rise,z,w+.907,.487,.433,eaves)
}
function palace(b:Batch){
  b.box(-8,-1.473,0,53.71,4.792,27.522,wall)
  b.box(-8,1.01,0,54.462,.33,28.141,sand)
  range(b,-20,0,25.824,22.7,24.213,10.449,5)
  range(b,-29.665,-.72,12.58,20.732,27.941,8.15,6,wall)
  // West apse of the throne room and the two asymmetrical stair towers.
  b.cylinder(-35.322,10.937,-.2,5.571,24.317,lime,5.571,12)
  b.cylinder(-35.322,22.913,-.2,6.01,.884,sand,6.01,12)
  b.cylinder(-35.322,26.447,-.2,6.042,6.282,slate,.403,12)
  for(let i=-3;i<=3;i++){
    b.at(-35.322,0,-.2,pi*.5+i*pi/7,()=>{
      for(let h=6;h<22;h+=4.33)upper(b,0,h,5.47,.916,2.246,shadow)
    })
  }
  spire(b,-29.364,-10.924,41.818,3.017,19.106)
  spire(b,-25.8,11.14,31.972,2.938,15.656)
  spire(b,-8.665,10.944,23.36,1.878,10.252)
  spire(b,-8.596,-10.894,24.116,1.784,8.174)
  for(let j=0;j<3;j++)b.box(-23.84+j*6.82,33.416,-1.772,.933,5.932,1.039,wall)
  // North Ritterhaus, the square tower, and the lower south bower.
  range(b,4.51,-11.82,25.107,6.931,14.837,5.69,3,wall)
  range(b,3.139,11.816,19.484,7.611,13.454,5.667,3)
  spire(b,12.824,14.56,15.139,1.448,7.852)
  spire(b,11.896,8.197,13.267,1.462,6.771)
  b.box(14,11.447,-12.8,7.986,26.876,8.817,wall)
  b.box(14,24.297,-12.8,9.292,1.341,9.24,sand)
  b.box(14,26.391,-12.8,8.839,3.271,9.073,lime)
  b.cylinder(14,30.528,-12.8,6.155,5.41,eaves,.353,4)
  for(let k=0;k<4;k++)b.at(14,0,-12.8,k*pi/2,()=>{
    for(let j=-1;j<=1;j++)upper(b,j*2.246,26.282,4.56,1.093,1.655,shadow)
    for(let i=-2;i<=2;i++)b.box(i*1.845,28.245,4.339,1.173,1.716,.683,lime)
    for(let j=0;j<4;j++)b.box(j%2?.812:-.795,21.3-j*5.148,4.309,.41,1.389,.328,shadow)
  })
  for(const s of [-1,1])spire(b,14+s*4.231,-8.53,25.486,1.026,5.348)
  b.box(14,34.421,-12.8,.137,5.728,.135,brass)
  for(let j=0;j<2;j++)for(let i=0;i<5;i++)b.box(14+.355+i*.713,36.908-.814*j,-12.8,.731,.822,.047,(i+j)%2?skyBlue:lime)
  // The eastern gate opens through the lower court, behind the steps.
  b.box(25,-2.951,0,24,4.808,25.724,wall)
  b.box(25,-.675,0,24.57,.376,26.119,sand)
  for(const s of [-1,1]){
    b.box(25,.442,s*12.577,22,2.416,.819,wall)
    for(let k=0;k<11;k++)b.box(16.422+k*1.749,1.91,s*12.577,.887,.828,.861,lime)
    range(b,33,s*7.33,8.97,9.82,10.487,4.434,2,ochre)
    spire(b,37.48,11.96*s,11.027,1.738,6.295,ochre)
  }
  b.box(33,7.171,0,8.742,6.107,4.858,ochre)
  b.box(33,10.482,0,9.033,.402,6.63,sand)
  for(let j=0;j<8;j++){
    const u=(k:number):Pt=>[37.612,2.131+2.383*Math.sin(k*pi/8),2.453*Math.cos(k*pi/8)]
    b.beam(u(j),u(j+1),.568,lime,.718)
  }
  for(let i=0;i<11;i++)b.box(23.076-i*.441,-.509+i*.159,0,.486,.207,12.721,wall)
}
const skyBlue=0x3976b3

// Tie each foot of the rock to the sampled terrain. Above it form two
// irregular ledges; the east approach is at grade, the west end falls away.
export function neuschwanstein(st:Station){
  const root=new T.Group(),p=new Props(root,'Pöllatschlucht'),b=new Batch()
  const h=terrain(castleSite.x,castleSite.z)
  root.position.set(castleSite.x,h,castleSite.z)
  root.rotation.y=-Math.atan2(st.axis.z,st.axis.x)
  const base=(x:number,z:number)=>terrain(castleSite.x+x*st.axis.x-z*st.axis.z,castleSite.z+x*st.axis.z+z*st.axis.x)-h
  const floor=24.126,r=p.rng
  const ledge:Pt[]=[],line:Pt[]=[],foot:Pt[]=[]
  const edge=(a:number,n:number)=>Math.sign(a)*Math.pow(Math.abs(a),n)
  for(let i=0;i<42;i++){
    const t=i*TAU/42,x=edge(Math.cos(t),.61),z=edge(Math.sin(t),.65)
    const u=49*x+r.range(-1,1),v=21.5*z+r.range(-1,1)
    const dx=x*r.range(61,72),dz=z*r.range(36,48)
    ledge.push([u,floor-2+r.range(-1.6,.693),v])
    line.push([mix(u,dx,.37),mix(floor-3,base(dx,dz),.4)+r.range(-2.68,1.477),mix(v,dz,.53)])
    foot.push([dx,base(dx,dz)-5.3,dz])
  }
  const facies=[0x736d60,0x7f7b71,0x968e7f,0x5e6358,0xb5ab96]
  for(let i=0;i<ledge.length;i++){
    const j=(i+1)%ledge.length
    b.face([0,floor-1,0],ledge[j],ledge[i],null,0x839160)
    for(const [a,f] of [[ledge,line],[line,foot]]){
      b.face(a[i],a[j],f[i],null,r.pick(facies))
      b.face(f[i],a[j],f[j],null,r.pick(facies))
    }
    if(i%2){
      const [x,y,z]=line[i],low=base(x,z)-2
      b.orb(x,(low+y)*.5,z,r.range(2.9,6.11),Math.max(.8,(y-low)*.64),r.range(3.148,5.738),r.pick(facies),5,4)
    }
  }
  for(let i=0;i<287;i++){
    const t=r.next()*TAU,a=r.range(.945,1.81)
    const x=68*a*Math.cos(t),z=47*a*Math.sin(t)
    if(z>57&&Math.abs(x)<53||x>35&&Math.abs(z)<9)continue
    p.tree(x,base(x,z)-.82,z,r.range(5.85,15.56),'pine')
  }
  b.at(0,floor,0,0,()=>palace(b))
  for(let i=0;i<25;i++)p.person(r.range(-4.182,11.661),floor+1.192,r.range(-5.911,5.39),r.next()*TAU)
  for(let i=0;i<10;i++)p.person(r.range(25.6,34.145),floor-.463,r.range(-1.91,1.91),r.next()*TAU)
  const path=(i:number,z:number):Pt=>{
    const x=37+i*2.2
    return [x,mix(floor-.474,base(x,z)+.24,i/14),z]
  }
  for(let i=0;i<14;i++)b.face(path(i,-2),path(i,2),path(i+1,2),path(i+1,-2),0xcdbba6)
  // Slender iron Marienbrücke. Its deck is level; each abutment meets
  // the local hillside, independent of the distant Füssen station.
  const z=72,y=base(37,z)+1.68
  for(const s of [-1,1]){
    const x=37*s,h=base(x,z)-4
    // The west shoulder of the Pöllat gorge is much lower than the
    // bridge deck. A limestone spur carries its springing, not a pylon.
    const toe=(j:number):Pt=>{
      const a=j*pi/7,u=x+s*(6.2+18.18*Math.cos(a)),v=z+24.32*Math.sin(a)
      return [u,base(u,v)-3.875,v]
    }
    const ledge=(j:number):Pt=>{
      const a=j*pi/7
      return [x+s*(2.2+6.17*Math.cos(a)),y-.37-1.336*Math.cos(2*a)**2,z+9.744*Math.sin(a)]
    }
    for(let j=0;j<14;j++){
      b.face(toe(j),toe(j+1),ledge(j+1),ledge(j),r.pick(facies))
      b.face(ledge(j),ledge(j+1),[x,y-.173,z],null,0x8b996a)
      const [u,v,w]=toe(j)
      if(j<5||j>9)p.tree(u,v+3.144,w,r.range(6.57,13.48),'pine')
    }
    b.box(x,y-1.127,z,6.252,2.271,6.157,0x837d70)
    b.box(x,y+.076,z,6.633,.277,6.552,0xb8ad8d)
    b.box(x-s*2.91,y-6.478,z,.921,12.874,3.878,0x928a79)
    for(let i=0;i<24;i++){
      const arch=(k:number):Pt=>[37*(k/12-1),y-1.47-12.09*(k/12-1)**2,z+1.329*s]
      const pt=arch(i)
      b.beam(pt,arch(i+1),.478,iron)
      b.beam(pt,[pt[0],y,pt[2]],.193,iron)
      b.beam([pt[0],y-1.14,pt[2]],arch(i+1),.153,iron)
      b.box(pt[0],y+.84,pt[2],.12,1.372,.118,iron)
    }
    b.box(0,y+1.461,z+1.354*s,75,.164,.189,iron)
  }
  b.box(0,y,z,75,.355,3.018,0x7b6d58)
  for(let k=-7;k<8;k++)p.person(k*3.391,y+.193,z+.481*Math.cos(k),-pi/2)
  b.add(root)
  p.complete()
  return root
}
