import type { Station } from './network.ts'
import {bankEdges,chamfers,ordinaryStation,type PlatformSection} from './stationDesign.ts'
import lengths from '../data/berth-lengths.json' with {type:'json'}

// Platform furniture and the on-foot camera share these local coordinates.
const crossing=[-7.019,-7.019,7.019,7.019],large=[-16.066,-7.019,7.019,16.066],small=[-6.72,6.72]
export const islands=(st:Station)=>st.crossingDeck?crossing:ordinaryStation(st)?.islands??(st.lanes.length===4?large:small)
export const sidePlatform=(st:Station,z:number)=>!st.centreIsland&&(st.lanes.length===2||Math.abs(z)>10&&!st.fastPair)
// Keep the outer open door (46.99 m) and the full ICE nose (51.79 m)
// clear of the terminal beam. The public cross-passage starts behind it.
export const longBufferFace=53.06,longConcourse=longBufferFace+1.82
const special:Record<string,number>=lengths
const banks=new WeakMap<Station,PlatformSection|null>()
export function platformSection(st:Station):PlatformSection|undefined{
  const plan=ordinaryStation(st)
  if(plan)return plan
  let result=banks.get(st)
  if(result===undefined){
    const length=st.code==='DKK'?108:st.code==='DBHBF'&&!st.below?110:st.deck===3?86:st.code==='DTS'&&!st.below?98:special[st.code+st.bankSuffix]
    result=length?{length,ends:chamfers(st,length)}:null
    // At the Holzkirchner wing an outer-to-inner crossover makes the rigid
    // carriage corner swing wider than the centreline suggests. Keep the
    // last 8.2 m on the west side tapered, clear of the full-length coach.
    if(result?.ends&&st.code==='DMH'&&st.main.outer===st)result.ends[0]=Math.max(.244,result.ends[0])
    if(result&&st===st.main)result.rhine=bankEdges(st).find(e=>e.hohenzollern)?.port(st)
    banks.set(st,result)
  }
  return result??undefined
}
export const platformLength=(st:Station)=>platformSection(st)?.length??(st.streetStop?57:st.lanes.length===4?89:st.code==='AMFS'||st.code==='ALMB'?81:77)
export const platformWidth=(st:Station,z:number)=>st.lanes.length===4&&Math.abs(z)<10?4.63:ordinaryStation(st)?.width??(st.lanes.length===4?4.63:4.18)
export function deckRadius(st:Station){
  const a=Math.max(...islands(st).map(z=>Math.abs(z)+platformWidth(st,z)/2))
  return Math.max(a+.24,...st.runningLanes.map(v=>Math.abs(st.railOffset(v))+2.43))
}
export const platformSide=(st:Station,lane:number)=>st.centreIsland||Math.abs(lane)>10&&(st.crossingDeck||ordinaryStation(st)?.paired)?-Math.sign(lane):Math.sign(lane)
export function hallPosition(st:Station){
  if(st.tunnel&&!['DBHBF','BFN'].includes(st.code)&&(st.ground-st.y>10.72||st.main===st||st.code==='SHL'))return 0
  if(st.code==='BFN'&&st.main.lower)return 10.26
  if(st.deck&&st.deck!==3)return 8.16
  const plan=ordinaryStation(st)
  return !plan||plan.length>=52?7:plan.length<39?0:5.171
}
export const hallHeight=3.782
export const kioskHeight=2.63
export const compactDisplay=(st:Station)=>st.tram||st.country==='DE'&&st.rank<2&&(st.lanes.length===2||!!ordinaryStation(st)?.paired)
export const haltName=(name:string)=>name.replace(/^Chemnitz, |^Karlsruhe |, Karlsruhe$/g,'')
export function boardLocation(st:Station){
  const large=st.lanes.length===4
  const plan=ordinaryStation(st)
  const reach=large?27.06:20.8
  const x=!plan?reach:plan.length<52?plan.length*.5-10.387:Math.min(reach,plan.length*.5-6.831)
  const de=st.country==='DE',lu=st.country==='LU',be=st.country==='BE'
  if(st.tram)return {x:20.01,y:st.y+3.863,height:212,w:2.783,h:.576}
  const twin=plan?.paired&&!plan.commonBoard
  if(compactDisplay(st)){
    const w=twin?1.517:plan?Math.min(2.563,plan.width-1.286):2.563
    return {x,y:st.y+3.813,height:212,w,h:twin?.412:.528}
  }
  // A Belgian or Luxembourg unit also has a number vane on the mast.
  // Keep its edge, cap and lamp over the paving, including narrow halts.
  const w=lu?1.88:be?2.59:de?2.93:3.372
  const ratio=twin?1.517/w:plan?Math.min(1,(plan.width-(lu?1.505:be?1.278:.424))/w):1
  return {x,y:st.y+(lu?4.008:be?4.062:4.007),height:lu?576:be?512:de?320:256,
    w:w*ratio,h:(lu?1.072:be?1.273:de?.937:.867)*ratio}
}

