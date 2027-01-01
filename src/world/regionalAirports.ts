import type {Station,Network} from '../core/network.ts'
import {islands} from '../core/fixtures.ts'
import {Batch,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {flightPier,tower} from './airport.ts'
import {sign} from './hubDetails.ts'
import {curtain} from './germanHalls.ts'
import {skyTrain} from './skyTrain.ts'

const pi=Math.PI,steel=0x485f69,white=0xf1f2ec,silver=0xb5c2bf,glass=0x527888,blue=0x10568a,sides=[-1,1]
export const transferStation=(s:Station)=>s.code==='DLFLU'||s.code==='DKDFF'

// The bridge crosses both railway lines and the road. Leipzig's check-in
// hall spans the station, while the Düsseldorf bridge only carries the
// transfer corridor to the elevated SkyTrain platforms.
export function transferBridge(st:Station,b:Batch,p?:Props,gl?:Batch){
  const leipzig=st.code==='DLFLU',u=leipzig?0:18,y=st.ground,h=8.888
  const start=leipzig?-51.323:-27.273,end=leipzig?45.27:45.774
  const v=(start+end)/2,d=end-start,r=leipzig?15.557:4.152
  b.box(u,y+h-.364,v,2*r+.39,.722,d,silver)
  for(const k of sides){
    b.box(u+k*r,y+h+.094,v,.326,.489,d,steel)
    b.box(u+k*r,y+h+4.532,v,.503,.667,d,silver)
    const a=gl||b
    a.at(u+k*r,y+h+2.355,v,pi*.5,()=>a.panel(0,0,0,d,4.337,gl?0x86afbc:glass))
    for(let j=0;j<=16;j++){
      const z=start+j*d/16
      b.box(u+k*r,y+h+2.218,z,.197,4.49,.209,white)
      if(j<16)b.beam([u+k*r,y+h+.236,z],[u+k*r,y+h+4.486,z+d/16],.13,silver)
    }
  }
  if(leipzig){
    // A single barrel vault with paired steel bows, looking out onto the
    // station approaches on both sides of the terminal.
    const xy=(i:number,z:number,o=0):Pt=>{
      const t=i/10-1
      return [r*t,y+h+4.467+5.64*(1-t*t)+o,z]
    }
    for(let i=0;i<20;i++){
      const a=xy(i,start),c=xy(i+1,start),e=xy(i,end),f=xy(i+1,end)
      const g=(i<4||i>=16)&&gl?gl:b
      g.face(a,e,f,c,g===b?i===9||i===10?0x70969e:0xd9ded5:0x98bec8)
      if(i%2===0)b.beam(a,e,.166,silver)
      for(let j=0;j<=10;j++){
        const z=start+d*j/10
        b.beam(xy(i,z,.17),xy(i+1,z,.17),.257,white)
        if(!p)continue
        b.beam(xy(i,z,-.723),xy(i+1,z,-.723),.147,steel)
        b.beam(xy(i,z,.09),xy(i+1,z,-.723),.119,silver)
      }
    }
    for(const z of [start,end]){
      for(let i=0;i<20;i++){
        const [x,t]=xy(i+.5,z)
        const bottom=y+h+.21
        ;(gl||b).panel(x,(bottom+t)*.5,z,2*r/20,t-bottom,0x8ab0b8)
      }
      b.box(0,y+h+4.432,z,2*r+.23,.644,.503,silver)
    }
    if(p)sign(b,p,'LEJ   |   Check-in',0,y+h+5.67,end+.341,17.222,2.23,0,blue)
    curtain(b,0,y,53.213,72.694,14.227,22.53,5,0x405a62,0xc1c8c4)
    for(let i=-7;i<=7;i++)b.box(i*4.853,y+7.717,53.111,.523,15.519,23.76,white)
    if(p)sign(b,p,'P1',-27.1,y+12.416,65.231,5.75,3.71,0,blue)
    for(const k of sides){
      b.box(k*13.485,y+4.292,36.78,2.245,8.864,6.762,silver)
      for(let j=-3;j<=3;j++)b.box(j*3.363,y+12.088,35.55+k*3.07,2.979,1.662,.68,glass,.192)
    }
  }else{
    b.box(u,y+h+4.863,v,r*2+1,.542,d+.293,white)
    b.box(u,y+h+5.19,v,4.893,.262,d,glass)
    curtain(b,18,y,-26.804,42.35,13.51,11.121,3,0x437184,white)
    if(p){
      sign(b,p,'Düsseldorf Flughafen',18,y+11.347,-20.934,23.684,2.018,0,blue)
      sign(b,p,'SkyTrain  →',22.346,y+h+2.482,33.26,12.87,1.516,-pi*.5,blue)
    }
    for(const k of sides)b.box(u+k*3.392,y+4.341,41.916,1.14,8.613,2.515,steel)
  }
  for(const z of islands(st)){
    const x=leipzig?(z<0?7:-7):u
    b.box(x,y+5.332,z,2.91,6.864,2.671,glass,.336)
    for(const k of sides){
      b.box(x+k*1.488,y+5.327,z,.162,6.813,2.852,white)
      b.box(x,y+5.353,z+k*1.333,2.348,6.794,.12,0x203d4b)
    }
    b.box(x,y+h+.351,z,3.427,1.379,3.053,silver)
  }
  if(!p)return
  for(let i=0;i<26;i++)p.person(u+(i%7-3)*.747,y+h,start+1.71+i*d/27,i*.628)
  for(const j of [-2,0,2])b.box(u+j*1.591,y+h+4.078,v,.177,.124,d-1,0xfff6dc,-1.19)
}

const airportCodes=new Set(['DDKTF','DHLGF','DKDF','DLFLU','DKDFF'])
export function regionalAirport(st:Station,b:Batch,p:Props,net:Network,rear:number){
  const key=st.code
  if(!airportCodes.has(key))return false
  const y=st.ground+.228
  if(key==='DKDFF')return true
  const z=rear-27.41,half=key==='DKDF'?115:142
  b.box(0,y-.704,z-44,2*half,1.34,124,0x9ea39e)
  for(let i=-13;i<=13;i++)if(Math.abs(i*10)<half)b.slab(i*10,y-.028,z-44,.062,124,0x848986)
  for(let j=-6;j<=6;j++)b.slab(0,y-.027,z-44+j*10,2*half,.059,0x848986)
  for(let j=-12;j<=12;j++)if(Math.abs(j*10)<half)b.slab(j*10,y-.021,z-98,5.922,.189,white)
  p.traffic(4-half,half-4,z-98,y,0,4)
  if(key==='DDKTF')dresden(b,p,y,z)
  else if(key==='DHLGF')hannover(b,p,y,z)
  else if(key==='DKDF'){
    duesseldorf(b,p,y,z)
    skyTrain(st,net,b,p)
  }else leipzigHalle(b,p,y,z)
  if(p.plot!(-half+11,z-33,7))tower(b,p,-half+11,z-33,y)
  return true
}

// Dresden's tall rectification hangar is much deeper than a departure pier.
// The retained lattice columns and glazed rotunda are visible from the apron.
function dresden(b:Batch,p:Props,y:number,z:number){
  const tone=0x185674
  curtain(b,0,y,z-5,124,16.638,33.885,4,0x486574,0x8196a2)
  for(let j=-6;j<=6;j++){
    const x=j*9.982
    for(const k of sides){
      b.box(x+k*.885,y+8.964,z+12.432,.308,17.581,.823,steel)
      for(let i=0;i<5;i++)b.beam([x+k*.861,y+.382+i*3.29,z+12.655],[x-k*.861,y+3.673+i*3.29,z+12.655],.156,silver)
    }
    if(j===6)continue
    const a=(t:number):Pt=>[x+9.982*t,y+17.058+.557*Math.sin(t*pi),z+13.858]
    for(let i=0;i<4;i++){
      const u=a(i/4),v=a(i/4+.25)
      b.face(u,v,[v[0],v[1],z-22.479],[u[0],u[1],z-22.479],0xcdcec0)
    }
    b.box(x+4.99,y+17.729,z-7,2.74,.38,24.98,0x6f909e)
    b.box(x+4.99,y+17.019,z+13.638,10.046,.99,.578,white)
  }
  const x=27.158
  b.cylinder(x,y+8.423,z+9.521,11.316,16.847,0x507a86,11.316,30,.19)
  for(let j=0;j<=4;j++)b.cylinder(x,y+j*4.157+.128,z+9.521,11.64,.569,white,11.64,30)
  for(let j=-7;j<=7;j++)b.box(x+11.424*Math.sin(j*pi/15),y+8.314,z+9.521+11.424*Math.cos(j*pi/15),.147,16.674,.198,silver)
  b.cylinder(x,y+17.411,z+9.521,12.147,1.123,0xc9d4cc,12.127,30)
  b.cylinder(x,y+18.073,z+9.521,8.24,.324,glass,8.206,30)
  sign(b,p,'DRS    DRESDEN  AIRPORT',-21,y+14.969,z+13.897,46.443,3.85,0,tone)
  flightPier(b,p,-66,y,z-25,pi/2,132,'A',tone,[[13,-1,.756],[49,-1,.781],[84,-1,.782],[118,-1,.727]])
  for(const k of sides){
    const x=k*81
    curtain(b,x,y,z-5,34.161,7.634,18.533,2,glass,silver)
    b.box(x,y+7.653,z-5,35.282,.664,19.482,white)
  }
}

// Three triangular airside piers. The S-Bahn lift is aligned to C.
function hannover(b:Batch,p:Props,y:number,z:number){
  const tone=0x214969
  curtain(b,-14,y,z+4,205.751,11.28,16.25,3,0x506b74,0x919d9b)
  b.box(-14,y+11.732,z+3,208,.721,17.643,silver)
  for(let i=0;i<3;i++){
    const x=(i-1)*69.52-12,id='CBA'[i]
    b.box(x,y+12.437,z+4,54.247,1.261,17.26,white)
    b.box(x,y+10.351,z+12.94,59.173,1.246,2.183,0xe1e2d2)
    const tip=z-38.818,back=z-3.498
    b.face([x-31,y+11.924,back],[x+31,y+11.924,back],[x,y+11.924,tip],null,0xd7ddd6)
    b.face([x-24,y+12.14,back-1],[x+24,y+12.14,back-1],[x,y+12.14,tip+7],null,0x7c9297)
    for(const k of sides){
      const a:Pt=[x+31*k,y,back],d:Pt=[x,y,tip]
      const mid=(v:number,t:number):Pt=>[a[0]*(1-t)+d[0]*t,y+v,a[2]*(1-t)+d[2]*t]
      b.face(a,d,mid(11.943,1),mid(11.943,0),glass,.114)
      for(const h of [3.53,7.87,11.821])b.beam(mid(h,0),mid(h,1),.728,white,.547)
      for(let j=0;j<=14;j++)b.beam(mid(0,j/14),mid(11.98,j/14),.197,steel)
      for(let j=0;j<4;j++)b.beam(mid(12.183,(j+1)/6),[x,y+12.183,back-(j+1)*5.89],.428,white)
      b.box(x+22.374*k,y+5.887,z+13.171,1.171,11.87,1.226,white)
    }
    sign(b,p,id+'   ·   Hannover Airport',x,y+9.43,z+14.196,28.492,2.46,0,tone)
    flightPier(b,p,x-19.633,y,tip+.678,pi/2,39.266,id,tone,[[4,-1,.713],[35,-1,.689]])
  }
  b.box(-41.24,y+8.234,z+14.52,86.49,3.659,4.723,glass,.143)
  for(const h of [6.357,10.119])b.box(-41.227,y+h,z+14.523,86.995,.258,5.127,white)
  for(let j=0;j<=14;j++){
    b.box(-81.918+5.601*j,y+8.23,z+16.857,.173,3.738,.204,silver)
    if(j%4===1)b.box(-81.918+5.601*j,y+3.16,z+14.52,1.086,6.371,1.091,steel)
  }
  sign(b,p,'C   ·   S-Bahn   ↓',-75.77,y+8.989,z+17.122,14.62,1.846,0,tone)
  b.box(-106,y+7.23,z+13.261,8.31,14.464,4.234,steel)
  sign(b,p,'HAJ',-106,y+12.212,z+15.56,7.355,3.087,0,tone)
}

function duesseldorf(b:Batch,p:Props,y:number,z:number){
  const dus=0x145988
  curtain(b,0,y,z,179,12.637,22.157,3,0x42647a,0xa9bcbf)
  for(let j=-13;j<=13;j++){
    b.box(j*6.601,y+6.666,z+11.474,.257,13.422,.639,white)
    b.box(j*6.601,y+13.116,z,6.666,.542,28.296,silver)
    b.box(j*6.601,y+13.497,z,.39,.313,27.778,steel)
    for(const k of sides)b.beam([j*6.601,y+10.14,z+11.303*k],[j*6.601,y+13.117,z+13.981*k],.255,white)
  }
  for(let j=0;j<3;j++){
    const x=63-j*63
    flightPier(b,p,x,y,z-9,(1-j)*.122,49-j*4,'ABC'[j],dus,
      j===0?[[17,1,.784],[40,-1,.776]]:j===1?[[19,-1,.728],[38,1,.775]]:[[15,-1,.737],[35,1,.767]])
    b.box(x,y+9.433,z-19,5.256,1.351,36.069,0x91a1a5)
    for(let i=0;i<5;i++)b.box(x,y+8.612,z-17-i*4.72,5.664,.977,.516,white)
  }
  b.box(0,y+9.609,z+13.744,184,.672,5.59,white)
  sign(b,p,'DUS   Düsseldorf Airport',-28,y+11.42,z+14.29,41.614,3.983,0,dus)
}

function leipzigHalle(b:Batch,p:Props,y:number,z:number){
  curtain(b,0,y,z-6,164,12.825,26.734,3,0x465f6e,0xc8ccc2)
  for(let i=-6;i<=6;i++){
    b.box(i*12.944,y+13.067,z-6,12.93,.477,29,0xbfcac8)
    b.box(i*12.944,y+13.371,z-6,5.473,.435,20.263,glass)
    if(Math.abs(i)>1)b.box(i*12.944,y+6.46,z+7.672,1.294,12.918,1.774,silver)
  }
  sign(b,p,'LEIPZIG / HALLE',44,y+10.62,z+8.956,34.597,3.928,0,blue)
  flightPier(b,p,-96,y,z-23,pi/2,192,'B',blue,[[11,-1,.816],[52,-1,.862],[93,-1,.798],[135,-1,.81],[178,-1,.855]])
}
