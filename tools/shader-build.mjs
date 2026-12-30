import {ShaderChunk} from 'three'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'

// Keep every include referenced by a retained renderer program, including
// shadows and off-screen passes. Rollup can then drop only the now unused
// strings from the production module. Do not patch the installed library.
export function pruneShaders(){
  const keep=new Set(),trim=new Set()
  function visit(k,seen){
    if(!ShaderChunk[k]||seen.has(k))return
    seen.add(k)
    for(const match of ShaderChunk[k].matchAll(/#include\s*<(\w+)>/g))visit(match[1],seen)
  }
  const sources=readdirSync('src',{recursive:true}).filter(p=>p.endsWith('.ts'))
    .map(p=>readFileSync(join('src',p),'utf8')).join('\n')
  const unused=new Set()
  if(!/Mesh(Physical|Standard)Material/.test(sources))unused.add('meshphysical')
  if(!sources.includes('MeshMatcapMaterial'))unused.add('meshmatcap')
  if(!sources.includes('MeshToonMaterial'))unused.add('meshtoon')
  for(const k in ShaderChunk)if(/_(vert|frag)$/.test(k))visit(k,unused.has(k.split('_')[0])?trim:keep)
  for(const match of sources.matchAll(/#include\s*<(\w+)>/g))visit(match[1],keep)
  for(const k of keep)trim.delete(k)
  return {
    name:'polderlijn-materials',apply:'build',enforce:'pre',
    transform(code,id){
      const path=id.replaceAll('\\','/')
      if(!path.endsWith('/three/build/three.module.js'))return
      const start=code.indexOf('const ShaderChunk = {'),end=code.indexOf('\n};',start)
      if(start<0||end<0)return
      const input=code.slice(start,end)
      const table=input.replace(/^(\s*)(\w+): [\w$]+(,?)$/gm,(row,space,key,comma)=>
        trim.has(key)?space+key+': ""'+comma:row)
      return code.slice(0,start)+table+code.slice(end)
    }
  }
}
