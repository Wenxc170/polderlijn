import type {Network,Station} from '../core/network.ts'
import {dist2,smooth,terrain} from '../core/math.ts'
import {landings,type Geography} from './geography.ts'

// The expanded Munich yards reach beyond the flat platform terrace. Use
// the higher shoulder at the seam, just as for the adjoining country road.
export function gradedStreet(code:string,z:number){
  return code==='DML'&&z>0||code==='DMMHG'||(code==='DMHP'||code==='DMMDN')&&z<0
}
export function streetLevel(st:Station,u:number,v:number){
  const {x,z}=st.local(u,v),a=st.axis
  const dx=a.z*6.03,dz=a.x*6.03
  return Math.max(st.ground,terrain(x,z),terrain(x+dx,z-dz)-.043,terrain(x-dx,z+dz)-.043)
}
export function streetProfile(st:Station,z:number){
  if(gradedStreet(st.code,z))return (x:number)=>streetLevel(st,x,z)
}

// Both the station builder and the independent track tiles need exactly the
// same street ends, even when the two LODs stream in a different order.
export function frontage(st:Station){
  const code=st.code,big=st.runningLanes.length===4
  const shift=st.forecourt
  if(st.country!=='NL'){
    const reach=st.urban?148:big?91:96
    const rear=st.rearAnnex+(code==='BFBSM'?-65.119:code==='BFBCO'?-39.651:code==='BFBCL'?-51.511:big?['BFN','BFL','LUX'].includes(code)?-51.511:-44.754:-31.032)
    if(code==='DDH')return {lo:-reach,hi:reach,front:51.4,rear:-65.6}
    if(code==='DBHBF')return {lo:-reach,hi:reach,front:47.71,rear:-46.55}
    if(code==='DHHB')return {lo:-reach,hi:reach,front:40.257+shift,rear}
    if(code==='DAK'&&st.wing)return {lo:-reach,hi:reach,front:29.487+shift,rear:-35.23}
    if(code==='DMP'&&st.rearAnnex<0)return {lo:-reach,hi:reach,front:42,rear}
    if(code==='DKK'||code==='DKKDT')return {lo:code==='DKK'?-76:-reach,hi:code==='DKKDT'?76:reach,front:29.487+shift,rear}
    return {lo:-reach,hi:reach,front:code==='BFL'?38.366+shift:big?29.487+shift:20.457+shift,rear}
  }
  if(st.urban||st.canal)return {
    lo:st.tunnel?-111:-170,hi:st.canal?74:st.tunnel?102:151,
    front:big?28.46+shift:19.75,rear:big?-45.75+st.rearAnnex:code==='RTB'?-29.71:-25.71
  }
  return {lo:-103,hi:104,front:big?24.7+shift:18.411,rear:big?-41:-26}
}
export const customYard=(s:Station)=>s.crossingDeck||!!landings[s.code]||['SHL','BFBNL','UTM','ZZS','HIL','LPFK','LBU'].includes(s.code)
// Detailed landmarks have their own streets. Anchor the feeder to the
// actual apron, expressed in the station's local coordinates.
type Apron=[number,number,number] // left, right, lateral offset
const forecourts:Record<string,Apron>={
  HIL:[-117.5,117.5,17.53],ZZS:[-110.5,72.5,16.962],
  SHL:[-116,116,60],BFBNL:[-95,83,32.778],
  UTM:[-102.5,78.5,23],ZVT:[-42.5,94.5,24.41],HLGH:[-43,80,27.227],
  BFBK:[-60.12,138,29.24],BFSD:[-49,138,29.24],BLZS:[-60.12,138,19.48],
  LPFK:[-108,111,24],LBU:[-112,99,21.476]
}
export function plaza(s:Station):Apron|undefined{
  if(forecourts[s.code])return forecourts[s.code]
  if(landings[s.code]){
    const z=s.lanes.length===4?37.189:27.227
    return landings[s.code][1]?[-43,115,z]:[-115,43,z]
  }
}
// The Hague's two compressed station districts share a block. Terminate
// the Centraal quay before the street leading to Hollands Spoor.
export const quayEnd=(s:Station)=>s.code==='GVC'?65:159

