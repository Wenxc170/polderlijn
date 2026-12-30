import assert from 'node:assert/strict'
import {unpackNetwork} from '../src/data/networkCodec.ts'

const zig=n=>(n<<1)^(n>>31)
const micro=x=>Math.round(x*1e6)
const residue=x=>zig(Math.round(x*1e8)-micro(x)*100)
function dictionary(list){
  const values=[],index=new Map()
  const ids=list.map(item=>{
    if(!index.has(item)){index.set(item,values.length);values.push(item)}
    return index.get(item)
  })
  return {values,ids}
}

export function packNetwork(data){
  const {stations,aliases,meta,plates,adjust,links,services,...rest}=data
  const columns=[],buffers=[]
  function write(array){
    const hi=Math.max(...array)
    const width=hi<256?1:hi<65536?2:hi<16777216?3:4
    const n=array.length,bytes=Buffer.alloc(n*width)
    for(let i=0;i<n;i++){
      const x=array[i]
      if((x>>>0)!==x)throw Error('Invalid network value '+x+' at '+i)
      for(let j=0;j<width;j++)bytes[i+j*n]=x>>>(j*8)
    }
    columns.push([n,width]);buffers.push(bytes)
  }
  const keys=Object.keys(stations)
  const n=keys.length,idx=new Map(keys.map((k,i)=>[k,i]))
  function index(k){
    if(!idx.has(k)){idx.set(k,keys.length);keys.push(k)}
    return idx.get(k)
  }
  const official=new Set(plates.official),names=[],exceptions={},namesakes={}
  const state=dictionary(keys.map(k=>meta[k][0]))
  const xs=keys.map(k=>stations[k][1]),ys=keys.map(k=>stations[k][2])
  write(xs.map(micro));write(ys.map(y=>micro(y)-47000000))
  write(xs.map(residue));write(ys.map(residue));write(state.ids)
  write(keys.map(k=>meta[k][3]|stations[k][3]<<3|(official.has(k)?32:0)))
  write(keys.map(k=>meta[k][2]))
  for(let i=0;i<n;i++){
    const code=keys[i],short=meta[code][1]
    names.push(stations[code][0])
    if(short&&short!==code.slice(1))exceptions[i]=short
    const list=short?aliases[code].slice(0,-1):aliases[code]
    if(list?.length)namesakes[i]=list
  }

  const rows=Object.keys(plates.islands),optional={}
  const faces=dictionary(rows.map((k,i)=>{
    if(k in plates.provisional)optional[i]=plates.provisional[k]
    return plates.islands[k]
  }))
  write(rows.map(index));write(faces.ids)
  const shifts=Object.keys(adjust)
  write(shifts.map(index))
  for(const i of [0,1])write(shifts.map(k=>zig(micro(adjust[k][i])-micro(stations[k]?.[i+1]??rest.joints[k][i]))))

  const begins=[],ends=[],info=[],bends={},cap=[],traffic=[],route=[],high=[]
  let last=0
  for(const [key,v]of Object.entries(links)){
    const tag=key[0]==='+'?1:key[0]==='*'?2:0
    const [a,b]=key.slice(+!!tag).split(' ').map(index)
    if(v[1].length)bends[begins.length]=v[1]
    begins.push(zig(a-last));last=a
    ends.push(b);info.push(tag|(+v[0]<<2)|(v.length>4?8:0)|(v.length>5?16:0))
    cap.push(v[2]);traffic.push(v[3]);route.push(zig(v[4]??0));high.push(v[5]??0)
  }
  for(const column of [begins,ends,info,cap,traffic,route,high])write(column)
  const size=[],stops=[],brands=[],kinds=[]
  for(const row of services){
    const nodes=row[3].split(' ')
    size.push(nodes.length)
    for(const key of nodes){
      const k=key.toUpperCase()
      stops.push(index(k)*2+Number(key!==k))
    }
    brands.push(row[4]);kinds.push(row[5])
  }
  write(size);write(stops)
  const directory=Buffer.from(JSON.stringify({keys,names,states:state.values,exceptions,namesakes,faces:faces.values,
    optional,bends,brands,kinds,rest,columns}))
  const prefix=Buffer.alloc(4)
  prefix.writeUInt32LE(directory.length)
  const packet=Buffer.concat([prefix,directory,...buffers])
  const restored=unpackNetwork(packet)
  assert.deepEqual(restored,data)
  // Insertion order determines physical link IDs and routing order.
  if(JSON.stringify(restored)!==JSON.stringify(data))throw Error('Network key order changed')
  return packet
}
