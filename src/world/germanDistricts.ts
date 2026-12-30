import { Batch, labelTexture, placard, type Pt } from './kit.ts'
import type { Props } from './props.ts'
import { airportDE,type Station } from '../core/network.ts'
import { germanAirport } from './germanAirports.ts'
import { marienplatz } from './germanSquares.ts'
import { street,water,archBridge } from './streets.ts'
import { frontage,streetProfile } from './streetPlan.ts'
import { curtain } from './germanHalls.ts'
import { berlinPlaza } from './berlin.ts'
import { germanStation } from '../core/stationDesign.ts'
import type { Mouth } from './roadSpace.ts'
import { wohnhaus } from './germanHomes.ts'
import {bahnplatz,shopfront} from './germanRoads.ts'
import {garden,urbanFront} from './stationPlots.ts'
import {inOpening,pedestrian,stationFrontages,wohnstrasse} from './germanBlocks.ts'
import {headSquare,prepareSquare} from './headSquare.ts'
import {bridgesWest,southLanding} from './munichRoads.ts'
import {scenicVillage} from './moselAlps.ts'
import {northernHall} from './northernHalls.ts'

const pi=Math.PI,stone=0xcdbf9f,cream=0xf1e7ca,soot=0x46484a,slate=0x46515a
function banner(b:Batch,x:number,y:number,z:number){
  b.cylinder(x,y+4.58,z,.071,9.16,0xc6c5bf)
  for(const [i,col] of [0x242328,0xdb1828,0xffb62e].entries()){
    const u=y+9.1-i*.696
    b.face([x,u,z],[x+1.716,u-.13,z+.317],[x+1.717,u-.831,z+.317],[x,u-.701,z],col)
    b.face([x+1.716,u-.13,z+.317],[x+3.602,u-.37,z-.234],[x+3.602,u-1.07,z-.234],[x+1.716,u-.831,z+.317],col)
  }
}


const pearl=0xd9dfde
function spree(st:Station,b:Batch,p:Props,w:Batch,gl:Batch){
  const y=st.ground,z=74.872
  // The Spree, station-side footways and the pedestrian bridge over the bend.
  const [l,h]=p.bank!(-182,176,z,0,22.163)
  if(h-l>51){
    water(b,w,l,h,z,22.163,y,0,true)
    for(const dir of [-1,1])b.box((l+h)*.5,y+.056,z+dir*13.641,h-l,.291,3.661,0xc6b698)
    if(l<-15&&h>5)archBridge(b,-8,y,z,3.188,22.976,pi/2,3.896)
    p.boat(l,h,z-3.263,y+.096,0,false,2)
  }
  // Small Reichstag silhouette on the far bank: four corner pavilions,
  // recessed colonnade, and a double spiral inside a transparent dome.
  const x=43,v=123
  if(p.plot!(x,v,24)){
    b.box(x,y+5.548,v,45.6,11.489,27.342,0xccb693)
    for(const q of [-1,1])for(const s of [-1,1]){
      const u=x+q*19.144,r=v+s*10.068
      b.box(u,y+7.669,r,8.896,15.804,8.852,stone)
      b.box(u,y+15.376,r,9.504,.85,9.544,cream)
      b.box(u,y+16.524,r,7.595,1.51,7.604,slate)
      banner(b,u,y+16.968,r)
    }
    for(const k of [-1,1]){
      b.box(x,y+6.247,v+k*13.726,26.841,9.286,.251,soot)
      for(let j=-5;j<=5;j++)b.cylinder(x+j*2.386,y+6.22,v+14.916*k,.514,9.78,cream)
      b.box(x,y+11.437,v+14.787*k,27.73,1.61,4.28,stone)
      b.extrudeX(x-11.031,x+11.031,[[y+11.93,v+k*16.432],[y+12.86,v+k*12.939],[y+11.93,v+k*9.49]],0xa39578)
    }
    b.cylinder(x,y+12.369,v,8.655,2.177,0xb7b0a3)
    gl.orb(x,y+13.42,v,8.164,6.659,8.164,0x8ac4d1,20,10)
    b.cylinder(x,y+16.23,v,1.088,5.938,0x637b83,3.97)
    const pt=(a:number,k:number):Pt=>[x+8.2*Math.cos(a)*Math.cos(k),y+13.307+6.787*Math.sin(k),v+8.2*Math.sin(a)*Math.cos(k)]
    for(let j=0;j<16;j++)for(let i=0;i<7;i++){
      const a=j*pi/8
      b.beam(pt(a,i*.209),pt(a,(i+1)*.209),.124,slate)
      b.beam(pt(a,i*.209),pt(a+pi/8,i*.209),.103,0x989d94)
    }
  }
}
function fernsehturm(b:Batch,x:number,y:number,z:number){
  b.cylinder(x,y+25.992,z,2.39,52.081,0xbdbfb4,1.219,12)
  b.orb(x,y+51.714,z,5.433,5.433,5.433,0xc5d0ce,16,10)
  b.cylinder(x,y+52.389,z,5.512,1.287,0x31536a,5.353,20,.373)
  b.cylinder(x,y+58.772,z,.932,4.771,pearl,.692)
  for(let j=0;j<9;j++)b.cylinder(x,y+62.105+2.004*j,z,.549-.043*j,2.013,j%2?pearl:0xd23627,.514-.043*j)
  b.orb(x,y+79.308,z,.312,.312,.312,0xd43b21,6,3,-1)
}

