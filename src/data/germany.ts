import {unpackTimes,type PackedTimes} from './timeCodec.ts'
import {unpackNetwork} from './networkCodec.ts'
import {unpackLand,unpackTraces} from './terrainCodec.ts'
// The timetable and geographic layers use ordinary data files in Vite.
// The single-file edition supplies the very same objects from compressed
// inline packs. A Node audit can inspect them without a browser or a server.
type Meta=[state:string,ril:string,dbStation:number,category:number]
type PlatformPack={tracks:Record<string,string>,islands:Record<string,string>,provisional:Record<string,string>,official:string[]}
export interface GermanNetwork {
  stations:Record<string,(string|number)[]>
  aliases:Record<string,string[]>
  meta:Record<string,Meta>
  adjust:Record<string,number[]>
  plates:PlatformPack
  links:Record<string,[boolean,number[][],number,number,number?,number?]>
  services:unknown[][]
  // Full-book coverage: railway interchange, through traffic, street stop.
  light?:{stations:Record<string,[0|1|2,string]>,edges:string[],operators:string[]}
  chinese:Record<string,string>
  motor?:Record<string,[number,number,string][]>
  turns?:[string,number,string,number,('subway'|'over')?][]
  bores:Record<string,[number,number,string][]>
  third?:string[]
  joints?:Record<string,[number,number]>
  fly?:Record<string,[number,number,number][]>
  capacity?:{paths:Record<string,number[]>,callLevels?:Record<string,number[]>,links:Record<string,number[]>,parallel?:string[],meet?:string[],passing?:Record<number,number[]>}
}
export type CallsOutside=[number,number,number][]
export interface GermanTimes {
  stations:string[]
  operators:[string,string,string,string][]
  routes:string[]
  times:string[]
  tracks:string[]
  forms:string[]
  names:string[]
  extras:Record<number,[CallsOutside,CallsOutside]>
  trains:string[]
}
export interface TerrainPack {
  land:string[],lakes:string[],rivers:[number,string][],
  roads:[string,string][],grid:[number,number,number,number,number,string]
}
export type Traces=Record<string,number[][]>
async function localData<T>(id:string,asset:URL,decode?:(raw:Uint8Array)=>T):Promise<T>{
  const bytes=(globalThis as {__polderBytes?:(id:string)=>Promise<Uint8Array>}).__polderBytes
  if(decode&&bytes)return decode(await bytes(id))
  const inline=(globalThis as {__polderPack?:(id:string)=>Promise<T>}).__polderPack
  if(inline)return inline(id)
  if(typeof document==='undefined')return (await import(/* @vite-ignore */ asset.href,{with:{type:'json'}})).default
  const response=await fetch(asset)
  if(!response.ok)throw new Error(id+' · '+response.status)
  return decode&&asset.pathname.endsWith('.bin')?decode(new Uint8Array(await response.arrayBuffer())):response.json()
}
export const stateCodes='BW BY BE BB HB HH HE MV NI NW RP SL SN ST SH TH'.split(' ')
export const states:Record<string,string>={
  BW:'巴登－符腾堡',BY:'巴伐利亚',BE:'柏林',BB:'勃兰登堡',HB:'不来梅',HH:'汉堡',HE:'黑森',MV:'梅克伦堡－前波美拉尼亚',
  NI:'下萨克森',NW:'北莱茵－威斯特法伦',RP:'莱茵兰－普法尔茨',SL:'萨尔',SN:'萨克森',ST:'萨克森－安哈尔特',SH:'石勒苏益格－荷尔斯泰因',TH:'图林根',
  CH:'瑞士',AT:'奥地利'
}
export const stateNames:Record<string,string>={
  BW:'Baden-Württemberg',BY:'Bayern',BE:'Berlin',BB:'Brandenburg',HB:'Bremen',HH:'Hamburg',HE:'Hessen',MV:'Mecklenburg-Vorpommern',
  NI:'Niedersachsen',NW:'Nordrhein-Westfalen',RP:'Rheinland-Pfalz',SL:'Saarland',SN:'Sachsen',ST:'Sachsen-Anhalt',SH:'Schleswig-Holstein',TH:'Thüringen'
}
export async function loadGermanData(){
  const [net,times,traces,land]=await Promise.all([
    localData<GermanNetwork>('de-network',new URL('./de-network.json',import.meta.url),unpackNetwork),
    localData<GermanTimes|PackedTimes>('de-times',new URL('./de-times.json',import.meta.url)).then(unpackTimes),
    localData<Traces>('de-alignments',new URL('./de-alignments.json',import.meta.url),unpackTraces),
    localData<TerrainPack>('de-land',new URL('./de-land.json',import.meta.url),unpackLand)
  ])
  return {net,times,traces,land}
}

