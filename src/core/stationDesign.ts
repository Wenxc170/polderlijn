import {airportDE,type Station} from './network.ts'
import {carLength} from './sim.ts'
import {seedOf} from './math.ts'
import {german} from '../data/region.ts'
import observations from '../data/halt-metrics.json' with {type:'json'}

// Rebuilt by tools/de/station-design.mjs. No service table walks on camera moves.
const metrics:Record<string,number[]>=observations
const bespoke=new Set('DAH DLQB DMGP DRTIT DBHBF DFF DMH DLL DHHB DKK DDH DHB DBFRI DBALE DBHF DBZOO DAK DFK DHH DNN DRK'.split(' '))
const plans=new WeakMap<Station,GermanStation|null>()
export type GermanStation=NonNullable<ReturnType<typeof design>>
export const chamferRun=8.2
export type PlatformSection={length:number,ends?:number[],rhine?:number}

// A parent station can have links from several elevations and annexes.
// Only the physical approaches serving this particular platform bank count.
export function bankEdges(st:Station){
  if(st.main===st&&!st.lower&&!st.wing)return st.edges
  return st.edges.flatMap(e=>e.variants?Array.from(e.variants.values()).filter(l=>l.floor(st)===st):e.floor(st)===st?[e]:[])
}
// A rigid coach follows the chord between its bogies. Probe beyond the end
// of a long platform so a branch bending away can also clear the inside step.
export function chamfers(st:Station,length:number){
  if(length<85)return
  const inset=[0,0],ahead=length/2+5.75
  for(const e of bankEdges(st)){
    const face=e.port(st)<0?0:1
    const p=e.point(e.a===st.main?ahead:e.length-ahead)
    const yaw=Math.abs(st.coords(p.x,p.z).v)
    inset[face]=Math.max(inset[face],Math.min(.783,.144+yaw*.762))
  }
  return inset
}
// The four-track Hohenzollern approach fans in 36 m instead of 80 m.
// A crossover sweeps past the disused outer face of each central island.
// Narrow that face more, preserving the boarding edge on the other side.
export function edgeRun(plan:PlatformSection,port:number,z:number,side:number){
  if(plan.rhine!==port)return (plan.ends?.[port<0?0:1]??0)>.675?10.264:chamferRun
  return Math.abs(z)>10?12.25:z*side>0?6.8:chamferRun
}
export function copingInset(plan:PlatformSection|undefined,x:number,z=0,side=0){
  if(!plan?.ends)return 0
  const distance=plan.length/2-Math.abs(x),port=Math.sign(x)
  if(distance>=12.25)return 0
  const inset=plan.rhine===port?Math.abs(z)>10?.674:z*side>0?1.943:.521:plan.ends[x<0?0:1]
  return inset*Math.max(0,1-Math.max(0,distance)/edgeRun(plan,port,z,side))
}

function design(st:Station){
  if(st.rank>=2||st.tram||st.tunnel||st.lower||st.wing||st.main!==st||st.onArches||st.junction||
     airportDE.has(st.code)||bespoke.has(st.code))return null
  const [crowd,cars,typical,peak,suburban,site]=metrics[st.code]??[0,3,3,1,0,0]
  const category=german?.meta[st.code]?.[3]||7
  const spacing=site&3,slope=site>>2&3,bridge=!!(site&16),wide=st.lanes.length===4
  const tight=spacing>1||slope===2||bridge
  const country=!st.urban&&!suburban&&crowd<95&&category>4
  const minor=category>=6&&crowd<66&&peak<3
  const important=cars>=5||category<=3||crowd>=180||peak>=4
  const compact=!important&&(tight||minor||!st.rank&&crowd<85)
  const seed=seedOf(st.code)
  // Preserve the platform side facing the train. Only the back edge can
  // move; the two inner islands share their running clearances with loops.
  const tracks=german?.plates.tracks[st.code]?.split(' ').length||0
  const paired=wide&&tracks<=4&&category>3&&cars<5&&peak<4
  const commonBoard=paired&&tracks<=2
  const width=paired?4.63:important?wide?4.63:4.31:minor?3.31:compact?3.56:suburban?4.08:3.91
  const halfWidth=paired?14.28:(wide?13.751:4.63)+width
  const axis=paired?7.019:halfWidth-width*.5
  // Index by operating lane. Two adjacent tracks can share one platform,
  // while each face keeps its own stopping berth and departure monitor.
  const islands=wide?[-axis,-7.019,7.019,axis]:[-axis,axis]
  // Long ICE cabs may project past the platform. Starting at x=44 the
  // switches fan out, so the usable end is limited even on empty lines.
  const extra=(tight?4:minor?6:9)+(peak>=3?2:0)
  const length=Math.min(cars>=6?97:92,Math.max(32,Math.ceil((cars*carLength+extra)*.5)*2))
  const canopy=minor?7.18:compact?10.52:Math.min(length-14,typical*carLength*(important?.82:suburban?.66:.52))
  // The station forecourt is on the rear street. Leave the first 3.6 m
  // beside the platform for the stair, with pavement in front of each door.
  const style=suburban||st.urban&&tight&&crowd>70?'suburban':minor&&(!wide||tight)&&(tight||seed%4!==1)?'halt':
    compact?'local':important?'regional':'village'
  const halt=style==='halt',suburb=style==='suburban'
  const hallWidth=halt?6.43:suburb?compact?9.3:16.46:style==='local'?11.53:style==='regional'?tight?19.86:28.04:16.34
  const hallDepth=halt?2.87:compact?4.96:wide?important?8.51:7.12:6.43
  const hallX=((seed%7)-3)*Math.min(2.45,(length-hallWidth-8)/6)
  const hallZ=-(halfWidth+3.86+hallDepth*.5)
  const apron=Math.min(wide?35:22,-hallZ+hallDepth*.5+(tight?1.25:2.31))
  return {length,width,halfWidth,islands,paired,commonBoard,ends:chamfers(st,length),canopy,style,hallWidth,hallDepth,hallX,hallZ,apron,
    cars,typical,crowd,peak,category,suburban:!!suburban,compact,country,tight,slope,spacing,seed,bridge}
}

export function germanStation(st:Station){
  if(st.country!=='DE')return
  let p=plans.get(st)
  if(p===undefined){p=design(st);plans.set(st,p)}
  return p||undefined
}
