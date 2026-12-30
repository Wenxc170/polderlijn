import {type Batch,type Pair,type Pt,shade} from './kit.ts'
import {Rng,TAU} from '../core/math.ts'
import type {Entrances} from './boarding.ts'
import {dbPlate,headlights,wipers} from './stockDetails.ts'

const black=0x1e2426,cast=0x303738,iron=0x62686b,red=0xb72324,gold=0xc68932,ivory=0xfef1be

// A cab at both ends. Only the outer cab of a coupled locomotive has
// its signal lamps on, even when the whole consist reverses.
function freightCab(b:Batch,g:Entrances,tail:boolean,active:boolean){
  const shell=0xc4312f,trim=0xdce1de,glass=0x162b3b
  const rows=[
    [.915,7.91,1.35,cast],[1.246,8.044,1.466,trim],[1.446,8.109,1.467,shell],
    [1.903,8.076,1.466,shell],[2.331,7.971,1.47,black],[2.462,7.942,1.47,glass],
    [3.283,7.59,1.47,glass],[3.463,7.523,1.47,black],[3.619,7.418,1.46,shell],
    [3.785,7.222,1.389,iron],[3.959,7.094,1.029,iron]
  ]
  const p=(j:number,i:number):Pt=>{
    const [y,x,w]=rows[j],k=Math.abs(i)
    return [x+(6.038-x)*[0,.021,.061,.235,1][k],y,Math.sign(i)*w*[0,.592,.885,1,1][k]]
  }
  for(let j=0;j<rows.length-1;j++)for(let k=-4;k<4;k++){
    const corner=k===-3||k===2
    const window=(j===5||j===6)&&!corner
    const from=b.v.length/3
    b.face(p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1),corner&&j>=4&&j<=7?shell:rows[j][3])
    if(window)g.slides.push([from,b.v.length/3,3])
  }
  for(let k=-4;k<4;k++)b.face([6.038,3.959,0],p(10,k),p(10,k+1),null,iron)
  b.beam(p(5,0),p(7,0),.077,black)
  wipers(b,p,5,1.494)
  headlights(b,'CARGO',p,tail,active)
  dbPlate(b,8.103,1.722,.59,.072)
  b.box(7.398,3.794,0,.172,.191,.561,black)
  b.box(7.49,3.794,0,.021,.109,.396,active&&!tail?ivory:iron,active&&!tail?-1.38:0)
  for(const s of [-1,1]){
    const z=1.489*s
    b.panel(5.474,2.43,z,.943,2.312,0x752731)
    b.panel(5.474,2.43,z+.012*s,.886,2.231,shell)
    b.panel(5.474,2.933,z+.022*s,.638,.988,black)
    b.panel(5.474,2.933,z+.034*s,.536,.888,glass)
    b.panel(5.739,2.233,z+.028*s,.174,.046,trim)
    b.panel(5.186,1.724,z+.028*s,.211,.163,0xf2bf34)
    for(const u of [-1,1])b.panel(5.472+u*.565,1.79,z+.058*s,.042,1.431,trim)
    for(let j=0;j<3;j++){
      b.panel(5.473,.772+j*.211,z+.099*s,.715,.053,iron)
      b.slab(5.473,.799+j*.211,z,.715,.201,iron)
    }
    b.panel(6.62,2.342,z,1.159,.068,black)
    b.panel(6.663,1.919,z,.68,.126,trim)
    b.panel(6.663,1.751,z,.68,.057,trim)
    b.panel(6.479,1.352,z,1.948,.184,trim)
    b.panel(6.163,2.979,z,.043,.951,black)
    b.panel(6.622,3.386,z,.951,.075,black)
    b.panel(6.741,2.581,z,1.117,.053,0x486777)
  }
}

