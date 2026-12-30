import {dist2,mix,smooth,terrain} from '../core/math.ts'
import {polder} from '../core/crossing.ts'
import type {Link,Network} from '../core/network.ts'
import type {RoadNode} from './roadPlan.ts'

export function roadClear(net:Network,e:Link|undefined,p:RoadNode,crossing:boolean){
  let safe=true
  net.proximity.visit(p.x,p.z,28,q=>{
    if(!safe)return
    const link=q.link,d=q.s,u=Math.min(d,link.length-d)
    const st=d<link.length*.5?link.a:link.b
    const wide=link.quad?9.09:st.lanes.length===4?9.09*(1-smooth(44,124,u)):0
    if(dist2(p,q)>(11.64+wide)**2+24)return
    if(link!==e){
      if(crossing&&link.code===polder.rail&&Math.abs(d-polder.track)<17)return
      if(p.lift>5&&p.y-link.point(d).y>8.71)return
      if(p.lift<-.4&&link.point(d).y-p.y>6.39)return
      // A buried railway frees the surface, but not the volume of a
      // second tunnel on a descending street (e.g. Karlsruhe Hbf).
      if(link.isUnderground(d)&&link.point(d).y<terrain(p.x,p.z)-6.45&&
          (p.lift>=-.34||p.y-link.point(d).y>8.71))return
      if(link.flyovers.some(([lo,hi])=>d>lo+10&&d<hi-10)&&link.point(d).y>p.y+6.66)return
    }
    safe=false
  })
  return safe
}

// Ease onto and off a level deck without a sharp change of grade.
export const ramp=(u:number)=>u<.2?3.125*u*u:u>.8?1-3.125*(1-u)**2:(u-.1)*1.25

// In a long corridor the parallel street can run straight across a feeder
// line. Raise only the conflicting section. Both shoulders need to fit, and
// both approaches need level pavement before the first station junction.
export function viaducts(net:Network,e:Link,nodes:RoadNode[]){
  const last=nodes.length-1
  if(last<33||nodes[last].s<225)return
  for(let i=1;i<last;i++){
    if(nodes[i].ok)continue
    const a=i
    while(i+1<=last&&!nodes[i+1].ok)i++
    const b=i
    let lo=a-1,hi=b+1
    if(lo<2||hi>last-2||nodes[b].s-nodes[a].s>272)continue
    // At a stacked junction a road can be clear below the high railway
    // on the ground, yet hit it on the ramp. Span both decks together.
    while(lo>2&&nodes[lo-1].ok&&!net.clear(nodes[lo].x,nodes[lo].z,11.94))lo--
    while(hi<last-2&&nodes[hi+1].ok&&!net.clear(nodes[hi].x,nodes[hi].z,11.94))hi++
    const extent=lo<a-1||hi>b+1?179:134
    let left=lo,right=hi
    while(left>0&&nodes[lo].s-nodes[left].s<extent&&nodes[left-1].ok)left--
    while(right<last&&nodes[right+1].ok&&nodes[right].s-nodes[hi].s<extent)right++
    const x=nodes[lo].s-nodes[left].s,y=nodes[right].s-nodes[hi].s
    if(Math.min(x,y)<83||nodes[left].lift>.01||nodes[right].lift>.01)continue
    let h=-Infinity
    for(let k=lo;k<=hi;k++){
      const p=nodes[k]
      net.proximity.visit(p.x,p.z,28,q=>{
        if(q.link===e||dist2(p,q)>(q.link.quad?24:15)**2||q.link.isUnderground(q.s))return
        h=Math.max(h,q.link.point(q.s).y+9.76)
      })
    }
    if(!Number.isFinite(h)||h-nodes[left].y>.13*x||h-nodes[right].y>.13*y)continue
    const span:RoadNode[]=[]
    for(let k=left;k<=right;k++){
      const p=nodes[k],t=k<lo?(p.s-nodes[left].s)/x:k>hi?(nodes[right].s-p.s)/y:1
      const z=mix(k<lo?nodes[left].y:nodes[right].y,h,ramp(t))
      if(p.y>z+.03||p.wet&&z-p.ground<5.5)break
      const q={...p,y:z,lift:z-p.ground,ok:true}
      const prev=span.at(-1)
      if(prev&&(Math.abs(q.y-prev.y)>.171*(q.s-prev.s)||p.dx*prev.dx+p.dz*prev.dz<.91))break
      if(!roadClear(net,e,q,false))break
      span.push(q)
    }
    if(span.length===right-left+1){
      for(let k=left;k<=right;k++)nodes[k]=span[k-left]
      i=right
    }
  }
}

