import plates from '../data/platforms.json' with {type:'json'}
import type {Station} from './network.ts'
import type {Train,Simulation} from './sim.ts'
import type {Entry} from './almanac.ts'

const rack:Record<string,string>=plates.rack
const islands:Record<string,string>=plates.islands
const quiet:Record<string,string>=plates.quiet
const provisional:Record<string,string>=plates.unknown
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
export const trackParts=(label:string)=>label?label.split(' ')[0].split('-').map(q=>q.replace(/(\d)[ab]$/,'$1')):[]
export const hasTrack=(track:string,value:string)=>value===track||trackParts(value).includes(track)
export function roadParts(st:Station,face:string){
  return st.code==='ES'&&face?[face]:trackParts(face)
}
export function fixedRoad(st:Station,no:number){
  if(no<20200||no>20299)return ''
  return st.code==='ES'?'4b':st.code==='GBR'||st.code==='ESE'?'1':''
}
export function possibleRoads(t:Train,st:Station){
  if(st.code!=='ES')return layout(st).roads
  return fixedRoad(st,t.publicId)?['4b']:['1','2','3','4a']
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
  return requested?trackTitle(st,requested):published(t,st,t.dir,index)||fixedRoad(st,t.publicId)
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
      for(const train of bays.values())this.receive(train,st)
    }
  }
  at(st:Station){return this.byStation.get(st)!}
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
    if(!possibleRoads(t,st).includes(track))return '4a 与 4b 之间有车挡，不能跨线改派'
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
    const regular=st.code==='ES'?tracks:layout(st).regular
    const taken=new Set<string>()
    for(const s of a.values())if(s.track&&s.train!==t)taken.add(s.track)
    const fixed=fixedRoad(st,t.publicId)
    const source=roadParts(st,plan||fixed)
    const offset=(idx+Math.abs(t.publicId)+(t.dir===1?1:0))%regular.length
    const rest=regular.slice(offset).concat(regular.slice(0,offset))
    const order=change?[...rest.filter(x=>!source.includes(x)),...source]:[request,...source,...rest]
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

