import dutch from './stations.json' with {type:'json'}
import crossings from './gateways.json' with {type:'json'}
import { loadRegionPack } from './packs.ts'
import { loadGermanData } from './germany.ts'

// Retain the two historical maps as isolated regression fixtures.
const url=globalThis.location
const args=(globalThis as {process?:{argv:string[]}}).process?.argv
const map=url?new URLSearchParams(url.search).get('region'):args?.includes('--nl')?'nl':args?.includes('--benelux')?'benelux':'europe'
export const benelux=map!=='nl'
export const germany=benelux&&map!=='benelux'
export const activeRegion=germany?'europe':benelux?'benelux':'nl'
export const [activePack,de]=await Promise.all([benelux?loadRegionPack('benelux'):null,germany?loadGermanData():null])
const extra=activePack?.network
export const german=de?.net
if(german&&args?.includes('--base-edges'))delete german.capacity

export type Country='NL'|'BE'|'LU'|'DE'|'FR'|'AT'|'CH'
export const countries:Record<Country,string>={NL:'荷兰',BE:'比利时',LU:'卢森堡',DE:'德国',FR:'法国',AT:'奥地利',CH:'瑞士'}
export const stationData:Record<string,(number|string)[]>=extra?{...dutch,...extra.stations,...crossings.stations,...german?.stations}:dutch
export const stationCount=Object.keys(stationData).length
export const alias:Record<string,string[]>=extra?{...extra.aliases,DAH:['Aix-la-Chapelle','Aachen Hauptbahnhof'],FLE:['Lille-Europe'],DGR:['Gronau Westfalen'],...german?.aliases}:{}
export const adjust:Record<string,number[]>=extra?{...extra.adjust,...german?.adjust}:{}
// At model scale parallel lines would cross the passenger platforms at
// Silly and Hollerich, and the outer stair at Lembeek. Only the drawing
// centres shift (23, 16 and 3 m respectively), never the geographic data.
if(extra){
  adjust.BFIL=[3.934845,50.663259]
  adjust.LHO=[6.116569,49.593125]
  adjust.BFLB=[4.221377,50.715175]
  // Space for the full Willemsspoortunnel ramp south of the river.
  if(de)adjust.RTZ=[4.51358,51.90138]
}
export function centre(key:string,row:(number|string)[]):[number,number]{
  const pair=adjust[key]
  return pair?[pair[0],pair[1]]:[+row[1],+row[2]]
}
export const additional=extra?Array.from(new Map([...extra.services,...crossings.services].map(s=>[s[0],s])).values()):crossings.local
export const branches=extra?[...Object.keys(extra.links),...Object.keys(crossings.links).filter(k=>!de||k!=='DAH DAW'&&k!=='DAW DHZ'),...Object.keys(german?.links??{})]:[]
export const alignments=new Map<string,[boolean,number[][]]>()
if(extra)for(const [key,value] of Object.entries({...extra.links,...crossings.links})){
  alignments.set(key.replace(/^[*+]/,''),value as [boolean,number[][]])
}
export const trackDetails=new Map<string,[speed:number,count:number,ref?:number,registered?:number]>()
if(de)for(const [k,[electric,shape,speed,count,ref,registered]] of Object.entries(de.net.links)){
  const key=k.replace(/^[*+]/,'')
  alignments.set(key,[electric,de.traces[key]||shape])
  trackDetails.set(key,[registered??speed,count,ref,registered])
}
