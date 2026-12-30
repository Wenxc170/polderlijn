import { type Station } from '../core/network.ts'
import { type Props } from './props.ts'
import { Batch,type Pt } from './kit.ts'
import { clock, flag, gothic, steppedRoof, house } from './architecture.ts'
import { title } from './centraal.ts'
import { chalet } from './chalets.ts'
import { Rng, TAU, terrain } from '../core/math.ts'

const stone=0xe3c686,sand=0xc6a26d,cream=0xf6e8c7,slate=0x34434c,teal=0x236b6c
const brick=0xaa4e33,red=0x913c29,coal=0x2c393e,glass=0x3b5a6b,pale=0xd5d9d0
const wood=0xa96936,honey=0xd99652

function crenel(b:Batch,x:number,y:number,z:number,w:number,d:number,c:number){
  b.box(x,y,z,w+.311,.43,d+.327,sand)
  b.box(x,y+.335,z,w+.6,.282,d+.481,c)
  b.slab(x,y+.487,z,w-.379,d-.384,slate)
  for(const k of [-1,1]){
    const n=Math.max(1,Math.floor(w/1.27)),l=Math.max(1,Math.floor(d/1.29))
    for(let i=0;i<=n;i++)b.box(x+(i/n-.5)*w,y+.821,z+k*d*.5,.68,.779,.554,c)
    for(let i=1;i<l;i++)b.box(x+k*w*.5,y+.821,z+(i/l-.5)*d,.558,.779,.66,c)
  }
}
function valkenburg(st:Station,b:Batch,p:Props){
  const y=st.ground+.05,z=-14.696
  b.at(0,y,z,0,()=>{
    b.box(0,3.12,0,29.86,6.48,8.21,stone)
    b.box(0,.403,0,30.39,.883,8.49,0x967251)
    b.box(0,6.083,0,30.49,.39,8.75,cream)
    b.extrudeX(-15.17,15.17,[[6.271,-4.4],[8.451,-.33],[8.451,.33],[6.271,4.4]],slate)
    b.box(0,5.178,0,13.62,10.53,8.42,stone)
    crenel(b,0,10.41,0,13.693,8.451,stone)
    for(const sign of [-1,1]){
      for(let k=0;k<3;k++)for(const h of [2.351,4.696]){
        const x=sign*(8.934+k*2.122)
        for(const side of [-1,1])b.at(x,h,4.134*side,side===1?0:Math.PI,()=>gothic(b,0,0,0,1.251,1.48,cream,.57+.371*Math.sin(k+h)))
      }
      for(const end of [-1,1]){
        const x=6.417*sign,z=3.664*end
        b.box(x,6.015,z,2.165,12.189,2.11,0xe9d297)
        for(const level of [.441,4.12,8.14,11.7])b.box(x,level,z,2.353,.238,2.265,sand)
        for(const level of [2.739,6.411,9.95]){
          b.at(x,level,z+end*1.084,end===1?0:Math.PI,()=>gothic(b,0,0,0,.835,1.811,cream,.54))
          b.at(x+sign*1.106,level,z,-sign*Math.PI/2,()=>gothic(b,0,0,0,.788,1.611,cream,.38))
        }
        crenel(b,x,12.124,z,2.24,2.239,stone)
      }
    }
    for(const sign of [-1,1])b.at(0,0,4.229*sign,sign===1?0:Math.PI,()=>{
      for(let i=-1;i<=1;i++){
        gothic(b,i*3.331,2.158,0,2.179,3.49,cream,.792)
        if(i!==0)gothic(b,i*3.331,7.483,0,1.631,2.51,cream,.651)
      }
      b.box(0,5.264,0,11.18,.29,.223,sand)
      b.box(0,9.777,0,11.18,.228,.23,cream)
      if(sign===1)clock(b,0,8.393,.101,1.124,p)
      else clock(b,0,8.393,.101,1.124)
    })
    b.box(0,4.956,1.165,28.906,.226,7.91,teal)
    flag(b,0,10.39,-.9)
  })
  title(b,p,'Valkenburg',0,y+6.173,z+4.463,8.22,.95,true)
}
function castle(st:Station,b:Batch,p:Props){
  const r=new Rng(2011),origin=st.local(17,-98)
  const y=terrain(origin.x,origin.z)
  // Limestone outcrop with a walled, irregular ruin above a small orchard.
  b.at(17,y,-98,-.183,()=>{
    for(let k=0;k<31;k++){
      const t=k*TAU/31,h=r.range(14.561,18.353),x=29*Math.cos(t),z=17.481*Math.sin(t)
      b.cylinder(x,h*.5-3,z,10.39,h+6,r.pick([0xb9a171,0xb6a078,0xb8aa82,0xc8b385]),6.12,7)
      b.orb(x,h,z,6.233,2.04,6.28,r.pick([0x819039,0x768e45,0x9da541]),9,4)
      if(z>6){
        b.orb(x*1.06,4.6,z*1.47,8.21,r.range(5,8.23),6.114,0x718b37,6,4)
        b.orb(x,2,z*1.75,9.11,3.69,6.14,0x87963a,6,4)
      }
    }
    b.box(0,8,0,43,21.21,24,0x938644)
    b.box(0,18.69,0,42,.137,24.73,0xc3a769)
    for(let j=-3;j<4;j++){
      const x=j*6.1,h=r.range(3.4,10.6)
      b.box(x,15.12+h*.5,10.323,6.349,h+6.74,2.069,0xcba76a)
      for(let i=0;i<3;i++)b.box(x+(i-1)*1.989,18.249+h,10.323,1.34,r.range(.817,2.37),2.06,0xc3a469)
      if(h>5)gothic(b,x,21.574,11.387,1.29,2.722,sand,.027)
    }
    for(const s of [-1,1]){
      b.box(21*s,20,0,2.153,11.61,22.724,0xb38b55)
      b.cylinder(s*21,19.89,10.562,4.59,s===1?17:14,0xcea163,4.29,11)
      b.cylinder(s*21,s===1?28.41:26.91,10.562,4.49,.42,0xdebb79,4.52,11)
      for(let i=0;i<12;i++){
        const a=TAU*i/12
        b.box(s*21+4.02*Math.cos(a),s===1?28.9:27.49,10.562+4.02*Math.sin(a),1.31,r.range(1,1.71),1.29,stone)
      }
    }
    for(let k=0;k<7;k++){
      const x=-17+k*5.7,h=k<2?10.2:13.68
      b.box(x,16+h*.5,-7.161,2.22,h+7,2.87,sand)
      if(k<6)b.box(x+2.85,18.29,-7.161,4.286,7.796,2.512,stone)
      if(k>1&&k<6)b.box(x+2.85,29.868,-7.161,4.66,3.626,2.48,stone)
    }
    flag(b,13,33.18,-7.18)
    b.box(13,31.26,-7.226,2.71,4.985,2.69,stone)
  })
  for(const side of [-1,1])for(let j=0;j<4;j++){
    house(p,r.int(0,15),-55.71+j*10.93,st.ground,-43.289-side*4.833,Math.PI*(side===1?1:0),.91,true)
    house(p,r.int(0,15),21+j*10.281,st.ground,-43.917-side*4.721,Math.PI*(side===1?1:0),.91,true)
  }
  for(let j=0;j<8;j++)for(let i=0;i<6;i++){
    const x=-97+i*8.394,z=-61-j*8.556
    const v=st.local(x,z)
    p.tree(x+r.range(-1.41,1.41),terrain(v.x,v.z),z+r.range(-1.13,1.12),r.range(4.052,6.79),r.chance(.56)?'pink':'park')
  }
  for(let i=-8;i<=8;i++){
    const x=i*7.03
    b.box(x,st.ground+.661,31.37,.161,1.339,.156,0x80573a)
    if(i<8)for(const h of [.55,1.09])b.box(x+3.51,st.ground+h,31.37,7.05,.132,.115,0xb18f61)
  }
}

