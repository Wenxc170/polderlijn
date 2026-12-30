import type {CallsOutside, GermanTimes} from '../data/germany.ts'
import type {Network,Station} from './network.ts'
import type {Entry,Reading} from './almanac.ts'

// A 5-bit continuation format keeps the 6,000+ station indices, boarding
// flags, section times and multi-digit track labels independent of one another.
const alphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
const digits=new Uint8Array(128)
for(let i=0;i<64;i++)digits[alphabet.charCodeAt(i)]=i
export function unpack(row:string){
  const result:number[]=[]
  let n=0,bits=0
  for(let i=0;i<row.length;i++){
    const byte=digits[row.charCodeAt(i)]
    n|=(byte&31)<<bits
    if(byte&32)bits+=5
    else{result.push(n);bits=n=0}
  }
  return result
}

export interface Alignment {
  nodes:Station[]
  calls:boolean[]
  indices:number[]
  rules:number[]
}

export function addGermany(net:Network,book:GermanTimes,entries:Entry[]){
  const stations=book.stations.map(k=>net.byCode[k])
  const shapes=book.routes.map(row=>{
    const codes=unpack(row)
    const nodes=codes.map(q=>stations[q>>2])
    const calls=codes.map(q=>(q&3)!==3)
    const indices:number[]=[],rules:number[]=[]
    for(let i=0;i<codes.length;i++)if(calls[i]){indices.push(i);rules.push(codes[i]&3)}
    return {nodes,calls,indices,rules}
  })
  const tables=book.forms.map(form=>unpack(form).map(q=>book.tracks[q]))
  const readings=new Map<number,Reading[]>()
  const outside=(rows:CallsOutside|undefined)=>rows?.map(([i,a,d])=>({name:book.names[i],a,d}))||[]
  for(let i=0;i<book.trains.length;i++){
    const [opId,path,form,sheet,start,num,replace,dbNumber]=unpack(book.trains[i])
    const [op,kind,lineName,date]=book.operators[opId]
    const shape=shapes[path]
    const groupKey=path*book.times.length+form
    let calls=readings.get(groupKey)
    if(!calls){
      const times=unpack(book.times[form])
      let cursor=0,minute=0
      calls=shape.indices.map((index,j)=>{
        const a=j?(minute+=times[cursor++]):0
        const d=minute+=times[cursor++]
        return {st:shape.nodes[index],a,d,rule:shape.rules[j]}
      })
      readings.set(groupKey,calls)
    }
    const id=replace?replace-1:entries.length
    const prev=entries[id],ext=book.extras[i]
    const number=num||-(id+1)
    const reference=[number]
    for(let j=0;j<calls.length;j++)reference.push(start+(j===calls.length-1?calls[j].a:calls[j].d))
    const weekend=date!=='20270112'&&date!=='20261222'
    entries[id]={id,source:prev?.source||'DE',op,kind,number,start,calls,hasRules:shape.rules.some(Boolean),tracks:tables[sheet],reference,
      before:outside(ext?.[0]),after:outside(ext?.[1]),alias:dbNumber||prev?.alias,weekend,
      group:'de'+opId+'.'+path,lineName,date,alignment:shape}
  }
}

