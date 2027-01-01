import type {Station} from '../core/network.ts'
import {Batch,labelTexture,placard,type Pt} from './kit.ts'
import {type Props,car,person} from './props.ts'
import {clock} from './architecture.ts'
import {perforatedSlab,ramp,runEscalators,type Ramp} from './berlin.ts'
import {wells} from './foyer.ts'
import {concourseY} from '../core/concourse.ts'

const blue=0x103568,sky=0x628a9e,ink=0x1f3245,steel=0x6f858f,silver=0xc4ced0
const gold=0xffc522,white=0xf0efea,lamp=0xfff5ce,asphalt=0x606366,pi=Math.PI,sides=[-1,1]

// Facing local +z, also when mounted on a rotated wall.
function way(b:Batch,p:Props,x:number,y:number,z:number,w:number,h:number,msg:string,col=gold,a=0){
  const tex=labelTexture(768,128,g=>{
    g.fillStyle='#'+col.toString(16).padStart(6,'0')
    g.fillRect(0,0,768,128)
    g.fillStyle=col===gold?'#111928':'#fff'
    g.font='bold 89px Arial'
    g.textAlign='center'
    g.fillText(msg,384,94,728)
  })
  b.at(x,y,z,a,()=>{
    b.box(0,0,0,w+.091,h+.079,.167,ink)
    placard(p.root,tex,...b.transform(0,0,.094),w,h,Math.atan2(b.s,b.c))
  })
}

export function airportBus(b:Batch,x:number,y:number,z:number,body:number){
  b.box(x,y+1.917,z,12.019,2.965,2.613,body)
  b.box(x,y+2.137,z,12.153,1.386,2.685,0x183446,.135)
  b.box(x,y+3.541,z,9.377,.278,2.422,0xe6e7de)
  for(let i=-4;i<=4;i++)b.box(x+i*1.323,y+2.146,z,.119,1.459,2.713,steel)
  for(const i of sides)for(const k of sides){
    b.ring(x+i*3.841,y+.573,z+k*1.324,.536,.539,0x23343b,10)
    b.ring(x+i*3.841,y+.573,z+k*1.349,.302,.3,0xb1afa3,10)
  }
}

// The plaza fans out towards the three departures halls. A narrow
// ridgeline rises over the moving stairs that continue to the hotels.
const width=(v:number)=>13.6+(43-v)*.339
function shell(b:Batch,gl:Batch,y:number,detail:boolean){
  const n=detail?16:6,panels=detail?12:4
  const node=(i:number,j:number,dy=0):Pt=>{
    const t=i/n,v=-26+69*t,k=j/panels*2-1
    const h=6.67+Math.cos(k*pi/2)*(3.12+2.64*Math.pow(t,5))+.86*Math.sin(t*pi)
    return [width(v)*k,y+h+dy,v]
  }
  for(let i=0;i<=n;i++){
    for(let j=0;j<panels;j++){
      const A=node(i,j),B=node(i,j+1)
      b.beam(A,B,i%2?.107:.213,silver)
      if(detail&&i%2===0){
        b.beam(node(i,j,-.864),node(i,j+1,-.864),.095,white)
        b.beam(node(i,j,j%2?-.86:0),node(i,j+1,j%2?0:-.86),.081,silver)
        if(j===4||j===7)b.beam(node(i,j,-.92),node(i,j+1,-.92),.121,lamp,.11,-1.117)
      }
      if(i===n)continue
      const C=node(i+1,j+1),D=node(i+1,j)
      const opaque=detail&&(j===0||j===panels-1||j%3===1&&i%4<2)
      ;(opaque?b:gl).face(A,D,C,B,opaque?0xe3e3db:detail?0x8bbfce:sky)
      b.beam(A,D,.121,white)
      if(j===panels-1)b.beam(B,C,.121,white)
    }
    if(detail&&i%2===0)for(const k of sides){
      const z=node(i,0)[2],x=k*width(z)
      b.cylinder(x,y+3.28,z,.187,6.57,white,.18,9)
      b.beam([x,y+3.199,z],[x-k*4.21,y+6.79,z],.132,steel)
      b.beam([x,y+3.199,z],[x-k*1.937,y+5.993,z],.117,steel)
    }
    if(i===n)continue
    for(const j of [0,panels]){
      const A=node(i,j),B=node(i+1,j)
      const p0:Pt=[A[0],y,A[2]],p1:Pt=[B[0],y,B[2]]
      gl.face(p0,p1,B,A,detail?0x8abac7:sky)
      for(const h of [3.82,5.94])b.beam([A[0],y+h,A[2]],[B[0],y+h,B[2]],.163,silver)
      if(i%3===1){
        b.beam([A[0],y+3.73,A[2]],[B[0],y+3.73,B[2]],.291,gold)
        b.beam(p0,[A[0],y+3.73,A[2]],.118,ink)
      }else b.beam(p0,p1,.625,steel)
    }
  }
  for(let j=0;j<panels;j++){
    const A=node(n,j),B=node(n,j+1)
    if(Math.abs((A[0]+B[0])/2)>3.2)gl.face([A[0],y,43],[B[0],y,43],B,A,sky)
    b.beam([A[0],y,43],A,.133,silver)
  }
}