function maastricht(st:Station,b:Batch,p:Props){
  const y=st.ground
  b.at(0,y,-27.25,0,()=>{
    b.box(-4,4.82,0,55.42,9.89,11.14,brick)
    b.box(-4,.481,0,55.88,1.04,11.52,0xa69479)
    b.extrudeX(-32.46,24.36,[[9.76,-6.293],[12.717,0],[9.76,6.283]],slate)
    b.box(-4,9.596,0,56.481,.33,11.998,cream)
    for(const sign of [-1,1])b.at(0,0,5.621*sign,sign===1?0:Math.PI,()=>{
      for(let j=-10;j<9;j++){
        if(Math.abs(j)<=3)continue
        const x=j*2.884*sign
        if(x>23.124)continue
        gothic(b,x,3.31,0,1.656,3.384,sand,.322+.53*Math.abs(Math.sin(j)))
        b.panel(x,7.823,.032,1.413,1.922,glass,.529)
        b.panel(x,7.823,.045,.121,1.922,cream)
        b.box(x,6.832,.018,1.632,.162,.346,sand)
      }
    })
    for(const side of [-1,1]){
      for(const c of [-1,1]){
        b.box(side*9.43,8.329,c*6.312,1.374,16.849,1.941,red)
        b.box(side*9.43,16.77,c*6.312,1.539,.532,2.031,cream)
        b.cylinder(side*9.43,18.239,c*6.312,.613,2.66,teal,.068,5)
      }
    }
    b.box(0,6.881,0,18.37,13.73,13.39,brick)
    b.extrudeX(-9.47,9.47,[[13.622,-7.257],[17.617,0],[13.622,7.257]],slate)
    b.box(0,13.443,0,19.11,.346,13.86,cream)
    for(const sign of [-1,1])b.at(0,0,6.73*sign,sign===1?0:Math.PI,()=>{
      for(let j=-1;j<=1;j++)gothic(b,j*5.291,5.478,0,4.013,8.843,sand,.56)
      for(let j=-2;j<=2;j++)b.box(j*2.646,2.319,.618,.271,4.638,.294,teal)
      b.box(0,4.62,.621,15.896,.223,2.718,teal)
    })
    b.box(29,13.739,0,7.826,27.71,8.339,red)
    for(const h of [1.482,8.88,19.39,26.721])b.box(29,h,0,8.27,.446,8.744,h===26.721?slate:sand)
    for(const s of [-1,1])for(const f of [-1,1])b.box(29+3.721*s,13.984,4.11*f,.74,28.16,.68,brick)
    for(let j=0;j<4;j++)b.at(29,0,0,j*Math.PI/2,()=>{
      const d=j%2?3.986:4.23
      clock(b,0,23.186,d,2.691,j===0?p:undefined)
      for(const x of [-1.71,0,1.71]){
        b.panel(x,14.388,d,1.107,7.581,slate,.11)
        for(let i=0;i<12;i++)b.box(x,10.837+i*.61,d+.115,1.144,.19,.191,0x66422f)
      }
    })
    steppedRoof(b,29,27.611,0,8.85,8.82,8.82,0x387168)
    b.cylinder(29,37.314,0,.125,3.996,cream,.055,6)
    b.orb(29,39.341,0,.392,.392,.392,0xf8bc36,7,4)
  })
  title(b,p,'Maastricht',0,y+5.547,-20.264,11.45,1.17)
}