function container(b:Batch,x:number,n:number){
  const palette=[0x1f828c,0xb4452e,0x345278,0xe2aa3a,0x879d9c]
  const color=palette[n%palette.length],light=shade(color,1.153),dark=shade(color,.71)
  const steel=0xb8b9ab,white=0xf2efe1,end=Math.sign(x),ex=x+end*3.904
  b.box(x,2.413,0,7.76,2.565,2.57,color)
  for(let i=-8;i<=8;i++)b.slab(x+i*.426,3.72,0,.171,2.343,light)
  for(const s of [-1,1]){
    const z=s*1.313
    // Folded corrugations instead of seventeen separate cuboids per side.
    for(let i=-8;i<=8;i++){
      const rib=x+i*.426
      b.panel(rib,2.44,z,.161,2.387,light)
      b.face([rib+.08,1.236,z],[rib+.08,3.64,z],[rib+.15,3.64,1.285*s],[rib+.15,1.236,1.285*s],dark)
    }
    for(const k of [-1,1]){
      b.panel(x+3.797*k,2.44,z+s*.046,.161,2.62,dark)
      b.slab(x+3.797*k,3.75,z,.161,.093,dark)
      b.panel(x+3.797*k,3.632,z+s*.055,.112,.084,steel)
      b.panel(x+3.797*k,1.263,z+s*.055,.112,.084,steel)
      b.panel(x,2.44+k*1.243,z+s*.017,7.69,.122,dark)
      b.panel(x+3.46*k,.933,1.39*s,.134,.175,0xfbc446)
    }
    // Identification panel and weight stencils. A small shipping emblem
    // uses the same vertex stream and does not need a font or a texture.
    const u=x-s*1.68
    b.panel(u,2.83,z+s*.036,2.389,.882,color)
    for(let i=0;i<3;i++){
      const a=u-.985*s+s*i*.185,d=z+.05*s
      b.face([a,2.58,d],[a+s*.24,3.08,d],[a+s*.343,3.08,d],[a+s*.103,2.58,d],white)
      b.panel(u+s*.42,2.83+(i-1)*.145,d,1.244-.13*i,.081,white)
    }
    for(let i=0;i<4;i++)b.panel(x+s*3.043,3.363-i*.106,z+s*.047,i===0?.768:.484,i===0?.08:.04,white)
    b.panel(x+s*3.066,2.676,z+s*.047,.253,.251,0xf2bd26)
    b.panel(x,1.029,1.39*s,1.031,.076,steel)
    b.panel(x,.907,1.39*s,.789,.048,steel)
    const endPanel=(u:number,h:number,v:number,w:number,height:number,col:number)=>{
      const p=(dy:number,dz:number):Pt=>[ex+end*u,h+dy*height,s*(v+dz*w)]
      b.face(p(-.5,-.5),p(-.5,.5),p(.5,.5),p(.5,-.5),col)
    }
    endPanel(.02,2.435,.612,1.145,2.384,dark)
    for(const k of [.265,.957]){
      endPanel(.082,2.427,k,.063,2.247,steel)
      endPanel(.11,1.927,k,.277,.063,iron)
    }
  }
}

export function freight(b:Batch,powered:boolean,tail:boolean,n:number,g:Entrances){
  b.box(0,.96,0,15.932,.32,2.75,powered?cast:0x5a4540)
  for(const end of [-1,1]){
    b.box(8.119*end,.897,0,.432,.289,.516,black)
    for(const side of [-1,1]){
      b.box(8.083*end,.973,side*.916,.299,.182,.201,cast)
      b.box(8.249*end,.973,side*.916,.079,.298,.415,black)
    }
  }
  if(!powered){
    container(b,-4,n+2)
    container(b,4,n)
    return
  }
  b.box(0,2.33,0,12.09,2.91,2.94,0xc4312f)
  b.box(0,3.858,0,12.09,.202,2.264,iron)
  for(const s of [-1,1]){
    b.face([-6.044,3.785,s*1.47],[6.044,3.785,s*1.47],[6.044,3.959,s*1.027],[-6.044,3.959,s*1.027],iron)
    b.panel(0,1.352,s*1.491,12.076,.184,0xdce1de)
    b.box(0,2.845,s*1.49,9.28,1.125,.126,0x313f48)
    for(let j=-4;j<=4;j++)b.panel(0,2.845+j*.111,s*1.571,9.21,.048,0x69747a)
    for(let j=-2;j<=2;j++)b.panel(j*2.286,2.845,s*1.605,.078,1.151,cast)
    for(let j=-1;j<=1;j++)b.panel(j*3.101,1.871,s*1.494,2.77,.335,0xa12b2e)
    b.box(0,.704,s*.847,5.346,.449,.697,cast)
  }
  freightCab(b,g,tail,true)
  b.at(0,0,0,Math.PI,()=>freightCab(b,g,tail,false))
}

