import {Grid,dist2,terrain,type XZ} from '../core/math.ts'
import type {Network,Station} from '../core/network.ts'
import type {Geography} from './geography.ts'
import type {Props} from './props.ts'
import {streetsAt} from './roadPlan.ts'
import {onLandmark,reservedSite} from './sightSites.ts'
import {streetExtent} from './streetPlan.ts'
import {ordinaryStation} from '../core/stationDesign.ts'

type StreetPlan=Required<Pick<Props,'plot'|'roadRange'|'connects'>> & {
  exits:{u:number,z:number}[], freePlot:(x:number,z:number,r:number)=>boolean
}
const cache=new Map<Station,StreetPlan>()

// The forecourt, approach LOD and surrounding neighbourhoods all need the
// same final kerbs, including the cutbacks on crowded station approaches.
export function districtStreets(net:Network,geo:Geography,st:Station):StreetPlan{
  const hit=cache.get(st)
  if(hit)return hit
  const exits:{u:number,z:number}[]=[],paving=new Grid<XZ>(24),curbs:XZ[]=[]
  // The line alongside a village can be a through line with no stop.
  // Query the existing track index too, not just this station's edges.
  const nearby=new Set(st.edges)
  net.proximity.visit(st.x,st.z,282,q=>{if(dist2(q,st)<282**2)nearby.add(q.link)})
  for(const link of nearby)for(const road of streetsAt(net,geo,link)){
    const gate=road.a?.st===st?road.a:road.b?.st===st?road.b:undefined
    if(gate)exits.push({u:gate.port*gate.u,z:gate.z})
    for(const {nodes,first,last} of road.runs){
      for(let i=first;i<=last;i++)if(dist2(st,nodes[i])<254**2){
        const q=nodes[i],{u,v}=st.coords(q.x,q.z)
        paving.insert(u,v,{x:u,z:v})
        if(Math.abs(v)<104&&Math.abs(u)<189&&q.y-st.ground<4.25)curbs.push({x:u,z:v})
      }
    }
  }
  // A landmark may extend beyond the halfway line between stations.
  // Keep its approach free even when the adjacent district loads first.
  const protectedSites:Station[]=[]
  const freePlot=(x:number,z:number,r:number)=>{
    if(protectedSites.length){
      const p=st.local(x,z)
      for(const site of protectedSites){
        const {u,v}=site.coords(p.x,p.z)
        if(onLandmark(site.code,u,v,r))return false
      }
    }
    let clear=true
    paving.visit(x,z,r+9,q=>{if((q.x-x)**2+(q.z-z)**2<(r+5.42)**2+10)clear=false})
    return clear
  }
  const constrained=st.country==='DE'||!!ordinaryStation(st)
  const plot:StreetPlan['plot']=(x,z,r)=>{
    const w=st.local(x,z)
    if(constrained){
      if(neighbours.some(n=>(n.x-x)**2+(n.z-z)**2<(Math.hypot(x,z)+2*r)**2))return false
      if(r>6){
        for(const k of [-1,1])for(const v of [-1,1]){
          const q=st.local(x+k*r*.79,z+v*r*.73)
          if(!geo.dry(q.x,q.z)||Math.abs(terrain(q.x,q.z)-st.ground)>.6)return false
        }
      }
    }
    return freePlot(x,z,r)&&net.clear(w.x,w.z,r+4.7)&&geo.dry(w.x,w.z)
  }
  const neighbours:XZ[]=[]
  net.stationGrid.visit(st.x,st.z,375,q=>{
    if(st===q||dist2(st,q)>375**2)return
    const {u,v}=st.coords(q.x,q.z)
    neighbours.push({x:u,z:v})
    if(reservedSite(q.code))protectedSites.push(q)
  })
  const roadRange:StreetPlan['roadRange']=(start,end,z,angle,r)=>{
    let [lo,hi]=streetExtent(net,geo,st,start,end,z,angle,r)
    if(!angle){
      let left=false,right=st.canal
      for(const gate of exits){
        if(st.canal&&gate.u>0||gate.z!==z)continue
        if(gate.u<0){lo=Math.max(lo,gate.u);left=true}
        else{hi=Math.min(hi,gate.u);right=true}
      }
      if(r>5&&(!left||!right)){
        for(const q of curbs)if(Math.abs(q.z-z)<11.84){
          if(!left&&q.x<0)lo=Math.max(lo,q.x+9.61)
          else if(!right&&q.x>=0)hi=Math.min(hi,q.x-9.61)
        }
        // Leave space between two unconnected forecourts on a tight turn.
        for(const q of neighbours)if(Math.abs(q.x)>64){
          const limit=(q.x*q.x+q.z*q.z-2*q.z*z)/(2*q.x)
          if(q.x<0&&!left)lo=Math.max(lo,limit+4)
          if(q.x>0&&!right)hi=Math.min(hi,limit-4)
        }
      }
    }
    if(st.code==='DTS'&&z>0&&!angle&&r>5)lo=Math.max(lo,-104.6)
    return [lo,hi]
  }
  const connects:StreetPlan['connects']=(u,z,angle)=>{
    if(angle)return
    if(st.code==='DTS'&&z>0&&u===-104.6||st.code==='DTSMI'&&z>0&&u>0)return 'quay'
    if(st.code==='DKK'&&u===-76||st.code==='DKKDT'&&u===76)return 'quay'
    if(st.canal&&Math.abs(u-74)<1)return 'foot'
    if(exits.some(g=>Math.abs(g.u-u)<1&&g.z===z))return 'through'
  }
  const plan={exits,freePlot,plot,roadRange,connects}
  cache.set(st,plan)
  if(cache.size>48)cache.delete(cache.keys().next().value!)
  return plan
}