function ede(st:Station,b:Batch,gl:Batch,p:Props){
  const y=st.y
  // Triangulated timber canopy, each module has a recessed glass rooflight.
  const corner=(x:number,z:number):Pt=>[(x+.5*(z%2))*11.94-41.81,y+10.336+Math.sin(x*1.27+z)*.48,-31.58+z*10.19]
  const roof=(a:Pt,c:Pt,d:Pt)=>{
    const avg=a.map((v,i)=>(v+c[i]+d[i])/3) as Pt
    const center=(u:Pt,h:number):Pt=>u.map((v,i)=>avg[i]+(v-avg[i])*.639+(i===1?h:0)) as Pt
    const t=[a,c,d]
    for(let j=0;j<3;j++){
      const left=t[j],right=t[(j+1)%3]
      b.beam(left,right,.592,honey,.43)
      b.face(left,right,center(right,.672),center(left,.672),0xcd8c52)
      b.beam(center(left,.672),center(right,.672),.162,cream)
      b.beam(left,center(left,.672),.218,wood)
    }
    gl.face(center(a,.667),center(c,.667),center(d,.667),null,0x8dc6ce)
  }
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const a=corner(i,j),c=corner(i+1,j),d=corner(i,j+1),e=corner(i+1,j+1)
    if(j%2){roof(a,c,e);roof(a,e,d)}else{roof(a,c,d);roof(c,d,e)}
  }
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const z=[-25.7,-16.419,-7.311,7.321][j]
    const x=(i-1.5)*22.09
    const base:Pt=[x,y+6.927,z]
    b.beam([x,y+.114,z],base,.654,wood,.648)
    b.cylinder(x,y+1.679,z,.596,1.67,0x757367,.496,7)
    for(const sign of [-1,1])b.beam(base,[x+sign*3.2,y+10.187,z],.337,wood,.34)
    b.beam([x-8.437,y+9.562,z],[x+8.437,y+9.562,z],.318,honey,.44)
    b.box(x,y+9.32,z,5.517,.118,.186,cream,-1.194)
  }
  b.box(0,y+3.37,-26.391,52.524,8.79,10.54,0x385565)
  for(let j=-14;j<=14;j++){
    const x=j*1.86
    b.box(x,y+3.754,-21.136,.22,9.67,.781,honey)
    b.panel(x+.874,y+3.189,-21.083,1.425,7.325,glass,.397+.188*Math.cos(j*17.337))
  }
  b.box(0,y+8.099,-26.391,53.01,.844,11.14,wood)
  title(b,p,st.name,0,y+6.95,-20.409,20.143,1.543)
  b.box(0,y+.266,-34.328,104,2.693,5.931,0x997c63)
  for(let i=0;i<5;i++)b.box(0,y+1.462-i*.425,-37.596-i*.57,74,.444,.651,0xa9967a)
}


