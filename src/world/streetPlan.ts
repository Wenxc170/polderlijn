import type {Network,Station} from '../core/network.ts'
import {dist2,smooth} from '../core/math.ts'
import {landings,type Geography} from './geography.ts'

// Both the station builder and the independent track tiles need exactly the
// same street ends, even when the two LODs stream in a different order.
export function frontage(st:Station){
  const code=st.code,big=st.lanes.length===4
  if(st.country!=='NL'){
    const reach=st.urban?148:big?91:96
    const rear=code==='BFBSM'?-65.119:code==='BFBCO'?-39.651:big?['BFBCL','BFN','BFL','LUX'].includes(code)?-51.511:-44.754:-31.032
    return {lo:-reach,hi:reach,front:code==='BFL'?38.366:big?29.487:20.457,rear}
  }
  if(st.urban||st.canal)return {
    lo:st.tunnel?-111:-170,hi:st.canal?74:st.tunnel?102:151,
    front:big?28.46:19.75,rear:big?-45.75:code==='RTB'?-29.71:-25.71
  }
  return {lo:-103,hi:104,front:big?24.7:18.411,rear:big?-41:-26}
}
export const customYard=(s:Station)=>!!landings[s.code]||['SHL','BFBNL','UTM','ZZS','HIL','LPFK','LBU'].includes(s.code)
// The Hague's two compressed station districts share a block. Terminate
// the Centraal quay before the street leading to Hollands Spoor.
export const quayEnd=(s:Station)=>s.code==='GVC'?65:159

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
      const near=d<e.length*.5?e.a:e.b
      const w=4.85+r+(e.quad?9.09:near.lanes.length===4?9.09*(1-smooth(44,124,a)):0)
      if(dist2(pos,sample)>w*w+24)return
      if(near.tunnel&&a<152&&e.point(d).y<st.ground-6.4)return
      if(near.canal&&a>=72&&a<104&&e.port(near)>0&&e.point(d).y>st.ground+3.29)return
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
  const result:[number,number]=[lo,hi]
  extents.set(id,result)
  return result
}
