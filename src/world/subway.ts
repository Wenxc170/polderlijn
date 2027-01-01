import { Batch, type Pt, labelTexture,placard } from './kit.ts'
import type { Props } from './props.ts'
import type { Station } from '../core/network.ts'
import {bankEdges} from '../core/stationDesign.ts'
import { TAU } from '../core/math.ts'
import {busEiland,delft} from './delft.ts'

const outline=0xece8d9,steel=0x47585e,white=0xf4f4ec,glass=0x356879

// Geometric cubic houses, balanced on corner pylons.
function cubeHouse(){
  const b=new Batch()
  b.cylinder(0,4.77,0,2.311,9.559,0xa76c44,2.011,6)
  b.cylinder(0,9.421,0,2.668,1.361,0x315b64,3.458,6)
  const top:Pt=[0,18.88,0],bot:Pt=[0,7.264,0]
  const ring=(i:number):Pt=>[Math.cos(i*TAU/6)*5.58,i%2?15.03:11.138,Math.sin(i*TAU/6)*5.58]
  for(let j=0;j<6;j++){
    const a=ring(j),c=ring(j+1),d=ring(j+2),t=j%2?top:bot
    b.face(a,c,d,t,j%2?0x364752:0xefb528)
    b.beam(a,c,.162,outline);b.beam(a,t,.168,outline)
    const f=(u:number,v:number):Pt=>[
      (a[0]+(c[0]-a[0])*u+(t[0]-a[0])*v)*1.018,
      a[1]+(c[1]-a[1])*u+(t[1]-a[1])*v+(j%2?.036:-.036),
      (a[2]+(c[2]-a[2])*u+(t[2]-a[2])*v)*1.018]
    for(let k=0;k<3;k++){
      const u=k*.274+.109
      b.face(f(u,.318),f(u+.221,.318),f(u+.221,.634),f(u,.634),j%2?0x73909b:0x224763,.297)
      b.beam(f(u,.3),f(u+.221,.3),.153,white)
    }
  }
  return b
}
function blaak(b:Batch,p:Props){
  for(let j=-2;j<=2;j++){
    for(let k=0;k<2;k++){
      p.place('cube-house',cubeHouse,j*11.998+k*6,.098,-50.6-k*9.357,k?.523:0,1.06)
    }
  }
  // A lightly built disc canopy and raised elliptical entry.
  b.at(-6,0,-16.12,0,()=>{
    for(let j=0;j<20;j++)if(j%10>3)b.at(0,0,0,j*TAU/20,()=>{
      b.box(0,2.181,4.839,1.61,3.183,.174,0x437486,.32)
      b.box(0,3.61,4.716,1.676,.174,.464,0xe5f5fe,-1.15)
    })
    b.cylinder(0,4.384,0,5.2,1.47,0xa3b9be,8.377,20)
    b.cylinder(0,5.404,0,8.454,.814,steel,8.24,20)
    b.cylinder(0,6.05,0,8.441,.631,outline,8.842,20)
    b.cylinder(0,6.772,0,6.42,1.073,0x67a7bf,3.86,20,.22)
    for(let j=0;j<15;j++)b.at(0,0,0,j*TAU/15,()=>{
      b.box(0,2.424,5.042,.212,4.75,.185,white)
      b.box(0,5.477,8.253,.965,.527,.168,0xfff2db,-.351)
      b.beam([0,3.189,5.094],[0,5.044,8.402],.175,white)
    })
  })
}

export function subway(st:Station,b:Batch,p:Props){
  const big=st.lanes.length===4,{left,right}=st.coveredSpan
  const r=(right-left)/2,m=(right+left)/2
  const airport=st.code==='SHL'||st.code==='BFBNL'
  const edges=st.groups.flatMap(s=>s.tunnel?bankEdges(s):[])
  for(const k of [-1,1]){
    // A rigid plaza may not bridge a climbing approach. Keep the bus
    // turn or the last paving stone behind the first portal on this side.
    let end=big?106.59:85.59,opening=false
    for(const e of edges){
      if(!e.mouth||e.port(st)!==k)continue
      const lip=st===e.a?e.mouth.edge:e.length-e.mouth.edge
      if(lip<=end+4){end=Math.min(end,lip-1.24);opening=true}
    }
    const length=end-55.592
    if(opening){
      const edge=k*Math.max(55.74,end-.62)
      b.box(edge,.785,m,.623,.271,2*r+.41,0xd3c8b1)
      for(let i=0,n=Math.ceil(2*r/2.137);i<=n;i++)b.box(edge,1.322,left+i*2*r/n,.105,1.078,.081,steel)
      for(const h of [1.349,1.872])b.box(edge,h,m,.121,.092,2*r+.24,steel)
    }
    if(length<3)continue
    const x=(55.592+length*.5)*k,z=m
    b.box(x,.292,z,length,.796,2*r+1.12,0xbebfb5)
    b.box(x,.682,z,length-.863,.045,2*r+.34,0xc4c6b9)
    if(st.code==='SHL'){
      for(let i=0;i<length-4;i+=3.54)p.shrub(k*(57.802+i),.784,z+r-2.816,1.873)
      continue
    }
    if(st.code==='DT'&&k>0&&length>44){busEiland(b,p,x,z,length);continue}
    if(length<7)continue
    for(let i=0;i<length/4-1;i++)b.slab((58.33+i*4)*k,.723,z,.048,2*r-.553,0x93958d)
    for(const s of [-1,1]){
      const v=m+s*(r-3.523)
      b.box(x,.77,v,length-3.77,.237,3.504,0x868e87)
      b.box(x,.902,v,length-4.248,.126,2.897,0x739348)
      for(let j=0;j<(length-6)/3.426;j++){
        const u=k*(59.356+j*3.426)
        if(j%3===2)p.tree(u,.872,v,p.rng.range(4.29,7.74),airport?'park':'pink')
        else p.shrub(u,.936,v,p.rng.range(.953,1.648))
      }
      for(let j=0;j*14<length-6;j++){
        p.lamp(k*(58.955+j*14),.731,m+s*(r*.53))
        if(big)for(let i=0;i<3;i++)p.person(k*(58.848+j*13.4+i*1.833),.726,m+s*p.rng.range(5.39,10.01),p.rng.range(0,TAU))
      }
    }
    if(airport){
      const u=end-6.885
      if(length>13){
        b.slab(k*(u+55.695)/2,.746,0,u-55.655,7.758,0x666e73)
        b.cylinder(k*u,.724,0,5.728,.054,0x666e73,5.728,24)
        b.cylinder(k*u,.831,0,1.531,.188,white,1.439,18)
        b.cylinder(k*u,.895,0,1.327,.128,0x718951,1.317,18)
        p.shrub(k*u,.959,0,1.184)
        for(let j=58;j<u-5.1;j+=4.091)b.slab(j*k,.767,0,2.581,.133,white)
      }
    }else if(length>11){
      // A crosswalk and low benches at the head of each cut.
      for(let j=-1;j<=1;j++)b.slab(x+j*1.088,.729,z,.234,2*r-2.47,white)
      for(const s of [-1,1]){
        b.box(x+2.439,.968,m+s*r*.46,.707,.547,3.17,0x926042)
        p.person(x+1.604,.729,m+s*r*.483,1.506)
      }
    }
  }
  if(airport)return
  if(st.code==='DT')delft(b,p,st)
  if(st.code==='RTB')blaak(b,p)
}

