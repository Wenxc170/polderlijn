import type {Station} from '../core/network.ts'
import {TAU, Rng} from '../core/math.ts'
import {Batch, labelTexture, placard, type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {clock, gothic, steppedRoof} from './architecture.ts'

const sand=0xd3b68e, limestone=0xf1dcaa, umber=0x92694a, slate=0x35485a, white=0xf4efdf
const teal=0x316961, metal=0x2e454a, gold=0xe5ab43, window=0x244053

export function pennant(b:Batch,x:number,y:number,z:number,lux=false,k=1){
  b.cylinder(x,y+2.47*k,z,.057*k,5*k,metal)
  b.orb(x,y+5.017*k,z,.13*k,.13*k,.13*k,gold)
  const flag=(u:number,v:number):Pt=>[x+u*k*2.92,y+(4.81-v*1.62-.23*u+.078*Math.sin(u*9))*k,z+k*(.23*Math.sin(9*u)+.46*u)]
  for(let j=0;j<12;j++)for(let i=0;i<3;i++){
    const a=j/12,d=(j+1)/12
    const color=lux?[0xe62f46,white,0x0cade1][i]:[0x282729,0xfeda30,0xe33130][j>>2]
    b.face(flag(a,i/3),flag(d,i/3),flag(d,(i+1)/3),flag(a,(i+1)/3),color)
  }
}
export function inscription(p:Props,name:string,x:number,y:number,z:number,w:number,h:number,colour='#203952',ink='#f7df9f',angle=0){
  const symbol=name.length===1,width=symbol?112:960
  const t=labelTexture(width,112,g=>{
    g.fillStyle=colour;g.fillRect(0,0,width,112)
    g.fillStyle=ink;g.font=symbol?'900 108px Arial, sans-serif':'bold 70px Georgia, serif'
    g.textAlign='center';g.textBaseline='middle'
    g.fillText(name,width*.5,symbol?60:62,width*.953)
  })
  placard(p.root,t,x,y,z,w,h,angle)
}
function lantern(b:Batch,x:number,y:number,z:number,r:number){
  b.cylinder(x,y+.11*r,z,r*1.18,r*.22,limestone,r*1.21,12)
  b.cylinder(x,y+.738*r,z,.81*r,r*.99,window,.81*r,12,.89)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    b.cylinder(x+Math.cos(a)*r*.853,y+.75*r,z+Math.sin(a)*r*.853,r*.116,r*1.057,teal)
  }
  b.cylinder(x,y+1.69*r,z,r*1.139,r*.963,teal,r*.25,12)
  b.orb(x,y+2.176*r,z,.258*r,.31*r,.258*r,gold)
  b.cylinder(x,y+2.584*r,z,r*.071,r*1.09,metal,.001,6)
}
function dome(b:Batch,x:number,y:number,z:number,r:number,h:number,colour:number,n=20){
  const globe=(i:number,j:number,delta=0):Pt=>{
    const a=TAU*i/n,t=(.5*Math.PI)*j/10
    return [x+(r+delta)*Math.cos(a)*Math.cos(t),y+(h+delta)*Math.sin(t),z+(r+delta)*Math.sin(a)*Math.cos(t)]
  }
  for(let i=0;i<n;i++)for(let j=0;j<10;j++){
    b.face(globe(i,j),globe(i,j+1),globe(i+1,j+1),globe(i+1,j),colour)
    if(j<9)b.beam(globe(i,j,.04),globe(i,j+1,.04),r*.019,metal,r*.017)
    if(j===2||j===6)b.beam(globe(i,j,.04),globe(i+1,j,.04),r*.017,teal)
  }
  lantern(b,x,y+h*.978,z,r*.146)
}
function arch(b:Batch,x:number,y:number,z:number,w:number,h:number,stone:number){
  gothic(b,x,y,z,w,h,stone,.74)
  const r=w*.531
  for(let i=0;i<14;i++){
    const a=i*Math.PI/14,d=(i+1)*Math.PI/14
    const point=(a:number,k:number):Pt=>[x+r*k*Math.cos(a),y+h*.5+r*k*Math.sin(a),z+.17]
    b.face(point(a,.98),point(a,1.102),point(d,1.102),point(d,.98),i%2?stone:sand)
  }
  for(const k of [-1,1]){
    b.box(x+k*r,y,z+.043,.15*r,h*1.033,.27,stone)
    b.box(x+k*r,y+h*.46,z+.084,.24*r,.176*r,.31,limestone)
    b.panel(x+k*w*.25,y,z+.105,w*.021,h-.07,metal)
  }
}
function gallery(b:Batch,x:number,y:number,z:number,n:number,step:number,high:number,col:number,roof:number){
  const w=n*step
  b.box(x,y+high/2,z,w,high,8.8,col)
  b.box(x,y+high*.096,z,w+.64,high*.193,9.38,umber)
  b.box(x,y+high,z,w+.78,.574,9.54,limestone)
  b.extrudeX(x-w/2-.1,x+w/2+.1,[[high+y+.26,z-4.6],[high+y+3.041,z],[high+y+.26,z+4.6]],roof)
  for(let i=0;i<n;i++){
    const u=x+step*(i-n/2+.5)
    arch(b,u,y+high*.439,z+4.429,step*.665,high*.496,limestone)
    b.box(u,y+high*.145,z+4.636,step*.76,.24,.435,limestone)
    b.box(u+step*.49,y+high*.5,z+4.51,.421,high,.421,sand)
    b.box(u+step*.49,y+high+.609,z+4.39,.529,.81,.518,limestone)
  }
}

