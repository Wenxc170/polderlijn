import encoded from '../data/almanac.json' with {type:'json'}
import plates from '../data/platforms.json' with {type:'json'}
import gateways from '../data/gateways.json' with {type:'json'}
import type { Network, Station } from './network.ts'
import type { Train } from './sim.ts'
import { benelux } from '../data/region.ts'

// Index once per network. A whole series can share a single
// offset table, even when different journeys use the same train number.
export interface Entry {
  id:number
  before:External[]
  after:External[]
  alias?:number
  source:string
  op:string
  kind:string
  number:number
  weekend:boolean
  start:number
  calls:Reading[]
  hasRules:boolean
  tracks:string[]
  group:string
  reference:number[]
}
export type External={name:string,a:number,d:number}
type Journey=[string,string,number[][],number[][]]
const through=gateways.via as unknown as Record<string,Journey>
const aliases:Record<string,number>=gateways.aka
const crop:Record<string,string>=gateways.crop
export const origin=(e:Entry)=>e.before[0]?.name||e.calls[0].st.name
export const destination=(e:Entry)=>e.after.at(-1)?.name||e.calls.at(-1)!.st.name
export const international=(e:Entry)=>!!(e.before.length||e.after.length||e.calls.some(c=>c.st.country!==e.calls[0].st.country))
export function brand(e:Entry){
  switch(e.kind){
    case 'EC':return 'EuroCity'
    case 'ECD':return 'Eurocity Direct'
    case 'OTC':return 'OUIGO'
    case 'TGV':return 'TGV INOUI'
    case 'EST':return 'Eurostar'
    case 'NJ':return 'Nightjet'
    case 'ES':return 'European Sleeper'
    default:return e.op.match(/(?:RE|RB)\d+/)?.[0]||e.kind
  }
}
const external=([i,a,d]:number[]):External=>({name:gateways.names[i],a,d})
export type Reading={st:Station,a:number,d:number,rule:number}
export type StopEntry={entry:Entry,i:number,time:number}
const glyph='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
const digit=(s:string,i:number)=>glyph.indexOf(s[i])
const pair=(s:string,i:number)=>digit(s,i)*64+digit(s,i+1)
const book=new WeakMap<Network,Almanac>()

export function almanac(net:Network){
  let out=book.get(net)
  if(!out){out=new Almanac(net);book.set(net,out)}
  return out
}

class Almanac {
  entries:Entry[]=[]
  index=new Map<number,Entry[]>()
  groups=new Map<string,Entry[]>()
  private tables=new WeakMap<Station,StopEntry[]>()
  private indexedStations=false
  private stationBuckets=new Map<Station,StopEntry[]>()
  constructor(net:Network){
    const codes=encoded.stops.split(' '),stops=codes.map(k=>net.byCode[k])
    for(const [idx,run] of encoded.runs.entries()){
      const [source,op,kind]=encoded.ops[pair(run,0)]
      if(!benelux&&source!=='NL')continue
      const route=encoded.routes[pair(run,2)]
      let offset=0,cursor=4
      function read(){
        const u=digit(run,cursor++)
        offset+=u===63?digit(run,cursor++)*63+digit(run,cursor++):u
        return offset
      }
      const calls:Reading[]=[],keep:number[]=[],trace:{key:string,a:number,d:number}[]=[]
      for(let i=0;i<route.length;i+=2){
        const code=pair(route,i),st=stops[Math.floor(code/3)]
        const a=i?read():0,d=read()
        trace.push({key:codes[Math.floor(code/3)],a,d})
        if(st){calls.push({st,a,d,rule:code%3});keep.push(i/2)}
      }
      if(calls.length<2)continue
      for(let i=cursor+1,seq=0;i<run.length;i+=5,seq+=2){
        const number=digit(run,i)*4096+pair(run,i+1)
        const start=pair(run,i+3)
        // Preserve even the stops outside a cropped exhibition. A direct train
        // and a stopping service must never swap diagrams at the border.
        const group=run.slice(0,4)+'.'+Math.floor(number/100)
        const reference=[number,...calls.map(({a,d},j)=>start+(j===calls.length-1?a:d))]
        const form=plates.forms[pair(plates.sheet[idx],seq)]
        const tracks=keep.map(j=>plates.labels[plates.symbols.indexOf(form[j])])
        const key=kind+' '+number,ext=through[key]
        const before:External[]=[],after:External[]=[]
        if(ext&&ext[0]===trace[0].key&&ext[1]===trace.at(-1)!.key){
          before.push(...ext[2].map(external))
          after.push(...ext[3].map(external))
        }
        const part=(p:typeof trace[number])=>({name:crop[p.key]||p.key,a:start+p.a,d:start+p.d})
        if(keep.length<trace.length){
          before.push(...trace.slice(0,keep[0]).map(part))
          after.unshift(...trace.slice(1+keep.at(-1)!).map(part))
        }
        const item={id:this.entries.length,op,kind,number,weekend:source==='WE',start,calls,hasRules:calls.some(c=>c.rule!==0),group,reference,tracks,
          before,after,source,alias:aliases[key]}
        if(!this.groups.has(group))this.groups.set(group,[])
        this.groups.get(group)!.push(item)
        this.entries.push(item)
        for(const code of [number,item.alias])if(code){
          if(!this.index.has(code))this.index.set(code,[])
          this.index.get(code)!.push(item)
        }
      }
    }
  }
  at(st:Station){
    let board=this.tables.get(st)
    if(!board){
      if(!this.indexedStations){
        this.indexedStations=true
        for(const entry of this.entries){
          const seq=entry.calls,last=seq.length-1,noAfter=!entry.after.length
          for(let i=0;i<=last;i++){
            const stop=seq[i].st
            let list=this.stationBuckets.get(stop)
            if(!list){list=[];this.stationBuckets.set(stop,list)}
            list.push({entry,i,time:entry.start+(i===last&&noAfter?seq[i].a:seq[i].d)})
          }
        }
      }
      board=this.stationBuckets.get(st)||[]
      board.sort((a,b)=>a.time-b.time||a.entry.number-b.entry.number)
      this.stationBuckets.delete(st)
      this.tables.set(st,board)
    }
    return board
  }
  find(query:string){
    // Accept both a bare train number and common class/line prefixes.
    const norm=(x:string)=>x.toUpperCase().replace(/[ ·./-]/g,'')
    const q=norm(query),num=Number(q)
    if(num>0)return this.index.get(num)||[]
    if(!/\d$/.test(q))return []
    // Prefixes such as RE13, S43 and RB64 contain digits themselves.
    return this.entries.filter(e=>[e.number,e.alias].some(v=>{
      if(!v||!q.endsWith(''+v))return false
      const p=q.slice(0,-String(v).length)
      return !!p&&(p===e.kind||p===norm(brand(e))||norm(e.op).includes(p)||
        p==='ER'&&e.kind==='EST'||p==='DBICE'&&e.kind==='ICE'||p==='SNCFTGV'&&e.kind==='TGV')
    }))
  }
  match(t:Train,dir=t.dir){
    const times=t.profile(dir)
    if(!times)return
    return this.index.get(times[0])?.find(e=>{
      if(e.calls.length!==times.length-1||e.kind!==t.line.category||e.weekend!==!!t.line.note)return false
      const nodes=t.line.nodes,mask=t.pattern(dir)
      let i=0
      for(let k=dir===1?0:nodes.length-1;k>=0&&k<nodes.length;k+=dir){
        if(!mask[k])continue
        const stop=e.calls[i]
        if(!stop||stop.st!==nodes[k]||e.start+(i===e.calls.length-1?stop.a:stop.d)!==times[i+1])return false
        i++
      }
      return i===e.calls.length
    })
  }
}

