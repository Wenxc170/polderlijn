import {Batch,type Pt} from './kit.ts'
import {cityRow,clock,flag,gothic} from './architecture.ts'
import {type Props} from './props.ts'
import {title} from './centraal.ts'
import {TAU} from '../core/math.ts'

const bone=0xe8deca,brick=0xa25136,slate=0x374358,night=0x192937,gold=0xf4bd42
const white=0xf1efe5,steel=0x445460
const quarter=Math.PI/2

// Utrecht. The upper octagon leaves the sky visible between its buttresses.
export function domplein(b:Batch,p:Props,y:number){
  cityRow(p,-130,-59,y,7,0,7.27)
  cityRow(p,-128,-84,y,10,0,7.508)
  cityRow(p,14,-66,y,7,0,7.68)
  cityRow(p,-13,-93,y,6,0,13.854,false,true)
  b.box(-41,y+.015,-67,68,.23,29,0xb3a38f)
  const stone=0x8d7565,pale=0xc9b7a0
  b.at(-58,y,-66,0,()=>{
    for(let j=0;j<4;j++)b.at(0,0,0,j*quarter,()=>{
      b.box(6.17,5.32,6.17,3.862,10.717,3.862,stone)
      b.box(0,17.29,6.35,15.17,15.143,2.48,stone)
      b.box(0,35.43,5.573,13.368,20.492,2.457,stone)
      for(const k of [-1,1]){
        b.box(k*6.951,12.639,7.761,1.171,25.623,1.125,pale)
        b.box(k*5.96,35.665,6.97,1.152,20,1.2,pale)
        b.box(k*3.457,5.238,7.731,1.535,10.287,1.06,stone)
        b.beam([k*3.09,7.551,7.709],[0,10.477,7.709],1.05,pale,.523)
        gothic(b,k*2.36,15.194,7.683,3.256,9.856,pale,.31)
        gothic(b,k*2.31,31.46,6.837,3.752,9.512,pale,.048)
        for(let i=0;i<6;i++)b.box(2.31*k,29.21+i,7.124,3.314,.312,.411,0x66584c)
        for(const q of [26.4,46.63])b.cylinder(k*(q<40?7.2:6.2),q+1.23,6.8,.92,4.53,stone,.06,5)
      }
      clock(b,0,40.81,6.983,2.716,p)
      for(let k=-5;k<=5;k++)b.box(1.21*k,46.57,6.813,.329,1.678,.441,bone)
    })
    for(const h of [24.151,25.27,37.268,45.734,47.34]){
      const width=h<27?16.897:14.118
      b.box(0,h,0,width,.661,width,pale)
    }
    for(let j=0;j<8;j++)b.at(0,0,0,j*quarter*.5,()=>{
      const v=5.347
      b.cylinder(0,54.735,v,.757,14.75,pale,.625,7)
      b.cylinder(0,63.01,v,.711,3.642,slate,0,7)
      b.beam([0,57.8,v],[1.87,60.4,4.61],.72,stone)
      b.beam([3.78,57.8,3.784],[1.87,60.4,4.61],.72,stone)
      b.box(0,55.72,v,.262,7.143,.23,bone)
    })
    b.cylinder(0,53.36,0,2.1,9.85,night,2.45,8,.22)
    for(const h of [48,60.44,61.8])b.cylinder(0,h,0,6.045,.746,pale,undefined,8)
    b.cylinder(0,65.273,0,5.312,6.79,slate,1.693,8)
    b.cylinder(0,70.268,0,1.922,4.676,slate,.04,8)
    b.orb(0,72.666,0,.663,.663,.663,gold)
    b.cylinder(0,74,0,.119,3.19,gold,undefined,6)
    b.box(0,74.8,0,1.91,.66,.149,gold)
  })
  for(let i=0;i<9;i++)p.tree(-65+i*5.31,y+.18,-77,p.rng.range(5,8.6),'pink')
}

function kantoor(b:Batch,x:number,y:number,z:number,w:number,n:number,c:number,skin:number){
  const h=n*3.312
  b.box(x,y+h*.5,z,w,h,14,c)
  b.box(x,y+h+.153,z,w+.278,.756,14.446,bone)
  for(let j=0;j<4;j++)b.at(x,y,z,quarter*j,()=>{
    const width=j%2?14:w,depth=j%2?w:14
    for(let f=0;f<n;f++){
      const height=1.802+f*3.312
      b.panel(0,height,depth/2+.063,width-.877,1.984,skin,(f+j)%4===0?.519:.075)
      b.panel(0,height-.957,depth/2+.075,width-.826,.122,bone)
    }
    for(let u=-width/2+1.13;u<width/2;u+=1.976)b.box(u,h/2,depth/2+.14,.261,h,.231,c)
  })
}