// Antwerp's entrance dome and open iron train shed share the same datum.
// The wall on the spectator's side is cut away, like an exhibition model.
function antwerp(st:Station,b:Batch,glass:Batch,p:Props){
  const y=st.ground,z=-32.42
  b.at(-5,y,z,0,()=>{
    for(const k of [-1,1]){
      gallery(b,22*k,0,2.01,5,4.064,13.856,sand,slate)
      const x=k*33.807
      b.box(x,8.38,1.09,8.785,16.76,12.924,0xc59e71)
      for(const i of [-1,1]){
        b.box(x+i*4.03,9.321,7.71,.678,18.657,.936,limestone)
        b.box(x+i*4.03,16,7.92,1.063,.51,1.245,sand)
        b.cylinder(x+i*4.03,19.16,7.65,.421,1.648,teal,.083,8)
        b.orb(x+i*4.03,19.91,7.65,.154,.153,.154,gold)
      }
      for(const a of [1.22,7.92,14.59,16.684])b.box(x,a,1.09,9.292,.495,13.81,limestone)
      for(let j=-1;j<=1;j++)arch(b,x+j*2.28,4.41,7.595,1.696,4.56,sand)
      arch(b,x,10.85,7.694,5.37,3.34,limestone)
      b.cylinder(x,17.936,1.264,4.375,2.28,0x988361,3.77,12)
      dome(b,x,19.041,1.264,3.93,4.52,0x3b6058,12)
      for(let j=0;j<3;j++){
        const a=k*(11.51+2.535*j)
        b.box(a,8.47,8.754,2.568,16.94-j*1.65,1.779,0xb98b61)
        b.cylinder(a,18.19-.729*j,9.24,.596,3.182,sand,.112,8)
      }
    }
    b.box(0,10.2,0,24.412,20.4,21.09,sand)
    b.box(0,2.08,0,24.91,4.16,21.54,umber)
    for(const h of [3.89,5.054,17.211,19.28,20.33])b.box(0,h,0,25.49,h>19?.58:.384,22.34,limestone)
    for(let j=-3;j<=3;j++){
      b.box(j*3.087,2.02,10.843,2.509,3.658,.155,window,.51)
      b.panel(j*3.087,2.02,10.945,.134,3.618,teal)
    }
    arch(b,0,8.9,10.732,11.11,5.712,limestone)
    for(let j=-3;j<=3;j++){
      const x=j*1.258,h=11.743+Math.sqrt(27-x*x)-6.2
      b.box(x,6.187+h*.5,10.91,.115,h,.178,teal)
    }
    for(const k of [-1,1]){
      for(const dx of [6.911,10.69]){
        b.cylinder(dx*k,11.89,10.962,.524,13.544,limestone,.441,9)
        b.box(dx*k,6,10.92,1.32,1.832,1.359,0xc49e75)
        b.box(dx*k,17.645,10.92,1.438,.821,1.576,sand)
      }
      arch(b,k*8.826,11.715,10.642,1.845,6.959,limestone)
      b.box(k*10.51,20.88,9.674,2.685,2.59,2.68,limestone)
      lantern(b,k*10.51,22.174,9.674,1.223)
      b.beam([0,25.421,11.133],[10.583*k,20.422,11.133],.581,limestone,.714)
    }
    b.face([-10.42,20.366,11.09],[10.42,20.366,11.09],[0,25.253,11.09],null,sand)
    b.box(0,19.937,11.258,4.603,3.487,.694,sand)
    clock(b,0,20.431,11.783,1.949,p)
    b.cylinder(0,22.041,0,10.854,3.432,0xb68e5f,10.854,24)
    for(let j=0;j<20;j++){
      const a=j*TAU/20
      b.at(0,0,0,a,()=>{
        b.box(0,22.285,10.581,2.087,2.126,.59,window,.7)
        b.box(0,22.3,10.91,.13,2.173,.254,limestone)
        b.box(1.611,22.133,10.6,.57,3.047,.65,limestone)
      })
    }
    b.cylinder(0,23.785,0,11.587,.633,limestone,11.664,24)
    dome(b,0,24.067,0,11.356,11.754,0x477366,24)
    pennant(b,-.09,40.125,.1,false,1.184)
  })
  inscription(p,'ANTWERPEN  ·  CENTRAAL',-5,y+4.48,z+11.24,15.94,1.055,'#50362a')
  const steel=0x245155,cream=0xc9b883
  const shell=(x:number,i:number,q=0):Pt=>[x,st.y+8.622+(12.837+q)*Math.sin(i*Math.PI/20),(19.561+q)*Math.cos(i*Math.PI/20)]
  for(let j=0;j<20;j++){
    const f=j===0||j===19||j===9||j===10
    const part=f?b:glass
    part.face(shell(-46,j),shell(45,j),shell(45,j+1),shell(-46,j+1),f?0x295758:0x7eafb5)
    b.beam(shell(-46.3,j),shell(45.3,j),.116,metal,.152)
    if(j%3===0)b.beam(shell(-46,j,-.533),shell(45,j,-.533),.083,steel)
  }
  for(let j=0;j<=16;j++){
    const x=-46+91*j/16
    for(const k of [0,20]){
      const [u,h,v]=shell(x,k)
      b.box(u,st.y+4.577,v,.289,8.27,.265,steel)
      b.box(u,st.y+1.651,v,.514,1.37,.528,metal)
      b.beam([u,h-2,v],shell(x+(j<16?2.42:-2.42),k),.172,steel)
      if(j>0)b.beam([u,h-2,v],shell(x-2.39,k),.172,steel)
    }
    const edge=j===0||j===16
    for(let i=0;i<20;i++){
      b.beam(shell(x,i),shell(x,i+1),edge?.282:.145,edge?cream:steel)
      b.beam(shell(x,i,-.973),shell(x,i+1,-.973),.106,steel)
      b.beam(shell(x,i),shell(x,i+1,-.973),.075,steel)
      if(edge)b.beam(shell(x,i,-.973),shell(x,i+1),.084,cream)
    }
    if(j%2===0)b.beam(shell(x,0),shell(x,20),.117,metal)
    if(j%3===1)for(const v of [-11.55,11.55])b.box(x,st.y+8.409,v,1.719,.141,.316,0xffdd9a,-1.142)
  }
  for(const sign of [-1,1]){
    const x=sign===1?45.11:-46.11
    b.beam(shell(x,0),shell(x,20),.454,steel)
    const pt=(angle:number,r:number):Pt=>[x,st.y+8.68+Math.sin(angle)*r*.656,Math.cos(angle)*r]
    for(let j=0;j<24;j++){
      const a=j*Math.PI/24,d=(j+1)*Math.PI/24
      b.beam(pt(a,5.62),pt(d,5.62),.255,cream)
      b.beam(pt(a,2.005),pt(d,2.005),.29,steel)
      b.beam(pt(a,2.005),pt(a,18.571),.113,steel)
    }
  }
}

