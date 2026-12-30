import {TAU} from '../core/math.ts'
import type {Station} from '../core/network.ts'
import type {Props} from './props.ts'
import {Batch} from './kit.ts'
import {clock,gothic,steppedRoof} from './architecture.ts'
import {pennant,inscription} from './southHalls.ts'

const pale=0xe6dec8,buff=0xc3ab89,silver=0xacb6b9,steel=0x293942,ink=0x193654,glass=0x294f61
const gold=0xe9b543,slate=0x45505e,white=0xf5efe4
function centre(st:Station,b:Batch,p:Props){
  const y=st.ground,limestone=0xcdbf9c
  const arch=(x:number)=>-28.35+.00385*x*x
  // Horta's concave entrance is sampled along its tangent. The side wings
  // complete the triangular plan, the removable roof reveals the tracks.
  for(let j=-13;j<=13;j++){
    const x=j*3.033,z=arch(x)
    const length=42.792+z
    b.box(x,y+9.335,z-length/2-.32,3.066,18.65,length-.46,limestone)
    b.at(x,y,z,Math.atan(.0077*x),()=>{
      b.box(0,9.39,-.997,3.206,18.763,1.984,limestone)
      b.box(0,2.52,-.029,3.199,5.051,.106,Math.abs(j)<6?steel:buff)
      for(const h of [5.061,13.682,16.446,18.724])b.box(0,h,.146,3.226,.212,.421,pale)
      if(Math.abs(j)<=5){
        b.box(0,2.317,.101,2.68,4.453,.259,glass,.769)
        b.box(0,8.94,.047,2.369,7.041,.26,ink,.587)
        for(let i=-1;i<=1;i++)b.panel(.697*i,8.839,.211,.066,6.827,silver)
        for(let i=0;i<3;i++)b.panel(0,7.185+i*1.843,.219,2.374,.083,silver)
        if(j%3===0)b.box(0,14.774,.236,1.281,1.948,.497,buff)
      }else{
        for(let i=0;i<4;i++){
          const d=2.367+3.283*i
          b.box(0,d,.063,1.884,2.222,.228,glass,p.rng.next()*.682)
          b.panel(0,d+.315,.194,1.817,.096,buff)
          b.panel(0,d,.201,.12,2.21,buff)
          b.box(0,d-1.197,.169,2.226,.165,.431,pale)
        }
      }
      b.box(0,17.636,.088,2.336,1.667,.117,steel,.251)
      b.box(0,18.958,-.862,3.268,.477,2.731,0x696861)
    })
  }
  for(const k of [-1,1]){
    // Masses at each side of the recessed doors include four stone supports.
    for(const i of [6.376,14.958]){
      b.box(k*i,y+2.679,-24.454,.883,5.411,1.134,pale)
      b.box(k*i,y+.622,-24.46,1.021,1.274,1.281,buff)
    }
    const x=k*35.461
    b.box(x,y+10.531,-35.05,11.779,21.226,12.25,limestone)
    b.box(x,y+21.243,-35.029,12.323,.417,12.866,pale)
    pennant(b,x,y+21.452,-32.475,false,1.138)
  }
  b.box(0,y+5.298,-25.229,37.196,.849,6.775,pale)
  b.box(0,y+5.689,-25.231,37.285,.103,6.883,steel)
  b.box(0,y+5.641,-21.956,36.678,1.198,.326,0x8c765e)
  inscription(p,'BRUXELLES  CENTRAL',-9.8,y+5.682,-21.766,16.524,1.061,'#876b4b','#fff9de')
  inscription(p,'BRUSSEL  CENTRAAL',9.8,y+5.682,-21.766,16.524,1.061,'#876b4b','#fff9de')
  b.box(0,y+6.239,-21.854,2.86,2.053,.435,buff)
  clock(b,0,y+6.483,-21.551,1.119,p)
  for(let j=-1;j<=1;j++)b.box(j*12.841,y+4.865,-23.005,10.444,.142,.169,0xffdf9f,-1.321)
  for(let i=0;i<17;i++)p.person(p.rng.range(-14.591,14.862),y+.117,p.rng.range(-26.634,-20.871),p.rng.range(0,TAU))
  // Compress the walk to the Grand-Place into a few blocks.
  townHall(b,p,-54.67,y,-64.443)
}
function townHall(b:Batch,p:Props,x:number,y:number,z:number){
  b.at(x,y,z,0,()=>{
    const ivory=0xe5d4ae
    for(const k of [-1,1]){
      const count=k===1?10:7,w=count*2.541,u=(w/2+4.491)*k
      b.box(u,8.096,0,w,16.192,10.727,ivory)
      b.at(u,0,-5.409,Math.PI,()=>{
        for(let j=0;j<count;j++){
          const x=(j-(count-1)/2)*2.541
          for(const h of [2.521,7.424,12.527])gothic(b,x,h,.058,1.672,3.28,white,j%3?.544:.213)
        }
      })
      b.extrudeX(u-w/2-.361,u+w/2+.361,[[16.15,-5.788],[23.965,.458],[16.15,5.777]],slate)
      for(const h of [4.827,9.944,15.405,16.175])b.box(u,h,0,w+.491,.42,11.416,0xbca783)
      for(let j=0;j<count;j++){
        const a=k*(5.767+j*2.541)
        for(let i=0;i<3;i++)gothic(b,a,1.849+i*5.229,5.418,2.013,3.228,white,p.rng.range(.107,.774))
        b.box(a+k*1.236,8.49,5.479,.411,16.828,.774,pale)
        b.cylinder(a+k*1.236,17.931,5.519,.359,2.483,pale,.034,6)
        if(j%2===0){
          b.box(a,18.762,4.19,1.487,2.105,2.519,ivory)
          b.panel(a,18.809,5.466,.986,1.383,steel,.754)
          steppedRoof(b,a,19.951,4.358,1.849,2.368,2.22,slate)
        }
      }
      b.box(k*(w+4.453),8.663,-.214,2.467,17.364,11.441,pale)
      steppedRoof(b,k*(w+4.453),17.502,-.215,3.492,11.697,7.691,slate)
    }
    b.box(0,14.453,.408,9.02,28.942,11.736,ivory)
    for(let j=0;j<5;j++){
      const a=2.701+j*5.41
      for(const x of [-2.41,0,2.41])gothic(b,x,a,6.343,1.779,3.224,pale,.646)
      b.box(0,a+2.481,.433,9.725,.564,12.383,pale)
    }
    for(let j=0;j<3;j++){
      const h=28.969+j*5.152,r=4.712-.861*j
      b.cylinder(0,h+2.578,0,r,5.247,ivory,r-.37,8)
      b.cylinder(0,h,0,r+.374,.586,white,r+.581,8)
      for(let k=0;k<8;k++)b.at(0,0,0,(k+.5)*TAU/8,()=>{
        b.box(0,h+2.221,r*.904,.353*r,3.067,.244,ink,.338)
        b.box(0,h+2.372,r*.944,.168,3.379,.22,ivory)
        b.cylinder(r*.379,h+2.221,r*.938,.271,5.965,pale,.155,5)
        b.cylinder(r*.374,h+6.223,r*.941,.41,3.164,pale,.021,6)
      })
    }
    for(let j=0;j<5;j++){
      const r=2.932-j*.533
      b.cylinder(0,45.607+2.17*j,0,r,2.328,j%2?pale:ivory,r-.504,8)
      b.cylinder(0,44.353+2.17*j,0,r+.21,.25,0xa49376,r+.106,8)
    }
    b.cylinder(0,56.629,0,.246,4.605,gold,.149,7)
    b.orb(0,57.752,0,.347,.942,.365,gold,7)
    b.orb(0,58.759,0,.306,.344,.324,gold,7)
    b.beam([-.924,59.083,.23],[.93,57.478,-.029],.131,gold)
    b.face([0,58.663,.017],[1.417,59.717,-.054],[.615,57.954,0],null,gold)
  })
}
function terminal(st:Station,b:Batch,gl:Batch,p:Props){
  const north=st.code==='BFBN',accent=north?0x466375:0x942b33
  const y=st.ground
  b.at(0,y,-27.912,0,()=>{
    b.box(0,6.48,0,78.541,13.026,11.028,north?0xceb68b:0xd3cbbc)
    for(let j=-14;j<=14;j++){
      const u=j*2.641
      b.box(u,3.072,5.622,2.24,5.641,.308,glass,.518)
      b.box(u,9.43,5.603,2.276,4.429,.216,north?ink:glass,p.rng.range(.124,.812))
      for(const h of [8.474,9.849,11.122])b.panel(u,h,5.759,2.326,.106,silver)
      b.box(u+1.313,6.626,5.825,north?.444:.234,13.132,north?.782:.417,north?pale:silver)
    }
    b.box(0,13.165,0,79.506,.379,11.597,pale)
    b.box(0,6.577,6.926,80.414,.852,4.577,north?buff:accent)
    b.box(0,6.191,8.941,78.834,.147,.397,0xffe7be,-.688)
    if(north){
      b.box(25.563,18.689,-2.63,9.733,37.43,10.63,0xcfb994)
      for(let j=0;j<4;j++)b.at(25.563,0,-2.63,j*Math.PI/2,()=>{
        const z=j%2?5.021:5.443
        b.box(0,31.838,z,8.176,8.741,.467,0xc1a882)
        clock(b,0,31.773,z+.298,3.463,j===0?p:undefined)
        for(const k of [-1,1]){
          for(let i=0;i<4;i++)b.box(k*(i*1.074+.616),19.587,z,.612,13.539,.346,ink,.23)
          b.box(k*4.483,20.056,z,.412,35.553,.7,pale)
        }
      })
      b.box(25.563,37.513,-2.632,10.738,.843,11.472,pale)
      b.box(25.563,38.634,-2.632,8.2,1.804,9.221,0xb2a483)
      pennant(b,25.563,39.551,-2.632)
    }else{
      // The South Tower rises from its central service core.
      b.box(-26.312,8.639,-3.423,9.688,17.398,8.589,0xbab6ae)
      for(let j=0;j<15;j++){
        const v=17.212+j*2.651
        b.box(-26.312,v,-3.423,17.832,2.722,12.913,0x5c7a88,p.rng.range(.05,.25))
        b.box(-26.312,v+1.115,-3.423,18.149,.59,13.227,0xdad9cf)
      }
      for(let j=-4;j<=4;j++)b.box(-26.312+j*1.956,36.308,3.148,.126,39.896,.13,0xb4b7ad)
      b.box(-26.312,56.951,-3.423,18.543,2.862,13.084,0xc6c7c7)
      b.box(-26.312,59.427,-3.423,7.857,2.44,7.37,steel)
      b.cylinder(-26.312,63.562,-3.423,.17,6.777,silver,.116)
      b.orb(-26.312,67.021,-3.423,.206,.203,.263,0xff4632,6,3,-2.61)
      for(let j=0;j<17;j++){
        const x=j*4.999-40
        if(j<16)gl.face(b.transform(x,7.959,6),b.transform(x+5,7.959,6),b.transform(x+5,9.414,11.923),b.transform(x,9.414,11.923),0xbad4d3)
        b.beam([x,7.947,6],[x,9.415,11.972],.183,white)
        b.beam([x,9.416,11.963],[x,7.047,8.827],.152,silver)
      }
      b.box(0,9.427,11.966,80.366,.342,.313,white)
    }
  })
  const dest=north?'BRUXELLES-NORD   ·   BRUSSEL-NOORD':'BRUXELLES-MIDI   ·   BRUSSEL-ZUID'
  inscription(p,dest,0,y+6.697,-18.668,29.627,1.517,north?'#21425c':'#8c2334','#fff6da')
}
function europe(st:Station,b:Batch,p:Props){
  const y=st.ground
  if(st.code==='BFBCO'){
    b.box(0,y+7.364,-23.549,33.5,14.927,17.352,0xc9b694)
    for(let j=-5;j<=5;j++){
      b.box(j*2.786,y+7.294,-14.618,2.242,10.648,.624,glass,p.rng.range(.263,.761))
      for(let i=0;i<4;i++)b.box(j*2.786,y+3.937+i*2.294,-14.26,2.352,.246,.186,silver)
    }
    b.box(0,y+14.962,-23.549,34.027,.317,17.938,pale)
    inscription(p,'CONGRÈS   ·   CONGRES',0,y+13.659,-14.691,14.535,1.262)
    return
  }
  b.box(0,y+2.294,-29.315,67.384,4.651,15.67,glass,.234)
  b.box(0,y+4.742,-29.315,69.961,.432,16.416,pale)
  for(let j=-8;j<=8;j++)b.box(j*4.006,y+2.278,-21.299,.118,4.524,.257,silver)
  inscription(p,'SCHUMAN',0,y+4.641,-20.867,11.216,1.412,'#1c4177','#f3f5ff')
  b.at(1,y,-39,0,()=>{
    b.cylinder(0,19.04,0,6.433,38.357,silver,6.428,10)
    for(let j=0;j<4;j++){
      const w=[34.61,15.04,37.623,14.371][j]
      b.at(0,0,0,Math.PI*.5*j+(j%2?.15:-.163),()=>{
        for(let i=0;i<9;i++){
          const h=10.141+i*2.829
          b.box(w/2,h,0,w,2.83,9.792,i%2?0x578593:0x456e7b,p.rng.range(.086,.441))
          b.box(w/2,h+1.225,0,w+.367,.525,10.294,pale)
        }
        for(let i=0;i<w;i+=1.462)b.box(i,21.392,0,.153,25.544,10.113,silver)
        for(const u of [4.863,w-4.16])b.box(u,5.116,0,2.416,9.718,4.268,steel)
        b.box(w/2,35.012,0,w+.851,.582,11.026,silver)
        b.beam([w,34.125,0],[w-4.637,37.584,0],.361,steel)
        b.beam([w-4.637,37.584,0],[0,35.921,0],.353,steel)
      })
    }
  })
  const x=26.124,z=-31.58
  b.panel(x,y+25.946,z,7.175,4.611,0x093080)
  for(let j=0;j<12;j++){
    const a=TAU*j/12
    b.orb(x+1.69*Math.cos(a),y+25.946+1.69*Math.sin(a),z+.045,.167,.167,.04,gold,5,3)
  }
}
export function brussels(st:Station,b:Batch,gl:Batch,p:Props){
  if(st.code==='BFBCL')centre(st,b,p)
  else if(st.code==='BFBN'||st.code==='BFBMZ')terminal(st,b,gl,p)
  else if(st.code==='BFBSM'||st.code==='BFBCO')europe(st,b,p)
  else return false
  return true
}