function checkIn(b:Batch,p:Props,gl:Batch,y:number){
  for(let j=-12;j<=12;j++){
    const x=j*2.579
    b.box(x,y+4.209,-26.03,.139,8.417,.243,white)
    if(Math.abs(j)>2&&Math.abs(j)!==7){
      b.box(x,y+.641,-24.88,2.493,1.031,1.616,[blue,0x097d87,0x7a3f2a,0x87505a][Math.floor((j+12)/4)%4])
      b.box(x,y+1.211,-24.921,2.513,.12,1.71,white)
      b.box(x,y+1.517,-24.536,.462,.493,.204,ink)
      b.box(x,y+3.13,-24.938,1.684,.713,.22,blue,.316)
      for(let k=0;k<3;k++)b.box(x-.149,y+3.289-.174*k,-24.809,1.213-.206*k,.054,.061,white,-.75)
      p.person(x,y,-22.763,pi*.31)
    }
  }
  b.box(0,y+4.446,-25.353,65.562,.606,2.323,steel)
  b.box(0,y+4.201,-24.128,65.496,.146,.167,lamp,-1.32)
  for(const k of sides){
    way(b,p,k*18.021,y+4.886,-24.072,8.771,1.169,k<0?'←  Arrivals 1 · 2':'Arrivals 3 · 4  →')
    for(let j=0;j<2;j++){
      const x=k*(11.162+6.624*j)
      b.box(x,y+1.736,-4.91,5.94,3.456,3.536,ink)
      b.box(x,y+3.597,-4.91,6.612,.326,4.241,[0x058275,0xd57d36,0x912643,blue][j+(k>0?2:0)])
      b.box(x,y+3.404,-2.782,6.443,.108,.164,lamp,-1.482)
      for(let t=0;t<5;t++){
        b.box(x-2.292+1.146*t,y+1.796,-3.116,1.066,2.53,.099,0x74979c,.513)
        for(let s=0;s<3;s++)b.box(x-2.292+1.146*t,y+.81+.576*s,-3.014,.971,.084,.238,white)
      }
      if(!j)way(b,p,x,y+2.985,-2.936,5.283,.721,k<0?'Flowers':'Coffee  &  tea',k<0?0x00665b:0x86273c)
    }
  }
  way(b,p,0,y+5.092,-24.032,11.516,1.356,'↑  Departures  1 · 2 · 3')
  const lanes=[-16.066,-7.019,7.019,16.066,25.65,39.09]
  for(const [i,z] of lanes.entries()){
    const track=1+(i>>1)*2
    way(b,p,4.626,y+3.913,z+1.424,4.941,.775,'↓  Spoor  '+track+' – '+(track+1),blue)
    for(const k of sides)b.box(4.626+k*2.115,y+6.121,z+1.424,.063,4.512,.081,steel)
    if(i%2===0){
      for(let n=0;n<3;n++){
        const x=-10.116-1.214*n
        b.box(x,y+1.106,z+1.033,1.126,2.232,.756,gold)
        b.box(x,y+1.391,z+1.43,.829,.634,.096,blue)
        b.box(x,y+.872,z+1.463,.665,.196,.148,ink)
      }
      for(let n=0;n<6;n++){
        const v=z-1.572+n*.473
        b.box(9.513,y+.329,v,.54,.145,.651,steel)
        b.box(9.513,y+.683,v+.279,.561,.646,.071,silver)
        b.box(9.513,y+.961,v+.277,.582,.081,.103,blue)
      }
    }
  }
  // The same departures texture as the live boards beside the trains.
  for(const v of [-12.102,21.568]){
    for(const k of sides)b.box(k*2.854,y+6.998,v,.092,5.613,.14,steel)
    b.box(0,y+5.414,v,7.118,2.817,.343,blue)
    if(p.departures)for(const k of sides)placard(p.root,p.departures,0,y+5.414,v+k*.184,6.92,2.596,k<0?pi:0)
    clock(b,-4.619,y+5.414,v,.816,p)
    b.box(-4.619,y+7.83,v,.081,3.291,.092,steel)
  }
  for(const x of [-3.24,1.256])b.slab(x,y+.012,7.54,.131,62.456,0xa7a599)
  b.box(-.429,y+3.845,2.297,8.41,.139,.171,ink)
  way(b,p,-.429,y+3.342,2.315,8.41,.977,'↑  Arrivals  ·  Departures')
  for(const x of [-4.06,3.303])b.box(x,y+6.131,2.307,.067,4.83,.074,ink)
  const flights:Ramp[]=[]
  ramp(b,gl,flights,-.406,29.104,pi/2,y,6.537,10.084)
  runEscalators(p,flights)
  for(let i=0;i<13;i++){
    const id=i%7
    p.animate('person'+id,()=>person(id),-24.197,27.368,i%2?2.759:-.315,y+.019,pi/2,(i%2?1:-1)*(1.02+id*.065),i*4.179,.071,true)
  }
  for(let i=0;i<49;i++){
    const u=i%2?-8.772:11.138,v=p.rng.range(-20.97,40.61)
    if(v>-7&&v<-2)continue
    p.person(u,y,v,i*.57)
    if(i%3)b.box(u-.497,y+.394,v,.449,.728,.388,[blue,0xb54132,steel][i%3])
  }
}

