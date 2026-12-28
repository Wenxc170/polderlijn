import type {Station} from '../core/network.ts'
import {TAU} from '../core/math.ts'
import {Batch,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {clock,steppedRoof,gothic} from './architecture.ts'
import {inscription} from './southHalls.ts'
import {street,water,archBridge} from './streets.ts'
import {frontage} from './maisons.ts'

const slate=0x354855,copper=0x397473,sand=0xcc9c60,stone=0xf1d49c,iron=0x29545a,ivory=0xede5c9
const brass=0xeeb542,blue=0x365575,carbon=0x24364c
const {cos,sin}=Math

// The sandstone buildings have two different façades, one for the
// train windows, the other for passengers arriving from the town square.
function sandstone(b:Batch,x:number,y:number,z:number,w:number,d:number,h:number,count:number,light=false){
  b.box(x,y+h*.5,z,w,h,d,light?0xebc584:sand)
  b.box(x,y+.47,z,w+.42,1.014,d+.39,0x917d62)
  for(const level of [1.153,h*.641,h-.68,h-.1]){
    b.box(x,y+level,z,w+.26,.265,d+.292,light?0xf0dda8:0xe5c38c)
  }
  for(const k of [-1,1]){
    b.at(x,y,z+k*d/2,k===1?0:Math.PI,()=>{
      for(let i=0;i<count;i++){
        const pitch=(w-1.2)/count,u=pitch*(i-(count-1)/2)
        gothic(b,u,2.902,.036,pitch*.61,3.231,stone,.56)
        b.box(u,1.154,.09,pitch*.701,.224,.312,ivory)
        if(h>8){
          const mid=(5.91+h)*.5
          b.panel(u,mid,.024,pitch*.61,2.272,stone)
          b.panel(u,mid,.052,pitch*.538,2.087,0x355164,i%4?.77:.064)
          b.panel(u,mid,.068,.082,2.117,ivory)
        }
      }
      for(let j=0;j<h-.61;j+=.757)for(const s of [-1,1]){
        b.box(s*(w*.5-.267),j+.38,.046,j%1.51>.72?.887:.672,.693,.26,light?0xe0b778:0xaf804d)
      }
    })
  }
  b.box(x,y+h+.144,z,w+.87,.455,d+.92,slate)
  b.extrudeX(x-w*.5-.357,x+w*.5+.357,[[y+h+.29,z-d*.5-.376],[y+h+.29,z+d*.5+.376],[y+h+d*.259+.16,z]],slate)
  b.box(x,y+h+d*.259+.176,z,w+.925,.185,.47,copper)
  for(let j=-1;j<=1;j+=2)b.box(x+j*w*.314,y+h+d*.216,z-.873,.714,2.916,.787,0x966444)
}

function aachen(st:Station,b:Batch,gl:Batch,p:Props){
  const y=st.ground+.078
  sandstone(b,-23,y,-26.29,33,10.473,7.717,10)
  sandstone(b,24.4,y,-26.59,22.431,11.08,10.463,7)
  sandstone(b,-36.48,y,-26.15,9.32,12.554,11.15,3)
  const x=3.781,z=-26.71
  b.box(x,y+7.08,z,21.723,14.16,14.532,0xd4a468)
  b.box(x,y+14.181,z,22.323,.619,15.343,stone)
  b.extrudeX(x-11.377,x+11.377,[[y+14.48,z-7.823],[y+14.48,z+7.823],[y+17.773,z+1.41],[y+17.773,z-1.41]],slate)
  for(let j=-5;j<=5;j++){
    const u=x+j*2.184
    for(const k of [-1,1])b.beam([u,y+17.796,z+k*1.41],[u,y+14.49,z+k*7.83],.113,0x587374)
  }
  for(const k of [-1,1])b.at(x,y,z+k*7.313,k===1?0:Math.PI,()=>{
    for(let i=-2;i<=2;i++){
      const u=i*3.895
      gothic(b,u,7.623,.062,3.285,6.215,0xf0d49f,.88)
      for(const j of [-1,1])b.box(u+j*.56,8.05,.207,.111,7.31,.12,iron)
      b.box(u,2.314,.162,3.156,4.46,.242,iron)
      for(const j of [-1,1])b.box(u+j*.707,2.186,.292,1.277,3.827,.078,0x6d9698,.86)
    }
    for(let j=-3;j<3;j++){
      const u=(j+.5)*3.895
      b.box(u,5.625,.233,.712,11.224,.631,stone)
      for(const a of [.71,4.248,10.654])b.box(u,a,.369,.984,.436,.838,0xd4ad73)
    }
    b.box(0,4.867,.95,20.216,.529,2.44,iron)
    b.box(0,4.939,2.174,20.258,.197,.094,brass)
    for(let i=-7;i<=7;i++)b.box(i*1.324,13.343,.146,.571,.443,.351,stone)
    b.box(0,13.446,.258,3.742,2.266,.433,sand)
    clock(b,0,13.619,.539,1.265)
  })
  inscription(p,'AACHEN   HAUPTBAHNHOF',x,y+5.013,-17.183,16.217,1.177,'#25535a','#ffefcc')
  inscription(p,'AACHEN   HAUPTBAHNHOF',x,y+5.013,-36.239,16.217,1.177,'#25535a','#ffefcc',Math.PI)
  // Twin segmental roofs. The thin webs are open, not a dark solid shell.
  const track=st.y
  for(let i=-5;i<=5;i++){
    const u=i*8.06
    for(const v of [-18.928,0,18.928]){
      b.cylinder(u,track+3.996,v,.218,8.053,iron,.166,8)
      b.cylinder(u,track+7.49,v,.194,.902,copper,.519,8)
      for(const k of [-1,1])b.beam([u,track+5.431,v],[u+k*2.104,track+8.06,v],.131,iron)
    }
    for(const side of [-1,1]){
      const center=side*9.464
      const rib=(dx:number,j:number,h=0):Pt=>[u+dx,track+8.117+4.38*sin(j*Math.PI/16)+h,center-9.464*cos(j*Math.PI/16)]
      b.beam(rib(0,0),rib(0,16),.18,iron)
      for(let j=0;j<16;j++){
        b.beam(rib(0,j),rib(0,j+1),.14,copper)
        b.beam(rib(0,j,-.608),rib(0,j+1,-.608),.107,iron)
        b.beam(rib(0,j,j%2?0:-.608),rib(0,j+1,j%2?-.608:0),.062,iron)
        if(i<5){
          if(j%2===0)b.beam(rib(0,j),rib(8.06,j),.104,iron)
          const roof=j<4||j>11?b:gl
          roof.face(rib(0,j),rib(8.06,j),rib(8.06,j+1),rib(0,j+1),roof===b?0x568586:0xc4e8e3)
        }
      }
      b.box(u,track+7.985,center,3.468,.093,.186,0xffe08f,-1.348)
    }
  }
}

function dom(b:Batch,y:number,p:Props){
  b.at(-9,y,-77,-.213,()=>{
    const rock=0x978370,limestone=0xd8c7a1,roof=0x415f67
    // Carolingian octagon and sixteen-sided aisle, with the taller Gothic choir.
    b.cylinder(0,6,0,14,12,rock,14,16)
    b.cylinder(0,13.447,0,14.44,3.154,slate,10.39,16)
    for(const h of [1,10.706,12.034])b.cylinder(0,h,0,14.281,.493,limestone,14.281,16)
    for(let i=0;i<16;i++)b.at(0,0,0,(i+.5)*TAU/16,()=>{
      gothic(b,0,6.229,13.809,2.84,6.238,limestone,.667)
      b.box(2.629,6,13.803,.626,12,.986,0xad967a)
    })
    b.cylinder(0,18.143,0,10.836,11.841,rock,10.836,8)
    for(let i=0;i<8;i++)b.at(0,0,0,(i+.5)*TAU/8,()=>{
      for(let j=-1;j<=1;j++)gothic(b,j*2.477,19.288,10.114,2.081,4.402,limestone,.685)
      b.cylinder(4.052,19.751,10.213,.433,10.741,limestone,.451,6)
      b.box(0,23.247,10.147,8.371,.261,.624,limestone)
    })
    const ring=[[23.57,11.527],[24.824,10.73],[26.673,10.938],[29.798,10.358],[32.693,8.54],[34.574,5.663],[35.453,1.507]]
    for(let j=1;j<ring.length;j++){
      const [a,r]=ring[j-1],[c,s]=ring[j]
      b.cylinder(0,(a+c)/2,0,r,c-a,roof,s,8)
      for(let k=0;k<8;k++){
        const x=cos(k*TAU/8),z=sin(k*TAU/8)
        b.beam([x*r,a,z*r],[x*s,c,z*s],.229,0x779a94)
      }
    }
    b.cylinder(0,36.715,0,1.681,2.618,brass,1.551,8)
    b.cylinder(0,38.958,0,2.081,1.97,slate,.204,8)
    b.box(0,41.256,0,.235,3.536,.25,brass)
    b.box(0,41.663,0,2.08,.242,.225,brass)
    b.box(17,11.174,0,21.889,22.447,12.143,rock)
    b.extrudeX(7.174,28.69,[[22.321,-6.528],[22.321,6.528],[30.737,0]],roof)
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const x=10.656+i*3.948
      if(side>0)gothic(b,x,13.226,6.183,3.214,13.107,limestone,.914)
      b.box(x+1.94,10.53,side*6.104,.6,21.869,1.57,limestone)
      b.cylinder(x+1.94,23.427,side*6.159,.71,4.296,0xac976e,.063,5)
      b.beam([x+1.94,5.351,side*9.567],[x+1.94,14.566,side*6.133],.728,limestone)
    }
    b.box(-15,13,0,9.541,26,9.798,rock)
    for(const k of [-1,1]){
      b.cylinder(-15,15,k*5.475,1.818,30,rock,1.818,8)
      b.cylinder(-15,33,k*5.475,2.043,7.715,slate,.016,8)
      if(k===1)b.box(-15,25.241,0,10.337,.482,10.443,limestone)
      if(k>0)for(let j=-1;j<=1;j++)gothic(b,-15+j*2.49,20.017,4.973,1.914,4.02,limestone,.7)
    }
    b.cylinder(-15,34.13,0,6.465,18.826,slate,.125,8)
    b.cylinder(-15,44.267,0,.111,3.164,brass,.138,6)
    b.orb(-15,45.528,0,.341,.34,.34,brass)
  })
  for(let i=-3;i<=3;i++)p.lamp(i*7.15,y+.06,-53.1)
}

