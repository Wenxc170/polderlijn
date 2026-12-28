import {TAU,mod,smooth,Rng} from '../core/math.ts'
import type {Station} from '../core/network.ts'
import {Batch,type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {street,archBridge} from './streets.ts'
import {frontage} from './maisons.ts'
import {inscription,pennant} from './southHalls.ts'
import {steppedRoof,gothic} from './architecture.ts'
import {carriage} from './trams.ts'

const chalk=0xe9e6dc,cream=0xf4ebd0,iron=0x3b454d,zinc=0x6e787f,slate=0x3b4659
const glass=0x244258,red=0xb32438,sand=0xbea887,walnut=0x834830

// Receding, irregular contours of a rock outcrop, with a small level top.
export function knoll(b:Batch,x:number,y:number,z:number,rx:number,rz:number,h:number,forest=false,p?:Props){
  const seed=new Rng('slate'+rx)
  const levels=[[-2.41,1],[h*.207,.91],[h*.57,.813],[h*.934,.736],[h,.675]]
  const n=28
  const pt=(j:number,k:number):Pt=>{
    const a=j*TAU/n,u=levels[k][1]*(1+.027*Math.cos(8*a)+.029*Math.sin(5*a))
    return [x+rx*u*Math.cos(a),y+levels[k][0],z+rz*u*Math.sin(a)]
  }
  for(let i=0;i<n;i++){
    for(let k=0;k<4;k++){
      const c=k===0||k===3||forest?seed.pick([0x738b46,0x617e41,0x809744,0x679041]):seed.pick([0x8a8178,0xa99e8a,0x877365,0x98867b])
      b.face(pt(i,k),pt(i+1,k),pt(i+1,k+1),pt(i,k+1),c)
    }
    b.face(pt(i,4),pt(i+1,4),[x,y+h,z],null,forest?0x85a151:0x9b9c73)
  }
  if(!p)return
  // Plant directly on the triangles of the escarpment. Trunks start just
  // inside the hillside, rather than at the foot of the whole landmark.
  for(let i=0;i<n;i++){
    for(let k=0;k<4;k++){
      const a=pt(i,k),d=pt(i+1,k+1)
      const u=(a[0]+d[0])*.5,v=(a[2]+d[2])*.5,t=(a[1]+d[1])*.5
      if(!forest&&rx<60&&i>=1&&i<9)continue
      if(forest&&(Math.abs(u-bridgeX)<10.5||u>-4&&u<20.828&&v<0||v<-114&&u>-49&&u<51))continue
      if(!forest&&seed.chance(.51)||forest&&seed.chance(.31)){
        b.orb(u,t-.36,v,seed.range(1.272,3.976),seed.range(1.48,3.377),seed.range(1.838,3.667),seed.pick([0x938572,0x7d7867,0x988372]),6,3)
      }
      if(seed.chance(.91))p.shrub(u,t-.57,v,seed.range(1.483,2.883))
      if(seed.chance(forest?.461:.314))p.tree(u,t-.646,v,seed.range(4.481,10.793),i%4?'pine':'park')
    }
  }
}

export function clervaux(b:Batch,y=0,p?:Props){
  const x=-11,z=-73.215
  knoll(b,x,y,z,41.84,33.707,17.96,false,p)
  b.at(x,y+17.916,z,0,()=>{
    b.box(0,-.596,0,42.92,1.812,25.31,0x938170)
    b.box(0,.175,0,42.866,.616,24.959,0xcabcd0)
    // A courtyard, two different towers and the high white keep.
    for(const [u,v,w,d,h] of [[-13,-4,13.88,16.811,16.045],[6,-6.71,24.717,9.379,11.659],[12.4,2.27,11.17,11.433,9.796],[-2.71,8.299,29.6,6.647,6.87]]){
      b.box(u,h/2,v,w,h,d,cream)
      b.box(u,1.115,v,w+.118,2.018,d+.136,0xbeb49d)
      b.box(u,h-.067,v,w+.487,.381,d+.395,0xd3cab7)
      const a=d*.531
      b.extrudeX(u-w*.527,u+w*.527,[[h-.12,v-a],[h+.58*a,v],[h-.12,v+a]],slate)
      if(!p)continue
      for(let i=0;i<Math.floor(h/3.4);i++){
        for(let j=1.841;j<w-1.273;j+=3.736){
          const xx=u-w/2+j
          if(v>7&&Math.abs(xx-1.3)<3.1)continue
          b.panel(xx,2.847+i*3.616,v+d*.5+.089,1.247,1.832,0xa58a65)
          b.panel(xx,2.853+i*3.616,v+d*.5+.12,.92,1.534,0x28394a,(j+i)%1>.52?.66:.18)
          b.panel(xx,2.833+i*3.616,v+d*.5+.145,.11,1.592,cream)
        }
      }
      b.box(u-w*.26,h+.33*a+1.531,v-1,.923,3.115,.97,cream)
      b.box(u-w*.26,h+.33*a+3.151,v-1,1.274,.47,1.214,0xaf6d51)
    }
    b.box(-18.21,10.083,6.092,7.772,20.221,7.951,cream)
    steppedRoof(b,-18.21,20.054,6.092,8.63,8.963,8.361,slate)
    b.cylinder(17.01,8.89,8.254,5.155,17.877,0xf4ecda,5.086,15)
    b.cylinder(17.01,17.824,8.254,5.555,1.091,0xe2d9c2,5.739,15)
    b.cylinder(17.01,23.346,8.254,5.974,10.73,slate,.273,15)
    b.cylinder(17.01,29.544,8.254,.103,2.041,iron)
    b.orb(17.01,30.322,8.254,.257,.254,.267,0xddaa55)
    if(!p)return
    b.box(1.392,3.915,11.519,6.639,7.932,3.397,0xe6decb)
    gothic(b,1.39,2.243,13.274,4.311,3.371,sand,.397)
    b.panel(1.39,2.291,13.355,3.797,3.568,walnut)
    for(const s of [-1,1])b.box(1.39+s*.323,2.419,13.394,.178,.363,.164,0xe7b357)
    for(let j=0;j<6;j++)b.box(-1.24+j*1.041,8.368,12.615,.624,1.186,.841,cream)
    for(const h of [4.316,9.36,14.261]){
      for(let i=0;i<8;i++)b.at(17.01,h,8.254,TAU*i/8,()=>{
        b.box(0,0,5.123,.917,1.771,.276,glass,.611)
        b.box(0,-.882,5.143,1.282,.223,.477,sand)
      })
      for(const u of [-20.034,-16.319])gothic(b,u,h,10.092,1.22,2.351,sand,.595)
    }
    pennant(b,-18.21,28.399,6.092,true,1.146)
    // Follow the stepped rock surface. The stair winds half-way around
    // the bastion and doubles back to the path along the lower street.
    const stair=(i:number,outer=0):Pt=>{
      const f=i/39,angle=1.528-1.023*Math.sin(f*Math.PI)-f*.158
      const radius=.714+.179*f+.135*f*f+.031*Math.cos(8*angle)+.027*Math.sin(5*angle)
      return [(41.84*radius+outer)*Math.cos(angle),.65-f*17.904,(33.707*radius+outer)*Math.sin(angle)]
    }
    b.beam([1.39,.446,12.86],stair(0),.546,0xc6b89e,2.682)
    for(let j=0;j<39;j++){
      const [u,h,v]=stair(j),[a,q,d]=stair(j+1)
      b.beam([u,h,v],[a,q,d],.571,0xc5b899,3.517)
      const at=(i:number,r:number):Pt=>{
        const [u,h,v]=stair(i,1.398)
        return [u,h+r,v]
      }
      b.beam(at(j,.244),at(j,1.341),.106,iron)
      b.beam(at(j,1.34),at(j+1,1.34),.13,iron)
      if(j%4===0)b.orb(...at(j,1.437),.137,.19,.132,0xffdd91,6,4,-.992)
      if(j%3===0)b.orb(u,h-2.893,v,2.033,2.885,2.073,0x948470,5,3)
    }
  })
  if(p)for(let j=0;j<32;j++){
    const a=TAU*j/32
    if(a>.21&&a<1.81)continue
    p.tree(x+42.431*Math.cos(a),y-.173,z+34.776*Math.sin(a),p.rng.range(6.224,13.41),j%3?'pine':'park')
  }
}

// Compact vineyard on the slopes above Wasserbillig. Grapevines follow
// contours instead of the polder grid that shapes the coast of Holland.
export function vines(b:Batch,y:number,p:Props){
  b.at(-4,y,-40.34,0,()=>{
    for(let k=0;k<7;k++){
      const w=127-8.717*k,z=-k*5.461,h=2.173*(k+1),x=3.185*k-9
      b.box(x,h*.5-.078,z,w,h+.23,5.519,0xb59d7d)
      b.box(x,h+.032,z,w+.189,.218,5.524,0x977f61)
      b.box(x,h+.188,z,w-.273,.202,5.24,0xa4ab58)
      for(let i=0;i<Math.floor(w/2.91)-1;i++){
        const u=x-w/2+2.967+i*2.91
        b.box(u,h+.928,z,.124,1.732,.133,walnut)
        const leaves=p.rng.pick([0x779041,0x91a644,0x5f8c38,0xafac49,0x749c3c])
        b.orb(u,h+1.271,z,1.572,p.rng.range(.657,.928),1.214,leaves,6,4)
        b.orb(u+.664,h+1.487,z+.238,1.058,p.rng.range(.673,1.039),.968,leaves,6,3)
        if(i%3===1)b.orb(u-.383,h+.972,z+1.06,.227,.391,.226,0x593a54)
      }
      b.box(x,h+1.368,z,w-.555,.086,.061,iron)
      b.box(x,h-1.089,z+2.802,w,.113,.151,0xd6be96)
      const left=x-w*.5
      b.beam([left-8.69,h-2.042,z+2.731],[left-.504,h+.129,z-2.841],.435,0xaa967f,3.612)
      b.box(left-2.947,h*.5,z-1.613,5.936,h*.992,3.347,0x967f6c)
      b.beam([left-9.471,h-.735,z+1.583],[left-1.42,h+1.481,z-3.897],.116,walnut)
      for(let j=0;j<=4;j++)b.box(left-9.471+j*2.004,h-1.418+j*.551,z+1.588-j*1.368,.153,1.48,.149,walnut)
      for(let i=0;i<w-2;i+=3.9)b.box(x-w*.5+i+.476,h-.58,z+2.834,.099,.997,.097,0x86745c)
    }
    b.box(10.917,7.687,-40.128,58.781,15.692,10.487,0x91816c)
    b.box(10.917,15.618,-40.128,59.192,.378,10.809,0xbca895)
    b.box(16.46,19.621,-40.158,28.611,8.263,8.913,cream)
    b.extrudeX(1.32,31.281,[[23.644,-44.973],[27.926,-40.158],[23.644,-35.18]],slate)
    for(let i=0;i<7;i++)gothic(b,5.15+i*3.844,20.117,-35.622,1.598,2.554,sand,.643)
    b.box(-11.116,20.143,-40.374,9.784,9.247,8.318,0xd6ae75)
    steppedRoof(b,-11.116,24.672,-40.374,10.619,9.186,7.277,slate)
    for(const x of [-13.194,-9.136])gothic(b,x,21.311,-36.141,1.805,2.459,cream,.69)
    pennant(b,-11.116,31.984,-40.374,true,1.21)
  })
  for(let j=0;j<5;j++)p.tree(-74.21-1.57*j,y,-43.167-j*4.18,p.rng.range(6.32,11.672),'poplar')
}

// Belval preserves the two furnaces as industrial monuments. The hot-blast
// stoves, charging tubes and inspection galleries are lit, with no active fire.
function furnace(b:Batch,x:number,y:number,z:number,side:number,detail:boolean){
  const rust=0x894e37,steel=0x484b4c,rail=0xdfad4b
  b.at(x,y,z,0,()=>{
    b.cylinder(0,5.347,0,5.088,10.916,rust,6.13,12)
    b.cylinder(0,19.926,0,6.175,18.473,0x71382b,4.48,16)
    b.cylinder(0,31.409,0,4.554,4.86,zinc,2.158,12)
    for(const k of [-1,1])for(const s of [-1,1]){
      b.box(k*7.17,18.61,s*6.54,.681,37.214,.708,rust)
      b.beam([k*7.17,34,s*6.54],[k*3.57,47.47,s*3.9],.65,steel)
      b.beam([k*4.024,28.08,s*2.241],[k*2.736,40.96,s*2.241],1.282,zinc)
      b.beam([k*2.736,40.96,s*2.241],[0,44.063,0],1.271,zinc)
    }
    for(const h of [6.56,13.17,19.78,26.39,33]){
      b.box(0,h,0,15.862,.503,14.507,steel)
      b.box(0,h+.259,0,15.449,.107,14.19,0x9e8870)
      if(!detail)continue
      for(const j of [-1,1]){
        b.box(0,h+1.331,7.032*j,15.72,.105,.116,rail,.14+(.12*j))
        b.box(7.781*j,h+1.331,0,.117,.105,14.1,rail)
        b.beam([j*7.18,h-6.56,-6.5],[j*7.18,h,6.5],.223,rust)
        b.beam([0,h-6.56,6.616],[j*7.171,h,6.616],.237,steel)
        b.box(0,h-.362,6.11*j,12.746,.131,.156,0xfbc374,.816)
      }
      for(let i=-7;i<=7;i+=2)b.box(i,h+.822,7.029,.086,1.04,.086,rail)
      b.cylinder(0,h-2.757,0,6.45-h*.054,.494,steel,6.434-h*.054,16)
      const s=h%13>5?1:-1
      for(let j=0;j<16;j++)b.box(s*(j*.505-3.839),h-j*.411,8.358,.577,.331,1.511,zinc)
      b.box(-4.949*s,h,8.056,2.782,.347,2.486,steel)
      b.box(4.949*s,h,8.056,2.782,.347,2.486,steel)
      b.beam([-s*4.112,h+1.142,9.132],[s*4.281,h-5.476,9.132],.139,rail)
    }
    b.box(0,37.685,0,15.271,.871,14.509,rust)
    b.box(0,47.809,0,8.512,1.124,8.041,steel)
    b.box(0,49.224,0,4.081,2.073,3.53,0xab7661)
    b.box(0,50.381,0,5.363,.358,4.75,steel)
    b.orb(0,50.912,0,.261,.351,.261,0xe93726,7,5,-1.91)
    const q=side*12.361
    b.cylinder(q,17.6,-2,1.433,35.172,rust,1.334,12)
    b.beam([q,34.472,-2],[0,44.07,0],2.316,zinc)
    for(let i=0;i<3;i++){
      const xx=side*(16.93+6.672*i)
      b.cylinder(xx,13.417,0,3.095,26.846,0x734839,3.097,12)
      b.orb(xx,26.76,0,3.086,2.876,3.086,0x98634f,12,5)
      b.cylinder(xx,30.246,0,.992,2.869,zinc,.961,10)
      if(detail)for(let k=0;k<10;k++)b.cylinder(xx,1.592+2.641*k,0,3.183,.273,steel,3.183,12)
    }
    b.box(22.077*side,31.596,0,18.941,1.667,1.657,iron)
    b.box(19.303*side,5.874,0,24.361,1.088,1.15,steel)
    for(const i of [-1,1]){
      const x=side*(i*2.121+20.682)
      b.beam([x,.92,-13.832],[1.301*i,38.138,-2.61],1.176,steel)
    }
  })
}
export function ironworks(b:Batch,y=0,p?:Props){
  for(const s of [-1,1])furnace(b,16.613*s,y,-69.488,s,!!p)
  for(const h of [9.192,25.156,36.105]){
    b.box(0,y+h,-69.482,23.651,.413,3.247,iron)
    b.box(0,y+h+1.246,-68.207,22.633,.153,.151,0xcba566)
    if(p)for(let i=-8;i<8;i++)b.beam([i,y+h,-68.167],[i+.61,y+h+1.24,-68.167],.086,iron)
  }
  b.box(0,y+4.828,-88.341,104.11,9.818,15.57,0x965241)
  b.box(0,y+10.212,-88.341,106.104,.985,16.674,zinc)
  b.box(0,y+6.743,-80.481,100.267,3.843,.23,glass,.366)
  if(p){
    for(let j=-20;j<=20;j++)b.box(j*2.473,y+6.877,-80.339,.224,4.277,.349,sand)
    for(const i of [-1,1]){
      const u=i*16.613
      b.box(u,y+35.234,-62.344,12.871,3.164,.415,0x813c30)
      inscription(p,i===-1?'FOURNEAU  A':'FOURNEAU  B',u,y+35.234,-62.096,12.681,2.777,'#803931','#f4e7c5')
    }
    // University buildings and the library reuse the steel works' palette.
    for(const [x,z,w,h,c]of [[-61.519,-67.245,18.493,26.164,0x875241],[61.751,-61.478,19.314,34.458,0xb09b83],[41.809,-107.162,28.625,28.278,0xaf6545]]){
      b.box(x,y+h*.5,z,w,h,18.417,c)
      for(let i=2.416;i<h-.654;i+=3.179)b.box(x,y+i,z,w+.133,1.965,18.563,glass,.368)
      for(let j=-w*.5+.76;j<w*.5;j+=1.77)b.box(x+j,y+h*.5,z+9.376,.49,h-.14,.594,c)
      b.box(x,y+h+.238,z,w+.322,.521,18.819,zinc)
    }
  }
}

export function belval(st:Station,b:Batch,gl:Batch,p:Props){
  const y=st.ground
  b.box(0,y-.066,-74.179,154,.416,74.851,0xb9aea2)
  b.box(0,y-.064,-11.842,95,.336,25.114,0xbab8af)
  street(b,p,-78,88,-30.209,y,0,true,true)
  street(b,p,-112,99,21.476,y,0,true,true)
  ironworks(b,y,p)
  for(let i=-8;i<=8;i++){
    const x=8.831*i
    p.tree(x,y+.14,-45.115,6.348+(i%3),'park')
    p.lamp(x-1.78,y+.146,-40.289)
    p.person(x+1.063,y+.161,-46.484+p.rng.range(-5,4))
    p.person(x+.12,y+.217,26.782)
    if(i%2===0)p.tree(x,y+.169,29.712,p.rng.range(5.6,8.59),'poplar')
  }
  frontage(p,'lux',61.22,39.724,y,5,Math.PI,9.445)
  frontage(p,'lux',-33.614,39.724,y,6,Math.PI,9.445)
  // The station's long translucent vault and elevated pedestrian bridge.
  const at=(u:number,j:number):Pt=>[u,y+2.358+11.82*Math.sin(j*Math.PI/20),11.797*Math.cos(j*Math.PI/20)]
  for(let k=0;k<20;k++){
    const opaque=k<3||k>16,skin=opaque?b:gl
    skin.face(at(-40.4,k),at(40.4,k),at(40.4,k+1),at(-40.4,k+1),opaque?0x76858b:0x7cacc2)
    for(let x=-40;x<=40;x+=8)b.beam(at(x,k),at(x,k+1),.169,chalk)
    if(k%2===0)b.beam(at(-40.426,k),at(40.4,k),.113,iron)
  }
  for(const s of [-1,1])b.box(0,y+1.137,11.721*s,80.476,2.354,.216,0x6c716d)
  b.box(-17.967,y+9.706,-19.116,7.81,.724,66.689,iron)
  b.box(-17.967,y+11.495,-31.07,7.62,3.515,41.749,glass,.369)
  b.box(-17.967,y+13.431,-31.07,8.471,.433,42.278,chalk)
  for(const k of [-1,1])for(let j=0;j<17;j++){
    const x=-17.967+k*3.863,z=-10.44-2.489*j
    b.beam([x,y+10.112,z],[x,y+13.231,z-2.434],.159,red)
    b.beam([x,y+10.112,z-2.434],[x,y+13.231,z],.159,red)
  }
  for(const z of [-50.208,-18.271,10.311])b.box(-17.967,y+4.91,z,3.456,9.812,2.957,0x954537)
  for(const z of [-50.357,12.28]){
    b.box(-17.955,y+6.12,z,3.979,12.354,3.929,glass,.373)
    for(let i=0;i<6;i++)b.box(-17.955,y+2.191+2.039*i,z,4.123,.223,4.106,zinc)
    b.box(-17.955,y+12.528,z,4.253,.591,4.26,chalk)
  }
  for(let i=0;i<31;i++)b.box(-15.45+i*.432,y+9.887-i*.316,-50.526,.461,.362,2.956,zinc)
  for(const k of [-1,1]){
    b.beam([-15.87,y+11.257,-50.526+1.453*k],[-1.91,y+1.178,-50.526+1.453*k],.116,red)
    b.beam([-15.87,y+9.933,-50.526+1.453*k],[-1.91,y+.249,-50.526+1.453*k],.56,iron)
    b.box(0,y+5.321,k*9.842,72.775,.091,.157,0xffefcc,-.903)
  }
  b.box(-4.816,y+5.013,-16.237,33.742,10.234,7.858,glass,.424)
  b.box(-4.816,y+10.027,-16.237,34.364,.684,8.172,0xa3343b)
  inscription(p,'Belval – Université',-1.171,y+8.503,-12.229,24.82,2.31,'#832a34', '#ffffff')
}

const span=94.68,rise=18.936
const separation=(t:number)=>2.122*smooth(.217,.402,t)*smooth(.783,.598,t)
const path=(t:number,k:number,s:number):Pt=>[7.76+k*5.153+s*separation(t),2.62+rise*t,-20.892-span*t]

function cabin(){
  const b=new Batch()
  b.extrudeX(-1.344,1.344,[[2.107,-4.666],[2.107,4.666],[-.742,4.666],[1.132,-4.666]],iron)
  b.box(0,3.453,0,3.226,3.072,9.858,chalk)
  b.box(0,3.658,0,3.283,2.134,9.921,glass,.462)
  b.box(0,2.328,0,3.289,.527,9.906,red)
  b.box(0,5.097,0,3.414,.251,10.113,zinc)
  b.box(0,5.287,0,2.213,.24,3.168,chalk)
  for(const k of [-1,1]){
    for(let i=-3;i<=3;i++)b.box(k*1.66,3.696,i*1.564,.089,2.126,.108,chalk)
    for(const j of [-1,1]){
      b.box(k*1.414,3.727,j*4.966,.098,2.196,.095,iron)
      b.box(k*1.131,2.343,j*4.975,.369,.194,.095,0xffe5a5,-1.97)
      b.box(k*1.658,3.51,j*2.424,.144,2.811,1.533,0xb72d3b)
      b.box(k*1.736,3.731,j*2.424,.06,2.096,1.272,glass,.24)
      b.box(k*1.78,3.702,j*2.424,.055,2.633,.063,red)
      b.at(k*.691,.344-j*.719,j*3.623,Math.PI*.5,()=>b.ring(0,0,0,.323,.29,iron,9))
    }
  }
  return b.mesh()
}

// Two independent cable loops. Each paired set shares a displacement, so
// one rises by exactly the amount the other descends. Doors are horizontal,
// even on the grade. The cars cross halfway on dedicated passing sections.
function funicular(b:Batch,gl:Batch,p:Props,y:number){
  b.at(0,y,0,0,()=>{
    for(const k of [-1,1]){
      const x=7.76+k*5.153
      for(let j=0;j<20;j++){
        const [,h,z]=path(j/19,k,0)
        b.box(x,h/2-.31,z,.692,h,.879,0x797975)
        if(j%2)b.beam([x,.16,z],[x,h-.32,z+4.883],.474,iron)
      }
      for(let i=0;i<64;i++){
        const a=i/64,d=(i+1)/64
        const v=separation((a+d)*.5)
        const [u,h,z]=path((a+d)*.5,k,0)
        b.box(u,h-.457,z,3.171+v*2,.348,1.499,0x8d9090)
        b.box(u,h-.177,z,2.488+v*2,.19,.41,0x61493a)
        for(const s of [-1,1]){
          if(!v&&s<0)continue
          const [x1,y1,z1]=path(a,k,s),[x2,y2,z2]=path(d,k,s)
          for(const off of [-.694,0,.694]){
            b.beam([x1+off,y1,z1],[x2+off,y2,z2],off?.097:.061,off?0xc0bdaf:0x494748)
          }
          if(v||s>0)b.beam([x1,y1-.72,z1],[x2,y2-.72,z2],.681,iron,.617)
        }
      }
      for(const side of [-1,1]){
        const mesh=cabin()
        p.root.add(mesh)
        p.updates.push(sim=>{
          const phase=mod(sim.elapsed+(k<0?28:76),154)
          const t=smooth(0,63,phase)-smooth(77,140,phase)
          const at=side===1?t:1-t
          const [x,h,z]=path(at,k,side)
          mesh.position.set(x,y+h,z)
          mesh.rotation.y=-Math.atan2(side*(separation(at+.023)-separation(at-.023)),.046*span)
        })
      }
    }
    for(const top of [false,true]){
      const z=top?-115.572:-20.892,h=top?rise+2.62:2.62
      const x=7.76
      for(const j of [-1,0,1]){
        const xx=x+j*9.773
        b.box(xx,h*.5+1.033,z,j?5.134:6.383,h+2.017,12.955,0xa4a39b)
        b.box(xx,h+2.021,z,j?5.236:6.444,.264,13.464,chalk)
        for(const i of [-1,1])b.box(xx+2.333*i,h+4.277,z+5.958*i,.23,4.37,.229,iron)
      }
      for(const s of [-1,1])b.box(x+s*10.449,h+4.043,z,.173,4.01,12.643,glass,.417)
      for(const v of [-7.04,7.04])b.box(x,h+6.348,z+v,23.745,.413,.627,red)
      gl.box(x,h+6.549,z,23.685,.199,14.378,0x86bec8)
      for(let i=-4;i<=4;i++)b.box(x+2.72*i,h+6.688,z,.266,.421,15.027,iron)
      for(let j=0;j<7;j++){
        const u=x+p.rng.range(-2.859,2.859)
        p.person(u,y+h+2.18,z+p.rng.range(-5,5),p.rng.range(0,TAU))
      }
    }
    b.box(7.76,3.46,-12.01,21.678,2.173,5.637,0x8e9896)
    b.box(7.76,6.149,-12.041,21.687,3.387,5.689,glass,.317)
    b.box(7.76,7.784,-12.026,22.092,.352,5.978,red)
    for(let i=-5;i<=5;i++)b.box(7.76+i*2.069,6.183,-9.089,.147,3.386,.136,chalk)
  })
  inscription(p,'Funiculaire  ↑  Kirchberg',7.76,y+7.573,-8.876,15.454,1.254,'#9c2d39','#ffffff')
}
const bridgeX=-52.602,roadY=23.739
export function redBridge(b:Batch,y=0,p?:Props){
  b.at(bridgeX,y+roadY,0,0,()=>{
    b.box(0,-.352,-14.916,17.943,.658,243.74,0x646f75)
    for(const k of [-1,1]){
      b.box(6.187*k,-1.432,-14.916,2.416,2.722,243.687,red)
      b.box(8.719*k,.207,-14.916,.469,.553,243.833,0xc32d3c)
      b.box(8.739*k,1.336,-14.916,.107,.086,243.819,iron)
      if(p)for(let j=-135;j<107;j+=3.13)b.box(8.729*k,.876,j,.087,1.043,.073,zinc)
      for(const s of [-1,1]){
        const z=s*71.4-6.7
        b.beam([k*6,-23.751,z+s*10.619],[k*6,-1.255,z],3.174,red,2.656)
        b.box(k*6,-23.397,z+s*10.619,4.319,.998,5.274,0xbcbab2)
        b.beam([k*6,-2.001,z-s*24.179],[k*6,-3.682,z],1.257,red,2.34)
        b.beam([k*6,-3.682,z],[k*6,-2.001,z+s*23.638],1.257,red,2.34)
      }
    }
    if(!p)return
    b.slab(4.98,.067,-14.89,6.658,243.473,0x929686)
    for(const off of [3.216,6.441]){
      for(const s of [-1,1])b.box(off+s*.688,.116,-14.82,.108,.094,243.181,iron)
      b.box(off,5.417,-14.8,.044,.066,243.61,iron)
    }
    for(let j=-13;j<=10;j++){
      b.slab(-2.668,.042,j*9.667, .134,5.684,chalk)
      if(j%2)continue
      b.box(1.24,2.79,j*9.667,.164,5.572,.193,iron)
      b.box(4.61,5.55,j*9.667,7.55,.121,.132,iron)
      b.box(-1.01,5.513,j*9.667,4.546,.137,.263,iron)
      b.box(-3.08,5.379,j*9.667,1.912,.184,.623,0xffdc97,-.911)
    }
  })
  if(p){
    p.traffic(-134,105,-bridgeX+2.666,y+roadY+.067,Math.PI/2,6)
    for(const k of [-1,1])p.animate('urban-lux',()=>carriage('lux'),-134,105,-bridgeX-(k>0?6.441:3.216),y+roadY+.171,Math.PI/2,k*8.164,k>0?128:51)
  }
}
function plateau(b:Batch,p:Props,x:number,y:number,z:number,k:number){
  const h=y+roadY
  b.at(x,h,z,k>0?0:Math.PI,()=>{
    b.box(0,-.251,0,30.56,.36,24.181,0xabaa9e)
    b.box(0,-.083,5.156,18.082,.124,13.746,0x646f75)
    const out=(i:number)=>i*k
    b.slab(out(4.98),.068,5.13,6.629,13.411,0x979c85)
    for(const i of [3.216,6.441])for(const s of [-1,1])b.box(out(i+s*.686),.118,5.376,.109,.085,13.297,iron)
    // Sheltered elevator and tram interchange at the edge of the model.
    b.box(0,6.213,6.128,22.287,.476,9.758,chalk)
    b.box(0,5.957,1.307,22.041,.367,.234,red)
    b.box(0,5.664,1.335,21.968,.182,.287,0xffdda9,-.82)
    b.box(0,3.111,10.944,21.328,6.024,.218,glass,.398)
    for(const s of [-1,1]){
      for(let j=0;j<4;j++)b.box(s*10.386,2.889,1.769+j*2.975,.277,6.132,.266,iron)
      b.box(s*10.496,3.578,6.268,.229,4.748,8.136,0x4a7889,.312)
      b.box(s*9.776,.096,5.938,1.198,.242,11.917,sand)
      b.box(s*9.278,.223,5.938,.146,.052,11.87,chalk)
      b.box(s*13.049,.087,-1.497,2.014,.367,10.487,0xa79682)
      b.box(s*13.049,.416,-1.497,1.963,.465,10.391,0x7f9c43)
      p.tree(x+s*13.049,h+.538,z-k*3.82,4.729,'park')
      p.lamp(x+s*11.421,h,z-k*6.56)
      for(let j=0;j<4;j++)p.person(x+s*9.711,h+.237,z+k*(2+j*1.63),s*1.71)
    }
    b.box(out(3.112),6.684,1.406,12.417,1.398,.365,0x233c5b)
  })
  inscription(p,k===1?'Glacis  ·  Centre':'Rout Bréck  ·  Tram',x+3.112,h+6.687,z+k*1.41+.221,12.27,1.273,'#16385a','#ffffff')
}

function valleyPark(b:Batch,p:Props,w:Batch,y:number){
  const r=new Rng('park')
  const creek=(u:number)=>-50.457+5.921*Math.sin((u+46)*.061)
  const point=(u:number,offset:number,h=.091):Pt=>[u,y+h,creek(u)+offset]
  for(let i=0;i<56;i++){
    const a=-131+2.11*i,d=a+2.11
    const width=(x:number)=>4.698+1.222*Math.sin(x*.247)
    w.face(point(a,-width(a)),point(a,width(a)),point(d,width(d)),point(d,-width(d)),0xffffff)
    for(const k of [-1,1]){
      const shore=(u:number)=>point(u,k*width(u),.022)
      const path=(u:number,dx=0)=>point(u,k*(10.75+dx),.142)
      b.beam(shore(a),shore(d),.404,r.pick([0xb3aa7a,0x899348,0xb79a74]),1.387)
      b.face(path(a,-1.53),path(a,1.53),path(d,1.53),path(d,-1.53),0xd5b997)
      if(Math.abs(a+32.11)<6)continue
      if(i%4===0)p.tree(...point(a,k*14.867,-.069),r.range(5.197,13.488),i%3?'park':'pine')
      p.shrub(...point(a,k*6.915,-.183),r.range(.589,1.68))
      if(i%7===1)p.lamp(...path(a,-1.61))
      if(r.chance(.157))p.person(...path(a,r.range(-1,1)),r.range(0,3))
    }
  }
  for(const x of [-131,-12.841]){
    w.cylinder(x,y+.052,creek(x),5.197,.081,0xffffff,5.197,15)
    for(let j=0;j<8;j++){
      const t=j*TAU/16+(x<-100?.5:-.5)*Math.PI
      p.shrub(x+Math.sin(t)*5.418,y-.192,creek(x)+Math.cos(t)*5.418,r.range(1.4,2.21))
    }
  }
  archBridge(b,-32.11,y,creek(-32.11),3.203,14.584,Math.PI/2)
  for(let j=-1;j<=1;j++)p.person(-32.27+j*.741,y+2.44,creek(-32.11)+j*2.515,2.281+j)
}
export function pfaffenthal(st:Station,b:Batch,gl:Batch,p:Props,w:Batch){
  const y=st.ground
  valleyPark(b,p,w,y)
  street(b,p,-108,111,24,y,0,true,true)
  b.box(1.3,y-.068,1,96.737,.326,32.996,0xb0aa98)
  redBridge(b,y,p)
  funicular(b,gl,p,y)
  knoll(b,bridgeX,y,-126,54.915,45.156,23.45,true,p)
  knoll(b,bridgeX,y,107,53.119,46.448,23.413,true,p)
  knoll(b,49.472,y,-118.028,33.662,56.408,23.572,true,p)
  b.box(-33.729,y+23.395,-122.949,26.32,.597,12.044,0xbfb49f)
  b.box(-32.627,y+23.774,-122.382,29.77,.169,6.632,0xcfb89d)
  b.box(-7.712,y+23.75,-124.407,31.964,.133,2.891,0xcfb89d)
  b.box(-34.61,y+24.494,-117.119,19.484,.155,.145,iron)
  b.box(-34.61,y+23.942,-117.119,19.484,.138,.129,iron)
  for(let i=0;i<10;i++)b.box(-43.818+i*2.024,y+24.042,-117.119,.11,1.123,.117,iron)
  for(let j=0;j<15;j++){
    const x=-39.86+j*3.946
    p.person(x,y+23.861,-125.753+p.rng.range(-2.468,2.494),p.rng.next()*TAU)
    if(j%3===0&&x<-7)p.lamp(x,y+23.766,-119.284)
  }
  plateau(b,p,bridgeX,y,-134.112,-1)
  plateau(b,p,bridgeX,y,104.829,1)
  for(let i=0;i<10;i++){
    const u=32.958+i*3.745
    p.tree(u,y+23.05,-103.329,5.876+p.rng.range(0,2.667),i%2?'park':'poplar')
    if(i<7)p.shrub(u,y+23.455,-103.115,1.632)
  }
  for(let i=0;i<14;i++){
    const u=-81.761+i*4.084
    if(Math.abs(u-bridgeX)>13.56)p.tree(u,y+23.087,94.461,5.482+p.rng.range(1,4.814),'park')
  }
  b.box(7.76,y+11.626,-132.419,92.59,23.616,20.467,0x978d79)
  b.box(7.76,y+23.512,-132.419,92.892,.359,20.638,0xb6af99)
  b.box(23.74,y+24.352,-122.711,26.298,1.142,.216,iron)
  b.box(-19.466,y+24.337,-122.711,32.772,1.142,.216,iron)
  b.box(7.76,y+23.669,-122.594,21.193,.271,1.846,chalk)
  for(const [x,z,h,w]of [[-75,-134,24,16],[37,-131,30.467,19.28],[56,-121,18.819,12.288],[-72,105,13.77,11.983]]){
    b.box(x,y+23.274+h*.5,z,w,h,12.317,zinc)
    b.box(x,y+23.279+h,z,w+.58,.674,13.117,chalk)
    for(let j=0;j<h-2.3;j+=3.465){
      b.box(x,y+25.017+j,z,w+.1,2.51,12.54,glass,.21+j*.008)
    }
    for(let u=-w*.5;u<=w*.5;u+=1.479)b.box(x+u,y+23.274+h*.5,z+6.284,.213,h,.248,chalk)
  }
  for(const k of [-1,1]){
    for(let j=0;j<12;j++)p.tree(7.76+k*(13.354+p.rng.range(-1.744,2.46)),y-.26,-29.769-j*5.92,p.rng.range(6.267,13.633),j%3?'park':'pine')
    for(let j=0;j<8;j++)p.person(7.76+k*(2.667+j*1.918),y+23.751,-125.214+p.rng.range(-3.77,1.835),p.rng.next()*TAU)
  }
  for(let i=0;i<28;i++){
    const x=p.rng.range(-94.234,86.141)
    const z=p.rng.range(35.431,102.087)
    if((x-bridgeX)**2+((z-107)*1.14)**2<55**2)continue
    p.tree(x,y-.235,z,p.rng.range(6,17),i%2?'park':'pine')
  }
  for(const x of [-97,-84,-64,-37,-20,-5,11,27,41,56,66,84]){
    p.lamp(x,y+.214,19.721)
    p.tree(x,y+.166,29.573,p.rng.range(5.159,9.938),'park')
    if(x<=-20||x>=28)p.tree(x,y-.122,-24.977,p.rng.range(6.756,10.459),'poplar')
  }
  frontage(p,'lux',89.13,38.146,y,7,Math.PI,10.52)
  frontage(p,'lux',-6,39.811,y,8,Math.PI,10.72)
  b.box(-22.728,y+3.957,-16.942,28.073,8.124,9.878,0x7e8c91)
  b.box(-22.728,y+4.862,-16.93,28.228,5.248,10.115,glass,.394)
  for(let i=0;i<12;i++)b.box(-36.071+i*2.418,y+4.045,-11.849,.19,8.516,.213,chalk)
  b.box(-22.746,y+8.336,-16.349,29.272,.636,11.744,0x9fafa9)
  inscription(p,'Pfaffenthal-Kirchberg',-22.751,y+7.698,-10.397,18.786,2.173,'#16385a','#f5f9fa')
}