// Liège-Guillemins. Each parabolic rib is generated in three dimensions.
// Its two feet slide out toward the flared tips of the canopy.
export function liege(st:Station,b:Batch,glass?:Batch,p?:Props){
  const white=0xeff2ed, pearl=0xd6e4e9, silver=0x78909e
  const y=st.y,mid=st.forecourt*.5
  const rib=(j:number,i:number,d=0):Pt=>{
    const u=j/16-1,t=i/24,a=t*Math.PI,q=1-u*u
    const high=12+8.27*q+mid*.275
    return [u*(41+6.382*Math.cos(a)),y+7.7+(high+d)*Math.sin(a)-.98*u,
      mid-2.749+Math.cos(a)*(mid+22.23+3.829*q+d)]
  }
  if(!p||!glass){
    for(let j=0;j<32;j+=4)for(let i=0;i<24;i+=2){
      b.face(rib(j,i),rib(j+4,i),rib(j+4,i+2),rib(j,i+2),0x8fb0b9)
      b.beam(rib(j,i),rib(j,i+2),.612,white)
    }
    for(const s of [-1,1])b.box(0,y+3.67,mid-2.75+s*(mid+24.813),72,7.918,.417,white)
    b.box(0,st.ground+3.53,-33.61,71.16,6.963,7.934,0xcaccbf)
    return true
  }
  for(let j=0;j<=32;j++) {
    const main=j%4===0
    for(let i=0;i<24;i++){
      const a=rib(j,i),c=rib(j,i+1)
      if(j<32){
        const opaque=i===0||i===23||i===12
        const roof=opaque?b:glass
        roof.face(a,c,rib(j+1,i+1),rib(j+1,i),opaque?pearl:0x91c1c8)
        if(i%4===0)b.beam(a,rib(j+1,i),.149,silver)
      }
      b.beam(a,c,main?.428:.203,white,main?.493:.239)
      if(main){
        b.beam(rib(j,i,-1.254),rib(j,i+1,-1.254),.227,white)
        b.beam(a,rib(j,i+1,-1.254),.102,pearl)
        if(j===0||j===32)b.beam(c,rib(j,i,-1.254),.146,pearl)
      }
    }
    for(const k of [0,24]){
      const [x,h,z]=rib(j,k)
      const base:Pt=[x*.9,st.ground+.18,z+(k===24?-1:1)*1.995]
      if(j<32)b.beam(rib(j,k),rib(j+1,k),.752,pearl,.95)
      if(j%2===0){
        b.beam([x,h,z],base,.602,white,.659)
        b.beam(rib(j,k,-1.254),base,.306,white)
        b.box(base[0],base[1]+.287,base[2],1.238,.613,1.124,0x9dacae)
      }
      if(j>0&&j<32&&j%4===2){
        b.beam(base,rib(j-2,k),.397,white)
        b.beam(base,rib(j+2,k),.397,white)
      }
    }
    if(main){
      for(const k of [5,19]){
        const [x,h,z]=rib(j,k,-1.752)
        b.box(x,h,z,.57,.148,1.58,0xfff6dc,-1.173)
      }
    }
  }
  // Two wide glass bridges cantilever out behind the arches.
  for(const sign of [-1,1]){
    const x=sign*29.68
    b.box(x,y+8.532,mid-2.61,4.106,.682,45.86+2*mid,white)
    b.box(x,y+8.946,mid-2.61,4.163,.151,45.75+2*mid,0x94a3a7)
    for(const k of [-1,1]){
      glass.box(x+k*2,y+9.615,mid-2.61,.19,1.439,45.763+2*mid,0x9dbec2)
      b.box(x+k*2,y+10.34,mid-2.61,.101,.128,45.76+2*mid,white)
    }
    for(const q of st.groups)for(const k of [-1,1]){
      const z=q.annex+k*16.34
      b.box(x,y+4.319,z,2.268,8.442,2.046,0xa5b7b6)
      for(let j=0;j<20;j++)b.box(x-sign*(1.52+j*.432),y+8.876-j*.394,z,.47,.408,1.968,pearl)
      b.beam([x-sign*1.37,y+9.952,z+.956],[x-sign*10.443,y+1.683,z+.956],.121,white)
      for(let j=0;j<3;j++)p.person(x+.52*k,y+9.023,z-2+j*2.371,.68*sign)
    }
  }
  b.box(0,st.ground+3.53,-33.61,71.16,6.963,7.934,0xcaccbf)
  b.box(0,st.ground+7.281,-33.574,74.73,.698,10.216,white)
  for(let i=-14;i<=14;i++){
    b.box(i*2.394,st.ground+3.579,-29.57,2.128,5.708,.184,0x508390,.384)
    b.panel(i*2.394,st.ground+4.231,-29.441,2.13,.106,white)
  }
  inscription(p,'LIÈGE  ·  GUILLEMINS',0,st.ground+6.705,-28.31,19.46,1.246,'#124f71','#f4fafb')
  pennant(b,-31.21,st.ground+7.61,-30.379)
}