export function castalia(b:Batch,p:Props,y:number){
  cityRow(p,-132,-65,y,5,0,14.65,false,true)
  kantoor(b,19,y,-65,33.4,14,0x8c5744,0x384956)
  for(const u of [10.624,27.42]){
    b.at(u,y+46.74,-65,0,()=>{
      for(const s of [-1,1]){
        b.beam([s*8.35,0,0],[0,19,0],.73,slate,15.443)
        b.face([-8.31,0,s*7],[8.31,0,s*7],[0,19,s*7],null,0xac785b)
        b.beam([s*8.35,0,s*7.795],[0,19,s*7.795],.614,bone)
        for(let n=0;n<4;n++){
          const w=11.352-2.774*n
          b.panel(0,2.31+n*3.076,s*7.074,w,1.653,night,.42)
          b.box(0,2.31+n*3.076,s*7.14,.223,1.734,.148,bone)
        }
      }
      flag(b,0,19,1)
    })
  }
  kantoor(b,-14,y,-78,19.13,19,0xd6c09e,0x354854)
  kantoor(b,43,y,-89,18.85,22,0x844739,0x344655)
  kantoor(b,-71,y,-88,21,14,0xb3c2cb,0x34546a)
  for(let j=0;j<8;j++)p.tree(-59+j*14,y,-52.715,5.338,'poplar')
  for(let k=0;k<=6;k++){
    const z=-89+26*k
    if(Math.abs(z)<50)continue
    b.box(-43,y+5.879,z,2.241,11.759,1.611,0xafb2a9)
    b.box(-43,y+10.89,z,7.4,.526,2.47,0xc2c3ba)
  }
}

export function lichttoren(b:Batch,p:Props,y:number){
  const ivory=0xeae5cf,glass=0x424e54
  kantoor(b,-48,y,-62,57,6,ivory,glass)
  kantoor(b,-66,y,-77,21,6,ivory,glass)
  kantoor(b,-19,y,-69,18.86,8,ivory,glass)
  b.at(-24,y,-60,.537,()=>{
    for(let i=0;i<4;i++)b.at(0,0,0,quarter*i,()=>{
      b.box(0,16.022,6.73,13.741,32.024,.675,white)
      for(let j=0;j<9;j++){
        b.panel(0,2.16+j*3.351,7.099,11.76,2.498,0x346270,j>6?.957:.156)
        for(let k=-5;k<=5;k++)b.box(k,2.125+j*3.351,7.218,.109,2.618,.155,bone)
      }
      b.box(0,32.236,6.682,14.553,.773,1.129,white)
    })
    b.box(0,32.09,0,14.063,.409,14.063,ivory)
    b.box(0,33.738,0,7.466,3.197,7.466,white)
    b.box(0,35.572,0,4.189,.85,4.189,ivory)
  })
  title(b,p,'Lichttoren',-49,y+21.878,-54.982,22,2.221,true)
  kantoor(b,29,y,-60,42,4,brick,glass)
  kantoor(b,18,y,-86,23,6,0x864133,glass)
  for(let i=0;i<2;i++){
    const x=41+i*11.59,h=46-i*7
    b.cylinder(x,y+h*.5,-78,2.251,h,0x965038,1.542,15)
    for(let j=0;j<4;j++)b.cylinder(x,y+h-j*2.68,-78,1.748,j===0?.728:1.22,j===0?night:bone,undefined,15)
    b.cylinder(x,y+h+.492,-78,.106,.321,0xff3c29,.11,5,-2)
  }
  cityRow(p,-136,-61,y,6,0,7.24)
  cityRow(p,-133,-87,y,4,0,14.4,false,true)
}

