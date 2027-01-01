import {dist2,gridKey,smooth,terrain,type XZ} from '../core/math.ts'
import {airportDE,type Network,type Station} from '../core/network.ts'
import {germanStation} from '../core/stationDesign.ts'
import {atRingvaart} from './aqueduct.ts'
import {nearHighways,underRoad,type Viaduct} from './highways.ts'
import {RoadSpace,crosses,type Mouth} from './roadSpace.ts'
import {ringLand} from './grachten.ts'
import {regionAt,type Geography} from './geography.ts'
import {mountainStop} from './alpineRail.ts'
import {onLandmark,castleSite} from './sightSites.ts'
import {districtStreets} from './districtStreets.ts'
import {frontage} from './streetPlan.ts'
import {blockAt,plotWidth,squarePlan} from './germanBlocks.ts'
import {bridgesWest,southernLeg,southernStreet} from './munichRoads.ts'

export const lot=56, step=4*lot
export type Site=XZ & {power:number,st:Station,city:boolean}
const bridgeClear=(st:Station,x:number,z:number,r:number)=>{
  const c=st.coords(x,z)
  const u=c.u,v=c.v
  if(onLandmark(st.code,u,v,r))return false
  if((st.code==='XCHBS'||st.code==='XCHBB'||st.code==='XATSG')&&Math.abs(u)<144+r&&v> -112-r&&v<0)return false
  if(st.centreIsland&&Math.abs(u)<85+r&&Math.abs(v)<79+r)return false
  if(st.code==='DTCP'&&((Math.abs(u)<106+r&&v> -82-r&&v<81+r)||
     u< -5+r&&u> -155-r&&Math.abs(v-(-62.812+.876*u))<13+1.34*r))return false
  // Keep the arterial, quays and Stadtbahn clear even when the adjacent
  // station has only streamed its distant representation.
  if((st.code==='DKK'||st.code==='DKKDT')&&
      Math.abs(x-st.x)<201+r&&z-st.z>=-174-r&&z-st.z<228+r)return false
  if(st.country==='DE'&&st.urban&&Math.abs(u)<158+r&&v>=st.rearAnnex-113-r&&v<99+st.forecourt+r)return false
  if(st.rearAnnex<0&&bridgesWest.has(st.code)){
    if(Math.abs(u)<83+r&&v>=-165-r&&v<=202+r)return false
    if(southernLeg(st.code)&&Math.abs(u)<19+r&&v>97-r&&v<300+r)return false
    if(st.code==='DMHAB'&&u>=-32-r&&u<=113+r&&v>=272-r&&v<=302+r)return false
    if(st.code==='DMMDN'&&u>=-43-r&&u<=23+r&&v>=273-r&&v<=302+r)return false
  }
  if((st.code==='DFF'||st.code==='DMH'||st.code==='DMMP')&&v>=-151-r&&v<0&&Math.abs(u)<144+r)return false
  if(st.code==='DSCOC'&&Math.hypot((u+145)/(79+r),(v+116)/(61+r))<1)return false
  if(st.code==='DMMW'&&u>=-87-r&&u<=-8+r&&v>=-132-r&&v<=-74+r)return false
  if(st.code==='ASD'&&ringLand(u,v,r))return false
  if(st.code==='DKDF'&&u>117-r&&u<201+r&&v< -9+r&&v> -300-r)return false
  if(airportDE.has(st.code)&&Math.abs(u)<162+r&&v> (st.code==='DFFLU'?-237:-188)-r&&v<(st.code==='DFFLF'?211:93)+r)return false
  if((st.code==='SHL'||st.code==='BFBNL')&&Math.abs(u+(st.code==='BFBNL'?84:0))<286+r&&v> -315-r&&v<252+r)return false
  if(['ZVT','BLZS','BFSD','BFBK'].includes(st.code)&&Math.abs(u)<224+r&&Math.abs(v)<223+r)return false
  if(st.code==='LPFK'&&Math.abs(u)<125+r&&Math.abs(v)<168+r)return false
  if(st.code==='BFNR'&&Math.abs(u)<143+r&&v<-48&&v>-152-r)return false
  if(st.code==='BNDT'&&Math.abs(u-16)<124+r&&v<-36&&v>-368-r)return false
  if((st.code==='LCLV'||st.code==='LBU'||st.code==='LWB')&&Math.abs(u)<107+r&&v>-122-r&&v<72+r)return false
  if((st.code==='HIL'||st.code==='ZZS')&&Math.abs(u)<145+r&&Math.abs(v)<148+r)return false
  if(['VS','EKZ','STV','HLGH','HDR'].includes(st.code)&&Math.abs(u)<162+r&&Math.abs(v)<156+r)return false
  if(st.canal||st.urban){
    const harbour=st.code==='RTD'||st.code==='SDM',limit=harbour?186:106
    // The model dock extends west of the station footprint, outside
    // the geographic water mask. Reserve its quays and tank farm too.
    if(harbour&&u>-248-r&&u<=103+r&&v>-196-r&&v<-52+r)return false
    if(u>-174-r&&u<149+r&&v>st.rearAnnex-limit-r&&v<83+st.forecourt+r)return false
    if(st.canal&&Math.abs(u-95)<39+r&&Math.abs(v)<180+r)return false
  }else if(Math.abs(u)<110+r&&Math.abs(v)<72+r)return false
  return true
}

