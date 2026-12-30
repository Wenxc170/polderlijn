// Preserve the feed's exact row order, replacement IDs, dictionary IDs
// and cross-border records. Never renumber an entry in the dispatch plan.
import assert from 'node:assert/strict'
import {unpack} from '../src/core/germanBook.ts'
import {timeAlphabet,timeValue,unpackTimes} from '../src/data/timeCodec.ts'

const zigzag=v=>(v<<1)^(v>>31)
const difference=v=>timeValue(zigzag(v))
function deltaRoute(row){
  let prev=0,route=''
  for(const code of unpack(row)){
    const station=code>>>2
    route+=timeValue(zigzag(station-prev)*4+(code&3))
    prev=station
  }
  return route
}

function extrasTable(extras){
  let ids='',names='',arrival='',dwell='',last=0
  for(const [id,pair] of Object.entries(extras)){
    ids+=timeValue(+id-last)
    last=+id
    for(const leg of pair){
      let previous=0
      ids+=timeValue(leg.length)
      for(const [name,a,d] of leg){
        names+=timeValue(name)
        arrival+=difference(a-previous)
        dwell+=difference(d-a)
        previous=d
      }
    }
  }
  return [ids,names,arrival,dwell]
}

export function packTimes(data){
  const rows=data.trains.map((row,i)=>[...unpack(row),i])
  const {stations,tracks,names}=data
  const fields=['operators','routes','times','forms']
  const sizes=[data.routes,data.trains].map(values=>values.reduce((n,s)=>n+1+s.length,0))
  const output={stations,tracks,names,sizes,order:[],columns:[],catalog:[],sparse:[],extra:extrasTable(data.extras)}
  // Retain only nonzero replacement/alias entries in their original order.
  for(let c=6;c<8;c++){
    let last=0,values=''
    for(const row of rows)if(row[c]){
      values+=timeValue(row[8]-last)+timeValue(row[c])
      last=row[8]
    }
    if(values||c===6)output.sparse.push(values)
  }
  const sorted=[...rows].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[5]-b[5]||a[4]-b[4])
  // Six-bit planes of the exact permutation beat a varint for these
  // nearly random positions. No changes to capacity.passing are needed.
  let shift=0
  do{
    output.order.push(sorted.map(r=>timeAlphabet[(r[8]>>>shift)&63]).join(''))
    shift+=6
  }while(rows.length>2**shift)
  for(const [column,key] of fields.entries()){
    const original=new Set(rows.map(r=>r[column]))
    const items=data[key],mapped=new Map()
    let last=0,values=''
    // Dictionary IDs are assigned on first use in the sorted column:
    // 0 repeats the last item, 1 adds an item, larger codes refer back.
    for(const row of sorted){
      const id=row[column]
      if(!mapped.has(id)){
        mapped.set(id,mapped.size)
        values+='1'
      }else{
        const d=mapped.get(id)-last
        values+=d?timeValue(1+zigzag(d)):'0'
      }
      last=mapped.get(id)
    }
    for(let i=0;i<items.length;i++)if(!original.has(i)){
      original.add(i)
      mapped.set(i,mapped.size)
    }
    const offsets=[...original].map((id,i)=>id-i)
    output.catalog.push(offsets.some(Boolean)?offsets.map(difference).join(''):'')
    output.columns.push(values)
    // The track dictionary is already small. Differencing adjacent
    // tracks costs more deflated bytes than keeping the shared forms.
    output[key]=[...mapped.keys()].map(id=>key==='routes'?deltaRoute(items[id]):items[id])
  }
  let previous=0,number=0,starts='',numbers=''
  for(const row of sorted){
    starts+=difference(row[4]-previous)
    previous=row[4]
    const next=row[5]
    numbers+=next?timeValue(1+zigzag(next-number)):'0'
    if(next)number=next
  }
  output.columns.push(starts,numbers)
  assert.deepEqual(unpackTimes(output),data)
  return output
}