function lille(st:Station,b:Batch,gl:Batch,p:Props){
  const y=st.ground,h=st.y
  const cream=0xe8ede4,ink=0x326786,crimson=0xbc244d
  // Ribbon of glass behind a scalloped roof. Raised sidewalks link each island.
  const arc=(u:number,v:number,drop=0):Pt=>[u,y+13.39+1.991*cos((u+7.813)*TAU/39.462)+(v+27)*.163+drop,v]
  for(let i=0;i<56;i++){
    const u=i*1.728-48.384,d=u+1.728
    const near=arc(u,-17.983),far=arc(u,-36.117)
    b.face(near,far,arc(d,-36.117),arc(d,-17.983),cream)
    b.beam(near,arc(d,-17.983),.34,0xa4b9bb)
    b.beam(arc(u,-18,-.408),arc(d,-18,-.408),.124,cream,.114,-.618)
    b.beam(far,arc(d,-36.117),.36,ink)
    b.beam(near,far,.077,0x8aafb5)
    for(const v of [-19.62,-34.571]){
      const a=arc(u,v),q=arc(d,v)
      b.beam([u,y,v],a,.124,0x496c80)
      gl.face([u,y,v],[d,y,v],q,a,i%4?0x649cba:0x73afc1)
      b.box(u+.866,y+4.255,v,1.784,.159,.235,cream)
      b.box(u+.866,y+7.284,v,1.776,.086,.188,0xeae1ad,-.771)
    }
    if(i%4===0){
      b.beam(arc(u,-31),[u,y,-29],.434,cream)
      b.beam([u,y+5.014,-28.364],arc(u,-19),.247,cream)
      b.beam(arc(u,-19),arc(u,-34),.302,cream)
    }
  }
  b.box(0,y+4.275,-27.153,96.448,.384,14.52,0x54747b)
  b.box(0,y+.781,-27.219,96.486,1.729,14.109,0x949e9d)
  for(const x of [-29.751,20.763]){
    b.box(x,h+7.787,-1.281,6.782,.611,40.306,0x668692)
    for(const side of [-1,1]){
      const u=x+side*3.351
      gl.box(u,h+9.376,-1.214,.11,3.024,40.414,0x77c1d5)
      b.box(u,h+9.077,-1.302,.141,.102,40.311,cream)
      for(let j=-5;j<=5;j++)b.box(u,h+9.38,j*3.74,.121,3.168,.118,cream)
    }
    for(const v of [-16.113,-7.07,7.07,16.113]){
      b.box(x,h+4.416,v,3.127,6.885,2.316,ink)
      b.box(x,h+5.274,v+1.184,2.912,4.287,.112,0x7faec0,.321)
      b.box(x,h+2.231,v+1.253,1.431,2.311,.091,0x496172)
      for(const k of [-1,1])b.box(x+k*1.588,h+4.421,v,.262,6.968,2.787,cream)
    }
    b.box(x,h+11.063,-1.266,7.994,.376,41.114,cream)
    b.box(x,h+11.09,19.332,8.317,.489,.294,crimson)
    b.box(x,h+9.265,18.973,6.866,3.236,.326,ink)
    clock(b,x,h+9.356,19.239,1.481,p)
  }
  for(const side of [-1,1]){
    const v=side*7.034
    for(let j=-5;j<6;j++){
      const x=8.27*j
      if(Math.abs(x+30)<5||Math.abs(x-20.76)<5)continue
      b.cylinder(x,h+3.305,v,.112,4.508,ink,.094,7)
      for(const k of [-1,1])b.beam([x,h+4.067,v],[x,h+5.931,v+k*2.074],.114,ink)
    }
    for(const k of [-1,1]){
      b.beam([-44,h+5.928,v+k*2.229],[44,h+5.928,v+k*2.229],.13,ink)
      b.beam([-44,h+5.709,v+k*1.73],[44,h+5.709,v+k*1.73],.063,ivory,.112,-.931)
      gl.face([-44,h+5.407,v],[44,h+5.407,v],[44,h+5.928,v+k*2.281],[-44,h+5.928,v+k*2.281],0xcdecee)
    }
  }
  inscription(p,'LILLE   EUROPE',-9.543,y+9.871,-19.261,17.339,1.856,'#293b6b','#f3f5f4')
  inscription(p,'LILLE   EUROPE',-9.543,y+8.373,-34.91,18.113,1.913,'#293b6b','#ffffff',Math.PI)
}

