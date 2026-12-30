import type {Station} from '../core/network.ts'
import {TAU} from '../core/math.ts'
import {Batch,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {inscription} from './southHalls.ts'
import {stands,wayfinding} from './studentCities.ts'
import {clock,gothic} from './architecture.ts'

const steel=0x334c58,cream=0xefeadc,stone=0xcbbb9e,glass=0x305466
const burgundy=0x902c44,marine=0x1f4265,teal=0x476963

// The cross-platform lifts are at the west end. The six column positions
// leave the benches, departure boards and station names in the centre clear.
export function capitalRoof(st:Station,b:Batch,z:number,gl?:Batch){
  const lux=st.code==='LUX',midi=st.code==='BFBMZ'
  if(!lux&&!midi&&st.code!=='BFBN')return false
  if(lux&&z< -10)return true
  const express=midi&&!st.annex&&z<0
  const trim=express?burgundy:lux?teal:midi?marine:0x617980
  const y=st.y+1.046,h=y+(lux?5.24:midi?5.274:4.86),x=express?1.685:0
  const reach=express?36.55:lux?30.7:33.82,w=express?3.075:lux?2.14:2.728
  const pitch=lux?-.47:midi?.714:.366
  const top=h+pitch
  b.box(x,h,z,reach*2,.296,.512,trim)
  for(const k of [-1,1]){
    const v=z+k*w
    b.box(x,top,v,reach*2,.314,.183,trim)
    b.box(x,top+.121,v,reach*2+.035,.079,.207,cream)
    const pane=(u:number,n:number):Pt=>[x+reach*u,h+pitch*n,z+k*w*n]
    b.face(pane(-1,0),pane(1,0),pane(1,.558),pane(-1,.558),lux?0x698581:0xb8c3c4)
    if(gl)gl.face(pane(-1,.558),pane(1,.558),pane(1,1),pane(-1,1),0x91b9c7)
    else b.face(pane(-1,.558),pane(1,.558),pane(1,1),pane(-1,1),0x86a7b2)
    if(!gl)continue
    b.box(x,h+.558*pitch,z+k*.558*w,reach*2,.136,.146,steel)
    for(let i=-8;i<=8;i++){
      b.beam(pane(i/8,0),pane(i/8,1),.101,cream)
      if(i<8&&i%2===0)b.box(x+(i+.7)*reach/8,h+.36*pitch-.157,z+k*w*.36,4.43,.098,.115,0xfff2cb,-.92)
    }
  }
  for(const u of gl?[-28.94,-17.37,-4.219,4.219,17.37,28.94]:[-28.94,-4.219,28.94]){
    b.box(u,(h+y)*.5,z,.226,h-y,.239,trim)
    if(!gl)continue
    b.box(u,y+.33,z,.35,.66,.369,steel)
    for(const k of [-1,1]){
      b.beam([u,h-1.136,z],[u,h+pitch*.871,z+k*w*.871],.127,trim)
      b.beam([u,h,z],[u,top,z+w*k],.145,steel)
      if(lux)b.beam([u,h-.853,z],[u+k*1.117,h,z],.092,trim)
    }
  }
  return true
}

// The city-facing elevations are visible from the streets behind the
// station. These deliberately follow the massing of the removable shells.
export function cityDoors(st:Station,b:Batch,p:Props){
  const north=st.code==='BFBN',midi=st.code==='BFBMZ',central=st.code==='BFBCL'
  const y=st.ground, z=central?-42.908:midi||north?-33.453:-39.153
  const lux=st.code==='LUX',dx=lux?-1.153:0
  const col=central?0xae9368:north?marine:burgundy
  const half=central?13:midi||north?12:3
  const h=central?18.64:midi||north?13:16.71
  b.at(dx,y,z,Math.PI,()=>{
    for(let j=-half;j<=half;j++){
      const u=j*2.988
      if((midi&&j>5)||(north&&j<=-7&&j>=-10))continue
      b.box(u,2.256,.111,2.59,4.413,.283,glass,.501)
      b.box(u,2.179,.273,.092,4.336,.094,cream)
      b.box(u,3.461,.266,2.6,.13,.1,cream)
      b.box(u+1.432,2.358,.124,.269,4.798,.527,stone)
      if(lux)continue
      if(central&&Math.abs(j)>4){
        for(let i=0;i<4;i++){
          const h=6.871+i*2.972
          b.box(u,h,.135,1.853,2.174,.262,glass,.23+.194*Math.sin(j*3.44+i*1.9))
          b.box(u,h,.301,.092,2.156,.113,stone)
          b.box(u,h+.352,.295,1.87,.082,.117,cream)
          b.box(u,h-1.084,.237,2.091,.211,.492,cream)
        }
        continue
      }
      b.box(u,h*.5+2.782,.092,2.379,h-6.617,.277,glass,.207+.25*Math.cos(j*7.345)**2)
      for(let i=0;i<=(central?4:2);i++)b.box(u,6.801+i*(central?2.4:2.22),.259,2.407,.126,.133,cream)
      if(Math.abs(j)<=4&&central)b.box(u,11.587,.257,.134,11.871,.153,cream)
      if(central&&Math.abs(j)<5)b.box(u,17.106,.328,1.659,1.352,.419,stone)
    }
    const span=central?30.037:midi||north?28.383:21.622
    b.box(0,4.959,2.287,span,.437,4.974,cream)
    b.box(0,5.264,4.662,span+.094,1.246,.412,col)
    b.box(0,4.683,4.472,span-.64,.11,.217,0xffe7b6,-1.22)
    for(const k of [-1,1])for(const i of [5.923,span/2-1.281]){
      b.cylinder(i*k,2.44,3.824,.21,4.85,central?stone:steel,.214,8)
      b.box(i*k,.368,3.824,.602,.736,.589,stone)
      b.beam([i*k,3.738,3.824],[i*k,4.692,1.125],.151,steel)
    }
    if(central){
      clock(b,0,14.971,.552,1.875,p)
      for(let i=-4;i<=4;i++){
        b.box(i*2.988,17.234,.623,1.382,1.055,.182,0xad8454)
        b.ring(i*2.988,17.232,.727,.373,.103,0xf4d790,6)
      }
    }
    if(lux){
      // The city-side fanlight follows the semicircle in the stone gable.
      b.box(0,12.091,.284,21.84,13.472,.417,0xcda878)
      gothic(b,0,8.092,.611,13.734,4.044,cream,.522)
      for(let j=-7;j<=7;j++){
        const u=j*.898,h=4.074+Math.sqrt(6.85**2-u*u)
        b.box(u,6.044+h*.5,.743,.111,h,.14,0x88988f)
        b.box(u,7.653,.719,.689,1.488+.58*Math.sin(j*.72),.127,[0x9e603b,0x598b9c,0xb79442][(j+9)%3],.567)
      }
      b.box(0,10.115,.766,13.911,.212,.136,0x809589)
      for(let j=0;j<=8;j++){
        const a=Math.PI*j/8
        b.beam([0,10.152,.819],[6.212*Math.cos(a),10.152+6.212*Math.sin(a),.819],.113,0xc8b482)
      }
      b.ring(0,10.184,.916,.614,.618,0xc79c4d,12,.327)
      for(const k of [-1,1]){
        b.face([0,18.658,.493],[k*10.953,18.658,.493],[0,22.019,.493],null,0xd9b87e)
        b.beam([0,22.204,.611],[k*11.18,18.759,.611],.537,cream,.744)
        for(const i of [8.49,10.442]){
          b.box(k*i,12.183,.707,.628,13.416,.827,cream)
          b.box(k*i,18.882,.707,1.042,.637,1.134,stone)
          b.cylinder(k*i,19.773,.69,.537,1.19,cream,.247,7)
        }
      }
      clock(b,0,19.509,.723,1.116,p)
    }
    if(north){
      b.box(0,13.948,0,13.743,1.972,.765,stone)
      b.box(0,14.959,.035,14.063,.263,1.134,cream)
      b.ring(0,14.028,.534,1.668,1.67,marine,20)
      b.ring(0,14.028,.568,1.359,1.366,cream,20,.292)
      for(const x of [-5.475,-4.717,4.717,5.475])b.box(x,14.018,.437,.346,2.027,.147,cream)
      b.box(0,12.731,.288,77.832,.478,.407,cream)
      for(let i=-5;i<=5;i++){
        b.box(i*2.988,9.206,.312,.18,6.852,.366,stone)
        b.box(i*2.988,12.824,.375,.438,.581,.537,cream)
      }
      for(const x of [-31.826,30.988])b.box(x,5.041,.641,12.129,.428,1.312,stone)
    }
    if(midi){
      for(let i=-13;i<=13;i++){
        const u=i*1.077
        b.beam([u,5.63,.341],[u,7.068,4.715],.104,cream)
        b.beam([u,7.068,4.715],[u,5.682,4.709],.101,steel)
      }
      b.box(0,7.041,4.715,28.259,.21,.263,cream)
      b.box(0,8.712,.36,14.146,2.246,.193,0x1a2f4a)
      for(let i=0;i<7;i++){
        const u=22.302+i*1.344
        b.box(u,8.171,2.182,.757,16.18,.248,glass,.182)
        b.box(u+.511,8.171,2.248,.179,16.202,.307,cream)
      }
      b.box(26.31,5.287,2.742,9.871,.453,1.727,marine)
    }
  })
  const label=central?'BRUXELLES-CENTRAL   ·   BRUSSEL-CENTRAAL':midi?'BRUXELLES-MIDI   ·   BRUSSEL-ZUID':north?'BRUSSEL-NOORD   ·   BRUXELLES-NORD':'G A R E   ·   L U X E M B O U R G'
  inscription(p,label,dx,y+5.264,z-4.882,half===3?17.78:25.228,1.173,central?'#ac8953':north?'#1f4265':'#902c44','#fff6da',Math.PI)
  if(midi)inscription(p,'✦   Eurostar    ·    London',0,y+8.712,z-.47,14,2.104,'#1a2f4a','#ffe491',Math.PI)
  if(north)inscription(p,'B',0,y+14.051,z-.613,1.787,1.846,'#efeadc','#1f4265',Math.PI)
  if(central)jonctionSquare(b,p,y)
}

// The two eastern tracks are underground. Keep the inspection cut over the
// western four open and carry a low pedestrian garden over the second bore.
function jonctionSquare(b:Batch,p:Props,y:number){
  const z=37.45
  b.box(0,y-.069,z,110.83,.431,33.649,0xb7ac9a)
  for(let j=-13;j<=13;j++)b.slab(j*4.12,y+.151,z,.067,33.64,0x978c80)
  for(let j=-3;j<=3;j++)b.slab(0,y+.155,z+j*4.34,110.41,.061,0x978c80)
  for(const k of [-1,1]){
    const x=22.658*k
    for(const side of [-1,1]){
      const u=z+side*9.724
      b.box(x,y+.414,u,28.757,.526,6.541,0x8c8775)
      b.box(x,y+.691,u,28.134,.178,5.996,0x80984e)
      for(let j=-3;j<=3;j++){
        const t=x+j*3.862
        b.box(t,y+.916,u-side*2.156,3.723,.371,.748,j%2?0xb14046:0xe6af39)
        if(j%2)p.shrub(t,y+.759,u,.937)
        else p.tree(t,y+.747,u,4.634+.422*j,j?'park':'pink')
      }
      p.lamp(x+k*16.316,y+.153,u)
    }
    stands(b,p,k*46.217,y+.168,z-8.663,18)
    stands(b,p,k*46.217,y+.168,z+8.663,18)
    for(let j=0;j<6;j++)p.person(k*(6.842+j*7.832),y+.167,z+Math.sin(j*5.465)*3.761,j*4.22)
  }
  // Glazed entrance lantern and deep blue Métro marker.
  b.box(0,y+1.771,z,8.11,3.293,6.34,glass,.468)
  b.box(0,y+3.478,z,9.537,.312,7.364,steel)
  for(let i=-2;i<=2;i++)for(const k of [-1,1]){
    b.box(i*1.937,y+1.782,z+k*3.177,.136,3.313,.172,cream)
    b.box(i*1.911,y+3.724,z+k*1.486,1.736,.195,2.779,0x80a3a6)
  }
  b.box(0,y+4.619,z,2.311,2.212,1.227,0x193c75)
  for(const k of [-1,1])inscription(p,'M',0,y+4.63,z+k*.632,2.14,2.077,'#193c75','#fcf8f0',k<0?Math.PI:0)
  wayfinding(b,p,9.211,y+.175,z+2.11,'Centraal   ·   Central','Métro  1   5    →')
}

// Lower LOD retains the skyline and the location of the station entrance.
export function capitalSilhouette(st:Station,b:Batch){
  const y=st.ground
  if(st.code==='BFBCL'){
    for(let j=-4;j<=4;j++){
      const u=j*9.07,d=14.53+.00385*u*u
      b.box(u,y+9.339,-42.86+d/2,9.12,18.689,d,0xcfbf9c)
      b.box(u,y+9.12,-42.772+d,7.631,6.76,.247,glass,.45)
    }
    b.box(0,y+5.381,-25.225,37.199,1.034,6.786,cream)
  }else if(st.code==='LUX'){
    b.box(0,y+6.172,-29.628,76,12.361,12.765,0xd8b688)
    b.box(-1.11,y+10.216,-30.261,23.2,20.467,18.71,0xd8b688)
    b.extrudeX(-13,10.73,[[y+17.376,-39.75],[y+22.617,-35.79],[y+23.024,-30.26],[y+22.617,-24.65],[y+17.376,-20.78]],steel)
    b.box(-17.721,y+13.618,-26.847,7.226,27.389,8.36,stone)
    b.cylinder(-17.72,y+31.321,-26.847,5.269,10.36,teal,.286,6)
    b.box(-1.642,y+6.532,-18.219,86,.294,8.7,0x92b8ba)
    rotundas(b,y)
  }else if(st.code==='BFBMZ'||st.code==='BFBN'){
    const midi=st.code==='BFBMZ'
    b.box(0,y+6.48,-27.912,78.541,13.026,11.028,stone)
    b.box(0,y+8.96,-22.45,77,4.722,.471,glass,.456)
    b.box(0,y+6.571,-20.988,80.412,.839,4.57,midi?burgundy:marine)
    if(midi){
      b.box(-26.312,y+8.639,-31.335,9.688,17.398,8.589,stone)
      b.box(-26.312,y+36.728,-31.335,17.832,41.632,12.913,0x5c7a88)
      for(let j=0;j<=15;j++)b.box(-26.312,y+18.32+j*2.651,-31.335,18.154,.654,13.231,cream)
    }else{
      b.box(25.563,y+18.691,-30.54,9.743,37.421,10.64,stone)
      b.ring(25.563,y+31.767,-25.12,3.459,3.459,cream,12)
    }
  }else return false
  return true
}

// Two former locomotive roundhouses on the Bonnevoie side. The high
// clerestory and the saw-tooth rhythm remain readable at approach distance.
export function rotundas(b:Batch,y:number,p?:Props){
  const z=88.1
  b.box(0,y-.059,z,65.47,.277,34.86,0xbcae9c)
  for(const k of [-1,1]){
    const x=16.227*k,n=20
    b.cylinder(x,y+3.316,z,13.307,6.696,0xae744d,13.303,n)
    b.cylinder(x,y+7.781,z,13.863,2.39,k<0?0x536568:0x746f63,6.341,n)
    b.cylinder(x,y+9.43,z,6.331,1.342,glass,6.335,n,.413)
    b.cylinder(x,y+10.887,z,6.833,1.894,steel,2.369,n)
    b.cylinder(x,y+11.863,z,2.555,.337,cream,2.511,n)
    if(!p)continue
    for(let j=0;j<n;j++)b.at(x,y,z,TAU*(j+.5)/n,()=>{
      b.box(0,3.49,13.208,3.357,5.214,.206,glass,.262+.252*Math.cos(j*9.61)**2)
      b.box(0,3.513,13.379,.11,5.196,.129,steel)
      for(const h of [2.92,4.963])b.box(0,h,13.369,3.394,.094,.136,steel)
      b.box(1.929,3.386,13.189,.32,6.727,.579,stone)
      b.box(0,6.393,13.262,4.236,.436,.61,stone)
      b.box(0,9.363,6.304,.159,1.224,.236,cream)
      b.beam([0,6.626,13.744],[0,9.036,6.328],.085,0x97a6a2)
      b.beam([0,9.963,6.836],[0,11.899,2.364],.093,0x839194)
    })
  }
  if(!p)return
  b.box(0,y+5.326,z,8.56,.341,8.621,steel)
  for(const k of [-1,1]){
    b.box(0,y+2.634,z+4.16*k,8.444,5.202,.168,glass,.43)
    for(let i=-2;i<=2;i++)b.box(i*1.415,y+2.633,z+4.267*k,.133,5.184,.11,cream)
    b.box(0,y+5.479,z+4.28*k,8.781,1.208,.33,0x2d3c43)
    inscription(p,'ROTONDES',0,y+5.497,z+4.459*k,7.974,1.106,'#2d3c43','#fef1dd',k<0?Math.PI:0)
    stands(b,p,23*k,y+.106,z-15.1,10)
    p.lamp(4*k,y+.103,z-12.92)
    for(let j=0;j<4;j++)p.person(k*(1.87+j*.506),y+.11,z-6.272-j*2.039,j*2.69)
  }
  wayfinding(b,p,-7.721,y+.169,z-15.63,'Rotondes  →','Bonnevoie   ·   Kultur',true)
}

