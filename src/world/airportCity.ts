import type {Station} from '../core/network.ts'
import {Batch,type Pt} from './kit.ts'
import {curtain} from './germanHalls.ts'
import {sign} from './hubDetails.ts'
import {car,type Props} from './props.ts'

const pale=0xdddeda,ash=0xa3abaa,white=0xf3f0e7,glass=0x436377,blue=0x23446a
const pi=Math.PI,sides=[-1,1]

// Distinctive hotel and exhibition buildings on the public side of the
// drop-off lanes. Keep inside the dry area reserved for each terminal.
function atrium(b:Batch,p:Props,y:number,z:number){
  // Munich. Two guest wings facing one another across a high glass court.
  for(const k of sides){
    const x=k*17.898
    curtain(b,x,y,z,18.66,17.222,25.439,6,0x526e77,0xafb5a7)
    for(let j=-4;j<=4;j++){
      b.box(x+j*2.153,y+8.677,z,1.332,17.434,25.995,0xd8d2bd)
      b.box(x+j*2.153,y+17.656,z,.249,.346,26.432,pale)
    }
    b.box(x,y+17.317,z,19.236,.538,26.051,white)
    b.box(x,y+17.861,z,17.728,.627,17.113,ash)
    b.box(x,y+18.368,z+4.289,12.453,.578,5.383,white)
  }
  const point=(i:number,k:number):Pt=>[8.685*Math.sin(i*pi/12),y+13.249+5.741*Math.cos(i*pi/12),z+k*10.572]
  b.box(0,y+6.655,z,17.213,13.286,20.983,0x4f7581,.483)
  for(let i=-6;i<6;i++){
    b.face(point(i,1),point(i+1,1),point(i+1,-1),point(i,-1),i%2?0x789996:0x668895)
    b.beam(point(i,1),point(i,-1),.141,silver)
    for(const k of sides){
      const a=point(i,k),d=point(i+1,k)
      b.face(a,d,[d[0],y+12.995,d[2]],[a[0],y+12.995,a[2]],0x598195)
      b.beam(a,[a[0],y,a[2]],.134,pale)
    }
  }
  for(const k of sides){
    b.box(0,y+3.952,z+k*12.322,14.721,.446,5.146,pale)
    sign(b,p,'Hilton',0,y+10.739,z+k*10.881,8.41,1.842,k<0?pi:0)
  }
}
const silver=0xc7d2d4
function radisson(b:Batch,p:Props,y:number,z:number){
  const pnt=(i:number,v:number,h:number):Pt=>[
    -13.048+(24+v)*Math.sin(.1288*i),y+h,z+25-(24+v)*Math.cos(.1288*i)
  ]
  for(let i=-6;i<0;i++){
    for(let j=0;j<7;j++)for(const k of sides){
      const u=2.948*j,v=k*7.26
      b.face(pnt(i,v,u),pnt(i+1,v,u),pnt(i+1,v,u+2.955),pnt(i,v,u+2.955),j===6?blue:glass,(i+j)%4===0?.58:.143)
      b.beam(pnt(i,v,u+2.788),pnt(i+1,v,u+2.788),.48,pale)
      b.beam(pnt(i,v,u),pnt(i,v,u+2.948),.209,silver)
    }
    b.face(pnt(i,7.26,20.62),pnt(i+1,7.26,20.62),pnt(i+1,-7.26,20.62),pnt(i,-7.26,20.62),silver)
  }
  for(const i of [-6,0])b.face(pnt(i,7.26,0),pnt(i,-7.26,0),pnt(i,-7.26,20.62),pnt(i,7.26,20.62),pale)
  curtain(b,9.484,y,z+1,45.22,19.24,14.504,7,0x465971,white)
  for(let i=-4;i<10;i++)b.box(i*3.24+2.162,y+9.567,z+1,1.95,19.253,14.974,white)
  for(const x of [-12.752,30.129]){
    b.box(x,y+10.541,z+1,6.229,20.947,16.543,glass,.143)
    for(let j=1;j<=7;j++)b.box(x,y+2.904*j,z+1,6.541,.167,16.779,silver)
  }
  b.box(7.369,y+19.394,z+1,45.59,1.391,14.834,blue)
  b.box(4.739,y+3.916,z-9.484,18.341,.498,7.541,white)
  sign(b,p,'Radisson BLU',7.441,y+17.648,z-6.662,13.17,2.53,pi)
}
function messe(b:Batch,p:Props,y:number,z:number){
  // The fairground car park is a pair of planted, arched decks with an
  // opening beneath. Their curvature is legible from an aircraft.
  b.box(0,y+.009,z,75,.144,30.111,0x737879)
  for(let i=-5;i<=5;i++)b.slab(i*6.261,y+.104,z,3.26,.112,white)
  for(const k of sides){
    const span=k*14.748
    const point=(i:number,v:number,h=0):Pt=>[5.12*i,y+h+7.42+3.85*Math.cos(pi*i/12),z+span+v]
    for(let i=-6;i<6;i++){
      for(const s of sides){
        const edge=5.561*s
        b.face(point(i,edge),point(i+1,edge),point(i+1,edge,-4.63),point(i,edge,-4.63),glass)
        for(let j=0;j<3;j++)b.beam(point(i,edge,-2.29*j),point(i+1,edge,-2.29*j),.254,white)
        b.beam(point(i,edge),point(i,edge,-4.63),.277,ash)
      }
      b.face(point(i,-5.56),point(i,5.56),point(i+1,5.56),point(i+1,-5.56),0x699647)
      b.beam(point(i,-5.545),point(i,5.545),.182,0x47563c)
      if(i%3===0||i===5){
        const u=(i+.5)*5.12
        b.box(u,y+3.184,z+span,1.317,6.613,9.836,ash)
      }
    }
    for(const i of [-6,6])b.face(point(i,-5.56),point(i,5.56),point(i,5.56,-4.63),point(i,-5.56,-4.63),ash)
    sign(b,p,'BOSCH',0,y+8.726,z+span+k*5.823,14.416,2.562,k<0?pi:0)
  }
}
function berlin(b:Batch,p:Props,y:number,z:number){
  const bronze=0x836355
  for(const k of sides){
    const x=k*19.17
    curtain(b,x,y,z,28.556,17.81,19.71,6,0x405567,k===1?bronze:pale)
    for(let j=-5;j<=5;j++)b.box(x+j*2.562,y+9.338,z,.943,17.246,20.233,k===1?0xa28068:pale)
    b.box(x,y+18.346,z,29.37,.794,20.864,bronze)
    b.box(x,y+18.857,z,24.354,.321,16.526,ash)
    for(const d of sides)b.box(x+5.614*d,y+19.517,z,6.066,1.144,10.745,silver)
    b.box(x,y+4.116,z-12.315,18.99,.453,5.229,bronze)
    sign(b,p,k===1?'Steigenberger':'IntercityHotel',x,y+15.875,z-10.299,16.047,2.386,pi)
  }
  b.box(0,y+.143,z-17.474,68.15,.19,10.264,0xb79275)
  for(let i=-9;i<=9;i++){
    b.slab(i*3.466,y+.248,z-17.673,.086,9.21,0x876853)
    if(i%3===1||i%3===-1)p.person(i*2.812,y+.25,z-17.563,i*.56)
  }
}
function moxy(b:Batch,p:Props,y:number,z:number){
  const x=-10.525
  b.at(x,y,z,.184,()=>{
    curtain(b,0,0,0,37.629,15.342,13.527,5,0x435664,0x645d58)
    b.box(0,16.489,0,37.942,2.43,13.892,0x282d31)
    for(let j=-6;j<=6;j++){
      b.box(j*2.883,8.857,0,1.055,17.764,14.054,0x5f5651)
      b.box(j*2.883,16.499,0,2.729,1.846,13.994,0x425d75,.381)
    }
    b.box(0,17.813,0,39.077,.458,14.652,0x393c40)
    for(let i=0;i<4;i++)b.box(7.33+i*1.069,9.11,0,.46,16.852,14.33,0xbb2e66,-.064)
  })
  sign(b,p,'MOXY',x+1.42,y+13.987,z-7.214,9.56,2.45,pi+.184)
}
export function airportFront(st:Station,b:Batch,p:Props,front:number){
  const fn=st.code==='DMFHM'?atrium:st.code==='DAAI'?radisson:st.code==='DTFL'?messe:
    st.code==='DBFBB'?berlin:st.code==='DKFKB'?moxy:undefined
  if(!fn)return
  const y=st.ground,z=front+36.64
  if(![-20,0,20].every(x=>p.plot!(x,z,13.21)))return
  b.box(0,y-.373,z-4.778,75.586,1.026,47.744,0xb6b7ac)
  fn(b,p,y+.147,z)
  for(const k of sides){
    for(let i=0;i<4;i++)p.lamp(k*35.711,y+.155,z-16.652+i*9.747)
    b.box(k*36.737,y+.382,z,1.508,.491,28.784,0x879564)
  }
}

