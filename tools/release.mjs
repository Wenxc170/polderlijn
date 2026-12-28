// Emit the standalone 1,030-station Benelux offline HTML release.
import {readFileSync,writeFileSync} from 'node:fs'
const html=readFileSync('dist/index.html','utf8')
if(!html.includes('Permission is hereby granted')||html.match(/<script [^>]*\bsrc=|<link [^>]*\brel="stylesheet"/i))
  throw Error('Incomplete single-file build')
if(Buffer.byteLength(html)>2*1024**2)throw Error('Offline game exceeded the 2 MiB budget')
const filename='Polderlijn-Benelux.html'
writeFileSync(filename,html)
console.log('Ready',filename)
