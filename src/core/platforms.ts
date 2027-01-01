import plates from '../data/platforms.json' with {type:'json'}
import {bankAt} from './banks.ts'
import {hubWings,hubBand} from './hubScale.ts'
import type {Station} from './network.ts'
import type {Train,Simulation} from './sim.ts'
import type {Entry} from './almanac.ts'
import { german } from '../data/region.ts'

const rack:Record<string,string>={...plates.rack,...german?.plates.tracks}
const islands:Record<string,string>={...plates.islands,...german?.plates.islands}
export const officialPlatforms=new Set(german?.plates.official)
const quiet:Record<string,string>=plates.quiet
const provisional:Record<string,string>={...plates.unknown,...german?.plates.provisional}
// Station plans (public faces, not inferred schedules): SBB Trafimage
// plan-basel-sbb-a4 and plan-schaffhausen-a4, bahnhof.de/station-plans/424,
// ÖBB Salzburg Hbf (main platforms only) and Kufstein. Leave GTFS rows
// unaltered: the international timetable has no track field at these stops.
const borderFaces:Record<string,string>={
  XCHBS:'1,2 3,4 5,6 7,8 9,10 11,12 14,15 16,18 19,20 30,31 33,35',
  XCHBB:'2,3 4,5 6,7 8,9 10,11',
  XCHSH:'1 2,3 4,5 6',
  XATSG:'1 2,3 4,5 6,7 8,9',
  XATKF:'1 2,3 11 12,13 21,22'
}
for(const [k,row] of Object.entries(borderFaces)){
  islands[k]=row
  rack[k]=row.replaceAll(',',' ')
  delete provisional[k]
}
for(const k of ['XCHBS','XCHBB','XCHSH','XATSG'])officialPlatforms.add(k)
export type Inventory={tracks:string[],roads:string[],regular:string[],unknown:string[],groups:string[][]}
const layouts=new WeakMap<Station,Inventory>()
export function layout(st:Station){
  let cached=layouts.get(st)
  if(!cached){
    const code=rack[st.code]||''
    const unknown=provisional[st.code]?.split(' ')||[]
    const tracks=code.split(' ').filter(Boolean)
    const groups=islands[st.code]?.split(' ').map(group=>group.split(','))||[]
    const inactive=quiet[st.code]?.split(' ')
    const regular=inactive?tracks.filter(k=>!inactive.includes(k)):tracks
    // Enschede's 4a and 4b meet at two back-to-back buffers. The
    // displayed track count stays four, but the two ends berth independently.
    const roads=st.code==='ES'?['1','2','3','4a','4b']:tracks
    cached={unknown,tracks,groups,roads,regular}
    layouts.set(st,cached)
  }
  return cached
}
// One physical track can be described by a sector, airport prefix or
// paired number. Preserve explicitly inventoried split tracks (4a/4b).
export const publicTrack=(label:string)=>label.trim().replace(/^~/,'').replace(/^(?:Fern|Regio|Gl)\s*0*/,'')
  .replace(/^(\d+)\s*(?:[A-Z](?:\s*[-–]\s*[A-Z])?|oben|unten|Nord|Süd|West|Ost|u|o|alt|a\/(?:\d+)?b)$/,'$1').split(' ')[0]