function dom(b:Batch,y:number,x:number,z:number,munich=false){
  const trim=munich?0xca7651:0x72695e,rock=munich?0xb15834:0x514c48
  b.at(x,y,z,.14,()=>{
    b.box(0,9.781,0,37.693,19.759,18.366,trim)
    b.extrudeX(-18.996,18.996,[[19.815,-9.638],[29.466,0],[19.815,9.638]],munich?0x87382a:0x435861)
    for(const k of [-1,1]){
      for(let j=-3;j<=4;j++){
        const x=2.1+j*3.869
        b.panel(x,11.391,k*9.225,1.996,11.57,0x242e37,.167)
        b.box(x+1.937,8.332,k*9.535,.807,16.548,1.186,rock)
        if(munich)continue
        b.beam([x+1.937,10.184,k*12.245],[x+1.937,19.717,k*9.326],.662,trim)
        b.cylinder(x+1.937,6.361,k*12.179,.838,12.722,rock,.683,6)
        b.cylinder(x+1.937,14.314,k*12.179,.709,3.47,rock,.05,6)
      }
      const x=-16.016,z=k*6.346
      b.box(x,16.664,z,7.46,33.248,7.361,trim)
      b.cylinder(x,35.14,z,4.159,8.236,rock,3.616,8)
      for(let j=0;j<4;j++){
        b.box(x,6+j*8,z,7.871,.506,7.845,rock)
        for(const s of [-1,1]){
          b.box(x+2.955*s,16.905,z+3.576*k,.512,33.81,.953,rock)
          b.panel(x+s*1.124,9+j*7.212,z+3.699*k,1.63,4.97,0x262529,.181)
          b.box(x-3.784,9+j*7.212,z+1.581*s,.17,4.893,1.672,0x312d27,.179)
        }
      }
      if(munich){
        b.orb(x,40.226,z,4.236,3.393,4.236,0x50847b,12,6)
        b.cylinder(x,43.924,z,.136,2.32,cream)
      }else{
        b.cylinder(x,46.117,z,4.221,17.87,soot,.213,8)
        for(let j=0;j<8;j++){
          const a=j*pi/4,u=Math.cos(a),v=Math.sin(a)
          b.beam([x+4.324*u,37.093,z+4.324*v],[x,55.821,z],.224,0x8b8175)
          b.cylinder(x+3.981*u,37.254,z+3.981*v,.756,9.762,rock,.064,6)
        }
        b.cylinder(x,56.641,z,.337,3.596,rock,.052)
      }
    }
  })
}