const dx=[1,0,-1,0],dz=[0,1,0,-1]
// A grid intersection only has 16 possible arm masks. Nearby tiles often
// visit the same node six times while checking a street, a driveway and
// adjoining parcels. Only reuse results surveyed with a complete margin.
const masks=Array.from({length:16},(_,n)=>dx.map((_,i)=>!!(n&1<<i)))
const sharedNodes=new WeakMap<Network,Map<number,boolean[]>>()
export const townDE=(reg:ReturnType<typeof regionAt>)=>['deCoast','berlin','harz','ruhr','plain','alps','black','elbe','rhein','bayern','forest'].includes(reg)

// Independent of streaming order. Address each street by its western or
// northern node in world coordinates. Survey a halo beyond the tile so a
// junction on an edge sees exactly the same neighbours from both sides.
export class Neighbourhood {
  net:Network
  geo:Geography
  spots:Site[]=[]
  bridges:Viaduct[]
  roads:RoadSpace
  entries:Mouth[]=[]
  reg:ReturnType<typeof regionAt>
  deutsch:boolean
  private edges=new Map<number,boolean>()
  private nodes=new Map<number,boolean[]>()
  private active=new Map<number,boolean[]>()
  private shared?:Map<number,boolean[]>
  private origin:XZ
  private limit:number
  private junctions=new Map<number,Mouth|null>()
  private outlets=new Map<number,Mouth>()
  constructor(net:Network,geo:Geography,x:number,z:number,station=false){
    this.net=net;this.geo=geo
    this.reg=regionAt(x,z)
    this.deutsch=townDE(this.reg)
    const halo=station?328:this.deutsch?288:210
    this.origin={x,z}
    this.limit=(halo-92)**2
    if(this.deutsch){
      this.shared=sharedNodes.get(net)
      if(!this.shared){this.shared=new Map();sharedNodes.set(net,this.shared)}
    }
    this.bridges=nearHighways(net,x,z,halo+12)
    this.net.stationGrid.visit(x,z,halo+925,st=>{
      if(mountainStop(st))return
      const city=st.urban||st.canal
      const local=germanStation(st)
      const power=st.code==='ASD'?769:st.rank===3?647:city?432:
        local?local.suburban?263:local.country?183:local.crowd>=100?236:199:
        ['dam','rand','rot','hague','brux','scheldt'].includes(this.reg)?279:183
      if(dist2(st,{x,z})<(power*1.19+halo+12)**2)this.spots.push({x:st.x,z:st.z,power,st,city})
    })
    this.roads=new RoadSpace(net,geo,x,z,halo,this.deutsch||this.spots.length>0)
  }
  ground(x:number,z:number,r:number,rail=28){
    if(!this.geo.dry(x,z))return false
    if(Math.abs(x-castleSite.x)<114+r&&Math.abs(z-castleSite.z)<126+r)return false
    if(x>-9730&&x<-9330&&z>-1520&&z<-1240&&atRingvaart(x,z,r))return false
    for(const b of this.bridges)if(underRoad(b,x,z,r))return false
    for(const s of this.spots){
      if((x-s.x)**2+(z-s.z)**2<((s.st.code==='ASD'?534:343)+r)**2&&!bridgeClear(s.st,x,z,r))return false
    }
    return this.net.clear(x,z,r+rail)&&this.roads.free(x,z,r+.72)
  }
  valid(x:number,z:number,margin:number,rail=10){
    return this.ground(x,z,margin,Math.max(rail,28))&&!this.entries.some(m=>crosses(m,x,z,margin))
  }
  town(x:number,z:number){
    let rate=0
    for(const site of this.spots){
      const d=Math.hypot(x-site.x,z-site.z)
      const scale=site.city?1:.68
      rate=Math.max(rate,scale*(1-smooth(site.power*.53,site.power*1.19,d)))
    }
    return rate
  }
  private edge(x:number,z:number,axis:number):boolean{
    const key=2*gridKey(x,z)+axis
    const hit=this.edges.get(key)
    if(hit!==undefined)return hit
    const du=1-axis,dv=axis
    const power=this.town(x+du*28,z+dv*28)
    let ok=power>.215
    // Keep a sparse village grid, but never remove a cross street at
    // the end of a row if it can carry the road around the block.
    if(power<.68&&axis&&Math.abs(x/lot)%2){
      if(!this.deutsch)ok=false
      else if(ok){
        const end=(v:number)=>this.edge(x-lot,v,0)!==this.edge(x,v,0)
        ok=end(z)||end(z+lot)
      }
    }
    let prev=ok?terrain(x,z):0
    for(let d=0;ok&&d<=lot;d+=8){
      const X=x+du*d,Z=z+dv*d
      const y=terrain(X,Z)
      // Keep the whole carriageway on the bench, including the uphill
      // kerb. A level centreline alone can cut a street into a cliff.
      if(Math.abs(y-prev)>1.12||Math.max(Math.abs(terrain(X+4.6*dv,Z-4.6*du)-y),Math.abs(terrain(X-4.6*dv,Z+4.6*du)-y))>.385){ok=false;break}
      prev=y
      ok=this.ground(X,Z,5.6)&&this.geo.dry(X+4.6*dv,Z-4.6*du)&&this.geo.dry(X-4.6*dv,Z+4.6*du)
    }
    this.edges.set(key,ok)
    return ok
  }
  raw(x:number,z:number):boolean[]{
    const key=gridKey(x,z),hit=this.nodes.get(key)
    if(hit)return hit
    const shared=this.shared&&(x-this.origin.x)**2+(z-this.origin.z)**2<this.limit?this.shared:undefined
    let arms=shared?.get(key)
    if(!arms){
      const mask=Number(this.edge(x,z,0))+2*Number(this.edge(x,z,1))+
        4*Number(this.edge(x-lot,z,0))+8*Number(this.edge(x,z-lot,1))
      arms=masks[mask]
      if(shared){
        if(shared.size>=6144)shared.clear()
        shared.set(key,arms)
      }
    }
    this.nodes.set(key,arms)
    return arms
  }
  prepare(x:number,z:number){
    if(!this.deutsch)return
    for(const s of this.spots){
      if(s.st.country!=='DE'||(x-s.x)**2+(z-s.z)**2>(southernLeg(s.st.code)?514:417)**2)continue
      for(const m of stationAccess(this.net,this.geo,s.st))this.outlets.set(gridKey(m.x,m.z),m)
    }
  }
  // Reserve links one tile beyond each edge before placing any houses.
  // Only the owner of the starting intersection actually draws the road.
  junction(u:number,v:number,arms:boolean[]):Mouth|undefined{
    const key=gridKey(u,v)
    const outlet=this.outlets.get(key)
    if(outlet)return outlet
    const known=this.junctions.get(key)
    if(known!==undefined)return known||undefined
    const hit=this.link(u,v,arms)
    this.junctions.set(key,hit||null)
    return hit
  }
  private link(u:number,v:number,arms:boolean[]){
    // Prefer a straight continuation, then try a tee on a vacant side.
    for(let i=0;i<(this.deutsch?8:4);i++){
      const k=i%4
      if(arms[k]!== (i<4)||arms[(k+2)%4])continue
      const dx=k===0?-1:k===2?1:0,dz=k===1?-1:k===3?1:0
      const m=this.roads.junction(u,v,dx,dz)
      if(!m||this.town(u+dx*m.length*.42,v+dz*m.length*.42)<(this.deutsch?.15:.22))continue
      let prev=terrain(u,v),ok=true
      const n=Math.ceil((m.length-6)/4)
      for(let i=1;ok&&i<=n;i++){
        const d=(m.length-6)*i/n,x=u+dx*d,z=v+dz*d,y=terrain(x,z)
        ok=Math.abs(y-prev)<.263&&(i<n||Math.abs(y-m.y)<.295)
          &&this.net.clear(x,z,15.5)&&this.geo.dry(x,z)
          &&this.geo.dry(x+dz*4.9,z-dx*4.9)&&this.geo.dry(x-dz*4.9,z+dx*4.9)
          &&(d>m.length-14.5||this.roads.free(x,z,4.8))
          &&!this.bridges.some(b=>underRoad(b,x,z,6))
          &&this.spots.every(s=>bridgeClear(s.st,x,z,6))
        prev=y
      }
      if(ok)return m
    }
  }
  directions(x:number,z:number):boolean[]{
    const key=gridKey(x,z),hit=this.active.get(key)
    if(hit)return hit
    const arms=this.raw(x,z),count=arms.filter(Boolean).length
    const active=arms.map((exists,k)=>{
      if(!exists)return false
      const u=x+dx[k]*lot,v=z+dz[k]*lot,next=this.raw(u,v),n=next.filter(Boolean).length
      if(n>1&&count>1)return true
      if(!this.deutsch)return count+n>2
      const leaf=count===1
      if(leaf&&this.junction(x,z,arms)||n===1&&this.junction(u,v,next))return true
      if(n+count<=2)return false
      // A single projecting arm at a complete block is expendable. Keep
      // real drives, curves and the two arms supporting the rest of a row.
      const parent=leaf?next:arms
      if(parent.filter(Boolean).length<3)return true
      const cx=leaf?u:x,cz=leaf?v:z
      let onward=0
      for(let j=0;j<4;j++)if(parent[j]&&this.raw(cx+dx[j]*lot,cz+dz[j]*lot).filter(Boolean).length>1)onward++
      return onward<2
    })
    this.active.set(key,active)
    return active
  }
  nearStreet(x:number,z:number,clearance:number){
    const u=Math.floor(x/lot)*lot,v=Math.floor(z/lot)*lot
    if(x-u<clearance&&this.directions(u,v)[1]||z-v<clearance&&this.directions(u,v)[0])return true
    if(u+lot-x<clearance&&this.directions(u+lot,v)[1]||v+lot-z<clearance&&this.directions(u,v+lot)[0])return true
    // Check the rounded kerb of a cul-de-sac on the next block too.
    const a=Math.round(x/lot)*lot,b=Math.round(z/lot)*lot
    return (x-a)**2+(z-b)**2<(clearance+2)**2&&this.directions(a,b).some(Boolean)
  }
}