// Keep both the current trip and the next turn on a physical unit. Pool keys
// contain the source date, operator, category, number series, each calling
// point in order, and all boarding rules. Nearer departure minutes win.
export class Roster {
  private reserved=new Set<Entry>()
  private owners=new Map<Entry,Train>()
  private recentlyUsed=new Map<Entry,number>()
  private tables:Almanac
  constructor(net:Network,trains:Train[],minutes:number){
    this.tables=almanac(net)
    for(const t of trains)for(const dir of [1,-1]){
      const e=this.tables.match(t,dir)
      if(!e)continue
      t.duties[dir>0?0:1]=e
      this.reserved.add(e)
      this.owners.set(e,t)
    }
    for(const t of trains)this.prepare(t,minutes)
  }
  owner(e:Entry){return this.owners.get(e)}
  spare(e:Entry){
    return this.tables.groups.get(e.group)?.find(item=>!this.reserved.has(item))
  }
  // A one-off must own its number. A future duty can be exchanged only
  // for an equivalent stopping pattern, never for another active train.
  borrow(e:Entry,trains:Train[]){
    if(this.reserved.has(e)){
      const spare=this.spare(e),owner=this.owners.get(e)||trains.find(t=>t.duties.includes(e))
      if(!spare||!owner||owner.extra||owner.sleeper)return false
      const side=owner.duties.indexOf(e)
      if(!owner.hidden&&side===(owner.dir>0?0:1))return false
      owner.duties[side]=spare
      this.reserved.add(spare)
      this.owners.set(spare,owner)
    }
    this.reserved.add(e)
    this.owners.delete(e)
    return true
  }
  returnWorking(e:Entry){this.reserved.delete(e);this.owners.delete(e)}
  private pick(e:Entry,minute:number){
    const pool=this.tables.groups.get(e.group)!
    if(pool.length===1)return e
    let best=e,cost=Infinity
    for(const item of pool){
      if(item!==e&&this.reserved.has(item))continue
      const delta=Math.abs((item.reference[1]-minute+7200+720)%1440-720)
      const last=this.recentlyUsed.get(item)
      const score=delta+(last===undefined?0:Math.max(0,90-(minute-last+2880)%1440))
      if(score<cost){best=item;cost=score}
    }
    return best
  }
  prepare(t:Train,now:number,justRan=false){
    if(t.sleeper)return
    const next=t.dir>0?1:0,old=t.duties[next]
    if(!old)return
    const l=t.line
    const distance=l.offset[t.index]+t.dir*t.pos
    const fraction=t.dir>0?1-distance/l.length:distance/l.length
    const due=now+Math.max(0,fraction)*l.headway*l.fleet/120+1.25
    if(justRan)this.recentlyUsed.set(old,now)
    const entry=this.pick(old,due)
    this.reserved.delete(old);this.owners.delete(old)
    this.reserved.add(entry);this.owners.set(entry,t)
    t.duties[next]=entry
  }
  restart(t:Train,now:number){
    if(t.sleeper)return
    const side=t.dir>0?0:1,old=t.duties[side]
    if(!old)return
    const current=this.pick(old,now)
    this.reserved.delete(old);this.owners.delete(old)
    this.reserved.add(current);this.owners.set(current,t)
    t.duties[side]=current
    this.prepare(t,now)
  }
  estimate(t:Train,dir:number,when:number){
    const e=t.duties[dir>0?0:1]
    return e?t.line.category+' '+this.pick(e,when).number:t.numberIn(dir)
  }
}

