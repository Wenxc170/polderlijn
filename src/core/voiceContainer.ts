// Standalone builds keep a compact bank in memory. Ogg pages are only
// materialised for the selected audio block, which decodeAudioData detaches.
export type VoiceBank={
  rate:number
  index:Record<string,number[]>
  data:string[]|((part:number)=>Uint8Array<ArrayBuffer>)
}

type Shard=[serial:number,finalGranule:number,packets:number,names:string[]]
type Metadata=[prefix:string,rate:number,headers:number[][],pageSize:number,pageTicks:number,shards:Shard[]]

// Ogg's unreflected CRC-32, over each full page with the checksum field zero.
let table:Uint32Array|undefined
function checksum(bytes:Uint8Array,start:number,end:number){
  table??=Uint32Array.from({length:256},(_,n)=>{
    let r=n<<24
    for(let i=0;i<8;i++)r=(r<<1)^(r<0?0x04c11db7:0)
    return r
  })
  let crc=0
  for(let i=start;i<end;i++)crc=(crc<<8)^table[(crc>>>24)^bytes[i]]
  return crc
}

export function unpackVoices(raw:Uint8Array):VoiceBank{
  const view=new DataView(raw.buffer,raw.byteOffset,raw.byteLength)
  let cursor=4+view.getUint32(0,true)
  const [prefix,rate,headers,pageSize,pageTicks,shards]:Metadata=
    JSON.parse(new TextDecoder().decode(raw.subarray(4,cursor)))
  const index:VoiceBank['index']=Object.create(null)
  let total=0
  for(const [part,[,,count,names]] of shards.entries()){
    let start=0
    for(const namesHere of names){
      const frames=view.getUint16(cursor,true)
      cursor+=2
      for(const name of namesHere.split('|'))index[prefix+name]=[part,start,frames]
      start+=frames+3 // Three guard frames between consecutive readings.
    }
    total+=count
  }
  // Compress like bytes together. Each of the four small columns stores
  // one byte per packet: length, first byte, second byte and last byte.
  const lengths=raw.subarray(cursor,cursor+total)
  const first=cursor+total,second=first+total,last=second+total
  let body=last+total,packet=0
  const starts=shards.map(([,,count])=>{
    const offset=packet,at=body
    for(let n=0;n<count;n++)body+=lengths[packet++]-3
    return {offset,at,size:body-at}
  })
  if(body!==raw.length||!pageSize)throw Error('Incomplete speech bank')
  const data=(part:number)=>{
    const [serial,finalGranule,count]=shards[part]
    const {offset,at,size}=starts[part]
    const pages=Math.ceil(count/pageSize)
    const out=new Uint8Array(56+headers[0].length+headers[1].length+pages*27+count*4+size)
    const dv=new DataView(out.buffer)
    let dest=0,source=at,i=offset
    for(let seq=0;seq<pages+2;seq++){
      const head=headers[seq],eos=seq===pages+1
      const n=head?1:Math.min(pageSize,offset+count-i)
      const start=dest
      out.set([79,103,103,83,0,seq===0?2:eos?4:0],start)
      dv.setUint32(start+6,head?0:eos?finalGranule:pageTicks*(seq-1),true)
      dv.setUint32(start+14,serial,true)
      dv.setUint32(start+18,seq,true)
      out[start+26]=n
      dest+=27+n
      if(head){
        out[start+27]=head.length
        out.set(head,dest)
        dest+=head.length
      }else{
        out.set(lengths.subarray(i,i+n),start+27)
        for(let k=0;k<n;k++,i++){
          const bytes=lengths[i]-3
          out[dest++]=raw[first+i]
          out[dest++]=raw[second+i]
          out.set(raw.subarray(source,source+bytes),dest)
          source+=bytes;dest+=bytes
          out[dest++]=raw[last+i]
        }
      }
      dv.setUint32(start+22,checksum(out,start,dest),true)
    }
    return out
  }
  return {rate,index,data}
}