export function monumental(st:Station){
  return ['BFN','BFL','BFMS','BFLV','DAH','FLE'].includes(st.code)
}
export function southernHall(st:Station,b:Batch,glass:Batch,p:Props){
  if(['LBU','LPFK','BFMS','BFLV','BFSD'].includes(st.code))return true
  if(st.code==='BFN')antwerp(st,b,glass,p)
  else if(st.code==='BFL')liege(st,b,glass,p)
  else if(st.code==='BFGSP')ghent(st,b,p)
  else if(st.code==='BFR')brugge(st,b,p)
  else if(st.code==='LUX')luxembourg(st,b,glass,p)
  else if(st.country!=='NL')localStation(st,b,p)
  else return false
  return true
}

function localStation(st:Station,b:Batch,p:Props){
  const big=st.lanes.length===4,lux=st.country==='LU'
  const r=new Rng(st.code+'gare')
  const y=st.ground,z=big?-26.21:-15.791,x=big?-1.31:-2.566
  const front=z+4.9
  const wall=lux?r.pick([0xceaa80,0xdbbf92,0xf1d99d]):r.pick([0x994c34,0x9b5946,0xbd7654,0xaa6441])
  const roof=r.pick([0x495262,0x454955,0x334257])
  const step=big?3.419:2.831,n=big?6:3
  b.at(x,y,z,0,()=>{
    for(const k of [-1,1]){
      const length=step*n
      const u=k*(6.44+length*.5)
      b.box(u,2.676,0,length,5.432,8.174,wall)
      b.box(u,.542,0,length,1.137,8.52,0x8b8371)
      b.box(u,5.403,0,length+.57,.337,8.733,limestone)
      b.extrudeX(u-length/2-.271,u+length/2+.271,[[5.51,-4.729],[8.02,0],[5.51,4.729]],roof)
      for(let j=0;j<n;j++){
        const x=k*(6.44+step*(j+.5))
        if(j===1&&n===6){
          b.panel(x,2.116,4.285,2.116,3.961,teal,.12)
          b.panel(x,2.691,4.292,1.869,2.131,window,.52)
        }else gothic(b,x,2.712,4.092,1.632,2.111,limestone,r.range(.13,.91))
        b.box(x,1.349,4.223,1.898,.151,.268,sand)
      }
      b.box(u+k*(length*.5-1.33),8.17,-1.032,.917,2.683,.849,wall)
      b.box(u+k*(length*.5-1.33),9.59,-1.032,1.08,.26,1.004,sand)
    }
    b.box(0,5.044,0,13.09,10.299,9.7,wall)
    b.box(0,.542,0,13.425,1.137,9.877,0x988f85)
    b.box(0,5.217,0,13.481,.23,10.07,limestone)
    b.box(0,10.186,0,13.594,.434,10.187,limestone)
    b.extrudeX(-6.931,6.931,[[10.346,-5.37],[13.853,0],[10.346,5.37]],roof)
    for(let j=-1;j<=1;j++){
      const u=j*3.954
      arch(b,u,2.081,5.006,2.385,3.018,limestone)
      gothic(b,u,7.446,4.889,2.265,2.289,sand,.813)
      b.box(u,6.071,4.989,2.497,.172,.391,sand)
    }
    for(const k of [-1,1])for(let j=0;j<=19;j++){
      b.box(k*6.32,.269+j*.502,4.831,j%2?.711:.51,.463,.422,sand)
    }
    const sign=st.name.length>19?11.7:10.939
    b.box(0,5.299,5.194,sign+.28,1.052,.133,lux?0x8a2335:teal)
    if(big){
      b.box(0,11.19,3.17,3.982,3.102,2.57,wall)
      steppedRoof(b,0,12.651,3.15,4.45,3.34,2.99,roof)
      clock(b,0,11.626,4.558,.973,p)
    }
    pennant(b,-5.37,12.582,.19,lux,.829)
  })
  inscription(p,st.name,x,y+5.299,front+.373,10.863,.923,lux?'#a51b39':'#105578','#fffbee')
}
// Two very different stations both have an asymmetric clock tower. Share
// the masonry and clock faces, giving each its own belfry and roof profile.
function tower(b:Batch,p:Props,x:number,y:number,z:number,lux:boolean){
  const col=lux?0xd1ae7e:0xbf8451,h=lux?25.624:24.337,w=lux?7.992:6.716
  const cap=lux?0xe2ca9c:0xcba67b
  b.at(x,y,z,0,()=>{
    b.box(0,h/2,0,w,h,w,col)
    b.box(0,1.033,0,w+.634,2.136,w+.634,0x9e8360)
    for(const i of [2.521,8.972,h-8.452,h-1.287,h])b.box(0,i,0,w+.692,.354,w+.692,cap)
    for(let j=0;j<4;j++)b.at(0,0,0,j*Math.PI/2,()=>{
      const d=w/2
      for(const k of [-1,1]){
        b.box((d-.355)*k,h*.526,d+.092,.763,h-.934,.433,cap)
        b.box((d-.355)*k,h-8.273,d+.227,1.117,.753,.621,limestone)
        if(!lux){
          for(let a=0;a<11;a++)b.box((d-.355)*k,2.446+a*1.918,d+.312,.812,.25,.142,0x783d32)
        }
        gothic(b,k*1.016,h-11.74,d+.049,1.496,4.735,cap,.571)
      }
      b.ring(0,h-4.72,d+.122,2.743,.477,lux?0xb18a61:0x673a32,24)
      clock(b,0,h-4.717,d+.172,2.299,j===0?p:undefined)
      if(j===0)arch(b,0,3.842,d+.16,w*.523,4.461,limestone)
    })
    if(lux){
      b.box(0,h+.73,0,w+1.285,.936,w+1.285,limestone)
      for(const i of [-1,1])for(const j of [-1,1]){
        b.cylinder(i*3.669,h+2.014,j*3.669,.417,1.667,sand,.213)
        b.orb(i*3.669,h+2.857,j*3.669,.328,.387,.331,limestone)
      }
      const outline=[[1.046,4.554],[2.977,3.362],[5.618,3.122],[6.881,1.459]]
      for(let i=1;i<outline.length;i++){
        const [a,c]=outline[i-1],[d,e]=outline[i]
        const s=1.307
        b.at(0,0,0,Math.PI/8,()=>b.cylinder(0,h+(a+d)*.5,0,c*s,d-a,slate,e*s,8))
        for(let j=0;j<8;j++){
          const t=(j+.5)*TAU/8
          b.beam([c*s*Math.cos(t),h+a,c*s*Math.sin(t)],[e*s*Math.cos(t),h+d,e*s*Math.sin(t)],.104,0x8a938d)
        }
      }
      b.cylinder(0,h+7.171,0,2.091,.703,cap,2.162,8)
      lantern(b,0,h+7.472,0,1.813)
      pennant(b,0,h+12.53,0,true,1.114)
    }else{
      b.box(0,h+.346,0,w+1.179,.577,w+1.179,0x633e31)
      b.box(0,h+2.291,0,w-.473,3.896,w-.473,col)
      for(let j=0;j<4;j++)b.at(0,0,0,j*Math.PI/2,()=>{
        for(let k=-1;k<=1;k++)gothic(b,k*1.589,h+2.014,w*.5-.199,1.215,1.937,limestone,.568)
      })
      b.box(0,h+4.279,0,w+.742,.538,w+.742,limestone)
      steppedRoof(b,0,h+5.019,0,w+.352,w+.352,4.625,0x654235)
      pennant(b,0,h+9.527,0,false,.963)
    }
  })
}
function luxembourg(st:Station,b:Batch,gl:Batch,p:Props){
  const y=st.ground,z=-30.261,honey=0xd8b688
  for(const s of [-1,1]){
    const x=20.473*s
    gallery(b,x,y,z+1.012,6,3.197,10.285,honey,slate)
    b.at(x,y,z-3.425,Math.PI,()=>{
      for(let j=-2;j<=2;j++){
        const u=3.197*j
        arch(b,u,4.516,.068,2.127,4.96,limestone)
        b.box(u,1.96,.296,2.522,.242,.416,limestone)
      }
    })
    const u=s*33.371
    b.box(u,y+6.512,z,9.974,13.154,13.021,sand)
    b.box(u,y+13.28,z,10.553,.542,13.535,limestone)
    steppedRoof(b,u,y+13.85,z,10.402,13.117,5.578,slate)
    b.orb(u,y+19.44,z,.236,.379,.232,gold)
    b.at(u,y,z-6.532,Math.PI,()=>{
      for(const k of [-1,0,1]){
        arch(b,k*2.733,3.812,.083,2.027,4.22,limestone)
        gothic(b,k*2.733,9.411,.102,1.989,2.996,limestone,.328+.211*k*k)
      }
      b.box(0,7.052,.184,10.181,.349,.53,limestone)
      for(const k of [-1,1])b.box(k*4.641,6.579,.082,.647,13.178,.614,limestone)
    })
    for(let i=-1;i<=1;i++){
      arch(b,u+2.803*i,y+3.738,z+6.546,2.156,4.19,limestone)
      gothic(b,u+2.803*i,y+9.61,z+6.6,1.893,2.936,limestone,.632)
    }
    for(const k of [-1,1]){
      b.box(u+4.629*k,y+6.63,z+6.582,.717,13.322,.583,limestone)
      b.box(u+4.629*k,y+7.024,z+6.59,1.118,.529,.828,sand)
    }
  }
  tower(b,p,-17.721,y,z+3.414,true)
  // A luminous fanlight, keystone, carved cornice and the curved copper roof.
  b.at(-1.153,y,z,0,()=>{
    b.box(0,8.732,0,23.262,17.541,17.573,honey)
    b.box(0,1.051,0,24.308,2.184,18.096,0xa37b5d)
    b.box(0,16.967,0,24.466,1.218,18.223,limestone)
    b.extrudeX(-11.884,11.884,[[17.376,-9.496],[20.841,-8.28],[22.562,-5.64],[23.02,0],[22.562,5.64],[20.841,8.28],[17.376,9.496]],slate)
    for(let k=-2;k<=2;k++){
      b.box(k*3.411,2.313,8.965,3.058,3.914,.411,metal)
      b.panel(k*3.411,2.31,9.214,2.758,3.716,window,.66)
      b.panel(k*3.411,2.31,9.239,.13,3.776,metal)
    }
    b.box(0,4.734,9.072,20.651,.682,1.168,limestone)
    b.box(0,12.768,9.471,18.216,15.502,.913,honey)
    arch(b,0,8.58,10.008,15.331,6.145,limestone)
    for(let j=-8;j<=8;j++){
      const x=j*.871,h=6.059+Math.sqrt(7.63**2-x*x)
      b.box(x,5.496+h*.5,10.214,.119,h,.139,metal)
      b.panel(x,7.362,10.308,.618,.887+.674*Math.cos(j*1.51),[0x826053,0x487e87,0xcc9744][(j+9)%3],.468)
    }
    b.box(0,11.612,10.292,15.981,.229,.237,metal)
    for(const s of [-1,1]){
      for(const x of [8.827,10.936]){
        b.box(s*x,10.298,9.432,.936,20.342,1.257,limestone)
        b.box(s*x,17.483,9.417,1.323,.711,1.693,sand)
        b.cylinder(s*x,20.938,9.485,.596,1.456,limestone,.213,8)
        b.orb(s*x,21.664,9.485,.378,.53,.378,gold)
      }
      b.face([0,20.298,9.897],[s*9.316,20.298,9.897],[0,23.57,9.897],null,honey)
      b.beam([0,23.581,9.983],[s*9.376,20.228,9.983],.509,limestone,.773)
    }
    b.ring(0,21.737,10.147,1.441,1.441,limestone,15)
    b.ring(0,21.737,10.233,1.137,1.141,0x8c3530,12)
    for(let j=-2;j<=2;j++)b.box(.375*j,21.742,10.313,.195,1.419-Math.abs(j)*.263,.19,gold)
    b.orb(0,24.144,9.974,.461,.72,.466,gold,9)
    b.box(0,5.118,9.916,21.173,.171,3.375,slate)
  })
  inscription(p,'L U X E M B O U R G',-1.153,y+4.39,z+9.742,13.182,1.187,'#802f38','#f7e7c7')
  for(let j=-12;j<=11;j++){
    const u=j*3.597
    gl.face([u,y+6.407,-23.19],[u+3.598,y+6.407,-23.19],[u+3.598,y+6.804,-13.91],[u,y+6.804,-13.91],0x8abcca)
    b.beam([u,y+6.407,-23.19],[u,y+6.804,-13.91],.129,slate)
    if(j%2===0){
      b.box(u,y+3.667,-18.147,.183,6.114,.184,metal)
      for(const s of [-1,1])b.beam([u,y+4.81,-18.147],[u+s*2.46,y+6.593,-18.147],.134,metal)
    }
  }
  b.box(-1.716,y+6.816,-13.88,86.54,.217,.279,white)
  b.box(-1.716,y+6.617,-18.123,86.54,.291,.208,metal)
}
function ghent(st:Station,b:Batch,p:Props){
  const y=st.ground,red=0x8a402a,ochre=0xd49755
  b.at(0,y,-28.217,0,()=>{
    for(const k of [-1,1]){
      const x=k*21.283
      gallery(b,x,0,1.493,7,3.121,8.819,ochre,0x903e2a)
      for(const h of [1.461,2.196,6.563,7.173,7.882,8.519])b.box(x,h,5.928,21.926,.215,.191,red)
      const u=k*33.517
      b.box(u,6.473,1.939,7.848,12.941,10.247,ochre)
      steppedRoof(b,u,13.32,1.952,8.222,10.522,3.852,0x863927)
      for(const h of [1.5,5.947,9.473,10.196,10.918,11.626,12.371])b.box(u,h,1.99,8.128,.24,10.543,red)
      for(let j=-1;j<=1;j++){
        gothic(b,u+j*2.009,3.117,7.365,1.571,2.916,limestone,.825)
        gothic(b,u+j*2.009,8.051,7.359,1.597,2.079,sand,.47)
      }
    }
    b.box(0,7.318,0,23.976,14.791,14.25,ochre)
    b.box(0,1.836,0,24.274,3.734,14.632,0x9f7350)
    b.extrudeX(-12.434,12.434,[[14.644,-7.602],[18.97,0],[14.644,7.602]],0x98412c)
    for(const h of [3.798,4.39,5.071,6.252,11.793,12.497,13.251,13.982,14.694])b.box(0,h,0,24.258,.233,14.551,red)
    for(let j=-1;j<=1;j++){
      const x=j*7.144
      b.box(x,7.716,7.837,6.631,15.527,1.713,ochre)
      for(const k of [-1,1]){
        b.beam([x,18.447,8.764],[x+3.34*k,15.289,8.764],.346,limestone,.545)
        b.box(x+3.11*k,7.684,8.741,.317,15.372,.596,red)
      }
      b.face([x-3.315,15.258,8.691],[x,18.463,8.691],[x+3.335,15.258,8.691],null,ochre)
      arch(b,x,3.037,8.787,5.221,4.829,limestone)
      for(let i=-1;i<=1;i++)gothic(b,x+1.772*i,10.87,8.79,1.473,3.21,limestone,.814)
      b.ring(x,14.891,8.842,1.154,1.171,red,8)
      b.ring(x,14.891,8.893,.86,.884,0x2b7882,8)
      b.ring(x,14.891,8.964,.61,.352,gold,8)
    }
    b.box(0,5.043,9.49,23.54,.246,2.032,metal)
    for(let j=0;j<4;j++)b.cylinder(-10.721+j*7.153,2.608,10.278,.105,5.106,teal,.106,8)
  })
  inscription(p,'GENT  •  SINT-PIETERS',0,y+8.287,-19.203,15.641,1.261,'#174c50')
  tower(b,p,-24.315,y,-22.543,false)
}
function brugge(st:Station,b:Batch,p:Props){
  const y=st.ground,brick=0x964532
  b.at(0,y,-28.321,0,()=>{
    b.box(0,5.283,0,77.62,10.665,11.646,brick)
    b.box(0,2.03,0,78.081,4.234,11.967,0x837468)
    for(let j=-9;j<=9;j++){
      const x=j*3.978
      b.box(x,6.322,5.928,3.437,2.404,.328,window,.46)
      b.panel(x,6.408,6.131,.091,2.428,white)
      b.box(x,2.474,6.047,3.194,2.512,.16,window,.72)
    }
    for(const h of [4.111,8.005,9.859,10.722])b.box(0,h,0,78.368,.354,12.435,sand)
    b.box(-3.203,8.716,.097,34.626,17.476,14.716,brick)
    b.box(-3.203,17.648,.1,35.469,.445,15.345,sand)
    b.box(-3.203,8.017,7.589,30.786,14.322,.387,window,.723)
    for(let j=-5;j<=5;j++){
      const x=j*2.966-3.203
      b.box(x,8.204,7.842,.736,14.59,.772,0xb26c4c)
      b.box(x,14.971,7.934,1.062,.712,.977,sand)
      b.box(x,1.416,7.945,.896,2.621,.923,0x726a60)
    }
    for(let j=0;j<5;j++)b.box(-3.102,3.661+j*2.373,7.833,29.833,.102,.147,0x8a7e6f)
    b.box(-3.203,4.608,9.122,37.51,.618,5.173,limestone)
    b.box(27.162,7.854,1.336,6.808,15.839,10.848,0xa75f42)
    b.box(27.162,15.914,1.336,7.424,.347,11.43,sand)
    clock(b,27.162,12.309,6.997,2.207,p)
    pennant(b,27.162,16.07,2.542)
  })
  inscription(p,'B R U G G E',-3.107,y+16.424,-20.766,10.666,1.479,'#7f3b29','#fff2cb')
}