// Rounded corners continue the diamond pattern of the Hilton. Use a
// single strip of quads, including the windows, around all four faces.
function hilton(b:Batch,p:Props,x:number,z:number){
  const h=28.712
  b.at(x,0,z,pi*.19,()=>{
    const base=4.832,half=12.647
    b.box(0,2.372,0,28.849,4.819,26.264,0x424e57)
    b.box(0,4.138,0,29.062,.553,26.561,0x9b8880)
    b.box(0,2.341,13.389,17.458,3.492,.198,sky,.624)
    b.box(0,4.179,15,14.819,.451,5.792,white)
    b.box(0,h-.761,0,20.23,1.412,20.23,steel)
    b.box(0,h+.21,0,13.246,.551,13.246,sky)
    for(let i=0;i<4;i++)b.at(0,0,0,i*pi/2,()=>{
      const point=(u:number,t:number,dy=0):Pt=>{
        const d=(t/10)*(h-base)
        if(u<=8)return [-10.004+2.501*u,base+d+dy,half]
        const a=(u-8)*pi/4
        return [10.004+2.643*Math.sin(a),base+d+dy,10.004+2.643*Math.cos(a)]
      }
      for(let j=0;j<10;j++){
        b.face([0,h,0],point(j,10),point(j+1,10),null,white)
        for(let r=0;r<10;r++){
          const A=point(j,r),B=point(j+1,r),C=point(j+1,r+1),D=point(j,r+1)
          const a=point(j+.5,r),d=point(j+.5,r+1),c=point(j,r+.5),e=point(j+1,r+.5)
          const pane=(r+j+i)%3?0x62727b:0x303f51,ceramic=(r+j+i)%4?0xecece8:0xcac5bb
          b.face(A,a,c,null,ceramic)
          b.face(a,B,e,null,ceramic)
          b.face(C,d,e,null,ceramic)
          b.face(D,c,d,null,ceramic)
          b.face(a,e,d,c,pane,(i*9+j*11+r*6)%13<3?.618:.014)
        }
      }
      b.box(0,base,12.273,20.632,.364,.81,0xe3e4dc)
      if(i%2===0)way(b,p,0,h-1.439,12.776,7.364,1.774,'Hilton',0x184785)
    })
  })
}