// A pedestrian strip cut off beyond the central station entrance has no
// reason to carry a straight cycle lane. Give it a garden path instead.
export const gardenWalk=(a:number,b:number)=>a>16||b< -16

// Try the station entrance, then the closer platform end. Re-use the
// normal rail and shore check on the diagonal itself, not its endpoints.
type StreetRange=(a:number,b:number,z:number,angle:number,r:number)=>[number,number]
export function gardenLink(range:StreetRange,a:number,b:number,z:number){
  const side=Math.sign(z),k=Math.sign(a+b),wide=Math.abs(z)>=(side>0?28:43)
  const x=k>0?a+4:b-4,v=z-side*1.32
  const edge=wide?14.13:8.12,entrance=side>0?edge:wide?23.04:15.72
  for(const [u,t] of [[0,entrance],[3.69,entrance],[8.1,entrance],[15.8,edge],[21.4,edge]]){
    const dx=k*u-x,dz=side*t-v
    if(dx*k>=0)continue
    const angle=Math.atan2(dz,dx),c=Math.cos(angle),s=Math.sin(angle)
    const start=x*c+v*s,end=start+Math.hypot(dx,dz)
    const [l,h]=range(start,end,v*c-x*s,angle,1.58)
    if(l<=start+.001&&h>=end-.001)return {x,v,u:k*u,t:side*t}
  }
}

const cache=new WeakMap<Station,Map<string,[number,number]>>()
export function streetExtent(net:Network,geo:Geography,st:Station,start:number,end:number,z:number,angle:number,r:number):[number,number]{
  let extents=cache.get(st)
  if(!extents){extents=new Map();cache.set(st,extents)}
  const id=[start,end,z,angle,r].join('/')
  const hit=extents.get(id)
  if(hit)return hit
  const c=Math.cos(angle),s=Math.sin(angle)
  const safe=(u:number)=>{
    const pos=st.local(u*c-z*s,z*c+u*s)
    if(!geo.dry(pos.x,pos.z))return false
    let ok=true
    net.proximity.visit(pos.x,pos.z,r+19,sample=>{
      const {link:e,s:d}=sample
      if(!ok)return
      const a=Math.min(d,e.length-d)
      const near=d<e.length*.5?e.floorA:e.floorB
      const w=4.85+r+(e.quad?9.09:near.lanes.length===4?9.09*(1-smooth(44,124,a)):0)
      if(dist2(pos,sample)>w*w+24)return
      if((near.tunnel&&a<152||e.isUnderground(d))&&e.point(d).y<st.ground-7.93)return
      if(near.canal&&a>=72&&a<104&&e.port(near)>0&&e.point(d).y>st.ground+3.29)return
      // The adjacent quay fits under the same plate girder as the canal.
      if(near.main===st&&st.canal&&angle===Math.PI/2&&z===-106&&a>=104&&a<121&&e.port(st)>0&&e.point(d).y>st.ground+3.79)return
      ok=false
    })
    return ok
  }
  const n=Math.ceil((end-start)/2.143)
  let lo=start,hi=start,begin=start
  for(let i=0;i<=n;i++){
    const x=start+i*(end-start)/n
    if(!safe(x)){begin=x+(end-start)/n;continue}
    if(x-begin>hi-lo){lo=begin;hi=x}
  }
  // Keep the longer, dock-side section of the quay street but stop its
  // turning head short of the bend from Rotterdam Noord.
  if(st.code==='RTD'&&z===-106&&angle===Math.PI/2)lo=Math.max(lo,-116)
  const result:[number,number]=[lo,hi]
  extents.set(id,result)
  return result
}