// Slender piers, a cantilever across the concourse and a tapered corner.
function euralille(b:Batch,y:number,p:Props){
  b.at(-19,y,-59.7,.021,()=>{
    for(const u of [-19,9,18]){
      b.box(u,10.575,1.431,3.644,21.21,11.763,0x9da6a8)
      for(const k of [-1,1])b.box(u+1.48*k,10.47,7.457,.36,20.962,.48,0xd2d5d2)
    }
    const slab=(i:number)=>{
      const t=Math.max(0,Math.min(1,(i-4)/4))
      return [-25.128+t*29.66,21.059+t*1.835,20.324+i*2.272,8.711+Math.max(0,i-6)*.276]
    }
    for(let i=0;i<21;i++){
      const [l,r,h,f]=slab(i),[l1,r1,H,F]=slab(i+1)
      for(const side of [-1,1]){
        const a=(x:number,h:number,z:number):Pt=>[x,h,z*side]
        b.face(a(l,h,f),a(r,h,f),a(r1,H,F),a(l1,H,F),side>0?0x387897:blue,.063)
        b.beam(a(l,h,f+.04),a(r,h,f+.04),.18,0x8bb6c0)
        const num=Math.max(1,Math.round((r-l)/1.716))
        const at=(j:number,h:number)=>{
          const t=(h-(20.324+i*2.272))/2.272
          return a((l+(l1-l)*t)*(1-j/num)+(r+(r1-r)*t)*(j/num),h,f+(F-f)*t+.068)
        }
        for(let j=0;j<num;j++){
          b.beam(at(j,h),at(j,H),.068,0x20496e)
          if(p.rng.next()<.211)b.face(at(j+.08,h+.23),at(j+.918,h+.23),at(j+.918,H-.43),at(j+.08,H-.43),0x80adb2,.965)
        }
      }
      for(const [v,w] of [[l,l1],[r,r1]]){
        b.face([v,h,f],[v,h,-f],[w,H,-F],[w,H,F],v===l?0x73a4b9:0x22526e)
        b.beam([v,h,f],[v,h,-f],.175,0x9cb9c2)
        for(let j=-3;j<=3;j++)b.beam([v,h,f*j/4],[w,H,F*j/4],.092,0x366283)
      }
    }
    b.box(-2.078,20.191,0,46.491,.644,17.983,carbon)
    b.box(13.746,68.154,0,18.702,.638,26.172,0x9ebfc8)
    b.box(13.864,69.33,0,12.759,1.81,20.228,0x4c7088)
    b.box(17.254,72.818,-7.775,.198,7.826,.192,ivory)
    b.orb(17.254,76.781,-7.775,.228,.32,.234,0xfd4f49,6,4,-2)
  })
  b.at(39.61,y,-59.91,-.283,()=>{
    b.cylinder(0,23,0,9.338,46,0x635f61,9.354,24)
    for(let j=0;j<16;j++){
      b.cylinder(0,4.11+j*2.721,0,9.84,2.041,0x76949d,9.84,24,.11)
      b.cylinder(0,4.96+j*2.721,0,10.143,.541,0xd8d8ce,10.143,24)
    }
    b.box(12.121,15,0,18.642,29.92,11.18,0xa2afb2)
    for(let j=0;j<10;j++)b.box(12.51,j*2.61+4.177,0,18.73,1.99,11.394,0x48758a,j%3?.412:.067)
    for(let i=0;i<9;i++)b.box(4.161+i*2.133,15.35,5.743,.143,29.222,.215,0xd1d6db)
    b.box(12.417,30.31,0,19.913,.792,12.089,ivory)
  })
}

