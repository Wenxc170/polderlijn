// Lossless build-time transport for the canonical terrain and track shapes.
import assert from 'node:assert/strict'
import {heightPrediction,unpackLand,unpackTraces} from '../src/data/terrainCodec.ts'

function planes(values,width){
  const bytes=Buffer.alloc(values.length*width)
  for(let i=0;i<values.length;i++)for(let j=0;j<width;j++)bytes[i+j*values.length]=values[i]>>>(8*j)
  return bytes
}
const zigzag=v=>(v<<1)^(v>>31)
function geometry(layers,rows){
  const starts=[],steps=[]
  const shapes=rows.map(row=>{
    const text=typeof row==='string'
    const points=text?row.split(' ').map(pair=>pair.split(',').map(Number)):row
    const scale=text?1e4:points.some(p=>p.some(v=>Math.round(v*1e5)/1e5!==v))?1e6:1e5
    const mark=steps.length
    // Keep non-canonical strings verbatim, including their trailing zeroes.
    // Future data wider than the integer fields is also saved verbatim.
    const exact=()=>{steps.length=mark;starts.push(0,0);return row}
    if(text&&points.map(p=>p.map(v=>v.toFixed(4)).join(',')).join(' ')!==row)return exact()
    let a=0,b=0,dx=0,dy=0
    for(let i=0;i<points.length;i++){
      const p=points[i],x=Math.round(p[0]*scale),y=Math.round(p[1]*scale)
      if(p.length!==2||x!==(x|0)||y!==(y|0)||x/scale!==p[0]||y/scale!==p[1])return exact()
      if(i){
        const u=x-a-(dx>>1),v=y-b-(dy>>1)
        if(u<-32768||u>32767||v<-32768||v>32767)return exact()
        steps.push(zigzag(u),zigzag(v))
        dx=x-a;dy=y-b
      }
      a=x;b=y
    }
    starts.push(Math.round((points[0]?.[0]||0)*scale),Math.round((points[0]?.[1]||0)*scale))
    return scale===1e6?-points.length:points.length
  })
  const header=Buffer.from(JSON.stringify([layers,shapes]))
  const size=Buffer.alloc(4)
  size.writeUInt32LE(header.length)
  return [size,header,planes(starts,4),planes(steps,2)]
}

export function packTraces(data){
  const keys=Object.keys(data)
  const pairs=keys.length&&keys.every(k=>/^\S+ \S+$/.test(k))
  const packed=Buffer.concat(geometry(pairs?keys.join(' '):keys,Object.values(data)))
  assert.deepEqual(unpackTraces(packed),data)
  return packed
}
export function packLand(data){
  const {land,lakes,rivers,roads,grid}=data
  const layers=[grid.slice(0,5),land.length,lakes.length,rivers.map(r=>r[0]),roads.map(r=>r[0])]
  const paths=[...land,...lakes,...rivers.map(r=>r[1]),...roads.map(r=>r[1])]
  const elevations=Buffer.from(grid[5],'base64')
  assert.equal(elevations.length,grid[3]*grid[4])
  const filtered=Buffer.alloc(elevations.length)
  for(let i=0;i<filtered.length;i++)filtered[i]=elevations[i]-heightPrediction(elevations,i,grid[3])
  const packed=Buffer.concat([...geometry(layers,paths),filtered])
  assert.deepEqual(unpackLand(packed),data)
  return packed
}