export const trackParts=(label:string)=>label?publicTrack(label).split(/[-/]/).map(q=>q.replace(/(\d)[ab]$/,'$1')):[]
export const hasTrack=(track:string,value:string)=>value===track||trackParts(value).includes(track)
export function roadParts(st:Station,face:string){
  if(!face)return []
  const roads=layout(st).roads,track=publicTrack(face)
  if(roads.includes(track))return [track]
  return trackParts(track).flatMap(k=>roads.includes(k)?[k]:roads.filter(s=>s.replace(/(\d)[a-z]+$/,'$1')===k))
}
export function fixedRoad(st:Station,no:number){
  if(no<20200||no>20299)return ''
  return st.code==='ES'?'4b':st.code==='GBR'||st.code==='ESE'?'1':''
}
// The passenger inventory is shared by every floor. The union of roads
// at each station must stay unchanged as the exhibition lanes rotate.
const yards=new Set([...hubWings,...'ASD ASS ASDM UT RTD DVD DAK BFN DBHBF DTS DFF DMH DHHB DEDDP DMP DMMDN DDH DKK DKKDT BFBCL'.split(' ')])
export const splitHall=(st:Station)=>!!(st.main.lower||st.main.wing)&&yards.has(st.code)
// Public numbering is shared across the fan in an open yard. Use the
// real timetable even if the miniature uses a nearby parallel track.
export const sharedYard=(st:Station)=>hubWings.has(st.code)||['ASD','UT','RTD','DTS','DFF','DMH','DDH','DKK','DKKDT','BFBCL'].includes(st.code)
export function deckRoads(st:Station,suburban?:boolean){
  const {roads}=layout(st)
  if(!splitHall(st))return roads
  switch(st.code){
    case 'DVD':return roads.filter(k=>(+k===5||+k===8)===(st===st.main))
    case 'DTS':case 'DFF':return roads.filter(k=>(+k>=101)===st.below)
    case 'DEDDP':case 'DMH':return roads.filter(k=>(+k<=2)===st.below)
    case 'DHHB':return roads.filter(k=>(+k<=4)===(st===st.main.lower))
    case 'DLL':return roads.filter(k=>(+k<=2)===(st===st.main.lower))
    case 'DMP':return roads.filter(k=>(+k>=5&&+k<=8)===(st===st.main.lower))
    case 'DMMDN':return st.passOnly?[]:roads.filter(k=>(+k%2===1)===(st===st.main.lower))
    case 'DAK':return roads.filter(k=>k.startsWith('6')===(st===st.main))
    case 'ASS':return roads.filter(k=>+k>=11?st===st.main.lower:+k>=9?st===st.main.wing:st===st.main)
    case 'ASDM':return roads.filter(k=>(+k<8)===(st===st.main.wing))
    case 'BFN':return roads.filter(k=>+k>=21?st===st.main.lower:+k>=11?st===st.main.wing:!st.below)
    case 'DBHBF':return roads.filter(k=>(+k<=8||k==='22')===st.below&&
      (suburban===undefined||(+k>=15)===suburban))
    default:return roads
  }
}
// Fallback numbers for unoccupied monitors and unplanned moves. The
// timetabled number or the dispatcher's override always takes precedence.
export function boardRoads(st:Station){
  const routes=deckRoads(st)
  if(!splitHall(st)||st.below&&!st.annex||!sharedYard(st))return routes
  const side=st.bankSuffix
  if(hubWings.has(st.code))return routes.filter(k=>hubBand(st.code,k)===side&&layout(st).regular.includes(k))
  const keep=(x:number)=>{
    switch(st.code){
      case 'ASD':return side==='+'?x<8:x>=8
      case 'DDH':return side==='-'?x>=12:side==='+'?x<4:x>=4&&x<12
      case 'DKK':return (x>=10)===(side==='-')
      case 'DKKDT':return (x===9||x===10)===(side==='-')
      case 'BFBCL':return side==='-'?x>=5:side==='+'?x===3||x===4:x<=2
      case 'UT':return side==='+'?[14,15,20,21].includes(x):
        side==='-'?x<=4||x>=8&&x<=12:[5,7,18,19].includes(x)
      case 'RTD':return side==='+'?x>=6&&x<=9:side==='-'?x<6||x===11||x===12:x>=13
      case 'DFF':return side==='++'?x<=8:side==='+'?x>=9&&x<=16:x>16
      case 'DMH':return side==='++'?x<=10:side==='+'?x>=11&&x<=26:x>=27
      case 'DTS':return side==='++'?x>11:side==='+'?x>=7&&x<=11:x<=6
      default:return true
    }
  }
  return routes.filter(r=>keep(parseInt(r))&&layout(st).regular.includes(r))
}
export function entryFloor(st:Station,e:Entry,i:number){
  const node=e.alignment?.indices[i]??0
  const groups=e.alignment&&german?.capacity?.paths[e.group]
  const bank=german?.capacity?.callLevels?.[e.group]?.[i]??(groups?bankAt(groups,node):0)
  return (bank===3?st.outer:bank===2?st.wing:bank?st.lower:st)??st
}
// Keep the published field intact for the plan. Forecast only on a reachable
// track when the plan disagrees with the route (or S15 has its sole bay).
export function reachable(st:Station,plan:string,category:string,no:number,next?:Station){
  if(!splitHall(st))return plan
  const choices=deckRoads(st,/^S\d*$/.test(category))
  if(st.code==='DTS'&&st.below&&!choices.includes(publicTrack(plan)))return !next||next.code==='DTSMI'?'101':'102'
  if(!plan&&choices.length!==1||roadParts(st,plan).some(k=>choices.includes(k)))return plan
  return choices[Math.abs(no)%choices.length]||''
}
// The simulated approach to Basel is from the Badischer Bahnhof, not
// the French terminal. Kufstein has short bays facing opposite countries.
export function corridorRoads(st:Station,roads:string[],local:boolean){
  if(st.code==='XCHBS')return roads.filter(r=>+r<30)
  if(st.code==='XATKF')return roads.filter(r=>+r<=3||local&&+r>=11&&+r<=13)
  return roads
}
export function possibleRoads(t:Train,st:Station){
  if(st.code==='ES')return fixedRoad(st,t.publicId)?['4b']:['1','2','3','4a']
  if(!splitHall(st))return corridorRoads(st,layout(st).roads,/^RB/.test(t.line.category))
  const current=t.index+(t.target===st.main?t.dir:0)
  const i=t.line.nodes[current]===st.main?current:t.line.nodes.indexOf(st.main)
  const link=t.line.links[Math.max(0,i-1)]
  return deckRoads(link.floor(st.main),/^S\d*$/.test(t.line.category))
}
export const trackTitle=(st:Station,k:string)=>k?(layout(st).unknown.includes(k)?'~':'')+k:'—'
export function published(t:Train,st:Station,dir=t.dir,index=-1){
  const e=t.duties[dir>0?0:1]
  if(!e)return ''
  if(index<0)return e.tracks[e.calls.findIndex(p=>p.st===st)]||''
  const nodes=t.line.nodes,mask=t.pattern(dir)
  for(let j=dir>0?0:nodes.length-1,i=0;j>=0&&j<nodes.length;j+=dir){
    if(!mask[j])continue
    if(j===index)return e.tracks[i]||''
    i++
  }
  return ''
}
export type Stand={track:string,planned:string,manual:boolean,reason:string,train:Train,number:string}
export function trackFor(sim:Simulation,st:Station,t:Train,index=-1){
  const place=sim.tracks.at(st).get(t)
  if(place){
    if(!place.track)return ''
    if(hasTrack(place.track,place.planned)&&!place.planned.includes('-'))return place.planned
    return trackTitle(st,place.track)
  }
  const requested=sim.tracks.requested(t,st)
  if(requested)return trackTitle(st,requested)
  const plan=published(t,st,t.dir,index)||fixedRoad(st,t.publicId)
  if(!splitHall(st))return plan
  const i=index<0?t.line.nodes.indexOf(st.main):index
  return reachable(t.line.links[Math.max(0,i-1)].floor(st.main),plan,t.line.category,t.publicId,t.line.nodes[i+t.dir])
}
type Order={st:Station,track:string,trip:number}

