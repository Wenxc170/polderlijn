// The checked-in timetable, network and geometry are canonical. Build and
// verify transport data without regenerating or overwriting those files.
import {readFileSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {deflateRawSync} from 'node:zlib'
import {packTimes} from './times-pack.mjs'
import {packNetwork} from './network-pack.mjs'
import {packLand,packTraces} from './terrain-pack.mjs'
const source=resolve(dirname(fileURLToPath(import.meta.url)),'../src/data')
const packs={'de-times':packTimes,'de-network':packNetwork,'de-land':packLand,'de-alignments':packTraces}
export function packed(id){
  const data=readFileSync(resolve(source,id+'.json'))
  if(!packs[id])return data
  const out=packs[id](JSON.parse(data))
  return Buffer.isBuffer(out)?out:Buffer.from(JSON.stringify(out))
}

// Keep Vite development and Node audits on readable data. Only change the
// URLs emitted in production, using the same packers as the offline file.
export function regionalAssets(){
  return {
    name:'polderlijn-regions',apply:'build',enforce:'pre',
    transform(code,id){
      if(!id.replaceAll('\\','/').endsWith('/src/data/germany.ts'))return
      return code.replace(/new URL\('\.\/(de-[a-z]+)\.json',import\.meta\.url\)/g,(url,key)=>{
        if(!packs[key])return url
        this.addWatchFile(resolve(source,key+'.json'))
        const ref=this.emitFile({type:'asset',name:key+(key==='de-times'?'.json':'.bin'),source:packed(key)})
        return 'new URL(import.meta.ROLLUP_FILE_URL_'+ref+',import.meta.url)'
      })
    }
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const compress=b=>deflateRawSync(b,{level:9}).length
  for(const key in packs){
    const data=readFileSync(resolve(source,key+'.json')),out=packed(key)
    console.log(key,data.length,'→',out.length,'bytes, deflate',compress(data),'→',compress(out))
  }
}