// Elevated walkway to the landside hotels. Its supports straddle the
// through road, so a bus, a taxi or a cyclist can pass underneath.
function skywalk(b:Batch,gl:Batch,p:Props,x:number,z:number,u:number,v:number){
  const n=Math.ceil(Math.hypot(u-x,v-z)/3.03)
  const span=Math.hypot(u-x,v-z),a=Math.atan2(v-z,u-x)
  const y=6.537
  b.at(x,y,z,a,()=>{
    b.box(span*.5,-.244,0,span+.244,.489,3.866,steel)
    b.box(span*.5,3.285,0,span+.211,.287,4.221,silver)
    for(const k of sides){
      b.box(span*.5,.32,k*1.865,span,.628,.181,silver)
      b.box(span*.5,2.991,k*1.865,span,.342,.182,white)
      b.box(span*.5,2.715,k*1.891,span,.104,.123,lamp,-1.02)
    }
    for(let i=0;i<=n;i++){
      const q=i*span/n
      for(const k of sides)b.box(q,1.56,k*1.869,.13,3.144,.155,steel)
      if((i%4===1||i===n-1)&&Math.abs(z+(v-z)*i/n-60)>4.988)b.cylinder(q,-3.418,0,.569,6.134,silver,.78,8)
    }
  })
  for(const k of sides)gl.at(x,y,z,a,()=>gl.panel(span*.5,1.694,k*1.866,span,2.698,0x6498ab))
  const c=Math.cos(a),s=Math.sin(a)
  for(let j=0;j<4;j++)p.animate('person'+j,()=>person(j),x*c+z*s,x*c+z*s+span,z*c-x*s+(j%2?.57:-.57),y+.016,a,j%2?1.118:-1.285,j*.247*span,.04,true)
}

