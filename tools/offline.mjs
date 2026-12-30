// Compress the Vite bundle and each regional expansion pack with raw deflate,
// embedding a zero-dependency DecompressionStream bootloader for offline file:// use.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import {encode,decode} from './payload.mjs'
import {packVoices} from './voices-pack.mjs'
import {packed} from './repack-data.mjs'

const file='dist/index.html'
const root=path.resolve('dist')
function load(href){
  const resolved=path.resolve(root,href.replace(/^\//,''))
  if(!resolved.startsWith(root+path.sep)) throw new Error('Invalid asset')
  return fs.readFileSync(resolved,'utf8')
}
function payload(attr,text){
  const raw=zlib.deflateRawSync(text,{level:9}),encoded=encode(raw)
  if(!raw.equals(decode(encoded,raw.length)))throw Error('Pack error '+attr)
  return '<script type="text/plain" '+attr+' data-size="'+raw.length+'">'+encoded+'</script>'
}

const REGION_PACKS=[
  {
    id:'benelux',
    build:()=>JSON.stringify({
      id:'benelux',
      network:JSON.parse(fs.readFileSync('src/data/benelux.json','utf8')),
      boundary:JSON.parse(fs.readFileSync('src/data/south.json','utf8'))
    })
  }
]

let html=fs.readFileSync(file,'utf8')
const script=html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
if(!script)throw Error('Vite entry not found')
const js=load(script[1])
let css=''
html=html.replace(script[0],'').replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,(_,src)=>{
  css+=load(src)+'\n'
  return ''
})

const payloads=[
  payload('id="p-css"',css),
  payload('id="p-js"',js),
  ...['nl','vl','fr','de','du','fx',...[...'0123456789abcdefp'].map(v=>'g'+v),...(process.env.POLDER_NO_NC==='1'?[]:['nc'])].map(v=>
    payload('data-pack="pa-'+v+'"',packVoices(JSON.parse(fs.readFileSync('src/data/voices-'+v+'.json','utf8'))))),
  ...REGION_PACKS.map(p=>payload('data-pack="'+p.id+'"',p.build())),
  ...['de-network','de-times','de-alignments','de-land'].map(k=>payload('data-pack="'+k+'"',packed(k)))
].join('\n')

const boot=`<script type="module">
const cache=new Map()
${decode.toString()}
const unpack=(sel,mode)=>{
  let hit=cache.get(sel)
  if(!hit){
    hit=(async()=>{
      const el=document.querySelector(sel)
      if(!el)throw Error('Missing payload '+sel)
      const bin=decode(el.textContent,+el.dataset.size)
      // Drop the original UTF-16 copy of a loaded pack. Audio banks keep
      // their compressed bytes in the cache for instant replay.
      el.textContent=''
      const res=new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
      return mode===2?new Uint8Array(await res.arrayBuffer()):mode?res.json():res.text()
    })()
    cache.set(sel,hit)
  }
  return hit
}
globalThis.__polderPack=id=>unpack('[data-pack="'+id+'"]',true)
globalThis.__polderBytes=id=>unpack('[data-pack="'+id+'"]',2)
if(new URLSearchParams(location.search).get('region')!=='nl')globalThis.__polderPack('benelux')
try{
  const [css,js]=await Promise.all([unpack('#p-css',false),unpack('#p-js',false)])
  cache.delete('#p-css');cache.delete('#p-js')
  const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)
  const sc=document.createElement('script');sc.type='module';sc.textContent=js;document.body.appendChild(sc)
}catch(e){
  console.error(e)
  const msg=document.getElementById('loading')
  if(msg)msg.textContent='启动失败 · '+String(e)
}
</script>`

html=html.replace('</body>',()=>payloads+'\n'+boot+'\n</body>')
const license=fs.readFileSync('node_modules/three/LICENSE','utf8')
const credits=fs.existsSync('SOURCES.md')?fs.readFileSync('SOURCES.md','utf8'):''
html+='\n<!--\n'+(license+'\n'+credits).replaceAll('--','–')+'\n-->\n'
fs.writeFileSync(file,html)
console.log('Standalone dist/index.html ·',Math.round(Buffer.byteLength(html)/1024),'KiB ('+Buffer.byteLength(html)+' bytes)')
