// Verify the actual embedded banks without enabling the game's review API.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpackVoices} from '../src/core/voiceContainer.ts'

const examples={
  du:['ic','soon','terminal'],nl:['ASD','MT'],vl:['BFBMZ'],fr:['ice','BFBMZ'],
  de:['next','15','luggage'],fx:['nsBell','duisburg','doorFR'],nc:['sprinter','ter'],
  gp:['sb','@Paris Nord'],g2:['DBHBF'],g9:['DKD']
}

export async function standaloneVoice(page,nc,full=false){
  const all=['du','nl','vl','fr','de','fx',...(nc?['nc']:[]),...Array.from('0123456789abcdefp',q=>'g'+q)]
  const embedded=await page.evaluate(()=>Array.from(document.querySelectorAll('[data-pack^="pa-"]'),el=>el.dataset.pack.slice(3)))
  assert.deepEqual(embedded.sort(),all.slice().sort(),'voice bank inventory')
  const binary=await page.evaluate(()=>typeof globalThis.__polderBytes==='function')
  const report={binary,full,banks:0,clips:0,blocks:0,samples:0,seconds:0}
  for(const id of all){
    if(!full&&!examples[id])continue
    const source=JSON.parse(readFileSync(new URL('../src/data/voices-'+id+'.json',import.meta.url),'utf8'))
    const raw=await page.evaluate(async id=>{
      const key='pa-'+id
      if(!globalThis.__polderBytes)return globalThis.__polderPack(key)
      const bytes=await globalThis.__polderBytes(key)
      return new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onerror=()=>reject(reader.error)
        reader.onload=()=>resolve(reader.result.split(',')[1])
        reader.readAsDataURL(new Blob([bytes]))
      })
    },id)
    const bank=binary?unpackVoices(Buffer.from(raw,'base64')):raw
    assert.equal(bank.rate,source.rate)
    assert.deepEqual({...bank.index},source.index)
    const parts=full?source.data.map((_,i)=>i):[...new Set(examples[id].map(name=>bank.index[id+':'+name][0]))]
    const pairs=parts.map(i=>{
      const text=binary?Buffer.from(bank.data(i)).toString('base64'):bank.data[i]
      assert(text===source.data[i],id+' Ogg block '+i+' differs')
      return [text,full?source.data[i]:null]
    })
    const lengths=await page.evaluate(async pairs=>{
      const ctx=new OfflineAudioContext(1,1,12000)
      const decode=async text=>{
        const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0))
        const buffer=await ctx.decodeAudioData(bytes.buffer)
        if(buffer.numberOfChannels!==1||buffer.sampleRate!==12000)throw Error('Unexpected PA format')
        return buffer.getChannelData(0)
      }
      const lengths=[]
      for(const [raw,source] of pairs){
        const audio=await decode(raw)
        if(source){
          const expected=await decode(source)
          if(audio.length!==expected.length)throw Error('PA duration changed')
          for(let i=0;i<audio.length;i++)if(audio[i]!==expected[i])throw Error('PA sample differs at '+i)
        }
        lengths.push(audio.length)
      }
      return lengths
    },pairs)
    const samples=new Map(parts.map((p,i)=>[p,lengths[i]]))
    for(const [name,[part,start,len]] of Object.entries(bank.index)){
      if(!full&&!samples.has(part))continue
      assert(start>=0&&len>0&&samples.get(part)>=(start+len)*120-300,'Truncated '+name)
      report.clips++
      report.seconds+=len*.01/bank.rate
    }
    report.banks++
    report.blocks+=parts.length
    report.samples+=lengths.reduce((sum,n)=>sum+n,0)
  }
  report.seconds=Math.round(report.seconds)
  return report
}
