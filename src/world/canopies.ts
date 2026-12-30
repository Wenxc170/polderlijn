import {Batch,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {inscription,pennant} from './southHalls.ts'
import {clock,gothic} from './architecture.ts'

const white=0xf0f0ea,light=0xc6d1d1,steel=0x466170,glass=0x7cbcd2,rail=0x637078

// The transverse passenger gallery at Mons. Every frame is the section of
// a tapering open truss. Its lower edges bridge the four running tracks.
export function mons(b:Batch,y=0,gl?:Batch,p?:Props){
  const n=p?36:12
  const axis=-4.517
  const point=(i:number,side:number,j:number):Pt=>{
    const u=i/n,z=-38.272+60.922*u
    const arch=4.841*(1-(2*u-1)**2)
    const w=[4.718,7.949,9.473+arch*.472,3.987,.165][j]
    const h=[10.057,11.563,17.236+arch*.45,19.669+arch*.84,21.947+arch][j]
    const out=j>1?(Math.pow(Math.abs(2*u-1),4)*(u>.5?4.878:-4.913)):0
    return [axis+w*side,y+h,z+out]
  }
  b.box(axis,y+10.678,-7.774,15.257,.974,61.139,light)
  b.box(axis,y+11.216,-7.774,14.863,.238,61.147,0xddcfb3)
  for(let i=0;i<=n;i++)for(const s of [-1,1]){
    const a=(j:number)=>point(i,s,j),d=(j:number)=>point(i+1,s,j)
    for(let j=0;j<4;j++){
      const w=j===0?.322:j===1?.271:.21
      b.beam(a(j),a(j+1),w,white,w*1.29)
      if(i===n)continue
      const clear=gl&&j!==0&&(j===3||j===1)
      const skin=clear?gl!:b
      skin.face(a(j),a(j+1),d(j+1),d(j),clear?glass:j===2&&i%4===0?light:white)
    }
    if(i===n)continue
    b.beam(a(4),d(4),.31,white)
    b.beam(a(1),d(1),.225,white)
    b.beam(a(1),d(2),.189,white)
    b.beam(a(3),d(1),.217,white)
    b.beam(a(2),d(2),.124,white)
    if(i%2===0)b.beam(a(2),d(3),.092,0xfff1c3,.13,-.469)
    if(p&&s===1&&i%2===0)p.person(axis+p.rng.range(-4.156,4.156),y+11.35,a(0)[2],i*.64)
  }
  for(const z of [-16.288,-7.041,7.041,16.288]){
    b.box(axis-1.446,y+6.165,z,2.693,9.203,2.119,rail)
    b.box(axis-1.446,y+6.192,z,2.771,8.676,2.175,0x3a5368,.272)
    for(const s of [-1,1]){
      b.beam([axis,y+2.137,z],[axis+6.022*s,y+10.537,z],.631,white,.728)
      b.beam([axis,y+2.137,z],[axis+1.758*s,y+10.327,z],.403,white,.676)
      b.box(23.667*s,y+6.937,z,30.223,.286,3.958,white)
      if(p)for(let i=0;i<4;i++){
        const u=(10.334+8.645*i)*s
        b.box(u,y+4.547,z,.226,4.797,.256,steel)
        b.beam([u,y+5.217,z],[u,y+6.896,z+1.691],.128,steel)
      }
    }
  }
  b.box(axis,y+4.228,-27.098,20.664,8.767,9.82,0x2d4b5f,.413)
  b.box(axis,y+9.953,-28.029,24.422,1.231,13.724,white)
  if(!p)return
  for(const s of [-1,1]){
    for(let j=0;j<30;j++){
      const x=axis+s*(7.187+.58*j)
      b.box(x,y+11.069-.373*j,-34.691,.615,.399,5.418,light)
    }
    for(const v of [-37.323,-32.068]){
      b.beam([axis+6.975*s,y+12.382,v],[axis+24.298*s,y+1.363,v],.182,steel)
      b.beam([axis+6.975*s,y+10.491,v],[axis+24.298*s,y+.291,v],.762,white)
    }
    b.beam([axis+13.592*s,y+.215,-30.344],[axis+5.327*s,y+9.788,-30.341],1.267,white)
    b.box(axis+6.332*s,y+5.617,21.167,1.364,11.364,1.174,white)
    b.box(axis+6.332*s,y+11.634,22.238,.421,1.022,1.674,white)
    b.beam(point(n,s,2),point(n,s,4),.273,white)
    gl!.face(point(n,s,1),point(n,s,2),point(n,s,4),[axis,y+11.615,22.688],glass)
  }
  b.box(axis,y+12.591,23.665,13.691,2.371,.298,steel)
  inscription(p,'M  O  N  S',axis,y+12.593,23.847,13.526,2.21,'#22445c','#f8f8f0')
  clock(b,axis,y+16.998,26.383,2.483,p)
  b.beam([axis,y+19.39,26.45],point(n,1,4),.229,white)
}

// A paired arch follows each longitudinal vault in Leuven. The daylight
// opening widens towards the centre and pinches together at each springing.
export function leuven(b:Batch,y=0,gl?:Batch,p?:Props,second=0){
  // Leave the west end of both roofs clear of the shared transfer bridge.
  // Its eastern fascia is at x=-38.37, outside the last rib at x=-37.
  for(const offset of second?[0,second]:[0])b.at(4,0,offset,0,()=>{
    const n=p?36:10
    for(let bay=0;bay<3;bay++){
      const z=(bay-1)*12.753
      const pt=(j:number,k:number,s:number):Pt=>{
        const t=2*j/n-1,h=1-t*t
        const d=k===0?.34+h*2.338:k===1?4.321:6.256
        const rise=k===0?5.864:k===1?4.429:3.215
        return [40.91*t,y+10.247+rise*h+(bay===1?.99:0),z+s*d]
      }
      for(let i=0;i<n;i++){
        const a=(s:number,k=0)=>pt(i,k,s),d=(s:number,k=0)=>pt(i+1,k,s)
        if(gl)gl.face(b.transform(...a(-1)),b.transform(...a(1)),b.transform(...d(1)),b.transform(...d(-1)),glass)
        for(const s of [-1,1]){
          b.beam(a(s),d(s),.218,steel)
          b.beam(a(s,2),d(s,2),.214,white)
          b.face(a(s),d(s),d(s,1),a(s,1),i%4===0?0xb6c4c7:light)
          b.face(a(s,1),d(s,1),d(s,2),a(s,2),white)
          if(!p||i%2)continue
          b.beam(a(s),a(s,2),.13,rail)
          b.beam(a(s),d(-s),.152,steel)
          b.beam(a(s,2),d(s,2),.118,0xffefc7,.23,-.43)
        }
      }
    }
    for(const s of [-1,1]){
      for(const z of [-16.367,-7.06,7.06,16.367]){
        b.cylinder(32.681*s,y+5.439,z,.39,6.96,steel,.24,9)
        b.beam([32.681*s,y+7.202,z],[40.967*s,y+10.23,z],.43,white)
        b.beam([32.681*s,y+7.202,z],[30.219*s,y+12.372,z],.388,white)
      }
      b.box(40.964*s,y+10.054,0,.376,.576,37.607,steel)
      b.box(40.964*s,y+10.562,0,.297,.506,13.16,white)
    }
  })
  if(second){
    // The gutter follows both parabolic eaves, including in the lower LOD.
    const n=p?36:10
    const gutter=(j:number,k:number):Pt=>{
      const t=2*j/n-1
      return [4+40.91*t,y+10.231+3.215*(1-t*t),k>0?second-19.009:19.009]
    }
    for(let j=0;j<n;j++){
      b.face(gutter(j,-1),gutter(j,1),gutter(j+1,1),gutter(j+1,-1),steel)
      if(j%3===0)b.beam(gutter(j,-1),gutter(j,1),.181,white)
    }
    b.beam(gutter(n,-1),gutter(n,1),.181,white)
  }
  b.box(0,y+4.744,-28.479,73.687,9.654,12.26,0xb95f38)
  b.box(0,y+9.682,-28.479,74.077,.587,12.747,0xebd8ad)
  b.extrudeX(-37.1,37.1,[[y+9.962,-35.19],[y+13.594,-28.479],[y+9.962,-21.978]],0x49525a)
  b.box(0,y+8.131,-28.388,20.688,16.288,15.007,0xad5932)
  b.box(0,y+16.257,-28.388,21.34,.58,15.647,white)
  if(!p)return
  b.at(0,y,-35.946,Math.PI,()=>{
    for(let j=-2;j<=2;j++)gothic(b,j*3.327,4.64,.128,2.565,7.833,0xe1c48c,.652)
    for(let j=-3;j<=3;j++)gothic(b,j*2.498,12.353,.128,1.448,4.319,0xe1c48c,.381)
    b.box(0,9.413,.178,21.175,.59,.541,white)
    b.box(0,4.605,1.21,18.918,.281,2.963,steel)
    for(const i of [-8.337,-4.99,4.99,8.337])b.box(i,2.3,2.411,.142,4.561,.143,steel)
    for(const k of [-1,1])for(let j=0;j<6;j++){
      const x=k*(12.693+4.349*j)
      for(const h of [2.418,6.697])gothic(b,x,h,-1.267,2.354,2.98,0xf0d9aa,.508)
    }
  })
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const x=s*(12.693+4.349*j)
      for(const h of [2.418,6.697])gothic(b,x,y+h,-22.293,2.354,2.98,0xf0d9aa,.508)
    }
    for(const x of [3.381,9.385])b.box(x*s,y+7.788,-20.587,.774,15.632,.776,0xe1c48c)
    b.beam([0,y+20.353,-20.299],[s*10.553,y+16.439,-20.299],.586,white)
    b.beam([0,y+20.246,-36.189],[s*10.487,y+16.434,-36.189],.359,0x423e3b)
    b.face([0,y+20.217,-20.34],[s*10.429,y+16.437,-20.34],[s*10.429,y+16.437,-36.198],[0,y+20.217,-36.198],0x48525d)
  }
  b.face([0,y+20.24,-20.467],[-10.43,y+16.331,-20.467],[10.43,y+16.331,-20.467],null,0xb9674a)
  for(let i=-1;i<=1;i++)gothic(b,i*6.198,y+6.43,-20.699,4.78,9.139,0xf4dcb6,.728)
  b.box(0,y+14.637,-20.347,11.522,1.674,.537,steel)
  inscription(p,'L E U V E N',0,y+14.637,-20.055,11.406,1.554,'#26465a','#e3d4b9')
  clock(b,0,y+17.663,-20.156,1.61,p)
  pennant(b,0,y+20.257,-28.474)
}