export function koppelpoort(b:Batch,p:Props,x:number,y:number,z:number){
  // A water gate with open headroom over both launch paths, a road gate
  // on the outer quay and half-round towers flanking the brick span.
  b.at(x,y,z,quarter,()=>{
    const wall=0x91422c
    b.box(0,7.85,0,23.78,5.71,5.84,wall)
    b.box(0,10.678,0,23.94,.41,5.948,0xd29c72)
    for(const k of [-1,1]){
      const v=k*2.924
      for(let j=0;j<29;j++){
        const angle=Math.PI*j/29,next=Math.PI*(j+1)/29
        const arc=(u:number):Pt=>[8.123*Math.cos(u),4.879*Math.sin(u)+.237,v]
        const a=arc(angle),t=arc(next)
        b.face(a,t,[t[0],5.277,v],[a[0],5.277,v],wall)
        b.beam(a,t,.482,j%3?0xbb7557:bone,.842)
      }
      b.beam([0,10.77,v],[0,14.629,0],.256,slate,23.61)
      for(let i=-4;i<=4;i++){
        const q=i*2.078
        b.panel(q,8.67,v+.031*k,.918,1.711,bone)
        b.panel(q,8.681,v+.047*k,.698,1.464,0x2d302d,.39)
        b.box(q,11.612,v*.979,1.416,1.324,.51,wall)
      }
      const u=10.52*k
      b.cylinder(u,6.111,0,3.22,12.265,wall,2.948,14)
      b.cylinder(u,12.11,0,3.482,.882,0x82452c,3.585,14)
      b.cylinder(u,16.63,0,3.77,8.796,slate,.035,14)
      b.cylinder(u,21.344,0,.088,3.118,steel,undefined,6)
      b.orb(u,21.14,0,.323,.356,.327,gold)
      for(let j=0;j<10;j++)b.at(u,0,0,j*TAU/10,()=>{
        b.box(0,11.707,3.121,.977,1.023,.636,wall)
        b.box(0,9.675,3.034,.385,1.407,.147,night,.27)
        b.box(0,6.689,3.093,.379,1.327,.147,0x2e2f2a)
      })
    }
    for(const s of [-1,1])b.box(18+s*2.8,3.744,0,2.22,7.433,5.49,wall)
    b.box(17.822,6.73,0,9,4,6.496,wall)
    for(const s of [-1,1])b.beam([17.822,8.6,s*3.41],[17.822,12,0],.284,slate,9.71)
  })
  flag(b,x,y+14.375,z)
  for(let j=0;j<4;j++)p.tree(x-6-j*2,y,z+21.98,4.73)
}

export function deValk(b:Batch,p:Props,y:number){
  cityRow(p,-139,-66,y,9,0,7.46)
  cityRow(p,15,-62,y,7,0,7.58)
  cityRow(p,-96,-94,y,22,0,7.26,true)
  const x=-32,z=-68
  b.cylinder(x,y+.197,z,18,.56,0x9fa65c,18,36)
  for(let i=0;i<7;i++)p.tree(-63,y,z+14-5*i,6.816)
  for(const k of [-1,1]){
    b.box(x+k*16,y+.227,z,18.15,.47,2.171,0xbfaf91)
    for(let j=-2;j<=2;j++){
      p.tree(x+k*22,y,z+6*j+1.758,6.69,'poplar')
      p.person(x+k*(11+j*1.71),y+.457,z+Math.sin(j)*.633,k>0?0:Math.PI)
    }
  }
  // Extend the brick drum and put the gallery above the older town roofs.
  b.cylinder(x,y+4.87,z,6.427,9.81,0x9e543b,5.458,19)
  for(const h of [2.52,6.225])for(let j=0;j<9;j++)b.at(x,y,z,j*TAU/9,()=>{
    const d=h<3?6.22:5.913
    b.box(0,h,d,1.1,1.989,.263,white)
    b.panel(0,h,d+.152,.876,1.751,night,.557)
    b.box(0,h,d+.196,.101,1.765,.118,white)
  })
  p.windmill(x,y+9.631,z,.203,1.52)
}

export function cubes(b:Batch,p:Props,y:number,shift=0){
  const cube=(x:number,z:number,angle:number)=>{
    b.at(x,y,z,angle,()=>{
      b.cylinder(0,3.31,0,2.471,6.623,0x8b4830,2.497,6)
      b.cylinder(0,5.55,0,3.22,.42,slate,undefined,6)
      b.panel(0,1.727,2.46,1.75,3.43,night,.344)
      // Rotate the body diagonal vertical. Each rhombus has its own inset glazing.
      const v=(i:number,j:number,k:number,h=0):Pt=>[(i-j)*.7071,10.277+(i+j+k)*.57735+h,(i+j-2*k)*.408248]
      const c=4.05
      for(const k of [-1,1])for(const axis of [0,1,2]){
        const point=(i:number,j:number,off=0)=>{
          const t=k*(c+off)
          return axis===0?v(t,i,j):axis===1?v(j,t,i):v(i,j,t)
        }
        const panel=(x1:number,x2:number,y1:number,y2:number,c:number,off=0,emit=0)=>b.face(point(x1,y1,off),point(x1,y2,off),point(x2,y2,off),point(x2,y1,off),c,emit)
        panel(-c,c,-c,c,k<0||axis===0?0xffc411:0x68747d)
        panel(-3.2,2.26,-2.381,.782,white,.02)
        for(let j=0;j<3;j++)panel(-3+j*1.747,-1.445+j*1.747,-2.21,.612,0x263544,.063,.236)
        for(const s of [-1,1])b.beam(point(-c,s*c),point(c,s*c),.156,bone)
      }
    })
  }
  for(let i=0;i<6;i++)cube(-58+i*13.268,66.7+shift+(i%2)*3.26,.224)
  b.box(-25,y+.082,68+shift,89,.282,23,0xb0a396)
  for(let i=0;i<6;i++)p.tree(-56+i*13.268,y+.231,58.631+shift,5.162)
}

