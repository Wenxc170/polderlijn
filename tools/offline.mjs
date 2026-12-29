// Compress the Vite bundle and each regional expansion pack with raw deflate,
// embedding a zero-dependency DecompressionStream bootloader for offline file:// use.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const file='dist/index.html'
const root=path.resolve('dist')
function load(href){
  const resolved=path.resolve(root,href.replace(/^\//,''))
  if(!resolved.startsWith(root+path.sep)) throw new Error('Invalid asset')
  return fs.readFileSync(resolved,'utf8')
}
function deflateB64(text){
  return zlib.deflateRawSync(Buffer.from(text,'utf8'),{level:9}).toString('base64')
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
  `<script type="text/plain" id="p-css">${deflateB64(css)}</script>`,
  `<script type="text/plain" id="p-js">${deflateB64(js)}</script>`,
  ...['nl','vl','fr','de'].map(v=>`<script type="text/plain" data-pack="pa-${v}">${deflateB64(fs.readFileSync('src/data/voices-'+v+'.json','utf8'))}</script>`),
  ...REGION_PACKS.map(p=>`<script type="text/plain" data-pack="${p.id}">${deflateB64(p.build())}</script>`)
].join('\n')

const boot=`<script type="module">
const cache=new Map()
const unpack=(sel,json)=>{
  let hit=cache.get(sel)
  if(!hit){
    hit=(async()=>{
      const el=document.querySelector(sel)
      if(!el)throw Error('Missing payload '+sel)
      const b64=el.textContent.trim()
      const bin=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),c=>c.charCodeAt(0))
      const res=new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw')))
      return json?res.json():res.text()
    })()
    cache.set(sel,hit)
  }
  return hit
}
globalThis.__polderPack=id=>unpack('[data-pack="'+id+'"]',true)
globalThis.__polderPack('benelux')
try{
  const [css,js]=await Promise.all([unpack('#p-css',false),unpack('#p-js',false)])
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