const cache=new WeakMap<Station,Mouth[]>()
// Choose an actual neighbourhood junction before placing shopfronts.
// If the station has a service loop its rear street is the nearer kerb.
// At a small halt leave a single address vacant for a perpendicular lane.
export function stationAccess(net:Network,geo:Geography,st:Station){
  const hit=cache.get(st)
  if(hit)return hit
  const result:Mouth[]=[]
  cache.set(st,result)
  if(st.country!=='DE'||st.junction||st.streetStop||mountainStop(st)||airportDE.has(st.code)||
    ['DAH','DKK','DKKDT','DMMP','DTS','DBHBF','DBALE'].includes(st.code))return result
  const local=new Neighbourhood(net,geo,st.x,st.z,true)
  const layout=districtStreets(net,geo,st),{front,rear,lo,hi}=frontage(st)
  const end=squarePlan(st,layout)
  const roads=st.code==='DFF'||st.code==='DMH'?[]:[front,rear]
  if(end?.a)roads.push(0)
  for(const street of roads){
    // A terminus also has a return street perpendicular to the tracks.
    // Its far kerb can be skewed where it follows the river shore.
    const head=!street&&end?.a?end:undefined
    const ramp=st.rearAnnex<0&&bridgesWest.has(st.code)
    const south=ramp&&street>0&&southernLeg(st.code)?southernStreet(st,net):undefined
    const origin=south?st.local(0,south.z):st
    const survey=south?new Neighbourhood(net,geo,origin.x,origin.z,true):local
    const limit=south?146:st.urban?245:188
    const sign=Math.sign(street),block=head?undefined:blockAt(st,layout,lo,hi,street)
    const slope=head?(head.c-head.a)/(front-rear):0
    const tx=head?st.axis.x*slope-st.axis.z:st.axis.x
    const tz=head?st.axis.z*slope+st.axis.x:st.axis.z
    const [from,to]=head?[rear,front]:layout.roadRange(lo,hi,street,0,6.935)
    const z0=south?south.z:block?block.far:street
    const left=south?south.left:block?block.a+16:from+14,right=south?south.right:block?block.b-16:to-14
    if(right-left<12)continue
    const width=st.urban?plotWidth:19.068,offset=sign>0?4.166:1.677
    const candidates:{m:Mouth,score:number}[]=[]
    for(let x=Math.ceil((origin.x-limit)/lot)*lot;x<=origin.x+limit;x+=lot)
    for(let z=Math.ceil((origin.z-limit)/lot)*lot;z<=origin.z+limit;z+=lot){
      const {u,v}=st.coords(x,z)
      const h=head?head.a+slope*(v-rear):block||south?Math.min(right,Math.max(left,u)):offset+Math.round((u-offset)/width)*width
      const depth=head?(u-h)*Math.sign(head.x):(v-z0)*sign
      if(depth<17||depth>(block?80:106))continue
      if(head?v<rear+8||v>front-8:u<left-12||u>right+12||h<left||h>right||Math.abs(h-u)>depth*.24)continue
      if(!south&&!block&&street>0&&st.urban&&Math.abs(h-(st.code==='DHHB'?33.762:16.728))<21)continue
      const arms=survey.raw(x,z)
      if(!arms.some(Boolean))continue
      const point=st.local(h,head?v:z0),length=Math.hypot(point.x-x,point.z-z)
      const dx0=(point.x-x)/length,dz0=(point.z-z)/length
      if(arms.some((a,k)=>a&&dx[k]*dx0+dz[k]*dz0>.59))continue
      if(survey.spots.some(s=>s.st!==st&&dist2(s,{x,z})<dist2(origin,{x,z})))continue
      const skew=(dx0*tx+dz0*tz)/(dx0*tz-dz0*tx)
      const m:Mouth={x,z,dx:dx0,dz:dz0,length,skew,width:head?Math.hypot(1,skew):length/depth,
        y:ramp?terrain(point.x,point.z):st.ground,slope:0,
        station:true,sidewalk:!!head,code:st.code,d:h}
      let ok=true,prev=terrain(x,z)
      for(let d=4;ok&&d<length;d+=4){
        const u=x+dx0*d,v=z+dz0*d,y=terrain(u,v)
        const c=st.coords(u,v)
        ok=!onLandmark(st.code,c.u,c.v,5.3)&&Math.abs(y-prev)<.269&&net.clear(u,v,15)&&geo.dry(u,v)
          &&geo.dry(u+4.9*dz0,v-4.9*dx0)&&geo.dry(u-4.9*dz0,v+4.9*dx0)
          &&survey.roads.free(u,v,5.68)&&!survey.bridges.some(b=>underRoad(b,u,v,6))
          &&survey.spots.every(s=>s.st===st||bridgeClear(s.st,u,v,6)||
            !!south&&st.code==='DMMDN'&&s.st.code==='DMHP'&&s.st.coords(u,v).v>91)
        prev=y
      }
      if(!ok||Math.abs(prev-m.y)>.29)continue
      const degree=arms.filter(Boolean).length
      candidates.push({m,score:length+Math.abs(skew)*56+(degree===1?-22:0)+Math.abs(h)*.12})
    }
    candidates.sort((a,b)=>a.score-b.score)
    if(candidates.length)result.push(candidates[0].m)
  }
  return result
}

