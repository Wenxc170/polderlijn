import type {Station} from '../core/network.ts'
import {deckRadius,islands,platformLength} from '../core/fixtures.ts'
import {ordinaryStation} from '../core/stationDesign.ts'
import type {UrbanFacade} from './stationProfiles.ts'
import {Batch,type Pt} from './kit.ts'
import {car,person,type Props} from './props.ts'
import {sign} from './hubDetails.ts'
import {airportBus} from './schiphol.ts'

const pi=Math.PI,white=0xe5e7df,steel=0x516775,zinc=0x8a989d,green=0x35665e,iron=0x2d424e
const brick=0x954e39,glass=0x78afbe,silver=0xbac5c4,warm=0xffedc4,sides=[-1,1]

function frame(st:Station){
  const banks=st.groups.filter(q=>q===st||q.annex&&!q.tunnel)
  const lo=Math.min(...banks.map(q=>q.annex-deckRadius(q)))-.415
  const hi=Math.max(...banks.map(q=>q.annex+deckRadius(q)))+.415
  const supports=[lo+.238,hi-.238]
  for(const q of banks){
    if(!q.annex)continue
    // Neighbouring banks sometimes overlap at the outer shoulder. Only
    // put the middle column on a free strip outside both running planes.
    const z=q.annex-Math.sign(q.annex)*(deckRadius(q)+.436)
    if(!banks.some(t=>t.lanes.some(k=>Math.abs(t.railOffset(k)+t.annex-z)<2.63)))supports.push(z)
  }
  return {banks,lo,hi,centre:(lo+hi)*.5,width:hi-lo,supports,base:st.y}
}
type Frame=ReturnType<typeof frame>

function legs(b:Batch,f:Frame,x:number,y:number,tone:number,slim=false){
  for(const z of f.supports){
    const base=f.base-.379,height=y-base
    b.box(x,base+.5*height,z,.429,height,.448,tone)
    b.box(x,base+.759,z,.597,1.539,.598,steel)
    if(!slim)for(const k of sides)b.beam([x,y-3.34,z],[x+3.272*k,y-.016,z],.245,tone)
    b.box(x,y-.376,z,.738,.672,.783,tone)
  }
}

