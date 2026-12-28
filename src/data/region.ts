import dutch from './stations.json' with {type:'json'}
import crossings from './gateways.json' with {type:'json'}
import { loadRegionPack } from './packs.ts'

// No runtime fetches. Default to the 1,030-station Benelux network; modular
// regional packs remain decoupled so future European corridors attach cleanly.
const url=globalThis.location
const args=(globalThis as {process?:{argv:string[]}}).process?.argv
export const benelux=url?true:!args?.includes('--nl')
export const activeRegion=benelux?'benelux':'nl'
export const activePack=benelux?await loadRegionPack('benelux'):null
const extra=activePack?.network

export type Country='NL'|'BE'|'LU'|'DE'|'FR'
export const countries:Record<Country,string>={NL:'荷兰',BE:'比利时',LU:'卢森堡',DE:'德国',FR:'法国'}
export const stationData:Record<string,(number|string)[]>=extra?{...dutch,...extra.stations,...crossings.stations}:dutch
export const stationCount=Object.keys(stationData).length
export const alias:Record<string,string[]>=extra?{...extra.aliases,DAH:['Aix-la-Chapelle','Aachen Hauptbahnhof'],FLE:['Lille-Europe'],DGR:['Gronau Westfalen']}:{}
export const adjust:Record<string,number[]>=extra?extra.adjust:{}
export function centre(key:string,row:(number|string)[]):[number,number]{
  const pair=adjust[key]
  return pair?[pair[0],pair[1]]:[+row[1],+row[2]]
}
export const additional=extra?Array.from(new Map([...extra.services,...crossings.services].map(s=>[s[0],s])).values()):crossings.local
export const branches=extra?[...Object.keys(extra.links),...Object.keys(crossings.links)]:[]
export const alignments=new Map<string,[boolean,number[][]]>()
if(extra)for(const [key,value] of Object.entries({...extra.links,...crossings.links})){
  alignments.set(key.replace(/^[*+]/,''),value as [boolean,number[][]])
}
