import type {GermanNetwork} from './germany.ts'

type Other=Omit<GermanNetwork,'stations'|'aliases'|'meta'|'adjust'|'links'|'plates'|'services'>
type Sparse<T>=Record<number,T>
interface Directory{
  keys:string[]
  names:string[]
  states:string[]
  exceptions:Sparse<string>
  namesakes:Sparse<string[]>
  faces:string[]
  optional:Sparse<string>
  bends:Sparse<number[][]>
  brands:string[]
  kinds:string[]
  rest:Other
  columns:[number,number][]
}

// Read each column from contiguous low/high byte planes. All source fields,
// including DB station numbers and unused metadata, are restored in order.
export function unpackNetwork(raw:Uint8Array):GermanNetwork{
  let offset=4+new DataView(raw.buffer,raw.byteOffset,raw.byteLength).getUint32(0,true)
  const h:Directory=JSON.parse(new TextDecoder().decode(raw.subarray(4,offset)))
  let cursor=0
  function column(){
    const [size,width]=h.columns[cursor++],end=offset+width*size
    if(end>raw.length)throw Error('Truncated network column')
    const data=new Uint32Array(size)
    for(let b=0;b<width;b++)for(let j=0;j<size;j++)data[j]|=raw[offset++]<<(8*b)
    return data
  }
  const signed=(v:number)=>(v>>>1)^-(v&1)
  const xs=column(),ys=column(),rx=column(),ry=column()
  const states=column(),flags=column(),ids=column()
  const stations:GermanNetwork['stations']={},aliases:GermanNetwork['aliases']={},meta:GermanNetwork['meta']={}
  const plates:GermanNetwork['plates']={tracks:{},islands:{},provisional:{},official:[]}
  for(let i=0;i<h.names.length;i++){
    const code=h.keys[i],state=h.states[states[i]],v=flags[i]
    // The few records finer than a microdegree keep both extra digits.
    const x=(xs[i]*100+signed(rx[i]))/1e8,y=((ys[i]+47000000)*100+signed(ry[i]))/1e8
    stations[code]=[h.names[i],x,y,(v>>3)&3,state==='CH'||state==='AT'?state:'DE']
    const short=ids[i]?h.exceptions[i]??code.slice(1):''
    meta[code]=[state,short,ids[i],v&7]
    if(short||h.namesakes[i]){
      const list=h.namesakes[i]?.slice()??[]
      if(short)list.push(short)
      aliases[code]=list
    }
    if(v&32)plates.official.push(code)
  }
  const order=column(),patterns=column()
  for(let i=0;i<order.length;i++){
    const k=h.keys[order[i]],island=h.faces[patterns[i]]
    plates.islands[k]=island
    plates.tracks[k]=island.split(/[ ,]/).sort((a,b)=>parseInt(a)-parseInt(b)||a.localeCompare(b)).join(' ')
    if(h.optional[i]!==undefined)plates.provisional[k]=h.optional[i]
  }
  const adjust:GermanNetwork['adjust']={}
  const refs=column(),dx=column(),dy=column()
  for(let i=0;i<refs.length;i++){
    const k=h.keys[refs[i]],st=stations[k]
    const x=st?+st[1]:h.rest.joints![k][0],y=st?+st[2]:h.rest.joints![k][1]
    adjust[k]=[(Math.round(x*1e6)+signed(dx[i]))/1e6,(Math.round(y*1e6)+signed(dy[i]))/1e6]
  }

  const links:GermanNetwork['links']={}
  const origins=column(),ends=column(),info=column(),cap=column(),traffic=column(),route=column(),high=column()
  let a=0
  for(let i=0;i<origins.length;i++){
    a+=signed(origins[i])
    const key=['','+','*'][info[i]&3]+h.keys[a]+' '+h.keys[ends[i]]
    const path:GermanNetwork['links'][string]=[!!(info[i]&4),h.bends[i]??[],cap[i],traffic[i]]
    if(info[i]&8)path.push(signed(route[i]))
    if(info[i]&16)path.push(high[i])
    links[key]=path
  }

  const services:GermanNetwork['services']=[]
  const size=column(),stops=column()
  let k=0
  for(let i=0;i<size.length;i++){
    const path=[]
    for(let j=0;j<size[i];j++){
      const v=stops[k++],code=h.keys[v>>1]
      path.push(v&1?code.toLowerCase():code)
    }
    services.push([300000+i,'DB',0,path.join(' '),h.brands[i],h.kinds[i],[],[]])
  }
  if(offset!==raw.length||cursor!==h.columns.length||k!==stops.length)throw Error('Invalid network dimensions')
  return {stations,aliases,meta,adjust,links,plates,services,...h.rest}
}