export function namePanels(st:Station,z=0){
  const plan=ordinaryStation(st)
  const be=st.country==='BE',de=st.country==='DE',lu=st.country==='LU'
  const dual=be&&st.bilingual&&!!st.aliases[0]
  const legend=dual?[st.name,st.aliases[0]]:[st.tram?haltName(st.name):st.name]
  const length=Math.max(...legend.map(x=>x.length))
  const width=Math.max(lu?2.82:be?3.01:3.69,Math.min(plan&&plan.length<39?7.416:8.67,length*(de?.387:be?.357:lu?.276:.365)+1.13))
  const height=dual?1.28:lu?.804:be?.878:de?.87:.917
  const y=z>10&&!plan?2.192:de?2.585:lu?2.312:2.644
  const x=plan&&(plan.length<52?plan.length*.5-5.123:boardLocation(st).x-5.181)
  const points=st.tunnel&&!plan&&!hallPosition(st)?(st.lanes.length>2?[-21.36,21.36]:[-28.84,28.84]):x?[-x,x]:st.tram?[-12.77,12.77]:st.lanes.length===4?z>10?[-21,21]:[-21.49,0,21.49]:[-16.5,16.5]
  return {dual,legend,width,height,y,points}
}

// Shared motion for the animated lift instance and a passenger inside it.
export const publicPassage=(st:Station)=>!!st.deck&&st.deck!==3&&(st.code==='DABTS'||st.code==='DFFW'||st.main.groups.every(q=>q.deck===st.deck||q.below))
// Keep the entire stairwell and car in the parallel portion of the island.
export const wellAt=(st?:Station)=>st?.deck===3?29.49:0
export const liftX=3.867
export function liftPhase(st:Station,index:number,time:number){
  const phase=(time+(st.annex?1.131:0)+index*3.217)%14.9
  const t=Math.max(0,Math.min(1,(Math.min(phase,14.9-phase)-1.443)/4.502))
  return t*t*(3-2*t)
}
export type Focus='sign'|'hall'|'name'
export function sightline(st:Station,lane:number,dir:number,focus:Focus){
  const z=islands(st)[st.lanes.indexOf(lane)],side=platformSide(st,lane)
  const plan=ordinaryStation(st),room=plan?platformWidth(st,z)*.5-.15:2.025
  if(focus==='name'){
    const {points,y,width}=namePanels(st,z),x=dir*points.at(-1)!,height=st.y+1.046+y
    return {eye:st.local(x,z+side*Math.min(2.025,room)),height:height-.083,
      target:st.local(x,z+side*.067),y:height-.094,width:width+.694}
  }
  if(focus==='hall'){
    // Stay inside the safety stripe even if there is a train alongside.
    const x=hallPosition(st)*dir
    return {eye:st.local(x,z+side*Math.min(1.965,room)),height:st.y+(st.country==='LU'?kioskHeight:3.575),
      target:st.local(x,z+.144*side),y:st.y+(st.country==='LU'?kioskHeight+.063:hallHeight),width:st.country==='LU'?1.69:st.country==='NL'?3:3.93}
  }
  const {x,y,w}=boardLocation(st)
  if(plan?.paired&&!plan.commonBoard)return {eye:st.local(dir*(x+5.64),z-side*1.18),height:st.y+3.016,
    target:st.local(dir*x,z-side*1.147),y:y+.174,width:2.88}
  return {eye:st.local(dir*(x+5.84),z-side*.824),height:st.y+3.015,
    target:st.local(dir*x,z-side*(st.country==='NL'?0:.157)),y:y+(dir>0||st.country==='LU'?.333:0),width:st.country==='NL'?w+.294:w+1.26}
}