/** A passenger-facing track and its a/b marker are independent of the
 * few physical model lanes. Reserve only one face per track. On a
 * capacity mismatch an extra model train is shown on the approach,
 * never superimposed on another train's numbered platform. */
export class PlatformControl {
  private byStation=new Map<Station,Map<Train,Stand>>()
  private commands=new Map<Train,Order>()
  private sim:Simulation
  constructor(sim:Simulation){
    this.sim=sim
    for(const [st,bays] of sim.platforms){
      this.byStation.set(st,new Map())
      for(const train of bays.values())this.receive(train,st.main)
    }
  }
  at(st:Station){return this.byStation.get(st.main)!}
  requested(t:Train,st:Station){
    const order=this.commands.get(t)
    if(order&&order.trip!==t.trips)this.commands.delete(t)
    return order?.st===st&&order.trip===t.trips?order.track:''
  }
  command(t:Train,st:Station,track:string){
    if(!track){
      if(this.commands.delete(t))this.sim.log(st.code+'　'+t.number+' · 恢复自动排台')
      return '已恢复自动分配'
    }
    if(t.finished||t.hidden||t.next!==st||t.model==='CARGO')return '请选择以本站为下一停靠站的列车'
    if(t.target===st&&t.hasEntry)return '进路已预留，不能更改股道'
    if(!layout(st).roads.includes(track))return '该股道未列入本站清单'
    if(!possibleRoads(t,st).includes(track))return st.code==='ES'?'4a 与 4b 之间有车挡，不能跨线改派':'本车进路无法到达该股道'
    for(const q of this.at(st).values())if(q.track===track&&q.train!==t)return '目标股道正在使用'
    for(const [q,order] of this.commands)if(q!==t&&order.st===st&&this.requested(q,st)===track)return '已有调度指令指向该股道'
    this.commands.set(t,{st,track,trip:t.trips})
    this.sim.log(st.code+'　'+t.number+' · 改派申请 '+trackTitle(st,track)+' 道')
    return t.number+' · 请求 '+trackTitle(st,track)+' 道'
  }
  receive(t:Train,st:Station){
    const incoming=t.target===st
    const idx=t.index+(incoming?t.dir:0)
    if(!t.calls(idx)||t.model==='CARGO')return
    const plan=published(t,st,t.dir,idx),request=this.requested(t,st)
    const change=incoming&&this.sim.faultFor.get(t.link)?.type==='change'
    const a=this.at(st),tracks=possibleRoads(t,st)
    const available=layout(st)
    const regular=st.code==='ES'?tracks:tracks===available.roads?available.regular:tracks.filter(r=>available.regular.includes(r))
    const taken=new Set<string>()
    for(const s of a.values())if(s.track&&s.train!==t)taken.add(s.track)
    const fixed=fixedRoad(st,t.publicId)
    const source=roadParts(st,plan||fixed)
    const bank=splitHall(st)&&t.line.links[Math.max(0,idx-1)].floor(st)
    const local=bank&&boardRoads(bank)
    const guessed=local&&local.length?local:regular
    const inferred=bank&&(!plan||!source.some(k=>tracks.includes(k)))?
      st.code==='DTS'&&tracks.includes('101')?reachable(st.lower!,plan,t.line.category,t.publicId,t.line.nodes[idx+t.dir]):
      guessed[Math.abs(t.publicId)%guessed.length]:''
    const offset=(idx+Math.abs(t.publicId)+(t.dir===1?1:0))%regular.length
    const rest=regular.slice(offset).concat(regular.slice(0,offset))
    const order=change?[...rest.filter(x=>!source.includes(x)),...source]:[request,...source,inferred,...rest]
    const track=order.find(k=>k&&tracks.includes(k)&&!taken.has(k))||''
    const manual=!!track&&request===track&&!change
    const reason=manual?'调令':fixed?'据站图':change?'临时换台':request?'改派':!plan?'推演':!source.includes(track)?'避让':source.length>1?'同台推演':'图定'
    a.set(t,{track,planned:plan,manual,reason,train:t,number:t.number})
    if(request)this.commands.delete(t)
  }
  release(t:Train,st:Station){
    const a=this.at(st),old=a.get(t)
    if(!old)return
    a.delete(t)
    if(old.track&&(st.code==='ES'||layout(st).regular.includes(old.track))){
      for(const s of a.values())if(!s.track&&possibleRoads(s.train,st).includes(old.track)){
        s.track=old.track;s.reason='避让';break
      }
    }
  }
  turn(t:Train){this.commands.delete(t)}
  // A new boarding assignment entails an extra passenger exchange.
  exchange(t:Train,st:Station){
    const p=this.at(st).get(t)
    return p?.manual&&!hasTrack(p.track,p.planned)?24:0
  }
}

export function faceOf(e:Entry,i:number){
  return e.tracks[i]||''
}

