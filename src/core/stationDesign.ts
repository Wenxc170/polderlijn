import {airportDE,type Station} from './network.ts'
import {seedOf} from './math.ts'
import {german} from '../data/region.ts'
import {layout} from './platforms.ts'
import observations from '../data/halt-metrics.json' with {type:'json'}

// Rebuilt by tools/de/station-design.mjs. No service table walks on camera moves.
const metrics:Record<string,number[]>=observations
const bespoke=new Set('DKD DAH DLQB DMGP DRTIT DBHBF DFF DMH DLL DHHB DKK DDH DHB DBFRI DBALE DBHF DBZOO DAK DFK DHH DNN DRK'.split(' '))
// These have a modelled forecourt, waterfront or landmark instead of a
// conventional station house. Never move a staircase on an annex or viaduct.
const landmarks=new Set(('SGL BRN VK MT ED GN LW HLM SHL UTM HIL ZZS ZVT VS HLGH STV EKZ HDR EEM ASS ASDM DT '+
  'BFSD BFBK BLZS BFN BFL BFGSP BFR BFLV BFMS BFBCL BFBN BFBMZ BFBSM BFBCO BFBCK BFBNL LUX LPFK LBU').split(' '))
export function beneluxStop(st:Station){
  return (st.country==='NL'||st.country==='BE'||st.country==='LU')&&st.rank<2&&!st.tram&&!st.tunnel&&
    !st.lower&&!st.wing&&st.main===st&&!st.onArches&&!st.canal&&!st.special&&!landmarks.has(st.code)&&
    layout(st).tracks.length<=4
}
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
  const de=st.country==='DE',tracks=layout(st).tracks.length
  const category=de?german?.meta[st.code]?.[3]||7:tracks>2?4:crowd>=85?5:6
  const spacing=site&3,slope=site>>2&3,bridge=!!(site&16),wide=st.lanes.length===4
  // Dense S-Bahn corridors keep their stops and the longest working
  // train. The forecourt, paired platform faces, canopies and distant
  // representation shrink independently of operational capacity.
  const infill=de&&category>=4&&tracks<=4&&cars<=4&&
    (spacing>=2||!!suburban&&(spacing>=1||st.urban)||st.urban&&category>=5)
  const tight=spacing>1||slope===2||bridge||infill
  const country=!st.urban&&!suburban&&crowd<95&&category>4
  const major=category<=3||cars>=5||tracks>4||peak>=4
  const minor=!major&&tracks<=2&&peak<=2&&(cars<=2||crowd<66&&category>=6)
  const important=major||tracks>2||cars>3&&crowd>=95||crowd>=180||peak>=3
  const scale=important?'M':minor?'XS':'S'
  const compact=infill||!major&&(tight||minor||!st.rank&&crowd<100||!!suburban&&tracks<=2)
  const seed=seedOf(st.code)
  // Retain passing loops used by the dispatcher, but share each island
  // between its two faces at through stops with few passenger tracks.
  // A rural Dutch forecourt can sit only 24.7 m from track centre. Keep
  // the outer stair landings clear of its cycleway by using two islands.
  const paired=st.centreIsland||st.fastPair||st.code==='DTCP'||wide&&(infill||st.country==='NL'&&!st.urban||!major&&(tracks<=2||de&&tracks<=4&&category>3))
  const commonBoard=paired&&tracks<=2&&!st.centreIsland
  const width=st.centreIsland?7.12:paired?4.63:major?wide?4.63:4.13:minor?3.29:compact?3.48:important?3.98:3.72
  const halfWidth=st.fastPair?19.2:paired?14.28:(wide?13.751:4.63)+width
  const axis=paired?7.019:halfWidth-width*.5
  const islands=st.centreIsland?[0,0]:st.fastPair?[-11.925,-11.925,11.925,11.925]:wide?[-axis,-7.019,7.019,axis]:[-axis,axis]
  // The outermost door centres of 2…6-car sets sit 13.66, 24.425,
  // 30.96, 41.725 and 46.99 m from the stop marker. Reserve an entire
  // step and landing beyond each door. The driver's cab may overhang.
  const room=minor||tight?0:important?4:2
  const length=Math.min(97,Math.max(wide?40:32,([0,32,32,52,66,86,97][cars]??97)+room))
  const canopy=infill?Math.min(length*.29,typical>2?14.24:9.11):minor?7.18:compact?10.52:Math.min(length-14,typical*(important?12.9:suburban?10.84:8.96))
  // At a halt use a waiting room in lieu of a full reception building.
  // A small street-side ticket office remains clear of the platform stair.
  const style=infill&&crowd<48?'halt':suburban||st.urban&&tight&&crowd>70?'suburban':minor&&(!wide||tight)&&(tight||seed%4!==1)?'halt':
    compact?'local':important?'regional':'village'
  const halt=style==='halt',suburb=style==='suburban'
  const hallWidth=infill?halt?5.641:8.01:halt?6.43:suburb?compact?9.3:13.37:style==='local'?10.33:style==='regional'?tight?16.66:21.82:13.54
  const hallDepth=infill?halt?2.87:3.769:halt?2.87:compact?4.68:wide?important?7.48:6.19:5.71
  const hallX=((seed%7)-3)*Math.min(2.45,(length-hallWidth-8)/6)
  const hallZ=-(halfWidth+3.86+hallDepth*.5)
  const apron=Math.min(wide?34.5:st.country==='NL'?19.56:22,-hallZ+hallDepth*.5+(tight?1.25:2.31))
  return {length,width,halfWidth,islands,paired,commonBoard,ends:chamfers(st,length),canopy,style,hallWidth,hallDepth,hallX,hallZ,apron,
    cars,typical,crowd,peak,category,infill,suburban:!!suburban,compact,country,tight,slope,spacing,seed,bridge,scale}
}

export function ordinaryStation(st:Station){
  let p=plans.get(st)
  if(p===undefined){
    p=st.country==='DE'||beneluxStop(st)?design(st):null
    plans.set(st,p)
  }
  return p||undefined
}
export function germanStation(st:Station){
  if(st.country==='DE')return ordinaryStation(st)
}
