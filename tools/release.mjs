// Keep the 1.x Benelux release intact alongside the European edition.
import {readFileSync,writeFileSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
if(!html.includes('Permission is hereby granted')||html.match(/<script [^>]*\bsrc=|<link [^>]*\brel="stylesheet"/i))
  throw Error('Incomplete single-file build')
if(Buffer.byteLength(html)>10*1024**2)throw Error('Offline game exceeded 10 MiB')
for(const pack of ['benelux','de-network','de-times','de-alignments','de-land','pa-gp']){
  if(!html.includes('data-pack="'+pack+'"'))throw Error('Missing '+pack)
}
const nc=process.env.POLDER_NO_NC!=='1'
if(html.includes('data-pack="pa-nc"')!==nc)throw Error('Rebuild with the same POLDER_NO_NC setting')
const filename=nc?'Polderlijn-Europa.html':'Polderlijn-Europa-noNC.html'
writeFileSync(filename,html)
console.log('Ready',filename)
