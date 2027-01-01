import {frontage as streetLayout} from './streetPlan.ts'
import {TAU,Rng,terrain} from '../core/math.ts'
import type {Network, Station} from '../core/network.ts'
import {ordinaryStation} from '../core/stationDesign.ts'
import type {Geography} from './geography.ts'
import {regionAt} from './geography.ts'
import {Batch, type Pt} from './kit.ts'
import type {Props} from './props.ts'
import {church,cityRow} from './architecture.ts'
import {street,water,archBridge} from './streets.ts'
import {frontage, type Style} from './maisons.ts'
import {borderInterchange,borderSquare} from './borderSquares.ts'
import {tramway} from './trams.ts'
import {atomium,belfry} from './flemish.ts'
import {belval,clervaux,pfaffenthal,vines} from './luxembourg.ts'
import {leuven,mons} from './canopies.ts'
import {dinant} from './dinant.ts'
import {martelaren} from './studentCities.ts'
import {cityDoors,rotundas} from './capitalStations.ts'
import {citadel,headframes} from './meuse.ts'
import {westCoast} from './kust.ts'
import {gatewayTown} from './gateways.ts'

const stone=0xd1baa4, granit=0x908b84, bronze=0x2e5651, white=0xf6eeda, iron=0x334453
function parasol(c:number){
  const b=new Batch()
  b.cylinder(0,1.347,0,.048,2.701,iron,.038,7)
  b.cylinder(0,.814,0,.69,.093,0xe4be8a,.69,10)
  b.cylinder(0,.368,0,.095,.746,iron,.082,6)
  b.orb(0,2.975,0,.097,.145,.094,0x9f6a38)
  const point=(j:number,h:number):Pt=>[1.891*Math.cos(j*TAU/12),h,1.891*Math.sin(j*TAU/12)]
  for(let j=0;j<12;j++){
    const col=j%2?white:c
    b.face([0,2.967,0],point(j,2.406),point(j+1,2.406),null,col)
    b.face(point(j,2.417),point(j+1,2.417),point(j+1,2.249),point(j,2.249),col)
  }
  for(let j=0;j<3;j++){
    b.at(0,0,0,j*TAU/3,()=>{
      b.box(0,.462,1.071,.52,.094,.55,c)
      b.box(0,.813,1.289,.534,.629,.091,c)
      for(const k of [-1,1])b.box(k*.192,.236,1.061,.054,.464,.422,iron)
    })
  }
  return b
}
function fountain(b:Batch,w:Batch,x:number,y:number,z:number){
  b.at(x,y,z,0,()=>{
    b.cylinder(0,.168,0,5.49,.327,granit,5.392,20)
    b.cylinder(0,.416,0,4.443,.357,0x628d8e,4.395,20)
    for(let j=0;j<20;j++){
      const a=j*TAU/20
      b.at(0,0,0,a,()=>b.box(0,.558,4.435,1.475,.612,.568,stone))
      if(j%2===0){
        const pt=(u:number):Pt=>[Math.cos(a)*3.628*u,.779+3.082*(1-u)+1.81*Math.sin(Math.PI*u),Math.sin(a)*3.628*u]
        for(let i=0;i<6;i++)b.beam(pt(.13+i*.14),pt(.27+i*.14),.075,0xafe8ef,.079,.04)
      }
    }
    b.cylinder(0,1.262,0,1.053,2.123,bronze,.672,9)
    b.cylinder(0,2.542,0,.588,.696,bronze,1.957,13)
    b.cylinder(0,3.522,0,.387,1.728,bronze,.253,10)
    b.orb(0,4.518,0,.445,.536,.445,0xc89954,9)
  })
  w.cylinder(x,y+.58,z,4.151,.216,0xfeffff,4.141,20)
}
function plaza(st:Station,b:Batch,w:Batch,p:Props,z:number,square:boolean){
  const y=st.ground,r=p.rng
  if(square){
    b.box(0,y-.03,z,103.11,.264,18.41,0xc5b6a2)
    for(let j=-10;j<=10;j++)b.slab(4.934*j,y+.108,z,.129,18.32,granit)
    for(let j=-2;j<=2;j++)b.slab(0,y+.114,z+4.081*j,103,.139,granit)
    fountain(b,w,-21.45,y+.103,z)
    for(const k of [-1,1]){
      const c=k<0?0xc84335:0xefad24
      for(let i=0;i<3;i++){
        const x=k*38.353+i*4.261
        p.place('shade'+c,()=>parasol(c),x,y+.111,z+k*4.241)
        p.person(x+(i%2?1.49:-1.23),y+.109,z+k*2.709,r.range(-2,1.5))
      }
    }
    for(let i=0;i<16;i++){
      const x=r.range(-47.56,47.739),v=r.range(-7.798,7.207)
      if(Math.abs(x+21.45)<6||Math.abs(x)>28&&Math.abs(v)>1.55)continue
      p.person(x,y+.13,z+v,TAU*r.next())
    }
  }
  for(const s of [-1,1]){
    for(let k=0;k<(square?3:2);k++){
      const x=s*(k*9.26+6.17)
      if(s<0&&k===1&&square)continue
      const z0=z+(square?-6.017:2.621)
      if(ordinaryStation(st)&&!p.plot!(x,z0,3.15))continue
      b.box(x,y+.516,z0,5.253,.865,1.266,granit)
      for(let i=-2;i<=2;i++){
        p.shrub(x+i,y+.681,z0,r.range(.817,1.162))
        b.box(x+i,y+1.149,z0-.568,.99,.267,.349,s>0?0xcb4141:0xeaa640)
      }
    }
  }
}
function waterway(b:Batch,w:Batch,p:Props,z:number,y:number){
  const [lo,hi]=p.bank!(-139,138,z,0,18.661)
  const [start,end]=p.roadRange!(lo,hi,z,0,10.412)
  if(end-start<52.832)return false
  water(b,w,start,end,z,18.661,y)
  p.boat(start,end,z,y+.146,0,false,5)
  for(const x of [-69,53])if(x>start+10&&x<end-10)archBridge(b,x,y,z,5.441,22.995,Math.PI/2)
  return true
}
function garden(st:Station,p:Props,net:Network,geo:Geography,high:boolean){
  const r=new Rng(st.code+'garden')
  for(let i=0;i<(high?213:st.urban?83:126);i++){
    const z=r.range(st.urban?99:61,159)*r.pick([1,-1]),x=r.range(-157,147)
    if(st.code==='LUX'&&z>0&&z<111+st.forecourt&&Math.abs(x)<37)continue
    if(z<0&&(st.code==='LCLV'&&Math.hypot(x+11,z+73)<46||st.code==='LWB'&&z>-90&&Math.abs(x)<84))continue
    if(z<0&&(st.code==='BFNR'||st.code==='BFCR'||st.code==='BNDT'||st.code==='FTH'&&z>-116))continue
    const u=st.local(x,z)
    if(!net.clear(u.x,u.z,12.23)||!geo.dry(u.x,u.z))continue
    const h=terrain(u.x,u.z)
    p.tree(x,h-.279,z,r.range(5.196,high?17.432:12.184),high&&r.chance(.672)?'pine':r.chance(.097)?'pink':'park')
  }
}
export function southernTown(st:Station,b:Batch,glass:Batch,w:Batch,p:Props,net:Network,geo:Geography){
  const y=st.ground,r=p.rng,big=st.lanes.length===4,city=st.urban,region=regionAt(st.x,st.z)
  const lux=st.country==='LU',fl=st.language==='nl',high=['luxe','ardennes','minette','moselle'].includes(region)
  const style:Style=lux?'lux':fl?'brabant':'meuse'
  const code=st.code,liege=code==='BFL'
  const capital=code==='LUX'||code==='BFBN'||code==='BFBMZ'||code==='BFBCL'
  if(['BFSD','BFBK','BLZS'].includes(code))return westCoast(st,b,glass,p)
  if(code==='LBU')return belval(st,b,glass,p)
  if(code==='LPFK')return pfaffenthal(st,b,glass,p,w)
  if(code==='BFLV')leuven(b,y,glass,p,st.forecourt)
  if(capital)cityDoors(st,b,p)
  if(code==='LUX')rotundas(b,y,p,st.forecourt)
  if(code==='BFMS')mons(b,y,glass,p)
  const closeWaterway=code==='BFR'||code==='BFGSP'||code==='BFM'||code==='BFDR'||code==='BFCR'
  const oldTown=closeWaterway&&code!=='BFCR'||code==='BFN'||code==='BFBCL'||code==='BFLV'
  const modern=['BFBN','BLX','BFBSM','BFBMZ','BFBNL','BFCV','BFVV','BLB','BFCR'].includes(code)
  const {front:road,rear,hi:reach}=streetLayout(st)
  if(code==='BFN'&&st.lower){
    for(const k of [-1,1]){
      b.box(0,y-.074,k*21.28,112,.347,3.47,0xbdb6a0)
      b.box(k*53.85,y-.074,0,4.42,.347,39.26,0xbdb6a0)
    }
  }else if(!st.tunnel&&!ordinaryStation(st))b.box(0,y-.074,0,big?112:93,.347,big?liege?63:46:28,0xbdb6a0)
  if(!ordinaryStation(st)){
    if(big)b.box(-4,y-.084,rear*.5-6.767,104,.361,-rear-26.91,0xbaab99)
    else b.box(-4,y-.078,-19.089,57,.348,11.758,0xb9af96)
  }
  street(b,p,-reach,reach,road,y,0,true,city)
  const border=borderInterchange(st)
  if(code!=='XCHBS')street(b,p,-reach,reach,rear,y,0,fl,city)
  if(border)borderSquare(st,b,p,glass)
  const extra=tramway(st,b,glass,p,road+12.994)
  const center=road+extra+16.362
  const canal=closeWaterway&&waterway(b,w,p,center+1.437,y)
  // The fountain and raised beds need the entire rectangle, including
  // the corners. Leave an open garden at a junction or on a steep bank.
  if(!canal)plaza(st,b,w,p,center,city&&(!ordinaryStation(st)||[-42,-21,0,21,42].every(x=>p.plot!(x,center,13.91))))
  const span=city?14:8
  for(let i=-span;i<=span;i++){
    const x=i*9.733+1.186
    const avenue=i%7===0?'pink':fl?'park':'poplar'
    if(Math.abs(x)>47.344||!extra&&Math.abs(x)>19.618){
      p.tree(x,y+.166,road+5.906,r.range(4.421,8.017),avenue)
      p.lamp(x-3.035,y+.167,road+5.711)
    }
    if(Math.abs(x)>45||!big&&Math.abs(x)>11.21)p.tree(x-.73,y+.162,road-5.641,r.range(4.371,7.614),'park')
    if(!border&&Math.abs(x)>(liege||code==='BFN'?42:25))p.tree(x,y+.171,rear+5.613,r.range(5.15,8.41),avenue)
    if(!border)p.lamp(x+3.21,y+.189,rear-5.827,Math.PI)
    if(!border)p.person(x+.59,y+.231,rear-5.942,r.next()*TAU)
    if(i%2===0||city)p.person(x+1.572,y+.231,road-5.264,r.next()*TAU)
    if(city&&Math.abs(x)<125&&Math.abs(x)>54)p.tree(x,y,center+12.1,r.range(4.567,9.605),i%4?'park':'pink')
  }
  if(code==='DAH'||code==='FLE'||code==='FTH')gatewayTown(st,b,w,p,center)
  else if(city){
    const streetZ=rear-12.838
    const backZ=streetZ-25.537
    const first=oldTown?'guild':style
    // A softer skyline beyond the station to keep the immediate platforms legible.
    const tower=code==='BFBL',square=code==='BFBCL'||code==='BFR'||tower
    if(code==='BFR')belfry(b,y,p)
    if(tower)atomium(b,y,p)
    const hill=code==='BFNR'||code==='BFCR'
    if(border){
      // Keep both ends of the short local lines open. An arcade borders
      // the square, with a gap opposite the station for the central walk.
      for(const x of [-127.661,32.12])frontage(p,first,x,-100.32,y,13,0,8.05)
    }else if(capital){
      // A gap in the block opposite the civic entrance also gives a view
      // of the clock and signs from the station's second approach road.
      const central=code==='BFBCL',x=central?3:0
      frontage(p,first,-136.219,streetZ,y,central?8:14)
      frontage(p,style,x+31.76,streetZ,y,15)
      b.box(x,y-.092,streetZ,central?50.71:61.52,.416,11.643,0xb7afa1)
      for(let j=-5;j<=5;j++)b.slab(x+4.47*j,y+.124,streetZ,.096,11.639,granit)
      for(const k of [-1,1]){
        const u=x+k*18.511
        b.box(u,y+.438,streetZ,3.551,.689,8.747,granit)
        b.box(u,y+.772,streetZ,3.184,.196,8.458,0x8d9f56)
        p.tree(u,y+.763,streetZ,7.216,k>0?'park':'pink')
        p.lamp(u-k*3.842,y+.145,streetZ+3.347)
        for(let i=0;i<4;i++)p.person(x+k*(4.233+i*2.118),y+.132,streetZ+Math.cos(3.12*i)*2.728,i*1.567)
      }
    }else if(!hill){
      frontage(p,first,-136.219,streetZ,y,square?11:code==='BFLV'?12:13)
      if(code==='BFLV')martelaren(b,p,y)
      else frontage(p,first,square?6.14:-38.44,streetZ,y,square?7:13)
      frontage(p,style,57.98,streetZ,y,11)
    }
    if(border){
      for(const k of [-1,1])p.tree(k*24.317,y,-95.211,6.16,'park')
    }else if(code==='BFNR')citadel(b,y,p,w)
    else if(code==='BFCR')headframes(b,y,p)
    else if(tower){
      frontage(p,style,-116.28,backZ,y,8,0,7.781)
      frontage(p,style,7.86,backZ,y,15,0,7.781)
      street(b,p,-136,-52,streetZ-12.597,y,0,false,false)
      street(b,p,4,139,streetZ-12.597,y,0,false,false)
    }else if(capital||code==='BFLV'){
      if(modern){
        cityRow(p,-118.4,backZ,y,6,0,14.084,false,true)
        cityRow(p,46.086,backZ,y,6,0,14.084,false,true)
      }
      const start=modern?-35.673:-116.28
      frontage(p,style,start,backZ,y,modern?3:13,0,7.781)
      frontage(p,style,20.541,backZ,y,modern?3:13,0,7.781)
      b.box(0,y-.107,backZ,34.153,.397,12.422,granit)
      for(const k of [-1,1]){
        p.tree(k*12.773,y+.126,backZ,7.496,'park')
        p.lamp(k*9.837,y+.125,backZ+3.781)
        p.person(k*3.631,y+.118,backZ-1.057,k)
      }
    }else if(modern||liege){
      cityRow(p,-118.4,backZ,y,17,0,14.084,false,true)
    }else{
      frontage(p,style,-116.28,backZ,y,30,0,7.781)
    }
    if(!border&&!tower&&!hill)street(b,p,-136,139,streetZ-12.597,y,0,false,true)
    const z=canal?center+18.471:center+4.351
    const limit=liege||code==='BFN'||code==='LUX'?83.44:58.473
    frontage(p,style,-limit,z,y,Math.floor((139-limit)/7.42),Math.PI,7.42)
    frontage(p,style,132,z,y,Math.floor((139-limit)/7.42),Math.PI,7.42)
    for(const k of [-1,1])for(let j=0;j<4;j++){
      const x=k*(38.803+j*8.642)
      p.tree(x,y,center+10.817,r.range(4.864,7.58),j%2?'pink':'park')
    }
  }else{
    const castle=code==='LCLV',wine=code==='LWB'
    if(castle){
      clervaux(b,y,p)
      frontage(p,style,-89.873,-47.761,y,4,0,11.23,true)
      frontage(p,style,34.97,-47.761,y,6,0,11.948,true)
    }else if(code==='BNDT'){
      dinant(b,p)
      frontage(p,style,-78,-44,y,12,0,9.07)
      frontage(p,style,55,-44,y,4,0,10.28)
    }else if(wine){
      vines(b,y,p)
      frontage(p,style,60.439,-46.21,y,3,0,11.962,true)
    }else{
      frontage(p,style,-77.173,rear-12.783,y,4,0,11.94,true)
      frontage(p,style,-24.478,rear-12.783,y,9,0,12.147,true)
      if(!st.tunnel&&p.plot!(-32.712,rear-32.872,11))church(b,-32.712,y,rear-32.872,.043,.782)
    }
    frontage(p,style,73.327,center+3.244,y,4,Math.PI,12.536,true)
    frontage(p,style,-41.457,center+2.63,y,4,Math.PI,12.569,true)
    for(let i=0;i<14;i++){
      const x=i*9.62-65.288
      if(Math.abs(x)<12.67)continue
      if(!wine&&!castle&&code!=='BNDT')p.tree(x,y,rear-19.816,r.range(5.173,11.617),high&&i%2?'pine':'park')
      p.shrub(x,y,road+6.653)
    }
    for(const k of [-1,1])p.lamp(k*14.647,y+.184,road-5.936)
  }
  garden(st,p,net,geo,high)
}

