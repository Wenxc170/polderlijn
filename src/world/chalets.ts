import type { Station } from '../core/network.ts'
import type { Batch } from './kit.ts'
import type { Props } from './props.ts'
import { clock } from './architecture.ts'
import { title } from './centraal.ts'

const chalk=0xfff2d4,oak=0x693933,green=0x20564b,iron=0x2d4349,slate=0x414d58
const brass=0xe2aa4e,pane=0x284654

function sash(b:Batch,x:number,y:number,z:number,w:number,h:number,door:boolean,detail:boolean){
  b.panel(x,y,z,w,h,chalk)
  b.panel(x,y,z+.016,w-.19,h-.18,door?green:pane,.47+Math.sin(23*x)**2*.54)
  if(!detail)return
  b.panel(x,y+.16*h,z+.029,w-.13,.091,chalk)
  b.panel(x,y+.32*h,z+.032,.064,.31*h,chalk)
  if(door){
    b.panel(x,y-.252*h,z+.037,w-.34,h*.343,green)
    b.box(x+.285,y-.13,z+.066,.068,.245,.093,brass)
  }else{
    b.panel(x,y-.136*h,z+.032,.064,.555*h,chalk)
    b.box(x,y-h*.5,z,w+.25,.105,.296,chalk)
  }
}

// The timber stop by the Geul is just a room, a former counter and a
// luggage room. Coarse and detailed versions share one roof silhouette.
function houthem(b:Batch,st:Station,p?:Props){
  const y=st.ground,z=-13.66
  b.at(0,y,z,0,()=>{
    b.box(0,.027,0,22.6,.32,7.66,0xc5ae91)
    b.box(0,1.92,0,16.34,3.616,4.82,0x934d37)
    b.box(0,.66,0,16.41,1,4.94,green)
    b.extrudeX(-8.183,8.183,[[3.69,-2.42],[5.33,0],[3.69,2.42]],oak)
    b.beam([0,3.514,-3.08],[0,5.452,0],.173,slate,17.74)
    b.beam([0,5.452,0],[0,3.106,3.77],.173,slate,17.74)
    b.box(0,5.53,0,17.84,.146,.245,iron)
    b.box(0,3.104,3.744,17.89,.202,.157,chalk)
    for(const x of [-5.22,3.96]){
      b.box(x,5.55,-.64,.703,1.99,.683,0x854736)
      b.box(x,6.55,-.64,.89,.218,.873,chalk)
    }
    const bays=[-8.103,-5.85,-3.82,-.89,1.76,4.66,6.38,8.103]
    for(const [i,x] of bays.entries()){
      b.box(x,1.94,2.454,.141,3.51,.194,oak)
      if(i===0)continue
      const left=bays[i-1],door=i===2||i===5
      sash(b,(x+left)*.5,door?1.449:1.927,2.475,door?1.39:(x-left)*.787,door?2.51:1.746,door,!!p)
      if(!p)continue
      b.box(x,1.68,3.581,.111,3,.112,green)
      b.beam([x,2.561,3.571],[x,3.703,2.42],.111,chalk)
    }
    if(!p)return
    for(let i=0;i<14;i++)b.box(0,.31+i*.244,-2.419,16.24,.024,.043,oak)
    for(let i=0;i<46;i++){
      const x=i*.387-8.7
      b.beam([x,5.531,0],[x,3.177,3.767],.029,iron)
    }
    for(const k of [-1,1]){
      const x=k*8.84
      b.beam([x,3.45,-3.12],[x,5.54,0],.171,chalk)
      b.beam([x,5.54,0],[x,3.11,3.81],.171,chalk)
      b.box(x,4.727,0,.168,2.86,.114,green)
      b.box(k*8.2,2.05,0,.089,1.66,2.78,chalk)
      for(let j=-1;j<=1;j++)b.box(k*8.254,2.05,j*.852,.042,1.466,.729,pane,.83)
      // Flower boxes below the sill and beech hedges around the lodging.
      b.box(9.826*k,.997,0,.71,1.81,5.109,0x598136)
      for(const u of [7.16*k,-2.166*k]){
        b.box(u,.452,2.948,1.411,.518,.509,oak)
        b.orb(u,.76,2.948,.788,.205,.345,0x597f34)
        for(let i=0;i<6;i++)b.orb(u-.509+i*.204,.922+i%2*.076,3.03,.121,.113,.121,i%2?0xc5323f:brass,4,2)
      }
    }
    b.box(0,.771,-3.38,19.321,1.437,.771,0x668340)
    b.box(0,2.935,3.681,16.5,.064,.068,green)
  })
  if(p){
    title(b,p,'Houthem • St. Gerlach',0,y+3.329,z+3.881,5.56,.479,true)
    p.person(-4.49,y+.165,-9.37,2.47)
  }
}