function concourse(st:Station,b:Batch,gl:Batch,p:Props){
  const y=st.ground,w=st.tunnelRadius(0)
  for(const k of [-1,1]){
    const x=-31*k,z=k*w
    b.box(0,y-.071,z+k*2.95,112,.434,5.918,0xc3c0b2)
    // Close the exposition cut with a parapet above each tunnel portal.
    b.box(k*56.71,y-.244,0,2.167,1.353,2*w+1.191,0xaba498)
    b.box(k*56.712,y+.458,0,2.373,.203,2*w+1.2,0xe5dec9)
    b.box(k*56.616,y+1.483,0,.137,.143,2*w,0x536570)
    gl.at(k*56.61,y,0,pi/2,()=>gl.panel(0,1.012,0,2*w,.925,0x86a9ad))
    for(let j=0;j<=12;j++)b.box(k*56.62,y+.984,w*(j/6-1),.106,1.122,.123,0x45555e)
    if(st.lanes.length===4)b.box(0,y-.122,z+k*11.88,110,.426,13.01,0xa39f95)
    b.box(x,y+4.531,z,11.195,.327,6.38,0x4d5964)
    b.box(x,y+4.287,z+2.724*k,8.92,.187,.286,0xfff5d6,-1.28)
    for(const a of [-1,1]){
      for(const c of [-1,1])b.box(x+5.12*a,y+2.143,z+2.38*c,.216,4.55,.217,0x4c565c)
      b.at(x+a*5.12,y,z,Math.PI/2,()=>gl.panel(0,2.303,0,4.901,4.016,0xa3b5bc))
    }
    b.box(x,y+3.623,z+k*3.005,10.59,1.273,.207,0x122b63)
    const t=labelTexture(768,84,g=>{
      g.fillStyle='#102967';g.fillRect(0,0,768,84)
      g.fillStyle='#168245';g.beginPath();g.arc(46,42,37,0,Math.PI*2);g.fill()
      g.fillStyle='white';g.textAlign='center';g.font='800 66px Arial';g.fillText('S',46,65)
      g.font='bold 49px Arial';g.fillText(st.name,424,59,658)
    })
    placard(p.root,t,x,y+3.638,z+k*3.126,10.51,1.155,k<0?Math.PI:0)
    for(let i=0;i<8;i++)p.person(x-4.349+i*1.157,y+.174,z+k*4.663,p.rng.range(-1.5,1.5))
  }
}
export function germanTown(st:Station,b:Batch,gl:Batch,w:Batch,p:Props,lanes:Mouth[]=[]){
  const y=st.ground,r=p.rng,big=st.lanes.length===4,city=st.urban,code=st.code
  const berlin=code==='DBHBF',m=code==='DMH',cologne=code==='DKK'
  const square=prepareSquare(st,p)
  const {front,lo,hi,rear}=frontage(st)
  const local=germanStation(st)
  const highland=['BW','BY'].includes(st.state)
  const capital=st.state==='BE'
  const outer=front-rear-5.9
  if(st.tunnel)concourse(st,b,gl,p)
  else if(berlin)berlinPlaza(b,y,front,rear)
  else if(local){
    const {length,halfWidth,apron,hallX,hallWidth,country,compact}=local
    const width=length+(compact?1.7:4.24)
    b.box(0,y-.166,0,width,.492,2*halfWidth+.7,country?0x9e9e80:0xb2ad9e)
    const [a,d]=p.roadRange!(lo,hi,rear,0,6.935)
    const reach=Math.min(width,hallWidth+(compact?5.2:10.5))
    const start=Math.max(a+4,hallX-reach/2),end=Math.min(d-4,hallX+reach/2)
    const depth=-rear-5.92-apron
    if(end>start&&depth>0){
      const x=(start+end)/2,z=rear+5.96+depth/2
      b.box(x,y-.114,z,end-start,.408,depth+.23,country?0xc4b499:0xbab7ab)
      b.slab(x,y+.102,z,Math.min(end-start,2.4),depth+.26,0xe0d4b9)
    }
  }
  else b.box(0,y-.158,(front+rear)/2,big?122:91,.526,outer,city?0xb2ad9e:0xbcb393)
  const streetLimits=p.roadRange!(lo,hi,front,0,6.935)
  const busAt=code==='DHHB'||berlin?33.762:16.728
  const walk=pedestrian(st,p,lanes,front)
  const bay=!walk&&city&&!bridgesWest.has(code)&&streetLimits[0]<busAt-20&&streetLimits[1]>busAt+20?bahnplatz(b,gl,p,st,front):undefined
  street(b,p,lo,hi,front,y,0,true,city,{bay,pedestrian:walk,profile:streetProfile(st,front)})
  if(code==='DMMP'){
    marienplatz(st,b,p)
    // Carry both pedestrian approaches into the square.
    const mode={pedestrian:pedestrian(st,p,lanes,rear)}
    street(b,p,lo,-57,rear,y,0,false,false,mode)
    street(b,p,57,hi,rear,y,0,false,false,mode)
  }else street(b,p,lo,hi,rear,y,0,city,city,{pedestrian:pedestrian(st,p,lanes,rear),profile:streetProfile(st,rear)})
  const {east,west,lots,size,opens}=stationFrontages(st,p,lanes)
  for(const z of [front,rear]){
    const k=Math.sign(z)
    const profile=streetProfile(st,z)
    const block=k>0?east:west
    const [min,max]=p.roadRange!(lo,hi,z,0,6.935)
    if(block)wohnstrasse(b,p,st,block,false,lanes)
    for(let j=0;j<(city?24:14);j++){
      const x=(j-(city?11.52:6.591))*11.103
      const near=Math.abs(x)<54
      if(square&&(Math.abs(x-square.x)<10.432||square.a&&Math.abs(x-(k>0?square.c:square.a))<10.49))continue
      if(code==='DAK'&&(k<0&&Math.abs(x-17)<10.25||k>0&&Math.abs(x-31.5)<11.22))continue
      if(code==='DMH'&&k>0&&Math.abs(x-22)<12.73)continue
      if(k<0&&Math.abs(x+2.1)<7.14&&northernHall(st))continue
      if(code==='DMMDN'&&k>0&&Math.abs(x-42)<11.41)continue
      if(st.rearAnnex<0&&(bridgesWest.has(code)&&Math.abs(x)<21.22||
        code==='DML'&&Math.abs(Math.abs(x)-16)<8||code==='DMP'&&Math.abs(x)<(k>0?36:16)))continue
      if(code==='DMHP'&&k>0&&x< -30)continue
      if(square&&k<0&&Math.abs(x-(code==='DTS'?14.88:-3.59))<24.3)continue
      if(x<min+5||x>max-7||opens(x,z+k*5.5,5.4))continue
      if(k<0&&code==='DMMP'&&Math.abs(x)<66)continue
      if(inOpening(block,x+3.655,5.54)||inOpening(block,x-1.293,3.82))continue
      if((cologne&&x< -91)||(code==='DKKDT'&&x>89))continue
      const station=k<0&&Math.abs(x)<(local?local.length/2+3:city?39:18)
      const ground=profile?profile(x):y
      if(!station&&(!near||k>0&&!berlin)){
        p.tree(x,ground+.182,z-k*5.199,r.range(4.263,7.684),highland&&!city?'pine':j%6?'park':'poplar')
        p.lamp(x-2.698,(profile?profile(x-2.698):y)+.189,z-k*5.626)
      }
      if(k>0&&bay&&Math.abs(x-bay)<18)continue
      p.tree(x+3.655,(profile?profile(x+3.655):y)+.166,z+k*5.748,r.range(5.187,8.584),j%9||highland?'park':'pink')
      p.person(x-1.293,(profile?profile(x-1.293):y)+.231,z+k*5.424,r.next()*pi*2)
      if(near)p.person(x+.784,ground+.219,z-k*5.472,r.next()*pi*2)
    }
  }
  if(airportDE.has(st.code)){
    germanAirport(st,b,gl,p,rear,front)
    return
  }
  if(square){
    headSquare(st,b,p,square)
    for(const k of [-1,1])banner(b,Math.sign(square.x)*(code==='DAK'?74.58:70.298),y+.11,square.mid+k*10.784)
  }
  southLanding(b,p,st)
  if(berlin){
    spree(st,b,p,w,gl)
    for(const k of [-1,1]){
      banner(b,k*15.988-1.801,y+.189,37.5)
      for(let j=0;j<13;j++)p.person(r.range(-17,17),y+.172,k*r.range(34.7,40.765),r.next()*pi*2)
      for(let j=0;j<4;j++){
        const x=k*(28.298+j*6.64)
        p.lamp(x-2.168,y+.189,39.383)
        p.tree(x,y+.184,39.295,7.32,'park')
        b.box(x,y+.231,39.295,2.684,.382,2.495,stone)
      }
    }
  }
  if(capital&&(berlin||code==='DBALE')){
    const x=berlin?57:53,z=berlin?-87:-85
    fernsehturm(b,x,y,z)
  }
  if(cologne||m){
    const x=m?3:-8,z=m?-121:-77
    if(p.plot!(x,z,22.2)){
      b.box(x,y-.122,z,54,.456,41,0xb9af98)
      dom(b,y+.098,x,z,m)
    }
  }
  for(const {x,z,lot,shop,garden:site,urban} of lots){
    if(city)b.box(x,y-.47,z,size-.005,1.013,14.34,0xb8b0a0,0,false)
    if(urban){
      urbanFront(b,p,x,y,lot,urban)
      if(urban.arcade)continue
    }
    if(shop!==undefined)shopfront(b,p,shop,x,y,z,urban?.dir??1,undefined,(urban?.depth??0)>11&&shop%3===0)
    if(lot.glass){
      const f=lot.glass
      curtain(b,x,y-.439,z,13.382,3.263*f,13.272,f,0x476878,0xb8bfbc)
    }else{
      const {key:t,height:h}=lot
      if(site)garden(b,p,x,y,lot,site)
      p.place('de:'+t,()=>wohnhaus(t),x,y-.127,lot.z,lot.angle,city?.989:.966,h,1)
    }
  }
  if(!city){
    for(let i=0;i<23;i++){
      const x=r.range(-103,103),z=(i%2?front+1:-rear)+r.range(32,47)
      const v=(i%2?1:-1)*z
      if(code==='DMMW'&&x< -7&&x> -88&&v<0)continue
      if(z<71&&!opens(x,v,2.6)&&!lots.some(q=>q.garden&&Math.abs(q.x-x)<11.54&&
        v*q.z>0&&z<Math.abs(q.lot.z)+q.garden.back+2.68))
        p.tree(x,y,(i%2?1:-1)*z,r.range(4.7,11.376),highland?'pine':'park')
    }
  }
  scenicVillage(st,b,p)
}