function pipe(b:Batch,x:number,end:number,y:number,r:number,col:number){
  const loop:Pair[]=[]
  for(let i=0;i<18;i++)loop.push([y+r*Math.cos(i*TAU/18),r*Math.sin(i*TAU/18)])
  b.extrudeX(x,end,loop,col)
}

// Narrow-gauge tank engine. The same vertex stream as the other cars also
// carries the throw of each crank and the translation of the coupling rod.
export function steamEngine(b:Batch,g:Entrances){
  b.box(.04,.904,0,15.713,.68,1.264,red)
  b.box(.21,1.412,0,15.771,.233,2.441,cast)
  b.box(-4.26,2.514,0,4.21,2.442,2.536,black)
  b.box(-4.31,3.86,0,4.491,.234,2.78,cast)
  b.box(-4.31,3.991,0,4.401,.108,2.196,iron)
  b.box(-7.15,2.057,0,1.413,1.817,2.211,black)
  b.box(-7.16,2.944,0,1.235,.241,2.037,0x363638)
  for(let j=0;j<3;j++)b.box(-6.963+j*.231,3.108,0,.33,.134,1.832,0x181e20)
  pipe(b,-2.17,6.314,2.553,.975,black)
  for(const a of [-1.4,.11,1.67,3.415,4.923,6.26])pipe(b,a,a+.089,2.553,.996,a<3.5?0x737668:cast)
  pipe(b,6.347,6.454,2.553,.805,iron);pipe(b,6.459,6.534,2.553,.733,cast)
  pipe(b,6.525,6.615,2.553,.189,black)
  b.cylinder(5.494,3.894,0,.342,1.013,black,.45)
  b.cylinder(5.494,4.388,0,.484,.173,cast,.541)
  b.cylinder(5.494,4.474,0,.399,.02,0x101a1f)
  for(const x of [-.99,1.153,3.218]){
    b.cylinder(x,3.507,0,.449,.418,black,.421)
    b.orb(x,3.707,0,.421,.206,.421,cast)
    b.cylinder(x,3.621,0,.44,.053,x<0?gold:iron)
  }
  for(const s of [-1,1]){
    b.box(-3.316,2.983,s*1.277,1.577,.876,.087,0x75543d)
    b.panel(-3.31,2.986,s*1.331,1.406,.753,0x16293a,.365)
    b.panel(-5.3,2.543,s*1.29,1.028,1.978,0x374044)
    b.panel(-5.297,3.013,s*1.302,.803,.735,0x1c2a30,.431)
    b.box(.46,2.019,s*1.059,5.287,1.045,.518,cast)
    b.box(.46,2.55,s*1.061,5.342,.096,.571,iron)
    b.box(1.832,2.784,s*.994,8.285,.073,.068,gold)
    b.box(-2.16,2.959,s*.913,.139,.849,.541,0x283947,.391)
    for(const x of [-5.863,-4.713,3.442,5.241])b.box(x,1.953,s*1.256,.049,.902,.056,iron)
    for(let j=0;j<5;j++){
      const x=-3.05+j*1.528,r=.717
      b.ring(x,r,s*.852,r,.338,0x232424,16)
      b.ring(x,r,s*1.061,r-.037,.078,0xbfc2bf,16)
      b.ring(x,r,s*1.111,r-.112,.086,0x6b1918,16)
      const begin=b.v.length/3
      for(let a=0;a<6;a++){
        const dx=Math.cos(a*Math.PI/6)*.589,dy=Math.sin(a*Math.PI/6)*.589
        b.beam([x-dx,r-dy,s*1.185],[x+dx,r+dy,s*1.185],.068,red,.055)
      }
      b.ring(x,r,s*1.19,.201,.079,red,9)
      b.ring(x,r+.343,s*1.216,.121,.088,iron,9)
      g.slides.push([begin,b.v.length/3,j+5])
    }
    const start=b.v.length/3
    b.box(0,1.061,s*1.296,6.272,.123,.071,0xdadcd5)
    for(let j=0;j<5;j++)b.ring(-3.05+j*1.528,1.066,s*1.34,.096,.079,0x6e735f,9)
    g.slides.push([start,b.v.length/3,4])
    b.box(4.836,.936,s*1.041,1.273,.707,.7,black)
    b.box(4.319,.932,s*1.419,2.618,.097,.086,iron)
    b.box(7.58,1.598,s*.852,.421,.341,.354,cast)
    b.box(7.811,1.611,s*.855,.061,.226,.23,ivory,-1.24)
    for(const j of [-6.377,-4.931,6.077])b.ring(j,.431,s*.802,.422,.382,red,12)
  }
  for(const side of [-1,1]){
    b.box(side*7.817,1.067,0,.383,.478,2.64,red)
    b.box(side*8.128,.998,0,.799,.361,.743,black)
    for(const k of [-1,1])b.box(side*8.201,1.083,k*.895,.582,.123,.145,cast)
  }
  b.box(6.604,2.762,0,.062,.241,.662,black)
  b.box(6.343,3.514,0,.389,.354,.398,0x293334)
  b.box(6.561,3.514,0,.066,.218,.247,ivory,-1.1)
}