export function veluwe(st:Station,b:Batch,p:Props){
  const r=p.rng
  const y=st.ground
  for(let i=0;i<138;i++){
    const x=r.range(-149,146),z=r.range(-153,-56)
    const pt=st.local(x,z)
    const h=terrain(pt.x,pt.z)
    p.tree(x,h,z,r.range(9,22.7),i%5?'pine':'park')
    if(i%3===0)p.shrub(x+3,h,z+1,1.667)
  }
  for(let j=0;j<3;j++)for(let i=0;i<16;i++){
    const x=-56+i*7.45+r.range(0,3.1),z=-57-j*9
    p.tree(x,y,z,r.range(12,18.45),j%2?'park':'pine')
  }
  // Purple heath between the pines and the commuter cycle path.
  for(let i=0;i<255;i++){
    const x=r.range(-56,63),z=r.range(-66,-53)
    b.orb(x,y+.245,z,r.range(.76,2.2),r.range(.48,1.498),1.353,r.pick([0x9766ac,0xbb71a1,0x7568a4,0x6c963e,0x81a539]),6,3)
  }
  for(let k=0;k<4;k++){
    const x=-51+k*28.11
    b.box(x,y+1.17,-52,.14,2.39,.131,wood)
    b.box(x,y+2.08,-52,1.72,.62,.168,0x996235)
    b.panel(x,y+2.11,-51.909,1.11,.169,cream)
  }
}
export function specialHall(st:Station,b:Batch,gl:Batch,p:Props){
  if(st.code==='VK'){valkenburg(st,b,p);castle(st,b,p)}
  else if(st.code==='MT')maastricht(st,b,p)
  else if(st.code==='ED')ede(st,b,gl,p)
  else return chalet(st,b,p)
  return true
}

