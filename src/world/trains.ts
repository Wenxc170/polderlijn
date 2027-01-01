import * as T from 'three'
import { Batch, modelMat, type Pair, type Pt, shade } from './kit.ts'
import { stock, type Model } from '../data/services.ts'
import { carLength, Simulation, type Train } from '../core/sim.ts'
import type { CameraRig } from '../view/camera.ts'
import { Rng, KM } from '../core/math.ts'
import { Boarding, carriageMat, doorPhase, Entrances } from './boarding.ts'
import { Indicators } from './indicators.ts'
import { cabPaint, conventional, enginePaint, entrances, european, express, hauled, iceCab, regional, sides, singleEnd, suburban } from './liveries.ts'
import { autoWagon, freight, steamEngine } from './specialStock.ts'
import { dbPlate, gangway, headlights, skin, tailLamp, wipers } from './stockDetails.ts'

const black=0x15232e,slate=0x455361,glass=0x15324c,white=0xeaf6f5,yellow=0xffbd0b
const belgian=(model:Model)=>['M7','M6','MW41','AM96','AM08'].includes(model)
const luxembourg=(model:Model)=>model==='CFL2400'||model==='KISS'
const claret=0xbb1e38
const inoui=(m:Model)=>m==='TGV'||m==='TGV2N'
const overnight=(m:Model)=>m==='NIGHTJET'||m==='SLEEPER'
const locomotive=(m:Model)=>overnight(m)||m==='EUROCITY'||m==='OUIGO'||hauled(m)
const streamline=(m:Model)=>inoui(m)||express(m)||['ICNG','ECD','EUROSTAR','PBKA','SBB'].includes(m)
function bogie(b:Batch,x:number){
  b.box(x,.69,0,2.86,.29,2.071,0x222930)
  for(const s of [-1,1]){
    b.panel(x,.606,s*1.33,2.78,.231,0x364047)
    b.panel(x,.686,s*1.342,2.742,.046,0x676f70)
    for(const pos of [-.92,.92]){
      const disc=(radius:number,depth:number,color:number,n=8)=>{
        const p=(i:number):Pt=>[x+pos+radius*Math.cos(i*2*Math.PI/n),.425+radius*Math.sin(i*2*Math.PI/n),s*depth]
        for(let i=1;i<n-1;i+=2)b.face(p(0),p(i),p(i+1),p(i+2),color)
      }
      disc(.43,.874,0x7b807f)
      disc(.384,.881,0x242a31)
      // The lower tread and axle box connect the visible wheel to the
      // frame. The upper half is buried behind the suspension beam.
      const tread=(i:number,z:number):Pt=>[x+pos+.43*Math.cos(i*Math.PI/4),.425+.43*Math.sin(i*Math.PI/4),s*z]
      for(let i=4;i<8;i++)b.face(tread(i,.706),tread(i,.874),tread(i+1,.874),tread(i+1,.706),0x363b40)
      for(const k of [-1,1]){
        const u=x+pos+k*.158
        b.face([u,.32,s*.873],[u,.617,s*.873],[u,.617,s*1.367],[u,.32,s*1.367],0x282f37)
      }
      disc(.214,1.368,0x171f28)
      disc(.139,1.381,0x747574)
      disc(.072,1.394,0x393e44,6)
    }
    b.box(x,.54,s*1.437,1.1,.125,.085,0x272c34)
    for(const k of [-1,1])for(let j=0;j<3;j++)b.panel(x+k*.39,.632+j*.044,s*1.425,.268,.028,0x777775)
  }
}
function windowPane(b:Batch,x:number,y:number,z:number,w:number,h:number,rng:Rng){
  const s=Math.sign(z)
  const glow=rng.chance(.87)?rng.range(.83,1.34):.17
  b.panel(x,y,z,w,h,0x0d202e)
  b.panel(x,y,z+s*.008,w-.08,h-.07,rng.pick([0x19384f,0x203e57,0x1f405a,0x274864]),glow)
  b.panel(x,y+h*.31,z+s*.012,w-.105,h*.145,0x38617b,glow*.92)
  if(rng.chance(.5)){
    const u=x+rng.range(-.2,.2)
    b.panel(u,y-h*.22,z+s*.016,.31,.31,0x1b3042,glow*.15)
    b.panel(u,y+.015,z+s*.018,.198,.23,0x162a3e,glow*.17)
  }
}
function symbol(b:Batch,x:number,y:number,z:number,color:number){
  for(const s of [-1,1]){
    const at=(u:number,v:number):Pt=>[x+Math.sign(z)*s*u,y+s*v,z]
    b.face(at(-.486,.039),at(.19,.039),at(.254,.104),at(-.421,.104),color)
    b.face(at(.081,-.129),at(.001,-.129),at(.214,.104),at(.288,.104),color)
    b.face(at(-.315,.14),at(-.391,.14),at(-.54,0),at(-.461,0),color)
    b.face(at(-.54,0),at(-.461,0),at(-.315,-.14),at(-.391,-.14),color)
  }
}
function roofGear(b:Batch,top:number,panto:boolean){
  b.box(.32,top+.101,0,3.94,.269,1.62,slate)
  b.slab(.35,top+.242,0,3.514,1.422,0x223343)
  for(let i=-6;i<=6;i++)b.slab(.35+.26*i,top+.2495,0,.123,1.34,0x829099)
  for(const s of [-1,1])b.panel(.32,top+.117,.816*s,3.57,.099,0x2a3640)
  b.box(-4.8,top+.069,0,1.76,.16,1.29,0x6c7474)
  for(let j=-2;j<=2;j++)b.slab(-4.8+.238*j,top+.163,0,.131,1.044,slate)
  if(panto){
    const hi=5.76,mid=(hi+top)*.5
    for(const z of [-.53,.53]){
      b.cylinder(4.11,top+.12,z,.12,.24,0x433433)
      b.beam([4.12,top+.23,z],[5.44,mid,z],.073,0x393b3d)
      b.beam([5.44,mid,z],[3.79,hi,z*.62],.066,0x393b3d)
    }
    b.box(3.8,hi+.07,0,.19,.126,2.06,0x303439)
    for(const k of [-1,1])b.beam([3.8,hi+.07,1*k],[3.8,hi-.23,1.28*k],.062,black)
  }
}
// Continental Eurostar power car. A low, rounded fairing sweeps back
// under the two-piece windscreen. The silver belt climbs around the nose.
function burgundyCab(b:Batch,cut:number,top:number,tail:boolean,gates:Entrances){
  const red=stock.PBKA.body,shadow=stock.PBKA.band,silver=0xd9d7d3
  const rings=[
    [.63,7.9,1.13,0x323b46],[.83,8.29,1.34,shadow],[1.13,8.45,1.43,silver],
    [1.28,8.46,1.475,red],[1.72,8.33,1.52,red],[1.97,8.01,1.53,red],
    [2.25,7.18,1.526,red],[2.474,6.61,1.513,0x131b27],[2.66,6.30,1.51,0x192b3c],
    [3.28,5.32,1.423,0x193041],[3.477,5.07,1.324,red],[3.698,4.813,1.2,red],[top,4.614,.79,red]
  ]
  function p(j:number,i:number):Pt{
    const [y,x,w]=rings[j],v=Math.abs(i)
    return [x+(cut-x)*[0,.015,.06,.142,.263,.47,1][v],y,Math.sign(i)*w*[0,.27,.526,.734,.866,.953,1][v]]
  }
  for(let j=0;j<rings.length-1;j++)for(let k=-6;k<6;k++){
    const start=b.v.length/3
    const windshield=j>=7&&j<=9
    b.face(p(j,k),p(j+1,k),p(j+1,k+1),p(j,k+1),rings[j][3])
    if(windshield)gates.slides.push([start,b.v.length/3,3])
  }
  for(let k=-6;k<6;k++)b.face([cut,top,0],p(12,k+1),p(12,k),null,red)
  for(let j=7;j<10;j++)b.beam(p(j,0),p(j+1,0),.076,0x141a20)
  headlights(b,'PBKA',p,tail)
  wipers(b,p,7,3.8)
  for(const s of [-1,1]){
    // Small pearl star on the claret fairing.
    const at=(j:number,k:number)=>skin(p,j,k*s,.028)
    const hub=at(4.668,0)
    b.face(hub,at(4.103,0),at(4.523,.096),at(4.668,.442),0xf9ead6)
    b.face(hub,at(4.668,.442),at(4.772,.096),at(4.991,0),0xf9ead6)
    b.beam(p(7,s*4),p(10,s*4),.057,0x090f1c)
    for(let i=0;i<4;i++)b.beam(p(7,s*i),p(7,s*(i+1)),.045,black)
  }
  b.box(8.44,1.025,0,.124,.232,.786,shadow)
  b.box(8.419,.88,0,.169,.057,.748,0x343a44)
  b.box(5.026,3.565,0,.126,.121,.485,0x141a26)
  b.box(5.102,3.565,0,.034,.073,.327,tail?0x60172a:white,-1.15)
  gates.roof=0
}

