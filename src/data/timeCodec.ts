import type {CallsOutside,GermanTimes} from './germany.ts'

// The timetable reader and dispatch records both use the original German
// row IDs. Only the transport format is sorted by service and train number.
export type PackedTimes=Omit<GermanTimes,'trains'|'extras'>&{
  sizes:[number,number]
  order:string[]
  columns:string[]
  catalog:string[]
  sparse:string[]
  extra:string[]
}

export const timeAlphabet='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
const digits=new Uint8Array(128)
for(let i=0;i<64;i++)digits[timeAlphabet.charCodeAt(i)]=i
export function timeValue(n:number){
  let code=''
  while(n>=32){code+=timeAlphabet[32+(n&31)];n>>>=5}
  return code+timeAlphabet[n]
}
const signed=(v:number)=>(v>>>1)^-(v&1)

function decode(row:string,out:Uint32Array){
  let at=0,acc=0,shift=0
  for(let i=0;i<row.length;i++){
    const byte=digits[row.charCodeAt(i)]
    acc|=(byte&31)<<shift
    if(byte&32)shift+=5
    else{out[at++]=acc;acc=shift=0}
  }
  return at
}
function unpack(row:string){
  const out=new Uint32Array(row.length)
  return out.subarray(0,decode(row,out))
}

// Batch the ASCII writes so the decoder avoids intermediate strings for
// hundreds of thousands of station IDs and individual timetable fields.
function write(bytes:Uint8Array,at:number,value:number){
  while(value>=32){bytes[at++]=timeAlphabet.charCodeAt(32+(value&31));value>>>=5}
  bytes[at++]=timeAlphabet.charCodeAt(value)
  return at
}
function strings(bytes:Uint8Array,at:number){
  if(at!==bytes.length)throw Error('Incomplete timetable data')
  return at?new TextDecoder().decode(bytes.subarray(0,at-1)).split('|'):[]
}
function restoreRoutes(rows:string[],size:number){
  const max=rows.reduce((n,row)=>Math.max(n,row.length),0)
  const codes=new Uint32Array(max),bytes=new Uint8Array(size)
  let at=0
  for(const row of rows){
    const n=decode(row,codes)
    let station=0
    for(let i=0;i<n;i++){
      const code=codes[i]
      station+=signed(code>>>2)
      at=write(bytes,at,station*4+(code&3))
    }
    bytes[at++]=124
  }
  return strings(bytes,at)
}

// The original dictionaries use first occurrence in the feed, with a
// few later corrections. A run of zeroes in catalog means no correction.
function restoreCatalog<T>(items:T[],order:Uint32Array,column:string,corrections:string,
  words:Uint32Array,c:number,codes:Uint32Array){
  if(decode(column,codes)!==order.length)throw Error('Incomplete service column')
  let current=0,next=0
  for(let i=0;i<order.length;i++){
    const v=codes[i]
    if(v===1)current=next++
    else if(v)current+=signed(v-1)
    words[8*order[i]+c]=current
  }
  const offsets=unpack(corrections),ids=new Int32Array(items.length).fill(-1),out=new Array<T>(items.length)
  let seen=0
  function register(id:number){
    const original=seen+signed(offsets[seen]||0)
    out[original]=items[id]
    seen++
    ids[id]=original
    return original
  }
  for(let i=0;i<order.length;i++){
    const pos=8*i+c,id=words[pos]
    words[pos]=ids[id]===-1?register(id):ids[id]
  }
  for(let i=next;i<items.length;i++)register(i)
  return out
}

function restoreExtras(data:string[]){
  const [ids,names,arrival,dwell]=data.map(unpack)
  const extras:GermanTimes['extras']={}
  let row=0,cursor=0
  const side=(count:number)=>{
    const calls:CallsOutside=[]
    let prev=0
    for(let j=0;j<count;j++,cursor++){
      const a=prev+signed(arrival[cursor])
      prev=a+signed(dwell[cursor])
      calls.push([names[cursor],a,prev])
    }
    return calls
  }
  for(let i=0;i<ids.length;i+=3){
    row+=ids[i]
    extras[row]=[side(ids[i+1]),side(ids[i+2])]
  }
  return extras
}

export function unpackTimes(input:PackedTimes|GermanTimes):GermanTimes{
  if(!('columns' in input))return input
  const {stations,tracks,names,columns,catalog}=input
  const n=input.order[0].length,order=new Uint32Array(n),words=new Uint32Array(8*n),buffer=new Uint32Array(n)
  for(const [k,col] of input.order.entries()){
    for(let i=0;i<n;i++)order[i]|=digits[col.charCodeAt(i)]<<(k*6)
  }
  const restore=<T>(items:T[],i:number)=>restoreCatalog(items,order,columns[i],catalog[i],words,i,buffer)
  const operators=restore(input.operators,0),routes=restoreRoutes(restore(input.routes,1),input.sizes[0])
  const times=restore(input.times,2),forms=restore(input.forms,3)
  const starts=buffer,numbers=new Uint32Array(n)
  if(decode(columns[4],starts)!==n||decode(columns[5],numbers)!==n)throw Error('Incomplete departure column')
  let start=0,previous=0
  for(let i=0;i<n;i++){
    start+=signed(starts[i])
    // Zero means an unnumbered service. A repeated train number uses 1.
    const number=numbers[i]?(previous+=signed(numbers[i]-1)):0
    const pos=order[i]*8
    words[pos+4]=start;words[pos+5]=number
  }
  for(let i=0;i<2;i++){
    const changes=unpack(input.sparse[i]||'')
    let row=0
    for(let j=0;j<changes.length;j+=2){
      row+=changes[j]
      words[row*8+i+6]=changes[j+1]
    }
  }
  const bytes=new Uint8Array(input.sizes[1])
  let at=0
  for(let i=0;i<words.length;i++){
    at=write(bytes,at,words[i])
    if((i&7)===7)bytes[at++]=124
  }
  const trains=strings(bytes,at)
  return {stations,operators,routes,times,tracks,forms,names,extras:restoreExtras(input.extra),trains}
}