export function brusselsForecourt(b:Batch,p:Props){
  // The low hotel is opposite the departures doors. Two taller extensive
  // car parks frame the central approach, with enclosed lift shafts.
  b.box(-1,-.032,60.15,169.241,.398,40.786,0xb6b7b0)
  curtain(b,0,.183,60.8,48.921,17.197,15.652,6,0x425c70,0xbdbcb3)
  b.box(0,17.657,60.8,49.81,.64,16.581,white)
  for(let j=-8;j<=8;j++){
    b.box(j*2.864,10.288,60.8,1.224,14.732,16.037,0xd8d0ba)
    b.box(j*2.864,17.979,60.8,1.78,.225,15.731,ash)
  }
  for(const k of sides){
    b.box(k*20.495,9.64,60.8,6.386,19.441,18.67,0x866e63)
    b.box(k*20.487,9.64,60.8,4.543,19.27,18.87,glass,.43)
    b.box(0,7.459,60.8+8.213*k,10.35,14.7,2.349,glass,.28)
    sign(b,p,'Sheraton',0,13.407,60.8+9.5*k,10.748,2.441,k<0?pi:0)
    const x=k*56.683
    b.box(x,6.466,60.751,43.569,12.754,29.958,0x425260)
    for(let j=0;j<=5;j++){
      b.box(x,2.496*j+.344,60.75,44.491,.613,30.581,pale)
      b.box(x,2.496*j+.426,45.246,44.547,.164,.127,k<0?0xa42d3e:blue)
    }
    for(let j=-7;j<=7;j++){
      b.box(x+j*2.79,6.977,60.748,.428,12.224,30.996,silver)
      for(const s of sides)if((j+s)%3){
        const id=(j+8)%6
        p.place('auto'+id,()=>car(id),x+j*2.777,13.158,60.749+s*9.761,pi*.5*s)
      }
    }
    b.cylinder(x-16.17*k,7.188,45.317,3.134,14.219,0x497b90,3.134,18)
    for(let j=1;j<=6;j++)b.cylinder(x-16.17*k,2.319*j,45.317,3.261,.251,pale,3.261,18)
    sign(b,p,k<0?'P1':'P2',x,9.731,45.026,4.039,2.463,pi)
    b.box(29.58*k,.159,55.789,7.414,.082,37.568,0x747778)
    for(let j=0;j<4;j++)p.tree(k*23.418,.21,42.776+j*2.589,p.rng.range(3.637,5.1),'park')
  }
  b.box(0,3.44,49.047,18.277,.497,8.771,pale)
  for(const k of sides)b.box(k*7.831,1.834,46.373,.271,3.328,.315,glass)
  for(let i=-3;i<=3;i++)b.slab(i*1.165,.211,32.773,.511,7.061,white)
}
