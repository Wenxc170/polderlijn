import encoded from '../data/almanac.json' with {type:'json'}
import plates from '../data/platforms.json' with {type:'json'}
import gateways from '../data/gateways.json' with {type:'json'}
import type { Network, Station } from './network.ts'
import type { Train } from './sim.ts'
import { benelux, de } from '../data/region.ts'
import { addGermany, type Alignment } from './germanBook.ts'
import { clock } from './math.ts'

// Index once per network. A whole series can share a single
// offset table, even when different journeys use the same train number.
export interface Entry {
  id:number
  before:External[]
  after:External[]
  alias?:number
  listedAs?:Entry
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
  lineName?:string
  date?:string
  alignment?:Alignment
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
  if(e.lineName&&/^(S|MEX|RE|RB|RT|RS|C|A)\d/.test(e.lineName))return e.lineName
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
export function publicNumber(e:Entry){
  if(e.number>0&&e.lineName&&/^[SC]\d/.test(e.lineName))return e.lineName+' '+e.number
  if(e.number>0)return e.kind+' '+e.number
  // An advertised line is not a train number. In particular, "ICE 41"
  // as a line denotes a corridor, not necessarily the working ICE 41.
  const label=(e.lineName||e.kind).replace(/^(ICE|IC|EC|TGV|FLX)\s*(\d+)$/,'$1 $2线')
  return label+' · '+clock(e.reference[1]*60)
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
// Several operators publish one physical service under two train numbers.
// Collapse only identical in-model calls with compatible platform data and
// the same through journey. Keep distinct TGV wings beyond Lille.
function jointServices(raw:Entry[]){
  const buckets=new Map<string,Entry[]>(),rows:Entry[]=[]
  const score=(e:Entry)=>(e.number>0?8:0)+(e.number<10000?2:0)+(e.tracks.some(Boolean)?4:0)+(e.kind==='IC'?1:0)
  for(const e of raw){
    const key=[e.source,e.start,e.calls[0].st.code,e.calls.length,e.reference.at(-1),e.date].join('/')
    let list=buckets.get(key)
    if(!list){list=[];buckets.set(key,list)}
    const prev=list.find(other=>!other.listedAs&&other.weekend===e.weekend&&
      e.calls.every((p,i)=>{
        const a=other.calls[i]
        return p.st===a.st&&p.d===a.d&&p.rule===a.rule&&Math.abs(p.a-a.a)<=1&&
          (!e.tracks[i]||!other.tracks[i]||other.tracks[i]===e.tracks[i])
      })&&JSON.stringify(e.before)===JSON.stringify(other.before)&&JSON.stringify(e.after)===JSON.stringify(other.after))
    if(!prev){
      e.id=rows.length;rows.push(e);list.push(e)
    }else{
      const main=score(e)>score(prev)?e:prev
      main.id=prev.id
      main.listedAs=main===e?prev:e
      main.listedAs.id=main.id
      list[list.indexOf(prev)]=rows[main.id]=main
    }
  }
  return rows
}

class Almanac {
  entries:Entry[]=[]
  index=new Map<number,Entry[]>()
  groups=new Map<string,Entry[]>()
  private tables=new WeakMap<Station,StopEntry[]>()
  private indexedStations=false
  private stationBuckets=new Map<Station,number[]>()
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
        this.entries.push(item)
      }
    }
    if(de){
      addGermany(net,de.times,this.entries)
      this.entries=jointServices(this.entries)
      // A series at Antwerpen-Centraal can terminate on two different
      // decks. Only level -2 has a northern exit into the railway tunnel.
      const antwerp=net.byCode.BFN
      for(const item of this.entries){
        const i=item.calls.findIndex(c=>c.st===antwerp)
        if(i<0)continue
        const north=i>0&&i+1<item.calls.length||item.calls.some(c=>c.st.code==='BNDK'||c.st.code==='BLB'||c.st.country==='NL')
        const road=parseInt(item.tracks[i])
        item.group+='.ant'+(north||road>=21?2:road>=11?1:0)
      }
    }
    for(const item of this.entries){
      if(!this.groups.has(item.group))this.groups.set(item.group,[])
      this.groups.get(item.group)!.push(item)
      for(const code of new Set([item.number,item.alias,item.listedAs?.number,item.listedAs?.alias]))if(code&&code>0){
        if(!this.index.has(code))this.index.set(code,[])
        this.index.get(code)!.push(item)
      }
    }
  }
  visits(st:Station){
    if(!this.indexedStations){
      this.indexedStations=true
      for(const entry of this.entries){
        const seq=entry.calls
        if(seq.length>256)throw Error('Too many visits for '+entry.id)
        for(let i=0;i<seq.length;i++){
          const stop=seq[i].st
          let list=this.stationBuckets.get(stop)
          if(!list){list=[];this.stationBuckets.set(stop,list)}
          list.push(entry.id*256+i)
        }
      }
    }
    return this.stationBuckets.get(st.main)||[]
  }
  at(st:Station){
    let board=this.tables.get(st)
    if(!board){
      board=this.visits(st).map(k=>{
        const entry=this.entries[k>>8],i=k&255,seq=entry.calls
        return {entry,i,time:entry.start+(i===seq.length-1&&!entry.after.length?seq[i].a:seq[i].d)}
      })
      board.sort((a,b)=>a.time-b.time||a.entry.number-b.entry.number)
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
    const matches=(e:Entry)=>[e.number,e.alias].some(v=>{
      if(!v||v<0||!q.endsWith(''+v))return false
      const p=q.slice(0,-String(v).length)
      return !!p&&(p===e.kind||p===norm(brand(e))||norm(e.op).includes(p)||
        p==='ER'&&e.kind==='EST'||p==='DBICE'&&e.kind==='ICE'||p==='SNCFTGV'&&e.kind==='TGV')
    })
    const matched=this.entries.filter(e=>matches(e)||e.listedAs&&matches(e.listedAs))
    if(matched.length)return matched
    return this.entries.filter(e=>e.lineName&&norm(e.lineName)===q||e.listedAs?.lineName&&norm(e.listedAs.lineName)===q)
  }
  match(t:Train,dir=t.dir){
    if(t.clock)return t.duties[dir>0?0:1]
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

