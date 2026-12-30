// Lossless packaging of the checked-in mono Ogg/Opus banks. No transcoder.
// Reject a new layout rather than silently changing its audio or its index.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dirname,resolve} from 'node:path'
import {unpackVoices} from '../src/core/voiceContainer.ts'

// Build only. Keep the dev server's normal JSON imports; in production
// resolve the lazy import to its binary asset URL without an extra JS fetch.
export function voiceAssets(){
  return {
    name:'polderlijn-voice-assets',apply:'build',enforce:'pre',
    transform(code,id){
      if(!id.replaceAll('\\','/').endsWith('/src/core/pa.ts'))return
      const pattern=/\bimport\((['"])\.\.\/data\/voices-([a-z\d]{2})\.json\1\)/g
      return code.replace(pattern,(_,quote,key)=>{
        if(key==='nc'&&process.env.POLDER_NO_NC==='1')return "Promise.reject(new Error('Recording disabled'))"
        const file=resolve(dirname(id),'../data/voices-'+key+'.json')
        this.addWatchFile(file)
        const source=packVoices(JSON.parse(readFileSync(file,'utf8')))
        const ref=this.emitFile({type:'asset',name:'voices-'+key+'.bin',source})
        return 'Promise.resolve({default:import.meta.ROLLUP_FILE_URL_'+ref+'})'
      })
    }
  }
}

export function packVoices(bank){
  const {rate,index,data}=bank,prefix=Object.keys(index)[0].slice(0,2)
  const columns=[[],[],[],[]],payload=[],headers=[],frames=[]
  const clips=data.map(()=>[])
  for(const [key,[part,start,len]] of Object.entries(index)){
    assert(key.startsWith(prefix)&&/^[:@]/.test(key.slice(2))&&!key.includes('|'))
    const name=key.slice(2)
    clips[part].push({name,start,len})
  }
  let pageSize,pageTicks
  const originals=data.map(text=>Buffer.from(text,'base64'))
  const shards=originals.map((ogg,part)=>{
    let serial,final,count=0,seq=0
    for(let p=0;p<ogg.length;seq++){
      assert.equal(ogg.toString('ascii',p,p+4),'OggS')
      const flags=ogg[p+5],grain=ogg.readUInt32LE(p+6),n=ogg[p+26]
      serial??=ogg.readUInt32LE(p+14)
      const lace=ogg.subarray(p+27,p+27+n)
      p+=27+n
      if(seq<2){
        assert.equal(n,1)
        const header=ogg.subarray(p,p+lace[0])
        assert.equal(header.toString('ascii',0,8),seq?'OpusTags':'OpusHead')
        headers[seq]??=Array.from(header)
        p+=header.length
        continue
      }
      if(flags===4)final=grain
      else{
        pageSize??=n
        pageTicks??=grain
        assert.equal(n,pageSize)
        assert.equal(grain,(seq-1)*pageTicks)
      }
      for(const bytes of lace){
        assert(bytes>=3&&bytes<255,'Unsupported Opus packet length')
        columns[0].push(bytes)
        columns[1].push(ogg[p])
        columns[2].push(ogg[p+1])
        columns[3].push(ogg[p+bytes-1])
        payload.push(ogg.subarray(p+2,p+bytes-1))
        p+=bytes;count++
      }
    }
    assert(final&&count)
    let next=0
    const names=[]
    for(const {name,start,len} of clips[part].sort((a,b)=>a.start-b.start)){
      if(start===next){
        assert(len>0&&len<=65535)
        frames.push(len&255,len>>>8)
        names.push(name)
        next+=len+3
      }else{
        // Several public names can represent the same spoken stop.
        assert.equal(start+len+3,next)
        names[names.length-1]+='|'+name
      }
    }
    return [serial,final,count,names]
  })
  const meta=Buffer.from(JSON.stringify([prefix,rate,headers,pageSize??255,pageTicks??0,shards]))
  const size=Buffer.alloc(4)
  size.writeUInt32LE(meta.length)
  const packed=Buffer.concat([size,meta,Buffer.from(frames),...columns.map(c=>Buffer.from(c)),...payload])
  // Prove the complete Ogg, including pre-skip, page boundaries, tags,
  // stream serial, padding, final granule and CRC, is bit-for-bit identical.
  const restored=unpackVoices(packed)
  assert.equal(restored.rate,rate)
  assert.deepEqual({...restored.index},index)
  for(const [part,original] of originals.entries()){
    assert(original.equals(restored.data(part)),prefix+' block '+part+' failed lossless round trip')
  }
  return packed
}