// A truss crosses all the platforms. Bay boundaries can pass above
// tracks, but no intermediate leg ever descends onto those tracks.
function roofLines(st:Station,b:Batch,p:Props|undefined,gl:Batch|undefined,f:Frame,profile:UrbanFacade){
  const [,,,,,style,n=2,rise=6]=profile
  const clear=style==='glass',lens=style==='lens',fold=style==='truss',wave=style==='wave'
  const antique=style==='iron',hot=st.code==='DFW',teal=st.code==='HLM'||st.code==='GV'||hot
  const whiteFrame=lens||wave||st.code==='DRLSM'||st.code==='DFLIS'||st.code==='DFMZ'||st.code==='D01352'
  const metal=whiteFrame?white:teal?green:clear?steel:iron
  const row=teal?0x608c86:antique?0x63757c:lens?0xb3c3c5:0x89999e
  const limit=ordinaryStation(st)?platformLength(st)*.5-.81:Infinity
  const ems=st.code==='DFEMS',ice=st.code==='DFLIS'||st.code==='DFMT'
  const salzburg=st.code==='XATSG',basel=st.code==='XCHBS'
  const a=salzburg?-20.83:basel?-17.278:hot?-53.979:Math.max(-limit,ice?-24.34:st.deck?-42.862:-35.977)
  const e=salzburg?20.83:Math.min(limit,ice?22.77:st.code==='DKB'?31.1:43.613)
  const len=e-a,cx=(a+e)/2,high=st.y+(ems?8.59:clear||lens||wave?10.801:10.043)
  const nRibs=p?Math.round(len/(fold?8.45:7.8)):4
  const span=f.width/n,steps=fold?6:p?14:8
  const canopy=gl||b
  const point=(x:number,bay:number,j:number,dy=0):Pt=>{
    const u=2*j/steps-1,v=bay+j/steps
    const shape=fold?1-Math.abs(u):wave?Math.cos(pi*.5*u):clear?Math.sqrt(Math.max(0,1-u*u)):1-u*u
    const swing=wave?Math.cos(x*.074+bay)*(.842+.572*shape):0
    const crown=lens?rise*(bay===0?.559:1):rise
    return [x,high+dy+shape*crown+swing,f.lo+span*v]
  }
  for(let j=0;j<=n;j++)b.box(cx,high-.263,f.lo+span*j,len+.227,.62,.321,metal)
  for(let i=0;i<=nRibs;i++){
    const x=a+len*i/nRibs
    b.box(x,high-1.118,f.centre,.337,.483,f.width+.561,metal)
    legs(b,f,x,high-.93,metal,!p||i===0||i===nRibs)
    if(p&&i%2===0){
      for(const q of f.banks)for(const z of new Set(islands(q)))
        b.box(x,high-1.401,z+q.annex,.242,.091,3.631,warm,-1.319)
    }
    for(let k=0;k<n;k++)for(let t=0;t<steps;t++){
      const A=point(x,k,t),B=point(x,k,t+1)
      const end=i===0||i===nRibs
      b.beam(A,B,end?.37:.158,metal,end?.321:.155)
      if(p){
        if(!fold&&t%2===0)b.beam(A,[x,high-1.17,A[2]],.089,metal)
        if(antique||clear||wave){
          const A1=point(x,k,t,-.777),B1=point(x,k,t+1,-.777)
          b.beam(A1,B1,.104,metal)
          b.beam(t%2?A:A1,t%2?B1:B,.079,metal)
        }
      }
      if(end){
        const bottom=high-.964
        canopy.face(A,B,[x,bottom,B[2]],[x,bottom,A[2]],p?0x7e9aa4:0x537a89,.119)
        if(p&&t%2)b.beam(A,[x,bottom,A[2]],.134,metal)
      }
      if(i===nRibs)continue
      const next=x+len/nRibs,C=point(next,k,t+1),D=point(next,k,t)
      const pos=(t+.5)/steps
      const light=clear||wave?pos>.09&&pos<.91:lens?(t%4!==0&&i%3===1)||Math.abs(pos-.5)<.143:
        fold?Math.abs(pos-.5)<.23:Math.abs(pos-.5)<(antique?.178:.278)
      if(light)canopy.face(A,D,C,B,p?glass:0x7399a8)
      else b.face(A,D,C,B,row)
      if(p&&(light||t%3===0))b.beam(A,D,.103,metal)
      if(st.code==='DAELB'){
        // At the Elbe two interlocking diagonal grids carry the tube.
        b.beam(A,C,.244,steel,.206)
        b.beam(B,D,.216,0x526472,.18)
      }
    }
  }
  if(basel)elevatedWalk(st,b,p,gl)
  if(salzburg){
    // Salzburg: modern canopies flow out from the two rebuilt iron
    // vaults. The white skin folds around bands of translucent glazing.
    for(const side of sides){
      const wing=(i:number,j:number):Pt=>{
        const v=j/16,u=i/6,s=Math.sin(pi*v),arc=Math.sin(2*pi*v)
        return [side*(e+u*(21.692+4.374*s)),high-.46+1.932*arc*arc+.752*u*u+u*arc,f.lo+v*f.width]
      }
      for(let i=0;i<6;i++)for(let j=0;j<16;j++){
        const a=wing(i,j),d=wing(i+1,j),v=wing(i,j+1),c=wing(i+1,j+1)
        const clear=(j%8===3||j%8===4)&&i<5&&i>0||i===1
        if(clear)canopy.face(a,v,c,d,gl?0x92b7c2:glass)
        else b.face(a,v,c,d,white)
        if(i===5||p&&i%2===1)b.beam(d,c,i===5?.495:.139,silver)
        if(j===0||j===15)b.beam(j?v:a,j?c:d,.536,white)
        else if(p&&j%2===0)b.beam(a,d,.114,silver)
      }
      for(const i of [2,5]){
        const [x,y]=wing(i,0)
        legs(b,f,x,y-.254,white,true)
        b.box(x,y-.34,f.centre,.506,.629,f.width+.416,white)
      }
    }
  }
  if(!p)return
  for(const k of sides){
    const z=k<0?f.lo:f.hi
    // Panels along the high, outside edge of the sheds.
    canopy.panel(cx,high-3.202,z,len,4.732,0x90b9c3)
    for(let j=0;j<3;j++)b.box(cx,high-1.233-j*2.149,z,len,.131,.234,metal)
    for(let j=0;j<nRibs*2;j++)b.box(a+len*(j+.5)/(2*nRibs),high-3.197,z,.119,4.678,.135,metal)
  }
  if(st.code==='DBHKM'||st.code==='DBBEV'){
    const market=st.code==='DBHKM',trim=market?0xe3b790:0xb49a77
    for(const s of sides){
      const z=s*(s<0?-f.lo:f.hi)
      b.box(cx,high-6.37,z,len,1.97,.63,market?0xa55133:0x986043)
      b.box(cx,high-5.46,z,len,.242,.769,trim)
      const count=market?15:12,step=len/count
      for(let j=0;j<count;j++){
        const x=a+(j+.5)*step,R=step*.412
        b.box(x-step*.5,high-3.65,z,.682,5.769,.755,market?0xb45e3b:green)
        if(market)for(let t=-5;t<5;t++){
          const arch=(t:number):Pt=>[x+R*Math.sin(t*pi/10),high-2.933+1.843*Math.cos(t*pi/10),z]
          b.beam(arch(t),arch(t+1),.74,trim,.282)
        }
      }
    }
    if(market){
      b.box(cx,high+rise+.327,f.centre,len,1.047,3.72,0x819d9d,.239)
      for(const k of sides)b.box(cx,high+rise+1.004,f.centre+k*.98,len,.392,2.09,green)
    }
  }
  if(hot){
    // Wiesbaden's western transfer hall spans the line of buffers.
    b.box(-51.46,st.y+7.712,f.centre,5.511,.657,f.width+.15,0xa95543)
    for(let i=0;i<5;i++)b.box(-52.403,st.y+4.38,f.lo+(i+.5)*span,3.577,7.734,1.143,0xb7644e)
  }
}

