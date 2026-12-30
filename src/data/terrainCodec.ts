import type {TerrainPack,Traces} from './germany.ts'

type HeightGrid=[number,number,number,number,number]
type LandLayers=[HeightGrid,number,number,number[],string[]]
type Shape=number|string|number[][]
type Header<T>=[T,Shape[]]

// Read the same byte position across all coordinates together. A route
// starts with two full integers. Subsequent points use small signed
// corrections to the previous step. Geometry is consumed in feed order.
function lines<T>(raw:Uint8Array){
  const start=4+new DataView(raw.buffer,raw.byteOffset,raw.byteLength).getUint32(0,true)
  if(start>raw.length)throw Error('Incomplete terrain header')
  const [layers,shapes]:Header<T>=JSON.parse(new TextDecoder().decode(raw.subarray(4,start)))
  const n=shapes.length*2
  let count=0
  for(const shape of shapes)if(typeof shape==='number'&&shape)count+=2*(Math.abs(shape)-1)
  const base=start+4*n,end=base+count*2
  if(end>raw.length)throw Error('Incomplete coordinates')
  const first=(i:number)=>raw[start+i]|raw[start+n+i]<<8|raw[start+2*n+i]<<16|raw[start+3*n+i]<<24
  let offset=base
  function change(){
    const v=raw[offset]|raw[offset+count]<<8
    offset++
    return (v>>>1)^-(v&1)
  }
  function read<V>(i:number,length:number,point:(x:number,y:number)=>V){
    const points=new Array<V>(length)
    let x=first(2*i),y=first(2*i+1),dx=0,dy=0
    for(let j=0;j<length;j++){
      if(j){
        dx=(dx>>1)+change();dy=(dy>>1)+change()
        x+=dx;y+=dy
      }
      points[j]=point(x,y)
    }
    return points
  }
  return {layers,shapes,read,end}
}

export function unpackTraces(raw:Uint8Array):Traces{
  const {layers,shapes,read,end}=lines<string|string[]>(raw)
  const pairs=typeof layers==='string',keys=pairs?layers.split(' '):layers
  if(end!==raw.length||keys.length!==shapes.length*(pairs?2:1))throw Error('Invalid alignment data')
  const result:Traces={}
  for(let i=0;i<shapes.length;i++){
    const shape=shapes[i]
    if(typeof shape==='string')throw Error('Invalid alignment')
    // A few surveyed junctions need a sixth decimal place.
    const scale=typeof shape==='number'&&shape<0?1e6:1e5
    const key=pairs?keys[2*i]+' '+keys[2*i+1]:keys[i]
    result[key]=typeof shape==='number'?read(i,Math.abs(shape),(x,y)=>[x/scale,y/scale]):shape
  }
  return result
}

// A weighted prediction from the left and the three neighbours above.
// At the edge of the survey, use a single vertical difference so that
// the 255 sentinel does not contaminate nearby elevation gradients.
export function heightPrediction(grid:Uint8Array,i:number,width:number){
  const col=i%width,above=i-width
  const a=col?grid[i-1]:0,b=above>=0?grid[above]:0
  const c=col&&above>=0?grid[above-1]:0,d=col+1<width&&above>=0?grid[above+1]:0
  return a===255||b===255||c===255||d===255?b:(5*(a+b)-3*c+d+4)>>3
}
function base64(grid:Uint8Array){
  const bytes=grid as Uint8Array&{toBase64?:()=>string}
  if(bytes.toBase64)return bytes.toBase64()
  let s=''
  for(let i=0;i<bytes.length;i+=8192)s+=Reflect.apply(String.fromCharCode,null,bytes.subarray(i,i+8192))
  return btoa(s)
}
const fixed=(x:number,y:number)=>(x/1e4).toFixed(4)+','+(y/1e4).toFixed(4)
export function unpackLand(raw:Uint8Array):TerrainPack{
  const {layers:[grid,n,m,widths,names],shapes,read,end}=lines<LandLayers>(raw)
  const cols=grid[3],length=cols*grid[4]
  if(end+length!==raw.length||shapes.length!==n+m+widths.length+names.length)throw Error('Invalid terrain data')
  const elevations=new Uint8Array(length)
  for(let i=0;i<length;i++)elevations[i]=raw[end+i]+heightPrediction(elevations,i,cols)
  const paths=shapes.map((shape,i)=>{
    if(typeof shape==='string')return shape
    if(typeof shape!=='number')throw Error('Invalid terrain path')
    return read(i,shape,fixed).join(' ')
  })
  return {
    land:paths.slice(0,n),lakes:paths.slice(n,n+m),
    rivers:widths.map((v,i)=>[v,paths[n+m+i]]),
    roads:names.map((v,i)=>[v,paths[n+m+widths.length+i]]),
    grid:[...grid,base64(elevations)]
  }
}