// Sylt motorail with open-sided two-level wagons, chocks, tie bars and
// passenger cars of different silhouettes. Deck height stays below the wire.
export function autoWagon(b:Batch,tail:boolean,part:number){
  const rng=new Rng('auto'+part)
  for(const h of [.826,2.647]){
    b.box(0,h,0,16.99,.181,2.799,0x5c6567)
    for(const s of [-1,1]){
      b.box(0,h,s*1.417,16.966,.247,.099,red)
      b.box(0,h+.468,s*1.427,16.949,.044,.044,iron)
      b.box(0,h+.873,s*1.427,16.949,.045,.045,iron)
      b.box(0,h+.103,s*.718,16.893,.04,.447,0x8d8a83)
      for(let j=-4;j<=4;j++)b.box(j*2.077,h+.462,s*1.414,.064,.893,.064,red)
    }
    for(let i=0;i<4;i++){
      const x=-6.223+i*4.146,col=rng.pick([0xf2edda,0x235785,0xb53323,0x596974,0xf7ba53,0xa4babb,0x3a4c56])
      const van=rng.chance(.32),roof=van?2.326:1.877
      b.box(x,h+.668,0,3.734,.559,1.669,col)
      b.box(x,h+.322,0,3.644,.157,1.56,black)
      b.box(x-.078,h+1.167,0,roof,.517,1.494,0x21364b)
      b.box(x-.083,h+1.468,0,roof+.041,.118,1.502,col)
      for(const k of [-1,1]){
        b.box(x+.091,h+1.161,k*.755,.096,.593,.042,col)
        b.box(x+1.863,h+.674,k*.59,.036,.131,.301,ivory)
        b.box(x-1.873,h+.701,k*.59,.035,.153,.192,red)
        for(const a of [-1,1])b.ring(x+a*1.168,h+.382,k*.794,.269,.161,0x293032,8)
      }
    }
  }
  for(const j of [-8.39,-4.163,0,4.163,8.39])for(const s of [-1,1])b.box(j,1.77,s*1.443,.142,1.829,.106,red)
  if(tail)for(const s of [-1,1])b.box(8.517,1.019,s*1.22,.07,.272,.212,0xf0281d,-1.42)
}