// Tilburg's saddle panels rise and fall along both axes. In Almere,
// Assen and Lelystad the roof is defined by long, cantilevered wings.
function tensile(st:Station,b:Batch,p:Props|undefined,f:Frame){
  const tilburg=st.code==='TB',wood=st.code==='ASN',bochum=st.code==='DEBO'
  const x0=-36.28,x1=40.616,n=tilburg?4:wood?2:bochum?6:3,delta=(x1-x0)/n
  const steps=p?6:3,peak=tilburg?4.871:wood?4.16:bochum?1.173:2.475
  const metal=tilburg?0x496479:bochum?0x4c6a6a:wood?0xab7a55:steel
  const top=f.base+12.914
  const at=(i:number,j:number):Pt=>{
    const t=i/steps,u=j/steps
    const h=wood?Math.abs(u-1)*1.67+Math.abs(t-1)*1.425-1.061:
      tilburg?Math.cos(pi*t)*Math.cos(pi*u):Math.abs((t%1)-.5)*1.64+Math.abs(u-1)*.665-.938
    return [x0+delta*t,top+peak*h,f.lo+f.width*u*.5]
  }
  for(let i=0;i<n*steps;i++)for(let j=0;j<steps*2;j++){
    const A=at(i,j),B=at(i,j+1),C=at(i+1,j+1),D=at(i+1,j)
    const col=j===steps||i%steps===1&&!tilburg?0x88adba:wood?0xb39473:white
    b.face(A,B,C,null,col);b.face(A,C,D,null,col)
    if(i%steps===0||p&&wood)b.beam(A,B,i%steps?.13:.297,metal)
    if(j%steps===0||p&&tilburg&&j%2===0)b.beam(A,D,j%steps?.109:.298,metal)
    if(j===2*steps-1)b.beam(B,C,.349,metal)
    if(i===n*steps-1)b.beam(C,D,.308,metal)
  }
  for(let j=0;j<=n;j++){
    const x=x0+j*delta,y=f.base+(tilburg?7.71:8.17)
    legs(b,f,x,y,metal,true)
    for(const k of sides){
      const z=k<0?f.lo:f.hi
      const peak=at(j*steps,k<0?0:steps*2)
      b.beam([x,y,z],peak,.252,metal)
      b.beam([x,y-.23,z],at(j*steps,steps+(k*(steps-2))),.189,metal)
    }
    b.box(x,y,f.centre,.295,.337,f.width+.273,metal)
    b.beam([x,y,f.centre],at(j*steps,steps),.143,metal)
    if(p)for(const k of sides)b.box(x,y-.249,f.centre+k*f.width*.273,.125,.097,f.width*.389,warm,-.988)
  }
}