function nose(b:Batch,model:Model,cut:number,top:number,tail:boolean,gates:Entrances){
  if(model==='PBKA'){burgundyCab(b,cut,top,tail,gates);return}
  if(express(model)){iceCab(b,model,cut,top,tail,gates);return}
  const data=stock[model],body=data.body
  const sng=['SNG','SLT','FLIRT','FLIRT3','LINT','GTW','RR','RRA','DB','QBUZZ','VIAS','EUROBAHN'].includes(model)
  const be=belgian(model),lu=luxembourg(model)
  const angular=locomotive(model)||['ICM','DDZ','AM96','MW41','M6','TER2N','SBBA','AVG','BZB','CITYLINK','VARIO','RS1'].includes(model)
  const long=streamline(model),icm=model==='ICM',sprinter=model==='SNG',virm=model==='VIRM'||model==='NACHT'||model==='DDZ'
  const db=model==='DBET'||model==='DB'||model==='DBRE'||model==='DBS'||model==='SBHH'
  const face=european(model)?(!tail&&enginePaint[model]||cabPaint(model)):sprinter||model==='EUROSTAR'||be||model==='EUROCITY'?0xffcb12:lu?claret:sng||inoui(model)?data.band:body
  const shape:[number,number,number,number][]=[
    [.54,8.23,1.16,black],[.86,8.47,1.37,face],[1.37,8.42,1.5,face],
    [1.88,8.29,1.526,face],[2.25,long?7.82:8.1,1.52,face],
    [2.42,long?7.55:8.05,1.48,black],[3.29,long?6.33:angular?7.89:7.38,1.36,0x10273a],
    [3.5,long?6.05:angular?7.84:7.19,1.28,0x203f58],
    [top-.18,long?5.85:angular?7.56:6.82,1.17,be?black:face],[top,long?5.7:angular?7.44:6.68,.96,slate],
  ]
  if(icm){
    // The raised cab straddles the sealed former walk-through.
    shape[3]=[1.88,8.365,1.514,face];shape[4]=[2.641,8.28,1.503,face]
    shape[5]=[2.975,8.168,1.478,black];shape[6]=[3.806,7.872,1.373,glass]
    shape[7]=[4.018,7.788,1.311,face];shape[8]=[4.238,7.56,1.169,face]
    shape[9]=[4.405,7.426,.931,face]
  }else if(virm){
    shape[4]=[2.364,8.168,1.521,face];shape[5]=[2.571,8.026,1.497,black]
    shape[6]=[3.461,7.477,1.436,glass];shape[7]=[3.741,7.294,1.376,face]
  }else if(sprinter||db){
    shape[4]=[2.079,8.121,1.514,black];shape[5]=[2.252,8.01,1.481,black]
    shape[6]=[3.164,angular?7.823:7.268,1.416,glass]
  }
  const outline=(j:number,k:number):Pt=>{
    const [y,x,w]=shape[j]
    const ix=Math.abs(k)
    const u=ix===0?0:ix===1?.59:ix===2?.88:ix===3?1:1
    const curve=ix===0?0:ix===1?.035:ix===2?.146:ix===3?.374:1
    return [x+(cut-x)*curve,y,Math.sign(k)*u*w]
  }
  for(let j=0;j<shape.length-1;j++)for(let k=-4;k<4;k++){
    const screen=j===5||j===6
    const edge=k===-4||k===3
    let lab=screen?0x142536:shape[j][3]
    if(sprinter&&(j===1||edge&&j<5))lab=data.band
    if((db||sprinter)&&edge&&screen)lab=db?face:data.band
    if((icm||virm)&&edge&&screen)lab=body
    if(db&&j===1)lab=0x435365
    const begin=b.v.length/3
    const paint=model==='SBBA'&&(j===4||j===7)?0xffc855:model==='SBHH'&&j===3?0xe5e6e4:lab
    b.face(outline(j,k),outline(j+1,k),outline(j+1,k+1),outline(j,k+1),paint)
    if(screen)gates.slides.push([begin,b.v.length/3,3])
  }
  const end=shape.length-1
  for(let k=-4;k<4;k++)b.face([cut,shape[end][0],0],outline(end,k+1),outline(end,k),null,icm?face:slate)
  const center=(i:number):Pt=>{const a=outline(i,0);return [a[0]+.03,a[1],0]}
  if(!sprinter&&model!=='DBET')b.beam(center(5),center(7),.054,0x08131c)
  headlights(b,model,outline,tail)
  wipers(b,outline,5,1.562)
  for(const s of [-1,1]){
    if(virm||sprinter||db){
      // Recess the small side pane inside the coloured A-pillar. Split
      // the glazing at each crease so it stays on the tapered cab wall.
      const start=b.v.length/3
      for(const [a,c] of [[5.197,6],[6,6.515]]){
        const p=(v:number,k:number)=>skin(outline,v,s*k,.042)
        b.face(p(a,3.246),p(c,3.246),p(c,3.932),p(a,3.932),glass)
      }
      gates.slides.push([start,b.v.length/3,3])
    }
    for(const boundary of [5,7]){
      for(let j=0;j<3;j++)b.beam(outline(boundary,s*j),outline(boundary,s*(j+1)),.062,black)
    }
    b.beam(outline(5,3*s),outline(7,3*s),.084,black)
    for(let k=0;k<4;k++){
      const q=(row:number,u:number)=>skin(outline,row,u*s,.016)
      const a=k===0?.372:k,c=k===3?3.996:k+1
      b.face(q(1.512,a),q(db?1.872:1.591,a),q(db?1.872:1.591,c),q(1.512,c),db||sprinter?white:shade(face,.57))
    }
    b.box(8.402,.913,s*.567,.183,.102,.195,black)
    for(let j=0;j<3;j++)b.box(8.499,.874+j*.039,s*.567,.023,.014,.086,0xa1aa9d)
    b.box(8.473,.672,s*.299,.132,.051,.165,0xffc43c)
    b.beam([8.379,.766,.391*s],[8.463,.569,.498*s],.047,0x2b363c)
    b.beam([8.463,.569,.498*s],[8.441,.529,.665*s],.047,0x313a45)
    b.beam([8.441,.529,.665*s],[8.311,.827,.823*s],.047,0x262b31)
  }
  b.box(8.46,.91,0,.196,.414,.672,0x252c32)
  b.box(8.524,.898,0,.2,.252,.499,0x575957)
  b.box(8.621,.861,0,.044,.101,.363,0x2a3338)
  b.orb(8.638,.927,.131,.042,.065,.078,0xa3a490,7,4)
  if(regional(model)){
    for(const s of [-1,1]){
      const q=(row:number,u:number)=>skin(outline,row,u*s,.031)
      if(model==='SBHH'||model==='DBET'){
        const p=(i:number,w:number)=>q(i,2.095+(i-1)*.07+w)
        for(let i=1;i<5;i++)b.face(p(i,0),p(i,.586),p(i+1,.586),p(i+1,0),white)
      }else{
        const p=(i:number,h:number)=>q(3.184+i*.297+h,i)
        for(const [a,c] of [[.641,1],[1,1.857]])b.face(p(a,0),p(a,.188),p(c,.188),p(c,0),white)
      }
    }
  }
  if(db)dbPlate(b,8.396,1.577,.482,.248)
  if(model!=='ICM')b.box(8.433,1.881,0,.124,.161,.478,0x193143)
  const roofFront=shape[8][1]
  gates.roof=roofFront
  if(model!=='ICM'){
    b.box(roofFront+.139,top-.284,0,.342,.307,1.59,black)
    b.box(roofFront+.319,top-.104,0,.193,.059,1.693,slate)
    if(model!=='M7'&&!lu){
      b.box(roofFront+.323,top-.492,0,.061,.112,.298,black)
      if(!tail)b.box(roofFront+.359,top-.495,0,.037,.073,.214,0xfff8dc,-1.481)
    }
  }
  if(icm){
    // Sloping crown, two side panes and a rubber seal around the old doors.
    const crest=(x:number,j:number,s:number):Pt=>{
      const [h,,z]=shape[j]
      return [x,h-(7-x)*(j-6)*.049,s*z]
    }
    for(const s of [-1,1]){
      for(let j=6;j<9;j++)b.face(crest(7,j,s),crest(7,j+1,s),crest(4.66,j+1,s),crest(4.66,j,s),face)
      b.face(crest(4.66,6,s),crest(4.66,9,s),crest(4.66,9,-s),null,face)
      const side=(u:number,h:number):Pt=>[u,h,s*(1.566-.465*Math.max(0,h-3.426))]
      const begin=b.v.length/3
      for(const [a,c] of [[3.114,3.426],[3.426,3.886]]){
        b.face(side(6.544,a),side(7,a),side(7,c),side(6.544,c),glass)
        b.face(side(7,a),[7.553,a,s*(1.486-.163*(a-3.114))],[7.553,c,s*(1.486-.163*(c-3.114))],side(7,c),glass)
      }
      gates.slides.push([begin,b.v.length/3,3])
      for(let j=1;j<5;j++){
        const a=j===1?1.582:j,c=j===4?4.681:j+1
        const q=(v:number,u:number,h:number)=>skin(outline,v,s*u,h)
        b.face(q(a,0,.022),q(a,.59,.022),q(c,.59,.022),q(c,0,.022),0x6d4924)
        const d=j===1?a+.121:a,e=j===4?c-.128:c
        b.face(q(d,.011,.031),q(d,.556,.031),q(e,.556,.031),q(e,.011,.031),yellow)
      }
      b.beam([8.384,2.073,s*.362],[8.373,2.19,s*.362],.035,black)
    }
    b.face(crest(7,9,1),crest(4.66,9,1),crest(4.66,9,-1),crest(7,9,-1),face)
    b.box(8.243,2.842,0,.112,.147,.324,black)
    if(!tail)b.box(8.302,2.842,0,.016,.096,.219,0xfff3c1,-1.4)
    b.box(7.692,4.22,0,.245,.307,1.575,black)
  }
  // AM96 gangway front. The heavy black surround folds aside when units couple.
  if(model==='AM96'){
    for(const k of [-1,1]){
      b.beam([8.4,1.23,k*1.219],[7.874,3.44,k*1.207],.221,0x262b30,.274)
      b.beam([8.38,1.35,k*.512],[7.938,3.44,k*.514],.083,0x292c30,.089)
    }
    b.box(7.897,3.49,0,.248,.25,2.53,0x282c30)
    b.box(8.45,1.17,0,.183,.195,2.516,0x282c30)
    b.box(8.441,1.843,0,.086,.941,.856,0xf5bb25)
  }
  if(be||lu){
    for(const s of [-1,1]){
      const v=s*1.459
      b.beam([cut,2.089,v],[7.97,1.317,s*1.223],.33,be?data.band:black,.099)
    }
    if(model==='M7'||lu){
      b.box(6.259,top+.033,0,.792,.213,1.76,slate)
      b.box(6.68,top+.079,0,.046,.098,.45,0xfff8d1,-1.2)
    }
  }
}
function operatorMark(b:Batch,x:number,y:number,z:number,belgianMark:boolean){
  const s=Math.sign(z)
  if(belgianMark){
    for(let i=0;i<18;i++){
      const a=Math.PI*i/9,d=Math.PI*(i+1)/9
      const at=(t:number):Pt=>[x+.439*Math.cos(t),y+.216*Math.sin(t),z]
      b.beam(at(a),at(d),.032,white,.027)
    }
    b.panel(x-.095*s,y,z,.042,.255,white)
    for(const k of [-1,1])b.ring(x+.035*s,y+.064*k,z+.004*s,.084,.038,white,9)
  }else{
    for(let i=0;i<3;i++)b.beam([x-.45+i*.273,y-.09,z],[x-.11+i*.273,y+.098,z],.073,white,.034)
  }
}
// A full power car on both ends of a TGV and PBKA. Push–pull sets
// have one locomotive and a driving trailer. No passengers board a motor.
function motor(b:Batch,m:Model,front:number,top:number,tail:boolean,gates:Entrances){
  const french=inoui(m),red=m==='PBKA',ec=m==='EUROCITY',db=hauled(m)
  const skin=enginePaint[m]??(m==='NIGHTJET'?0xb6293c:m==='SLEEPER'?0x1b5556:red?stock.PBKA.body:ec?0x264970:stock[m].body)
  const length=front+8.454,mid=front-length/2
  const band=overnight(m)?0xffd490:french?0xc32948:red?0xdfd6ca:ec?yellow:m==='IC2'?0xe22032:db?white:0x405282
  b.extrudeX(-8.454,front,[[.78,1.3],[1.1,1.54],[top-.58,1.54],[top-.2,1.29],[top,.78],
    [top,-.78],[top-.2,-1.29],[top-.58,-1.54],[1.1,-1.54],[.78,-1.3]],skin)
  b.box(mid,.873,0,length,.392,2.64,0x3b4655)
  b.box(mid,top-.08,0,length,.17,1.78,slate)
  gangway(b,-1,true)
  for(const sign of [-1,1]){
    const z=1.558*sign,delta=.012*sign
    b.panel(mid,1.233,z,length,red?.251:.172,band)
    if(red)b.panel(mid,1.081,z+delta,length,.095,0x9299a0)
    b.panel(mid,3.334,z,length,.073,band)
    b.panel(front-.49,2.977,z,.943,.704,glass)
    b.panel(front-1.514,2.162,z,.815,2.19,french?claret:shade(skin,.91))
    b.panel(front-1.514,2.829,z+delta,.54,.717,glass)
    b.panel(front-1.24,1.797,z+delta,.06,.32,white)
    for(const h of [1.51,1.698,1.88])b.panel(front-1.599,h,z+delta,.5,.04,slate)
    for(let i=0;i<3;i++){
      const x=-6.771+i*2.174
      b.panel(x,2.614,z,2.085,.998,0x25364d)
      for(let j=0;j<7;j++)b.panel(x,2.202+j*.134,z+delta,2.063,.052,0x607083)
      b.panel(x,1.754,z,1.91,.26,shade(skin,.7))
    }
    const x=front-3.23
    if(red){
      b.panel(x,2.468,z,2.583,1.19,skin)
    }else if(!db){
      b.panel(x,2.523,z,1.66,.557,french?claret:ec?yellow:white)
      for(let i=-1;i<=1;i++)b.beam([x-.163+i*.378,2.387,z+delta],[x+.12+i*.378,2.673,z+delta],.103,french?white:skin,.027)
    }else{
      b.panel(x,2.523,z,1.69,.644,skin)
      for(let j=0;j<4;j++)b.panel(front-2.316,1.434+j*.14,z,.517,.064,shade(skin,.73))
    }
    b.panel(mid+2.15,stock[m].deck?2.411:3.274,z+delta,2.154,.283,black)
  }
  nose(b,m,front,top,tail,gates)
  if(m==='SYLT'){
    for(const u of [-5.244,1.679]){
      b.box(u,top+.074,0,2.67,.217,1.4,slate)
      for(let j=-5;j<=5;j++)b.box(u+j*.217,top+.194,0,.141,.081,1.27,0x283137)
    }
  }else roofGear(b,top,true)
}
export function coach(model:Model,part:number,electric:boolean,gates:Entrances) {
  const d=stock[model],head=part===1||part===2,tail=part===2
  const be=belgian(model),lu=luxembourg(model),ter=model==='TER2N'
  const b=new Batch(),rng=new Rng(model+part)
  const length=carLength-.31,single=d.cars===1,back=single?-6.38:-length*.5
  const width=1.545,deck=d.deck&&!singleEnd(model,head),ice=express(model),long=streamline(model)
  const powered=head&&(inoui(model)||model==='PBKA'||locomotive(model)&&!tail)
  const cab=head&&!(tail&&conventional(model))
  const top=powered?3.977:deck?4.52:model==='ICM'?4.06:3.898
  const front=cab?(model==='PBKA'?4.19:ice?model==='ICE4'?5.11:4.43:long?5.34:model==='ICM'?7.0:6.38):length*.5
  gates.front=front;gates.top=top
  if(model==='CARGO'){
    freight(b,head,tail,part,gates)
    if(head)roofGear(b,4,true)
  }
  else if(model==='HSB'&&part===1){steamEngine(b,gates);return b.geometry(true)}
  else if(model==='SYLT'&&!powered)autoWagon(b,tail,part)
  else if(powered)motor(b,model,front,top,tail,gates)
  else{
    const section:Pair[]=[[.79,width-.2],[1.06,width],[top-.68,width],[top-.22,width-.22],[top-.07,width-.52],[top,.77],[top,-.77],[top-.07,-width+.52],[top-.22,-width+.22],[top-.68,-width],[1.06,-width],[.79,-width+.2]]
    b.extrudeX(back,front,section,d.body)
    const centre=(front+back)/2,span=front-back
    b.box(centre,.81,0,span,.44,2.78,0x394350)
    b.box(centre,top-.105,0,span,.191,1.954,0x596474)
    b.box(0,.6,0,7.8,.49,2.18,0x424e56)
    const access=entrances[model]??(model==='NIGHTJET'?0xb43442:model==='SLEEPER'?0x357577:inoui(model)||model==='EUROCITY'?0xc72c48:be?0xcc3435:lu?0xebecdf:
      model==='PBKA'?0x8d1234:model==='EUROBAHN'||model==='VIAS'?0xedb523:ter?0x3d70a8:ice?0xf3f1e7:deck||model==='ICM'?d.body:(model==='SNG'||model==='SLT'||model==='EUROSTAR'?yellow:d.band))
    for(const s of [-1,1]){
      const z=s*(width+.012)
      if(european(model))sides(b,model,centre,z,span,deck,head)
      else if(deck&&(be||lu||ter)){
        for(const h of [1.808,3.18])b.panel(centre,h,z,span,lu?1.071:1.017,lu?0x313944:0x253d54)
        b.panel(centre,2.421,z+s*.009,span,.424,d.band)
        b.panel(centre,1.155,z+s*.006,span,.273,d.band)
        b.panel(centre,3.748,z+s*.007,span,.149,model==='M6'?0xe2bf24:d.band)
        if(lu){
          b.box(centre,top-.135,s*.74,span,.179,.71,claret)
          if(head)b.panel(front-1.059,2.324,z+s*.018,2.114,2.791,claret)
        }
      }else if(deck){
        b.panel(centre,2.553,z,span,2.39,d.band)
        b.panel(centre,2.408,z+s*.012,span,.127,shade(d.band,1.4))
      }else{
        b.panel(centre,2.45,z,span,1.32,ice||be?0x303e50:d.band)
        if(be){
          b.panel(centre,3.168,z+s*.011,span,.079,model==='MW41'?0xd1262b:0x1c4d8c)
          b.panel(centre,1.46,z+s*.011,span,.109,0x1c4d8c)
          if(head)b.panel(front-.31,1.491,z+s*.022,.618,.95,yellow)
        }
        if(ice)b.panel(centre,1.47,z,span,.182,0xe32737)
        else if(d.body!==yellow)b.panel(centre,1.27,z,span,.21,d.band)
      }
      if(model==='PBKA'){
        b.panel(centre,1.442,z+s*.016,span,.694,0xdddcd9)
        b.panel(centre,1.802,z+s*.021,span,.087,0xb2afb2)
        b.panel(centre,3.115,z+s*.018,span,.107,0xbf2542)
        for(const edge of [-1,1]){
          const v=centre+edge*(span*.5-.7)
          b.panel(v,1.46,z+s*.025,1.39,.817,d.body)
          b.beam([v-1.36*edge,1.077,z+s*.023],[v,1.823,z+s*.023],.298,d.body,.025)
        }
      }
      if(overnight(model)){
        const ink=model==='NIGHTJET'?0xdb5963:0xf4c065
        b.panel(centre,1.304,z+s*.042,span,.12,ink)
        b.panel(centre,3.144,z+s*.04,span,.055,ink)
        if(model==='NIGHTJET')for(let i=0;i<21;i++){
          const x=centre-4.995+i*.5,h=1.542+.164*Math.sin(i*1.65),d=i%3===0?.108:.043
          b.panel(x,h,z+s*.066,d,d*.46,0xf8dfaa)
          if(i%3===0)b.panel(x,h,z+s*.066,d*.46,d*1.54,0xfffceb)
        }
      }
      if(inoui(model)||model==='VIAS'||model==='EUROBAHN'||model==='EUROCITY'){
        const colour=inoui(model)?0xba2549:model==='EUROCITY'?0x2767a2:0xf2b72c
        b.panel(centre,1.239,z+s*.032,span,.14,colour)
        b.panel(centre,deck?3.76:3.182,z+s*.032,span,.083,colour)
        if(model==='VIAS')b.panel(centre,1.521,z+s*.041,span,.307,0x6ebdc5)
      }
      b.panel(centre,1.038,z+s*.01,span,.118,deck?d.body:slate)
      const left=back+1.6,right=front-1.37
      const doors=suburban(model)&&!single?[left,centre,right]:[left,right]
      for(let sector=1;sector<doors.length;sector++){
        const before=doors[sector-1]+.791,after=doors[sector]-.791
        const count=Math.max(1,Math.round((after-before)/1.475)),step=(after-before)/count
        for(let j=0;j<count;j++){
        const x=before+step*(j+.5)
        const begin=b.v.length/3
        if(deck){
          windowPane(b,x,1.793,z+s*.025,step-.178,.68,rng)
          windowPane(b,x,3.18,z+s*.025,step-.178,.826,rng)
        }else if(overnight(model)){
          windowPane(b,x,2.47,z+s*.026,step-.35,.918,rng)
          const cloth=j%4===2?.878:j%3===1?.522:.115
          b.panel(x,2.925-cloth*.5,z+s*.055,step-.336,cloth,model==='NIGHTJET'?0x79778a:0xa19476)
          b.panel(x,2.904-cloth,z+s*.06,step-.311,.042,0xe2c99d)
        }else windowPane(b,x,2.47,z+s*.026,step-.137,1.058,rng)
        gates.slides.push([begin,b.v.length/3,3])
        }
      }
      for(const x of doors){
        gates.build(b,x,z+s*.063,access,deck)
        const xu=x+(x<centre?1:-1)*.961,h=deck?2.409:2.583
        const ink=deck&&european(model)?black:white
        for(const i of [-1,0,1])b.panel(xu,h+i*.12,z+s*.069,.161,.04,ink)
        for(const i of [-1,1])b.panel(xu+i*.061*s,h+i*.06,z+s*.069,.039,.121,ink)
        if(deck)b.panel(x,3.586,z+s*.045,1.7,.596,d.body)
      }
      if(be||lu){
        if(!deck)b.panel(centre,1.52,z+s*.032,1.47,.474,d.band)
        operatorMark(b,centre,deck?2.41:1.52,z+s*.056,be)
      }else if(european(model)){
        if(ice&&head){
          // Reserve a white panel for the large grey ICE wordmark.
          const x=front-3.617
          b.panel(x,2.413,z+s*.069,2.582,1.614,d.body)
        }
        if(tail&&conventional(model)){
          b.box(8.526,1.56,s*.954,.09,.152,.137,0xdc181e,-1.3)
          tailLamp[model]=[8.571,1.56,.954]
        }
      }else if(model==='PBKA'||model==='EUROSTAR'){
        b.panel(centre,1.491,z+s*.052,2.26,.487,model==='PBKA'?0xdedcdb:d.body)
      }else if(overnight(model)||inoui(model)||model==='OUIGO'||model==='VIAS'||model==='EUROBAHN'||model==='EUROCITY'||ter){
        const h=deck?2.406:1.545,ink=motorInk(model)
        b.panel(centre,h,z+s*.057,1.02,.35,ink)
        for(let j=-1;j<2;j++)b.panel(centre+j*.22,h,z+s*.069,.099,.18,white)
      }else symbol(b,centre,deck?2.408:1.56,z+s*.05,deck?white:d.band)
      if(!ice||!head)b.panel(centre+2.15,deck?2.411:3.274,z+s*.045,2.154,.283,black)
      if(deck&&!be&&!lu&&!european(model))b.panel(centre,3.768,z+s*.05,span,.063,d.body)
    }
    if(cab)nose(b,model,front,top,tail,gates)
    else gangway(b,1)
    if(single)b.at(0,0,0,Math.PI,()=>nose(b,model,-back,top,true,gates))
    else gangway(b,-1)
    if(model!=='HSB')roofGear(b,top,electric&&!inoui(model)&&!locomotive(model)&&model!=='PBKA'&&model!=='SBBA'&&model!=='SBHH'&&(part===0||part===1&&d.cars<3))
  }
  bogie(b,-5.7);bogie(b,5.5)
  return b.geometry(true)
}
function motorInk(m:Model){return inoui(m)||m==='DB'||m==='ICE'||m==='DBRE'?0xc42045:stock[m].band}
type SetPiece={mesh:T.InstancedMesh,n:number,opening:T.InstancedBufferAttribute,alpha:T.InstancedBufferAttribute,gates:Entrances}
// Beyond the close-up stock the atlas draws the track but does not draw
// train symbols at eye level. Retain the actual cars in that gap. These
// shells use the same bogie chords and livery as the detailed vehicles.
class DistantStock {
  private pool=new Map<string,T.InstancedMesh>()
  private parent:T.Group
  constructor(parent:T.Group){this.parent=parent}
  begin(){for(const m of this.pool.values())m.count=0}
  add(type:Model,part:number,matrix:T.Matrix4){
    const key=type+part
    let mesh=this.pool.get(key)
    if(!mesh){
      const b=new Batch(),{body,band,deck}=stock[type],height=deck?4.57:3.9
      const freight=type==='CARGO'||type==='SYLT',cab=part!==0
      b.box(0,.66,0,15.71,.84,2.49,0x2e3641)
      b.box(cab?-.51:0,height/2+.39,0,cab?15.7:16.73,height-.78,2.97,body)
      b.box(cab?-.58:0,height,0,cab?15.24:16.21,.21,2.74,0x67707a)
      if(!freight){
        b.box(-.4,1.64,0,15.77,.29,3.018,band)
        for(const y of deck?[1.98,3.59]:[2.56]){
          b.box(-.38,y,0,15.52,.91,3.034,0x203448)
          for(let i=-3;i<=3;i++)b.box(i*2-.37,y,0,1.68,.65,3.048,0x566d7b,.84)
        }
      }
      if(cab){
        b.box(7.82,1.86,0,1.23,2.26,2.7,body)
        b.box(7.48,2.91,0,.81,.96,2.59,0x162c46)
        for(const d of [-.96,.96])b.box(8.46,1.74,d,.13,.38,.5,part===1?0xfff0bc:0xd92329,-1)
      }
      mesh=new T.InstancedMesh(b.geometry(),modelMat,128)
      mesh.frustumCulled=false;mesh.count=0
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.pool.set(key,mesh);this.parent.add(mesh)
    }
    if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,matrix)
  }
  end(){
    for(const m of this.pool.values()){
      m.visible=m.count>0
      if(!m.count)continue
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0,m.count*16)
      m.instanceMatrix.needsUpdate=true
    }
  }
}
export class RollingStock {
  group=new T.Group()
  store=new Map<string,SetPiece>()
  boarding=new Boarding(this.group)
  indicators=new Indicators(this.group)
  private distant=new DistantStock(this.group)
  seen:Train[]=[]
  private view=new T.Frustum()
  private matrix=new T.Matrix4()
  private rotation=new T.Matrix4()
  private bounds=new T.Sphere(new T.Vector3(),57)
  constructor(scene:T.Scene) {
    scene.add(this.group)
  }
  private template(model:Model,part:number,electric:boolean){
    const key=model+part+(electric?'e':'d')
    let result=this.store.get(key)
    if(!result){
      const gates=new Entrances(),g=coach(model,part,electric,gates)
      const mesh=new T.InstancedMesh(g,carriageMat,84)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      const opening=gates.attach(g,84)
      mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
      const alpha=new T.InstancedBufferAttribute(new Float32Array(84),1).setUsage(T.DynamicDrawUsage)
      g.setAttribute('visibilityFactor',alpha)
      result={mesh,n:0,gates,opening,alpha}
      this.store.set(key,result);this.group.add(mesh)
    }
    return result
  }
  update(sim:Simulation,rig:CameraRig){
    const hide=rig.distance>750
    this.seen.length=0
    this.group.visible=!hide
    if(hide)return
    this.boarding.begin()
    this.indicators.begin()
    this.distant.begin()
    const camera=rig.camera
    const range=rig.section?800:rig.eyeLevel||rig.mode==='follow'?2140:1550
    this.view.setFromProjectionMatrix(this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const o of this.store.values())o.n=0
    const center=rig.center,matrix=this.matrix,rot=this.rotation
    for(const t of sim.running){
      // A station can have a second, offset deck. Bound the entire curve
      // from its actual rail endpoint before resolving the platform fan.
      const link=t.link,a=link.floorA,b=link.floorB
      const reach=range+link.length*.5+22
      if(t.pos>=0&&t.pos<=link.length&&(Math.abs((a.x+b.x)*.5-center.x)>reach||Math.abs((a.z+b.z)*.5-center.z)>reach))continue
      const p=t.pose()
      const distance=(p.x-center.x)**2+(p.z-center.z)**2
      if(distance>range*range)continue
      const visibility=t.visibleFraction
      if(distance>620**2&&t!==rig.train&&visibility===1){
        if(rig.distance>694||t.underground)continue
        this.bounds.center.set(p.x,p.y+2.4,p.z)
        if(!this.view.intersectsSphere(this.bounds))continue
        this.seen.push(t)
        for(let j=0;j<t.stock.cars;j++){
          const s=t.half-(j+.5)*carLength,tail=j>0&&j+1===t.stock.cars
          const f=t.pose(s+5.75),rear=t.pose(s-5.75)
          matrix.makeRotationY(-Math.atan2(f.z-rear.z,f.x-rear.x))
          matrix.multiply(rot.makeRotationZ(Math.atan((f.y-rear.y)/11.5)))
          if(tail)matrix.multiply(rot.makeRotationY(Math.PI))
          matrix.setPosition((f.x+rear.x)*.5,(f.y+rear.y)*.5+.017,(f.z+rear.z)*.5)
          this.distant.add(t.model,j===0?1:tail?2:0,matrix)
        }
        continue
      }
      const fromSeat=rig.inside&&t===rig.train
      const opening=doorPhase(t,sim)
      if(!fromSeat)this.seen.push(t)
      else if(!opening)continue
      this.bounds.center.set(p.x,p.y+2.4,p.z)
      if(distance>Math.max(165,rig.distance*.94)**2&&!this.view.intersectsSphere(this.bounds))continue
      const row=visibility>.94&&!fromSeat&&t.model!=='CARGO'&&distance<306**2&&rig.distance<335?this.indicators.row(t):-1
      const count=t.stock.cars
      for(let j=0;j<count;j++){
        const tail=j>0&&j===count-1,part=j===0?1:tail?2:t.model==='CARGO'||t.model==='SYLT'?j+3:0
        const piece=this.template(t.model,part,t.line.electric)
        if(piece.n>=piece.mesh.instanceMatrix.count)continue
        const s=(count*.5-.5-j)*carLength
        if(opening&&distance<246**2&&rig.distance<340)this.boarding.add(t,sim,j,s,tail,piece.gates.locations)
        if(fromSeat)continue
        piece.alpha.setX(piece.n,visibility)
        piece.opening.setX(piece.n,t.model==='HSB'&&j===0?(t.meters*KM/717)%(2*Math.PI):tail?-opening:opening)
        const f=t.pose(s+5.75),b=t.pose(s-5.75)
        matrix.makeRotationY(-Math.atan2(f.z-b.z,f.x-b.x))
        matrix.multiply(rot.makeRotationZ(Math.atan((f.y-b.y)/11.5)))
        if(tail)matrix.multiply(rot.makeRotationY(Math.PI))
        matrix.setPosition((f.x+b.x)*.5,(f.y+b.y)*.5+.017,(f.z+b.z)*.5)
        piece.mesh.setMatrixAt(piece.n++,matrix)
        if(row>=0){
          const g=piece.gates
          this.indicators.add(t,row,matrix,part,g.front,g.top,g.roof)
        }
      }
    }
    this.boarding.end()
    this.indicators.end()
    this.distant.end()
    for(const o of this.store.values()){
      o.mesh.count=o.n;o.mesh.visible=o.n>0
      if(o.n){
        const m=o.mesh.instanceMatrix
        m.clearUpdateRanges();m.addUpdateRange(0,o.n*16);m.needsUpdate=true
        o.alpha.clearUpdateRanges();o.alpha.addUpdateRange(0,o.n);o.alpha.needsUpdate=true
        o.opening.clearUpdateRanges();o.opening.addUpdateRange(0,o.n);o.opening.needsUpdate=true
      }
    }
  }
}