function thionville(st:Station,b:Batch,p:Props){
  const y=st.ground+.078
  sandstone(b,-.967,y,-27.875,64,10.846,7.68,19,true)
  sandstone(b,-1.24,y,-27.113,17.477,14.283,11.608,5,true)
  for(const k of [-1,1]){
    const x=-.957+k*26.747
    sandstone(b,x,y,-27.149,11.927,13.729,k===1?9.948:10.32,3,true)
    steppedRoof(b,x,y+11.28,-27.149,11.95,13.941,4.162,slate)
    for(let j=0;j<4;j++){
      const u=-1.138+k*(10.238+4.138*j)
      b.box(u,y+2.39,-20.118,.14,4.584,.178,iron)
      for(const s of [-1,1])b.beam([u,y+3.501,-20.118],[u+s*1.406,y+4.637,-20.118],.107,iron)
    }
    b.box(-1.138+k*16.006,y+4.725,-21.284,14.42,.343,3.982,0x608077)
  }
  b.box(-1.257,y+12.318,-19.804,3.67,2.49,.318,stone)
  clock(b,-1.257,y+12.437,-19.552,1.34,p)
  inscription(p,'THIONVILLE',-1.258,y+5.85,-19.828,11.655,1.216,'#214376','#ffffff')
  inscription(p,'THIONVILLE',-1.258,y+5.85,-34.357,11.655,1.216,'#214376','#ffffff',Math.PI)
}