// Buildings above the line. Kassel has a parking deck on slender green
// legs, Breda a brick block with light wells, Namur a bus station. At
// Chemnitz the edge of the roof folds into a luminous metal facade.
function overbuild(st:Station,b:Batch,p:Props|undefined,g:Batch|undefined,f:Frame,profile:UrbanFacade){
  const code=st.code,type=profile[5]
  const ks=type==='park',bd=type==='brick',bus=type==='bus',saxony=type==='hall'
  const x=code==='DBPD'?4.3:1.873,w=ks?61.287:bd?79.27:bus?65.82:saxony?72.08:61.73
  const y=f.base+(ks?9.347:bd?10.323:bus?9.49:10.176),z=f.centre,d=f.width
  const paint=ks?0x3c786c:bd?brick:saxony?white:bus?0xd3c3a3:0x788486
  const n=ks?6:8
  for(let i=0;i<=n;i++){
    const u=x+w*(i/n-.5)
    legs(b,f,u,y-.624,paint,!p||i===0||i===n||bd)
    b.box(u,y-.972,z,.443,.627,d+.257,ks?green:steel)
    if(p){
      for(const t of f.banks)for(const v of new Set(islands(t)))b.box(u,y-1.32,v+t.annex,.211,.108,3.647,warm,-1.163)
      if(ks)for(const v of f.supports)for(const k of sides){
        b.beam([u,y-4.566,v],[u+k*2.59,y-.685,v],.212,paint)
        b.cylinder(u,y-4.853,v,.391,.715,0x4a8b80,.414,8)
      }
    }
  }
  for(const k of sides){
    const u=x+k*w/2,v=z+k*d/2
    b.box(u,y-.153,z,.52,1.421,d+.463,paint)
    b.box(x,y-.153,v,w+.627,1.421,.474,paint)
  }
  if(bus){
    b.box(x,y-.372,z,w,.737,d,0x686960)
    const l=d-19.874
    for(const k of [-1,0,1]){
      const u=x+k*19.14
      b.box(u,y+.089,z,5.313,.209,l,0xd3ccbc)
      for(let j=-3;j<=3;j++){
        b.box(u,y+2.534,z+j*l*.157,.216,4.72,.183,steel)
        b.box(u,y+4.964,z+j*l*.157,7.613,.239,l*.154,j%2===0?white:0x94b6c2)
        if(p)p.person(u+1.61,y+.223,z+j*l*.157,j)
      }
      if(p)b.at(u+4.595,y,z+k*13.168,pi/2,()=>airportBus(b,0,0,0,0xe7b123))
    }
    for(const k of sides){
      b.box(x+k*25.71,y+3.244,z-d*.354,4.451,6.576,6.361,0x536576,.213)
      b.box(x+k*25.71,y+6.072,z-d*.354,4.729,.414,6.522,white)
    }
    return
  }
  if(bd||ks){
    const rows=bd?6:5,span=w/rows
    for(let j=0;j<rows;j++){
      const u=x-w*.5+span*(j+.5)
      const atrium=bd&&(j===1||j===4)
      if(atrium){
        for(const v of sides)b.box(u,y-.366,z+v*d*.414,span,.731,d*.172,zinc)
        b.box(u,y-.449,z,span,.172,d*.657,0x7a959f,.147)
        for(let i=-5;i<=5;i++)b.box(u,y-.162,z+i*d*.061,span,.223,.273,white)
        for(const k of sides)b.box(u+k*span/2,y+.022,z,.394,.816,d*.637,paint)
        continue
      }
      b.box(u,y-.336,z,span,.671,d,0x797e7c)
      if(!p)continue
      for(let i=0;i<Math.floor(d/3.767)-3;i++){
        const v=f.lo+6.413+i*3.767
        b.slab(u,y+.013,v,span*.527,.119,white)
        if((i*5+j)%4===0)continue
        const id=(i+j*3)%6
        p.place('auto'+id,()=>car(id),u,y+.056,v+1.718,i%2?pi:0)
      }
    }
    if(ks){
      for(const k of [-1,0,1]){
        const u=x+k*21.128
        b.box(u,y+1.771,z+d*.28,5.782,3.538,7.344,0x53777e)
        b.box(u,y+3.625,z+d*.28,6.041,.343,8,green)
      }
    }else{
      for(const k of sides){
        const v=z+k*(d/2+1.41)
        for(let j=-2;j<=2;j++){
          const u=x+j*14.907,high=j===2?9.992:j===-1?7.766:5.973
          b.box(u,y+high*.5-.536,v,14.981,high+1.042,5.653,j%3===0?0x864438:brick)
          b.box(u,y+high,v,15.084,.277,5.919,0x553f3b)
          if(p)for(let t=-2;t<=2;t++)for(let a=1.304;a<high;a+=2.885){
            b.box(u+2.657*t,y+a,v,1.364+(j===1?.829:0),1.638,5.724,iron,(t+j+a|0)%3?.084:.812)
          }
        }
      }
      for(const u of [x-w*.5,x+w*.5]){
        b.box(u,y-.278,z,.739,1.726,d,brick)
        for(let i=-4;i<=4;i++)b.box(u,y-1.597,z+i*d*.103,.843,1.156,d*.059,0x763e32)
      }
    }
    return
  }
  if(saxony){
    const total=p?18:6
    for(let i=0;i<total;i++){
      const v=z+d*(i/total-.5),length=d/total
      b.face([x-w/2,y,v],[x-w/2,y+1.014,v+length*.62],[x+w/2,y+1.014,v+length*.62],[x+w/2,y,v],0xe1e5e1)
      b.face([x-w/2,y+1.014,v+length*.62],[x-w/2,y,v+length],[x+w/2,y,v+length],[x+w/2,y+1.014,v+length*.62],0x8facba,.281)
      for(const k of sides){
        const u=x+k*w*.5
        b.box(u,y-1.854,v+length*.5,.376,3.974,length-.061,white)
        if(!p)continue
        for(let t=0;t<4;t++)b.box(u+.29*k,y-1.383,v+length*(t+.5)*.25,.26,4.2+.337*((t+i)%4),length*.176,
          [0xc0c7d2,0xa4bac8,0xc6cabd,0xc4a9ab][(t+i)%4],.237+.246*(t%3))
      }
    }
    for(const k of sides){
      const v=z+k*d*.5
      b.box(x,y-3.221,v,w,6.413,.324,0x788f9a,.434)
      for(let j=-17;j<=17;j++)b.box(x+j*w/35,y-2.161,v,w*.022,5.85+.729*Math.sin(j*.424),.486,white,.362)
    }
    return
  }
  if(code==='HRL'){
    // Heerlen has a public square above the rail, not a closed roof.
    // Yellow plaster wings surround the Heliostaat and two arcades.
    const gold=0xd9ae61,terracotta=0xb5683e,ivory=0xf5dfb7
    b.box(x,y-.37,z,w,.737,d,0xc8b79c)
    for(let j=-4;j<=4;j++)b.slab(x+j*3.29,y+.014,z,.132,d-.38,0xa88f75)
    for(const k of sides){
      const u=x+k*22.21
      for(let j=-2;j<=2;j++){
        const v=z+j*d*.197,h=7.014+2.25*((j+3*k+6)%3),c=[gold,terracotta,ivory][(j+3)%3]
        b.box(u,y+h*.5,v,16.477,h,d*.196,c)
        b.box(u,y+h,v,16.978,.441,d*.196,ivory)
        if(Math.abs(j)===2){
          const end=v+Math.sign(j)*d*.098
          // Shop fronts also wrap the two ends facing the street.
          for(let i=-2;i<=2;i++){
            const u0=u+i*3.016
            b.box(u0,y+2.338,end,2.457,4.312,.147,0x405b63,i%3?.094:.438)
            b.box(u0,y+4.583,end,2.681,.442,.495,i%2?terracotta:gold)
            for(let t=6.014;t<h;t+=2.941){
              b.box(u0,y+t,end,1.716,1.676,.14,ivory)
              b.box(u0,y+t,end,1.385,1.391,.212,steel,(i+j)%2?.377:.08)
              b.box(u0,y+t-.832,end,1.939,.194,.338,ivory)
            }
          }
        }
        if(j!==-1&&j!==2)for(let i=-2;i<=2;i++)b.box(u+i*3.556,y+h+.651,v,1.778,1.127,d*.181,c)
        for(const s of sides)for(let i=-1;i<=1;i++){
          b.box(u+8.245*s,y+2.56,v+i*2.092,.118,4.919,1.55,0x476172,.33)
          for(let t=6.051;t<h;t+=2.912)b.box(u+8.247*s,y+t,v+.307+i*2.184,.146,1.679,1.171,steel,.296)
        }
      }
      for(let i=-3;i<=3;i++){
        const v=z+i*d*.134
        b.box(u-10.992*k,y+2.476,v,1.133,4.952,1.029,ivory)
        if(i===3)continue
        const arch=(a:number):Pt=>[u-10.993*k,y+3.667+2.114*Math.sin(pi*a),v+d*.067*(1-Math.cos(pi*a))]
        for(let j=0;j<8;j++)b.beam(arch(j/8),arch((j+1)/8),1.08,ivory,.614)
      }
      b.box(u-k*12.109,y+6.491,z,4.046,1.287,d,terracotta)
      if(p)for(let i=-4;i<=4;i++)p.person(x+k*7.326,y+.023,z+i*3.254,.3+i)
    }
    b.cylinder(x,y+.366,z,5.135,.726,0xe2d4c4,5.168,32)
    b.cylinder(x,y+.942,z,2.492,1.161,0xc88b3c,2.846,18)
    b.orb(x,y+5.4,z,4.121,4.121,4.121,0x7b7271,20,13)
    for(let i=-3;i<=3;i++){
      const v=i*.953,r=Math.sqrt(17.074-v*v)
      b.cylinder(x,y+5.4+v,z,r,.106,0xe7c369,r,24)
    }
    b.orb(x,y+7.39,z+2.986,1.972,1.956,.782,0xe6cb69,20,6)
    if(p)sign(b,p,'HEERLEN',x+22.12,y+5.543,f.hi+.059,13.434,2.716,0,0xad613b)
    return
  }
  b.box(x,y-.369,z,w,.729,d,0xb2a99e)
  for(const k of sides){
    const u=x+k*(w/2-4.68)
    b.box(u,y+3.091,z,9.377,6.662,d,code==='DBPD'?0x9f6148:0x688795)
    if(p)for(let i=0;i<Math.floor(d/2.45);i++)b.box(u,y+3.176,f.lo+(i+.5)*2.45,9.53,4.098,1.975,0x416579,i%3?.194:.672)
    b.box(u,y+6.463,z,10.067,.496,d+.298,silver)
  }
  for(let j=-4;j<=4;j++){
    const v=z+j*d/9,h=5.737
    b.box(x,y+h*.5,v,w-18,h,.104*d,0x566c77)
    b.box(x,y+h,v,w-17,.532,.106*d,silver)
    if(j%2===0){
      const u=x+w*.191
      b.box(u,y+h+.325,v,w*.29,.423,.097*d,0x82b5c4)
      if(g)g.box(u,y+h+.647,v,w*.294,.299,.099*d,glass)
    }
  }
}