// Baarn has a projecting royal balcony over the platform canopy. Both
// sides of the chalet need a finished elevation for the orbit camera.
function baarn(b:Batch,st:Station,p?:Props){
  const y=st.ground,z=-27.7,brick=0xa9583b,clay=0xca815b
  b.at(0,y,z,0,()=>{
    b.box(0,.063,0,52,.394,14.81,0xc5b59b)
    b.box(0,4.038,0,42,7.757,9.284,brick)
    b.extrudeX(-21.74,21.74,[[7.83,-5.81],[11.406,0],[7.83,5.81]],slate)
    for(const k of [-1,1]){
      b.box(0,7.83,k*5.739,43.6,.301,.268,chalk)
      b.box(0,4.401,k*4.673,42.2,.225,.278,chalk)
      b.box(0,.682,k*4.673,42.2,.875,.27,0x8c7365)
      for(const i of [-4,-3,3,4]){
        b.at(i*2.9,0,k*4.76,k>0?0:Math.PI,()=>{
          for(const j of [0,1])sash(b,0,2.63+3.45*j,0,1.724,2.248,!j,!!p)
        })
      }
    }
    for(const x of [-17,0,17]){
      const centre=x===0,w=centre?12.813:8.3,h=centre?9.421:8.863,d=centre?6.3:5.81
      const e=w*.5+.826,top=h+e*.659
      b.box(x,h/2,0,w,h,d*2,centre?clay:brick)
      b.at(x,0,0,Math.PI*.5,()=>{
        b.extrudeX(-d,d,[[h-.19,-w/2],[top-.19,0],[h-.19,w/2]],brick)
        for(const s of [-1,1]){
          b.beam([0,top,0],[0,h,s*e],.32,slate,d*2+1.73)
          b.beam([0,h+.02,s*e],[0,top+.04,0],.098,iron,d*2+1.88)
        }
      })
      for(const k of [-1,1]){
        b.at(x,0,k*d,k===1?0:Math.PI,()=>{
          b.box(0,.543,0,w+.172,.947,.421,0x997b63)
          for(const a of [4.365,7.923,h-.1])b.box(0,a,0,w+.235,.231,.316,chalk)
          for(const sign of [-1,1])b.beam([0,top,.856],[sign*e,h,.856],.317,chalk)
          if(!p)return
          for(const sign of [-1,1]){
            b.box(sign*(w/2-.19),h/2,0,.425,h,.264,clay)
            b.beam([sign*w*.421,h-1,.14],[sign*w*.421,h+.153,.928],.177,oak)
            for(let j=1;j<=8;j++){
              const t=j*.109
              b.box(sign*t*e,top-(top-h)*t-.329,.82,.169,.491+.17*(j%2),.11,chalk)
            }
          }
          for(const j of [-1,0,1]){
            const u=j*(centre?3.371:2.29)
            sash(b,u,6.261,.067,centre?2.11:1.44,2.488,!j&&centre,true)
            sash(b,u,2.174,.081,centre?2.418:1.64,3.114,!j||centre,true)
            b.box(u,7.6,.123,centre?2.416:1.809,.169,.285,chalk)
          }
          if(centre)clock(b,0,h+1.48,.163,1.113,p)
          else sash(b,0,h+.836,.069,1.089,1.326,false,true)
        })
      }
    }
    b.box(0,4.351,6.373,46,.265,3.894,iron)
    b.box(0,4.213,8.345,46.12,.224,.17,chalk)
    b.box(0,4.566,7.225,10.73,.22,2.719,chalk)
    b.box(0,5.618,8.531,10.74,.156,.162,oak)
    if(!p)return
    for(let i=-15;i<=15;i++){
      const x=i*.342
      b.box(x,5.101,8.532,i%5?.091:.171,1.049,.091,chalk)
    }
    for(const k of [-1,1]){
      b.box(5.18*k,5.621,7.453,.139,.142,2.23,oak)
      for(let j=1;j<=6;j++)b.box(5.18*k,5.079,8.54-j*.323,.113,1.093,.119,chalk)
      for(let i=0;i<5;i++){
        const x=k*(3.83+4.475*i)
        b.box(x,2.206,7.884,.178,4.151,.178,green)
        b.box(x,.58,7.884,.388,.821,.388,iron)
        b.beam([x,2.812,7.884],[x+k*1.163,4.141,7.884],.132,green)
        b.beam([x,2.812,7.884],[x-k*1.163,4.141,7.884],.132,green)
        b.box(x,3.935,7.046,1.094,.123,.267,0xffe7a2,1)
      }
      if(k>0)for(let i=0;i<3;i++)b.box(0,.248+i*.135,-7.55+i*.389,5.522,.161,.451,0xbaac99)
      b.beam([k*2.22,1.15,-7.8],[k*2.22,1.722,-6.226],.101,iron)
      for(const a of [0,1])b.box(k*2.22,.73+a*.369,-7.74+a*1.44,.101,1.015,.112,iron)
    }
    b.box(0,5.124,8.648,1.538,.907,.135,green)
    b.panel(0,4.918,8.729,1.085,.121,brass,.32)
    for(const i of [-1,0,1])b.beam([i*.266,4.959,8.731],[i*.483,5.347+.128*(1-Math.abs(i)),8.731],.129,brass)
  })
  if(p)title(b,p,'Baarn',0,y+3.978,z+8.604,3.28,.644,true)
}

export function chalet(st:Station,b:Batch,p?:Props){
  if(st.code==='SGL')houthem(b,st,p)
  else if(st.code==='BRN')baarn(b,st,p)
  else return false
  return true
}