function moselle(b:Batch,y:number,p:Props,w:Batch){
  const z=-69.08
  const [lo,hi]=p.bank!(-122,121,z,0,24.36)
  if(hi-lo>32){
    water(b,w,lo,hi,z,24.36,y)
    p.boat(lo,hi,z,y+.149,0,false,11)
    for(const x of [-44,57])if(x>lo+6&&x<hi-6)archBridge(b,x,y,z,6.489,27.64,Math.PI/2)
  }
  const wall=0xb8885d
  b.at(-2.8,y,-94.486,0,()=>{
    b.cylinder(0,8.551,0,9.693,17.132,wall,9.614,14)
    for(const h of [1.033,4.134,11.261,16.971])b.cylinder(0,h,0,9.957,.587,0xe1ba81,9.923,14)
    b.cylinder(0,19.922,0,10.31,5.716,slate,.543,14)
    b.cylinder(0,23.742,0,.091,2.072,brass,.134,6)
    for(let j=0;j<14;j++)b.at(0,0,0,j*TAU/14,()=>{
      for(const h of [6.188,13.44]){
        b.box(0,h,9.446,.967,1.875,.226,stone)
        b.box(0,h,9.593,.384,1.436,.13,0x413530,.371)
      }
      b.box(0,16.919,9.506,1.17,1.19,.644,0xd5ad78)
    })
    for(const k of [-1,1]){
      b.box(k*24.943,3.216,0,33.991,6.631,4.228,0xc19467)
      for(let j=0;j<15;j++)b.box(k*(10.253+2.049*j),6.814,.269,1.286,.972,3.985,0xe9b983)
      if(k===-1)continue
      b.box(28,9.343,-7.59,19.06,18.843,10.487,0xdabc8f)
      steppedRoof(b,28,18.88,-7.591,19.315,10.734,5.792,slate)
      for(let i=0;i<6;i++)gothic(b,20.117+3.131*i,12.66,-2.315,1.744,4.963,stone,.874)
    }
  })
  frontage(p,'lux',-112,-92.13,y,8)
  frontage(p,'lux',53.032,-92.13,y,8)
}

