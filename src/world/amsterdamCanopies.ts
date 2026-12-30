import type {Station} from '../core/network.ts'
import type {Batch,Pt} from './kit.ts'

// The two historic barrel roofs straddle the outer banks. A shallower
// glazed strip closes the gap, sharing the central line of columns.
// https://www.prorail.nl/nieuws/fotos-onder-de-kap-van-amsterdam-centraal
const iron=0x284b4e,copper=0x436c69,trim=0x85a19c,gold=0xcfaa5e
const start=-49.68,finish=42.02,bays=14
const span=finish-start,mid=(start+finish)*.5
const ribX=(i:number)=>start+span*i/bays

export function amsterdamCanopies(st:Station,b:Batch,gl:Batch){
  if(!st.wing)return
  const off=st.wing.annex,center=off/2,base=st.y+7.98,platform=st.y+1.046
  const throat=4.074
  function barrel(lo:number,hi:number,rise:number,modern=false){
    const n=modern?8:20,r=(hi-lo)/2,z=(lo+hi)/2,depth=modern?.271:.686
    const pt=(x:number,j:number,d=0):Pt=>{
      const a=Math.PI*j/n
      return [x,base+Math.sin(a)*(rise+d),z+Math.cos(a)*(r+d)]
    }
    const paint=modern?0x8ba2a4:iron
    // Lapped glazing, zinc edge strips and a continuous ridge louvre.
    for(let i=0;i<n;i++){
      const solid=!modern&&(i===0||i===n-1||Math.abs(i+.5-n/2)<1)
      const target=solid?b:gl
      target.face(pt(start,i),pt(finish,i),pt(finish,i+1),pt(start,i+1),
        solid?copper:modern?0xb4d8e6:i%4===0?0x9bc7d1:0x82b5c3)
      b.beam(pt(start,i,.032),pt(finish,i,.032),modern?.064:.096,paint,.119)
    }
    if(!modern){
      b.box(mid,base+rise+.13,z,span,.412,2.157,iron)
      b.box(mid,base+rise+.371,z,span+.103,.149,2.434,copper)
      for(const s of [-1,1])b.box(mid,base+rise+.186,z+1.083*s,span,.164,.039,trim)
    }
    for(let j=0;j<=bays;j++){
      const x=ribX(j),end=j===0||j===bays,heavy=j%2===0,width=end?.159:heavy?.094:.061
      for(let i=0;i<n;i++){
        // Web and flange share each profile. A pair of quads is enough
        // for the thin members even when looking up from a carriage.
        b.face(pt(x-width,i,.059),pt(x+width,i,.059),pt(x+width,i+1,.059),pt(x-width,i+1,.059),paint)
        b.face(pt(x,i,.058),pt(x,i,-.128),pt(x,i+1,-.128),pt(x,i+1,.058),paint)
        if(!heavy)continue
        b.face(pt(x,i,-depth+.045),pt(x,i,-depth-.055),pt(x,i+1,-depth-.055),pt(x,i+1,-depth+.045),paint)
        const u=i%2?i:i+1,v=i%2?i+1:i
        b.face(pt(x,u-.042),pt(x,u+.042),pt(x,v+.042,-depth),pt(x,v-.042,-depth),paint)
        if(end){
          const p=pt(x,i,-depth),q=pt(x,i+1,-depth)
          const bottom=(a:Pt):Pt=>[x,base,a[2]]
          gl.face(p,q,bottom(q),bottom(p),modern?0xbddeea:0x87b8bd)
          if(i>0&&i%2===0)b.beam(bottom(p),p,.091,paint,.093)
        }
      }
      if(heavy)b.box(x,base-.071,z,.163,.176,hi-lo,paint)
      if(end&&!modern){
        const s=j===0?-1:1
        b.at(x+s*.121,base+rise*.455,z,-s*Math.PI/2,()=>{
          b.ring(0,0,0,1.811,.123,iron,20)
          b.ring(0,0,.011,1.668,.051,gold,20)
          for(let k=0;k<8;k++){
            const a=Math.PI*k/4
            b.beam([0,0,.015],[Math.cos(a)*1.69,Math.sin(a)*1.69,.015],.084,copper)
          }
          b.ring(0,0,.062,.489,.489,gold,10)
        })
      }
    }
  }
  barrel(off-18.551,center-throat,8.918)
  barrel(center-throat,center+throat,1.832,true)
  barrel(center+throat,18.551,8.251)

  // The posts land on the two parapets and the strip between the banks,
  // never in a boarding path. Nothing reaches into the overhead wires.
  for(const z of [off-18.551,18.551,center-throat,center+throat]){
    b.box(mid,base,z,span,.268,.369,iron)
    b.box(mid,base+.161,z,span,.064,.451,trim)
  }
  for(let j=1;j<=bays;j++){
    const x=ribX(j)
    if(j%2)b.box(x,base-.091,center,.155,.165,throat*2,iron)
    for(const side of [-1,1]){
      const edge=side<0?off-18.551:18.551
      for(const z of [edge,center+side*.968]){
        const foot=z===edge?platform-.036:platform
        b.box(x,(base+foot)/2,z,.201,base-foot,.235,iron)
        b.box(x,foot+.279,z,.391,.599,.394,0x75837c)
        b.box(x,base-2.19,z,.278,.107,.312,gold)
        b.box(x,base-.286,z,.376,.536,.45,copper)
        b.beam([x,base-2.138,z],[x,base-.117,z===edge?edge-side*2.335:center+side*throat],.16,iron)
      }
    }
    if(j%2)continue
    for(const bank of [0,off])for(const d of [-16.066,-7.019,7.019,16.066]){
      const z=d+bank
      b.box(x,base-.798,z,.061,1.534,.067,iron)
      b.box(x,base-1.619,z,3.794,.138,.355,iron)
      b.box(x,base-1.703,z,3.672,.048,.314,0xfff1ce,-1.14)
    }
  }
  // The western half bay cantilevers beyond the end of the platforms.
  b.box(ribX(1),base-1.831,center,.212,.204,2.11,iron)
  for(const z of [off-18.551,18.551,center])b.beam([ribX(1),base-1.831,z],[start,base-.121,z],.196,iron)
}