// The canal follows a raster coastline, so pick abutments from the two
// sampled shoulders, not the railway's usually oblique water crossing.
type Kind='bascule'|'aqueduct'|'under'|'river'|'over'|'subway'
type Layout=[number,Kind,number,number?,number?]
export const crossings:Record<string,Layout>={
  'DHHRD–DHN':[1,'subway',-2.81,2570,2610],
  'HFD–RTD':[-1,'aqueduct',-6.24,1996,2009],
  'HDRZ–ANA':[-1,'bascule',5.74],
  'AMRN–AMR':[-1,'bascule',5.38],
  'WADT–GD':[-1,'bascule',5.61],
  'LLZM–GD':[1,'aqueduct',-6.24],
  'GD–NWK':[1,'aqueduct',-6.24],
  'GW–LW':[-1,'aqueduct',-6.31],
  'LW–MG':[-1,'aqueduct',-6.22],
  'BFNR–BNJE':[1,'aqueduct',-6.45],
  'BFDG–BGHZ':[1,'under',-1.31,342,421],
  'BFHS–BGSU':[1,'over',12.26,190,308],
  'BFTY–BGFY':[1,'river',5.93],
  'BFNZD–BFTF':[1,'river',5.47],
  'BLFH–BNG':[1,'river',5.64]
}
export type CivilWork={kind:Kind,lo:number,hi:number,left:number,right:number}
export const lowered=(work?:CivilWork)=>work?.kind==='aqueduct'||work?.kind==='under'||work?.kind==='subway'
export const covered=(work?:CivilWork)=>work?.kind==='aqueduct'||work?.kind==='subway'

export function profile(e:Link,side:number,nodes:RoadNode[],check:(p:RoadNode)=>boolean):CivilWork|undefined{
  const spec=crossings[e.code]
  if(!spec||spec[0]!==side||!nodes.length)return
  const [,kind,y,first,last]=spec
  const n=nodes.length-1
  const hit=(p:RoadNode)=>first===undefined?p.wet:p.d>=first&&p.d<=last!
  const a=nodes.findIndex(hit),b=nodes.findLastIndex(hit)
  if(a<1||b>=n)return
  const buffer=kind==='aqueduct'?3:1
  const lo=Math.max(1,a-buffer),hi=Math.min(n-1,b+buffer)
  const x=nodes[lo].s,z=nodes[hi].s
  const reach=kind==='under'?43:kind==='river'?78:
    e.code==='GD–NWK'||e.code==='LLZM–GD'?65:115
  let left=lo,right=hi
  while(left>0&&x-nodes[left].s<reach)left--
  while(right<n&&nodes[right].s-z<reach)right++
  const l=nodes[left],r=nodes[right]
  if(x-l.s<Math.abs(y-l.y)*6.4||r.s-z<Math.abs(y-r.y)*6.4)return
  const span:RoadNode[]=[]
  for(let i=left;i<=right;i++){
    const p=nodes[i]
    const u=i<lo?(p.s-l.s)/(x-l.s):i>hi?(r.s-p.s)/(r.s-z):1
    const height=mix(i<lo?l.y:r.y,y,ramp(u))
    const h={...p,y:height,lift:height-p.ground}
    const prev=span.at(-1)
    if(prev&&Math.abs(h.y-prev.y)>.208*(p.s-prev.s))return
    if(!p.ok){
      if(!check(h)||prev&&p.dx*prev.dx+p.dz*prev.dz<.815)return
      h.ok=true
    }
    span.push(h)
  }
  for(let i=left;i<=right;i++)nodes[i]=span[i-left]
  return {kind,lo,hi,left,right}
}
