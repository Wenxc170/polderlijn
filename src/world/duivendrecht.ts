import type {Station} from '../core/network.ts'
import {bicycle,type Props} from './props.ts'
import {cityRow} from './architecture.ts'
import type {Batch} from './kit.ts'
import {platformAccess} from './muiderpoort.ts'
import {sign} from './hubDetails.ts'
import {perforatedSlab} from './berlin.ts'
import {platformLength} from '../core/fixtures.ts'

// A low, glazed interchange between two perpendicular railway decks.
// Metro tracks are outside the scope of the simulation.
const sides=[-1,1],blue=0x195781,steel=0x477785,white=0xe9eddb,amber=0xffc330
export function duivendrecht(st:Station,b:Batch,glass?:Batch,p?:Props){
  const y=st.y,g=st.ground,top=st===st.main
  if(top){
    // The whole width of the lower fan stays free of columns.
    const base=g+9.37
    b.box(0,y-5.36,0,14,.59,45.4,0x65777b)
    if(glass&&p){
      platformAccess(st,b,glass,p,base,14.233)
      perforatedSlab(b,base+3.734,.115,[-6.961,6.961,-11.931,11.931],sides.map(k=>[-5,5,k*7.019-1,k*7.019+1]),white)
      for(let j=-8;j<=8;j++){
        const z=j*2.539
        if(Math.abs(Math.abs(z)-7.019)<1.158)continue
        b.box(0,base+3.497,z,13.93,.248,.17,blue)
        for(const k of sides)b.box(k*3.549,base+3.353,z,5.241,.108,.113,0xfff5dc,-1.262)
      }
      for(const k of sides){
        b.box(k*54,y-1.012,0,8,1.019,28.47,0x879594)
        glass.box(k*6.862,base+1.881,0,.17,3.78,45.459,0x648fa6)
        b.box(k*6.834,base+.478,0,.192,.913,45.452,blue)
        b.box(k*6.834,base+1.009,0,.217,.155,45.452,amber)
        b.box(0,base+1.718,k*22.585,13.829,3.417,.157,0x5d8794,.311)
        b.box(0,base+3.696,k*17.23,14.128,.377,10.63,steel)
        b.slab(4.293*k,base+.016,0,1.648,44.831,0xbcc5c4)
        for(const i of [-4,4])b.box(i,base+1.009,k*17.776,.489,2.096,.453,amber)
        sign(b,p,k>0?'↑   Amsterdam   ·   Utrecht    ↗':'Metro   M50   ·   Uitgang    →',0,base+2.77,k*2.641,9.512,.873,k<0?Math.PI:0)
        for(let j=0;j<5;j++)p.person(k*(2.693+(j%2)*1.453),base+.035,k*(13.215-j*2.942),j*.971)
      }
    }else{
      b.box(0,y-1.01,0,116,1.01,28.47,0x879594)
      b.box(0,y-3.469,0,13.87,3.33,45.16,0x5b94a6,.32)
    }
    for(const k of sides){
      b.box(0,y-.693,k*14.26,116,1.41,.44,blue)
      b.box(0,y-.366,k*14.495,116,.17,.05,amber)
      b.box(k*6.95,y-4.71,0,.123,.51,45.29,blue)
      if(glass){
        for(let j=-7;j<=7;j++)b.box(k*6.966,y-3.44,3*j,.2,3.57,.155,white)
        for(let j=-38;j<=38;j+=2)b.box(j,y+.577,k*14.17,.091,1.33,.09,steel)
        b.box(0,y+1.222,k*14.17,78,.085,.12,white)
      }
      for(const j of sides){
        const x=35*k,z=7.019*j
        b.box(x,(g+y-1.5)*.5,z,2.21,y-g-1.45,2.81,0xabb0ab)
        b.box(x,y-1.91,z,5.42,.91,6.28,steel)
      }
      // End towers step back from the diagonal crossing on opposite sides.
      const x=k*9.57,z=k*21.12
      b.box(k*7.144,y-3.469,z,1.628,3.38,2.91,0x527e94,.23)
      b.box(x,g+5.86,z,4.45,11.6,3.7,blue)
      b.box(x,g+6.4,z+k*1.82,3.17,9.94,.23,0x72bbcf,.39)
      b.box(x,g+11.78,z,5.09,.34,4.43,white)
      if(glass){
        b.box(x,g+2.916,z+k*3,6.1,.23,3.79,amber)
        b.box(x,g+.099,z+k*4.21,9.24,.17,5.88,0xbfb8aa)
      }
    }
  }
  const run=top?51:46
  for(const k of sides){
    const z=k*7.019
    if(!glass)b.box(0,y+.228,z,platformLength(st),1.64,4.63,0xc4bfb5)
    for(const j of sides){
      b.box(0,y+5.536,z+j*1.422,run,.218,1.812,white)
      b.box(0,y+5.323,z+j*2.29,run,.248,.126,blue)
      if(glass)b.box(0,y+5.138,z+j*1.156,run-.193,.059,.139,0xfff0bd,-.85)
    }
    ;(glass||b).box(0,y+5.435,z,run,.17,1.047,0x7ebdc4)
    for(const i of [-3,-2,-1,1,2,3]){
      const x=i*7.877
      b.box(x,y+3.17,z,.188,4.245,.21,blue)
      if(!glass)continue
      p?.bulb(x,y+5.08,z+1.156,5.77)
      b.box(x,y+5.172,z,.173,.31,4.43,white)
      for(const j of sides)b.beam([x,y+4.037,z],[x,y+5.18,z+j*1.826],.105,amber,.14)
    }
  }
}
// Access is on the two open quadrants. Keep the cycle path and the
// forecourt parallel to the viaduct and off the diagonal lower fan.
export function duivendrechtSquare(st:Station,b:Batch,p?:Props){
  const y=st.ground
  for(const k of sides){
    const end=86,angle=k<0?Math.PI:0
    b.at(0,y,0,angle,()=>{
      b.box(20.3,.018,25.66,36,.116,14.7,0xb8b6ac)
      b.box(27.8,.067,23.93,18,.05,4.43,0xa9afa8)
      b.box(48,.021,30,79,.179,6.43,0xc6bdaa)
      b.box(49,.12,30.8,74,.027,2.57,0xa95a49)
      for(let i=10;i<=end;i+=7.23)b.slab(i,.141,30.8,1.46,.086,0xffecd0)
      for(const x of [10,16,22,28]){
        b.box(x,.237,27.18,2.751,.331,2.12,0xeae4d1)
        b.box(x,.429,27.18,2.494,.071,1.914,0x91ab59)
      }
      for(const a of [27.8,81]){
        b.box(a,2.772,23.92,16.83,.201,3.21,blue)
        b.box(a,2.887,23.92,16.32,.093,2.856,0x739da9)
        b.box(a,2.607,25.06,15.57,.076,.17,0xffdfac,-.71)
        for(const i of [-1,0,1])b.box(a+i*7.64,1.36,23.92,.157,2.744,.21,steel)
      }
      b.box(79,.02,25.53,19,.142,4.28,0xc6bdaa)
      b.box(11.39,.105,29.02,4.16,.056,3.58,0xa95a49)
    })
    if(!p)continue
    for(const x of [10,16,22,28])p.tree(x*k,y+.4,27.18*k,5.44)
    for(const x of [11,34,54,67,85])p.lamp(x*k,y+.12,28.31*k)
    for(const a of [27.8,81])for(let j=-9;j<=9;j++){
      if(!j||j%7===2)continue
      const c=Math.abs(j)%6
      p.place('dvd-bike'+c,()=>bicycle(c,false),(a+j*.764)*k,y+.116,23.98*k,angle+1.22)
    }
    cityRow(p,41*k,38*k,y,7,angle,7.03,true)
    p.cycle(k===1?12:-end,k===1?end:-12,30.8*k,y+.14,0,3)
    for(let i=0;i<8;i++)p.person((13+i*5.27)*k,y+.113,(28.85+(i%3)*.23)*k,angle+i)
  }
}
export function duivendrechtApproach(st:Station,b:Batch){
  duivendrechtSquare(st,b)
  duivendrecht(st,b)
  const q=st.lower!
  b.at(0,0,0,Math.atan2(q.axis.z,q.axis.x)-Math.atan2(st.axis.z,st.axis.x),()=>duivendrecht(q,b))
}