// One-way bends from the elevated departures kerb back to the bus road.
// Stay on the airfield apron until the short portal of track 5/6 is clear.
function approachRoad(b:Batch,p:Props,k:number){
  const lane=(x:number,y:number,z:number,r:number,a:number,d:number):Pt=>[
    k*(x+(r+d)*Math.cos(a)),y,z+(r+d)*Math.sin(a)]
  const bend=(x:number,y:number,z:number,r:number,from:number,to:number)=>{
    const n=14
    for(let j=0;j<n;j++){
      const q=(i:number,d:number)=>lane(x,y,z,r,from+(to-from)*i/n,d)
      b.face(q(j,-3.341),q(j,3.341),q(j+1,3.341),q(j+1,-3.341),asphalt)
      for(const v of [-3.39,3.39])b.beam(q(j,v),q(j+1,v),.218,silver,.186)
      if(j%5<3){
        const a=q(j,0),c=q(j+1,0)
        a[1]+=.021;c[1]+=.021;b.beam(a,c,.043,white,.139)
      }
    }
  }
  const ground=.382,road=.778
  bend(99.831,ground,-26.25,3.953,pi/2,-pi/2)
  b.box(84.93*k,.144,-27.132,45.312,.293,13.979,0x8d908d)
  const from=99.831,to=62.52
  const pt=(t:number,d:number):Pt=>[k*(from+t*(to-from)),ground+t*(road-ground),-30.203+d]
  for(let i=0;i<13;i++){
    const t=i/13,u=(i+1)/13,a=pt(t,-3.36),c=pt(u,-3.36)
    b.face(a,c,pt(u,3.36),pt(t,3.36),asphalt)
    for(const s of sides){
      const v=3.361*s,q=pt(t,v),r=pt(u,v)
      b.face(q,r,[r[0],.076,r[2]],[q[0],.076,q[2]],steel)
      b.beam(q,r,.263,silver,.193)
    }
    if(i%2){
      const a=pt(t,0),c=pt(u,0)
      a[1]+=.023;c[1]+=.023;b.beam(a,c,.04,white,.142)
    }
  }
  // Service lane passes underneath the approach. The bus lane is
  // parallel to the glass roof, so bridge piers stay on the island.
  bend(62.52,road,-21.442,8.761,-pi/2,-pi)
  b.box(53.759*k,.458,-19.041,6.718,.623,4.857,asphalt)
  bend(48.646,road,-16.678,5.113,0,pi/2)
  b.box(k*44.461,.525,-11.565,8.471,.481,6.739,asphalt)
  // Keep a sheltered strip free of stopped buses, with a dedicated
  // turnaround below the departures lane at the northern end.
  b.box(k*43.54,.612,-15.427,6.977,.304,7.466,asphalt)
  for(let i=0;i<3;i++){
    const t=.213+i*.266,val=pt(t,1.491)
    p.place('auto'+(i+1),()=>car(i+1),...val,k>0?pi:0)
  }
  for(let j=0;j<8;j++){
    const x=k*(66.668+33.163*(j+.5)/8)
    b.box(x,5.632-(j+.5)*.656,-22.297,.684,.124,.128,white)
    if(j===1||j===4)b.box(x,(5.11-j*.66)*.5,-22.297,.524,4.911-j*.661,3.817,silver)
  }
  way(b,p,k*45.167,4.287,-17.783,7.96,1.085,
    k>0?'↑  Vertrek  ·  P1':'↑  Vertrek  ·  Taxi',blue)
}
function landside(b:Batch,gl:Batch,p:Props){
  b.box(0,.006,69.117,248,.324,51.23,0xaead9e)
  b.box(0,.083,49.9,229,.308,10.267,0xc5c7bb)
  b.box(0,.161,60,232,.094,7.495,asphalt)
  b.slab(0,.248,53.367,228,2.262,0xac5f4b)
  for(let i=-17;i<=17;i++)b.slab(i*6.598,.225,60,3.23,.146,white)
  p.plaza(-116,116,60,.214,9)
  p.cycle(-114,114,53.367,.262,0,6)
  for(const k of sides){
    for(let i=-6;i<=6;i++){
      const x=i*17.212+2
      if(i&&i!==3&&i!==-3)p.tree(x,.26,60+8.73*k,p.rng.range(5.4,8.1),'park')
      p.lamp(x-4.81,.218,60+4.17*k)
      if(k===1&&Math.abs(i)<5)p.shrub(x+3.52,.26,67.386,1.33)
    }
    for(let i=0;i<7;i++){
      const t=i/7
      b.box(k*43.54,.621-.419*t,43.736+1.823*i,7.142,.264,1.873,asphalt)
    }
    b.slab(k*43.54,.25,55.65,7.08,1.28,asphalt)
    for(let i=-3;i<=3;i++)b.slab(k*43.54+i*.89,.518,51.011,.422,1.585,white)
  }
  // Sheraton on the pedestrian spine and WTC on the east side.
  b.box(-10.74,9.47,83.264,45.413,18.671,14.562,0xb49678)
  for(let j=0;j<6;j++){
    b.box(-10.74,1.936+j*2.973,83.264,45.722,1.719,14.78,0x455b64,.276)
    for(let t=-6;t<=6;t++)b.box(-10.74+t*3.357,1.936+j*2.973,75.817,.537,1.936,.328,0xd7ccb0)
  }
  b.box(-10.74,19.105,83.264,46.24,.741,15.108,white)
  b.box(0,5.509,75.67,12.649,10.991,3.18,sky,.31)
  way(b,p,-10.746,17.291,75.581,12.879,2.117,'Sheraton',0x2d454d,pi)
  for(let t=0;t<3;t++){
    const x=29.649+19.916*t,z=82.145-2.1*t,h=18.965+(t===1?8.982:3.028)
    b.box(x,h/2,z,14.944,h,15.326,0x405e69,.164)
    b.box(x,h+.255,z,15.34,.71,15.683,white)
    for(let j=1.691;j<h;j+=2.996)b.box(x,j,z,15.198,.969,15.63,0xc3c6bb)
    for(const k of sides)b.box(x+6.665*k,h/2,z,1.676,h,16.022,0xe6e6df)
    if(t===1)way(b,p,x,h-2,z-8.219,8.118,2.333,'WTC',blue,pi)
  }
  b.box(48.225,2.581,82.145,56.175,4.929,14.089,0x657376)
  // The Hilton plot extends beyond the runway end in plan. Keep
  // access roads and the planted edge within the terminal reservation.
  b.box(-92.431,.025,83.691,56.37,.291,47.83,0xb8bbb2)
  b.box(-58.642,.161,84.496,33.271,.117,16.186,0x7b7e7a)
  for(let i=0;i<11;i++){
    const id=(i+2)%5
    for(const k of sides){
      b.slab(-58.641+10.217*k,.227,77.24+1.456*i,6.341,.065,white)
      if(i%2&&i!==5)p.place('auto'+id,()=>car(id),-58.791+k*10.291,.231,77.244+1.456*i,k===1?0:pi)
    }
  }
  for(let i=0;i<7;i++)p.tree(-114+i*6.78,.221,101.475,3.54+i%3,'park')
  for(let i=0;i<7;i++)p.tree(86.739+i*3.156,.22,78.551,3.784+i%3,'park')
  hilton(b,p,-93.377,80.343)
  skywalk(b,gl,p,-.406,39.188,-.406,75.778)
  skywalk(b,gl,p,-1.49,70.647,-84.7,69.523)
  skywalk(b,gl,p,.143,70.647,23.821,78.416)
  // Exterior car drop-off loops. The driveway climbs at the wings, clear
  // of the fan-shaped roof and outside the short tunnel portal.
  for(const k of sides){
    const x=51.716*k,z=-22.297
    b.box(x,5.328,z,29.983,.564,6.825,steel)
    b.slab(x,5.621,z,29.856,6.419,asphalt)
    for(const s of sides){
      b.box(x,5.953,z+3.314*s,30.076,.672,.231,white)
      b.beam([k*66.644,5.841,z+3.314*s],[k*99.831,.604,z+3.314*s],.383,silver)
      b.cylinder(x+9.314*s,2.694,z,.488,5.063,silver,.619,8)
    }
    b.face([k*66.668,5.62,z+3.39],[k*99.831,.382,z+3.39],[k*99.831,.382,z-3.39],[k*66.668,5.62,z-3.39],asphalt)
    b.box(82.16*k,.091,z,37.317,.249,7.222,0xb8b5a7)
    b.box(k*102.6,.135,z-3.74,9.731,.339,14.652,0xb8b5a7)
    approachRoad(b,p,k)
    b.box(x,5.302,-27.534,29.77,.582,4.393,0xa4a3a0)
    b.box(k*46.926,5.326,-31.068,20.218,.569,3.618,silver)
    for(const s of sides)b.box(k*45.167+s*3.317,4.733,-17.783,.132,.897,.121,steel)
    for(let h=-2;h<=2;h++){
      const id=(h+3)%5
      p.place('auto'+id,()=>car(id),x+5.871*h,5.654,z+(h%2?1.476:-1.395),k>0?0:pi)
      p.person(x+5.622*h,5.612,z-4.889,.728*h)
    }
  }
}