export function trolleyBus(trolley:boolean,paint:number){
  const b=new Batch()
  b.box(0,1.524,0,12.144,2.448,2.32,paint)
  b.box(0,2.041,0,12.291,1.175,2.417,night,.218)
  b.box(0,2.752,0,12.253,.159,2.448,white)
  b.box(-1.5,2.985,0,5.663,.385,1.82,steel)
  for(const s of [-1,1]){
    for(const x of [-3.641,3.637])b.ring(x,.474,s*1.17,.471,.41,night,16)
    for(let j=-5;j<=5;j++)b.box(j,2,s*1.207,.081,1.14,.075,white)
    b.box(0,1.308,s*1.174,12.071,.241,.125,white)
    b.box(6.1,.911,s*.897,.122,.178,.432,0xffefd5,-1.79)
    b.box(-6.061,1.059,s*1.028,.135,.615,.147,0xff2e28,-1.1)
    b.box(6.04,2.157,s*1.327,.296,.57,.186,steel)
    if(trolley)b.beam([.65,3.029,s*.925],[-4.93,5.466,s*.452],.089,navy)
  }
  for(const x of [5.247,-1.673])b.box(x,1.441,1.24,1.529,2.316,.157,night,.15)
  b.box(6.157,2.382,0,.066,.338,1.693,night)
  b.box(6.193,2.38,0,.044,.185,1.22,0xffb630,-1.1)
  return b
}

const navy=0x193e6c
export function busplein(b:Batch,p:Props,y:number,trolley:boolean){
  b.box(-6,y+.044,53,141,.213,35,0xaea898)
  b.slab(-6,y+.162,49,141,10,0x54565d)
  for(const end of [-69.5,56.5]){
    b.cylinder(end,y+.13,49,7.16,.08,0x54565d,undefined,24)
    b.cylinder(end,y+.211,49,2.44,.201,0x779047,undefined,18)
    p.shrub(end,y+.307,49,1.124)
  }
  for(let i=-76;i<62;i+=5)b.slab(i,y+.183,49,2.18,.112,white)
  for(const s of [-1,1]){
    const v=49+s*2.411
    const u=19.874*s
    const paint=trolley?0x2365a5:s===1?0xda563f:0x9ba429
    p.animate('stadbus'+paint,()=>trolleyBus(trolley,paint),-70,57,v,y+.182,0,s*5.83,s===1?103:49,0,false,{at:u,wait:7.47})
    b.box(u,y+.318,v+s*3.27,25,.323,3.425,bone)
    for(let j=-3;j<=3;j++){
      b.box(u+j*2.25,y+2.247,v+s*4.874,.129,3.746,.122,steel)
      p.person(u+j*2.25+.859,y+.479,v+s*2.663,s*1.56)
    }
    b.box(u,y+4.23,v+s*3.347,14.693,.332,3.489,white)
    b.box(u,y+4.035,v+s*2.014,14.2,.149,.235,0xffdf83,-1)
    b.box(u,y+3.742,v+s*4.869,14.3,.771,.23,paint)
    if(trolley)for(const k of [-1,1])b.box(-6.5,y+5.66,v+.452*k,141,.045,.061,steel)
  }
  if(trolley)for(let u=-71;u<63;u+=13.54){
    b.cylinder(u,y+3,58,.122,6,steel,.089,6)
    b.box(u,y+5.84,51, .13,.165,14.144,steel)
  }
  for(let j=-6;j<=5;j++){
    p.tree(j*10.818,y+.217,62,6.776)
    p.lamp(j*10.818,y+.219,39)
  }
  cityRow(p,55,72,y,17,Math.PI,7.57)
}