export function gatewayHall(st:Station,b:Batch,glass:Batch,p:Props){
  if(st.code==='DAH')aachen(st,b,glass,p)
  else if(st.code==='FLE')lille(st,b,glass,p)
  else if(st.code==='FTH')thionville(st,b,p)
  else return false
  return true
}

export function gatewayTown(st:Station,b:Batch,w:Batch,p:Props,front:number){
  const y=st.ground,code=st.code
  const style=code==='DAH'?'guild':code==='FTH'?'lux':'brabant'
  if(code==='FTH')moselle(b,y,p,w)
  else{
    const domplatz=code==='DAH'
    if(domplatz){
      b.box(-10,y+.016,-74.168,70,.263,46.271,0xb6aea2)
      dom(b,y+.155,p)
    }else euralille(b,y,p)
    for(const k of [-1,1]){
      const n=domplatz?k<0?11:13:9
      const start=k<0?-132:(domplatz?29.07:66.12)
      frontage(p,style,start,-58.318,y,n)
      frontage(p,style,start,-83.279,y,n)
      const end=start+7.369*n
      street(b,p,start-4.75,end-1,-70.784,y,0,false,false)
    }
    if(!domplatz)frontage(p,'guild',-46.124,-86.139,y,15)
  }
  for(const side of [-1,1]){
    const start=side===1?127.112:-61.118
    frontage(p,style,start,front+3.317,y,9,Math.PI)
    for(let j=0;j<4;j++)p.tree((38.283+j*9.21)*side,y,front+10.728,5.718,j%2?'pink':'park')
  }
}

