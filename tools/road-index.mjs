import {Network} from '../src/core/network.ts'
import {writeFileSync,mkdirSync} from 'node:fs'
const n=new Network()
mkdirSync('.cache',{recursive:true})
writeFileSync('.cache/rail-pa.json',JSON.stringify({
  stations:n.stations.map(({x,z})=>({x,z})),
  links:n.links.map(e=>[e.code,e.length,e.pts.filter((p,i)=>i%3===0||p===e.pts.at(-1)).map(({s,x,z})=>[s,x,z].map(n=>Math.round(n*10)*.1))])
}))