function busSquare(b:Batch,p:Props,y:number){
  for(const k of sides){
    const x=43.54*k
    b.box(x,y+.036,13.33,7.143,.068,58.077,asphalt)
    if(k<0){
      // Taxi staging west of the glass hall, on the wider tunnel roof.
      b.box(-70.317,y+.043,9.451,28.262,.079,53.63,0xacafab)
      b.box(-69.58,y+.096,10.02,23.91,.054,49.986,0x777d7e)
      b.box(-55.327,y+.116,28.59,10.646,.104,6.378,asphalt)
      b.box(-68.312,y+3.054,8.295,5.844,.215,32.714,white)
      for(let j=-5;j<=5;j++){
        const z=8.292+j*2.87
        b.box(-68.317,y+3.21,z,5.585,.159,2.671,0x426174)
        b.box(-68.317,y+3.293,z,.033,.021,2.573,silver)
        b.slab(-77.293,y+.153,z,4.921,.149,white)
        if(j%3)b.box(-68.317,y+1.594,z,.21,2.839,.215,steel)
        const id=(j+6)%5
        if(id!==3)p.place('auto'+id,()=>car(id),-77.218,y+.145,z-1.402,pi)
        if(j%2===0)p.place('auto0',()=>car(0),-63.936,y+.138,z,pi/2)
      }
      way(b,p,-68.33,y+2.658,24.826,5.833,.854,'Taxi  ·  P1')
    }
    b.box(k*36.787,y+.135,15.682,5.836,.25,46.332,0xbabbb0)
    b.slab(k*39.22,y+.269,15.683,.172,45.841,gold)
    b.box(k*48.937,y+.066,15.371,3.946,.138,54.441,0x878d89)
    for(let j=0;j<8;j++){
      const z=-6.218+j*5.52
      b.slab(x,y+.081,z,.109,2.831,white)
      if(j%2===0)p.tree(53*k,y+.059,z,p.rng.range(5.722,7.13),'park')
      b.box(k*36.787,y+2.481,z,.227,4.651,.251,steel)
      for(const s of sides){
        b.beam([k*36.787,y+3.679,z],[k*36.787+s*3.426,y+5.308,z],.163,silver)
        const l=k*36.787,u=l+s*3.42
        b.face([l,y+4.632,z-1],[l,y+4.632,z+4.56],[u,y+5.346,z+4.56],[u,y+5.346,z-1],j%3===0?0x7594a1:white)
      }
      p.person(k*38.433,y+.27,z,j*1.664)
      p.person(k*35.27,y+.27,z+1.344,j*.943)
    }
    for(const i of [-1,1])b.at(x-k*1.557,y+.074,14.28+i*11.43,pi/2,()=>airportBus(b,0,0,0,i===k?0xc72b2c:0xe8e4d4))
    way(b,p,k*36.787,y+4.08,37.292,6.642,.875,k<0?'Bus  ·  A':'Bus  ·  B',blue)
    for(let j=-3;j<=3;j++)b.slab(x+j*.933,y+.095,15,.481,3.241,white)
    b.box(k*25.813,y+.064,30.35,12.461,.125,15.009,0x85867e)
    b.slab(k*25.813,y+.136,30.35,11.173,13.89,0x478f9e)
    for(let j=0;j<4;j++)b.cylinder(k*25.814,y+.179,26.28+j*2.135,.687,.039,0xc8e0df,.608,11)
    for(const z of [-9,4,21,39]){
      b.box(31.879*k,y+.381,z,2.748,.768,2.873,steel)
      p.tree(31.879*k,y+.618,z,p.rng.range(4.466,6.42),'park')
    }
    for(let j=0;j<13;j++)p.person(k*p.rng.range(27.56,32.55),y+.02,p.rng.range(8.074,19.897),j*.64)
  }
}

export function schipholPlaza(st:Station,b:Batch,p?:Props,gl?:Batch){
  const y=concourseY(st)
  shell(b,gl??b,y,!!p)
  if(!p||!gl){
    b.box(0,4.831,-43.4,114,9.454,21.862,sky)
    b.box(0,9.871,-43.4,116,.937,23.986,white)
    b.box(-93,14.11,80,25,28,25,0xb9c3c8)
    b.box(-10.74,9.47,83.264,45.413,18.671,14.562,0xa6907a)
    for(let i=0;i<3;i++)b.box(30+20*i,10.5,82,15,21,15,sky)
    return
  }
  perforatedSlab(b,y,.123,[-15.3,15.3,-30.515,43.28],wells(st,true),0xdddacf)
  b.box(0,.41,-25.827,74,.679,11.411,0xd7d2bf)
  for(let j=-7;j<=7;j++)if(Math.abs(j)>4||j===0||j===-1)b.slab(j*1.993,y+.006,5.312,.017,68.81,0xa5a59f)
  checkIn(b,p,gl,y)
  landside(b,gl,p)
  busSquare(b,p,.709)
}