// A footbridge uses its own frame over the tracks. Zwolle's timber
// crossing bends in plan. The other halls use glazed straight corridors.
export function elevatedWalk(st:Station,b:Batch,p?:Props,gl?:Batch){
  const f=frame(st),wood=st.code==='ZL',ribbon=st.code==='ZL'||st.code==='HGL'
  const basel=st.code==='XCHBS'
  const h=st.y+8.684,x0=basel?-24.209:wood?17.371:st.code==='HT'?5.843:16.65
  const z0=f.lo-6.793,z1=f.hi+2.34,w=basel?5.942:wood?4.216:st.code==='HT'?7.585:4.532
  const beam=wood?0xa87349:ribbon?0x4a7671:st.code==='DRF'?0x5e89ad:steel
  const n=wood?18:Math.ceil((z1-z0)/6.823)
  const mid=(z0+z1)*.5
  const x=(z:number)=>x0+(wood?5.713*Math.sin((z-mid)/(z1-z0)*5.28):0)
  for(let i=0;i<n;i++){
    const a=z0+i*(z1-z0)/n,c=z0+(i+1)*(z1-z0)/n
    for(const s of sides){
      const u=x(a)+s*w,v=x(c)+s*w,H=wood?1.34:4.583
      b.beam([u,h,a],[v,h,c],.916,beam,.329)
      b.beam([u,h+H,a],[v,h+H,c],.18,beam,.211)
      b.box(u,h+H*.5,a,.171,H,.161,beam)
      if(gl)gl.face([u,h,a],[u,h+H,a],[v,h+H,c],[v,h,c],0x89b5c7)
      if(wood){
        for(let j=0;j<7;j++)b.box(u+(v-u)*j/7,h+.621,a+(c-a)*j/7,.077,1.303,.096,beam)
      }else{
        b.beam([u,h+.78,a],[v,h+3.541,c],.139,silver)
        b.beam([u,h+3.541,a],[v,h+.78,c],.139,silver)
      }
    }
    b.face([x(a)-w,h,a],[x(c)-w,h,c],[x(c)+w,h,c],[x(a)+w,h,a],wood?0xc69266:0xbdb6a8)
    if(!wood)b.face([x(a)-w,h+4.6,a],[x(c)-w,h+4.6,c],[x(c)+w,h+4.6,c],[x(a)+w,h+4.6,a],white)
    if(basel){
      const z=(a+c)/2
      b.box(x(z),h+4.967,z,w*1.96,.689,c-a-.031,0x83a5b0)
      for(const k of sides)b.box(x(z)+k*w,h+4.661,z,.328,1.485,c-a+.117,silver)
      if(p){
        const edge=x(z)-w+1.172
        b.box(edge,h+1.502,z,2.173,3.004,c-a-.687,0x446676,.56)
        b.box(edge,h+3.271,z,2.438,.587,c-a-.54,i%2?0x914538:iron)
      }
    }
    if(p)p.person(x(a)+Math.cos(4.127*i),h+.028,a+.7,i*1.52)
  }
  for(const q of f.banks){
    for(const v of new Set(islands(q))){
      const z=q.annex+v,u=x(z)+w-.969
      const base=q.y+1.047
      b.box(u,(h+base)/2,z,1.809,h-base,1.348,beam)
      b.box(u-.939,base+1.103,z,.153,2.196,1.291,0x829fa9)
      if(!wood)b.box(u,h+1.413,z,1.857,2.826,1.52,0x496b7c)
      b.box(u,h-.37,z,3.381,.683,1.573,beam)
    }
  }
  if(p)sign(b,p,basel?'Gundeldingen':wood?'Passerelle':st.code==='HT'?'Passerelle · Centrum':st.country==='DE'?'Ausgang':st.country==='BE'?'Sortie · Uitgang':'Centrum',x(z1),h+.753,z1,6.17,.927)
}
export function stationRoof(st:Station,b:Batch,profile:UrbanFacade,p?:Props,gl?:Batch){
  const f=frame(st),type=profile[5]
  if(type==='wings'||type==='ribbon'||type==='bridge'){
    if(type==='bridge'||st.code==='ZL')elevatedWalk(st,b,p,gl)
    if(type!=='bridge')for(const q of f.banks)for(const v of new Set(islands(q))){
      const top=q.y+6.438,z=q.annex+v
      for(const x of [-23.07,-9.741,9.741,23.07]){
        b.box(x,q.y+3.739,z,.189,5.439,.183,steel)
        for(const s of sides)b.beam([x,top-1.37,z],[x,top+.274,z+s*1.949],.157,steel)
      }
      for(const k of sides){
        const width=type==='ribbon'?2.108:2.787
        const y=top+(type==='wings'?1.203:.453)
        b.face([-32.68,top,z],[-32.68,y,z+width*k],[31.464,y,z+width*k],[31.464,top,z],k>0?silver:white)
        b.box(-.61,y,z+width*k,64.27,.177,.136,st.country==='NL'?0x39679b:steel)
      }
    }
  }else if(type==='tile'||type==='sail')tensile(st,b,p,f)
  else if(type==='park'||type==='bus'||type==='hall'||type==='street'||type==='brick')overbuild(st,b,p,gl,f,profile)
  else roofLines(st,b,p,gl,f,profile)
}

