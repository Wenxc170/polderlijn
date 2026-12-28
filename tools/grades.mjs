import {Network} from '../src/core/network.ts'
import {terrain} from '../src/core/math.ts'
import {readFileSync} from 'node:fs'

const file=process.argv.find(x=>x.startsWith('--water='))?.slice(8)
const spans=new Map()
if(file)for(const r of JSON.parse(readFileSync(file,'utf8'))){
  if(!spans.has(r.link))spans.set(r.link,[])
  spans.get(r.link).push(r)
}
const net=new Network((x,z,e,d)=>spans.get(e.code)?.some(t=>d>=t.from+11&&d<t.to-11))
const result=[],intersections=new Map(),yards=[]
let samples=0
for(const st of net.stations){
  let diff=0
  const size=st.urban?142:88
  for(let i=-size;i<=size;i+=4.25)for(let j=-size*.65;j<size*.53;j+=4.25){
    const u=st.local(i,j)
    diff=Math.max(diff,Math.abs(terrain(u.x,u.z)-st.ground))
  }
  if(diff>.23)yards.push([st.code,diff])
}
for(const e of net.links){
  let grade=0,clear=100,change=0,between=0,under=0,prev
  const edge=e.code
  for(let d=0;d<e.length;d+=2){
    const p=e.point(d)
    samples++
    if(Math.abs(p.grade)>grade){
      grade=Math.abs(p.grade);between=Math.round(d)
    }
    if(prev)change=Math.max(change,Math.abs(p.grade-prev.grade))
    prev=p
    if(!(e.a.tunnel&&d<352||e.b.tunnel&&e.length-d<352||e.tunnels.some(t=>d>=t.lo-14&&d<=t.hi+14))){
      for(const s of [-1,1]){
        const v=d<e.length*.5?d:e.length-d
        const wide=(d<e.length*.5?e.a:e.b).lanes.length>2
        const z=(e.quad||v<71&&wide?11.55:3.7)*s
        const delta=p.y-terrain(p.x-p.dz*z,p.z+p.dx*z)
        if(delta<clear){clear=delta;under=Math.round(d)}
      }
    }
    net.proximity.visit(p.x,p.z,9,q=>{
      if(q.link.id<=e.id||q.link.a===e.a||q.link.a===e.b||q.link.b===e.a||q.link.b===e.b)return
      const dist=(p.x-q.x)**2+(p.z-q.z)**2
      if(dist>8.5**2)return
      const delta=Math.abs(q.link.point(q.s).y-p.y)
      const k=edge+'/'+q.link.code
      const old=intersections.get(k)
      if(!old||delta<old.delta)intersections.set(k,{k,d,other:Math.round(q.s),delta:+delta.toFixed(3)})
    })
  }
  result.push({edge,grade:+grade.toFixed(4),between,change:+change.toFixed(4),clear:+clear.toFixed(3),under})
}
const crossings=[...intersections.values()].filter(x=>x.delta<7.25)
const steep=result.filter(x=>x.grade>.1)
const clash=result.filter(x=>x.clear<.38)
const bend=result.filter(x=>x.change>.026)
console.log({stations:net.stations.length,links:result.length,samples,bridges:net.links.reduce((a,e)=>a+e.bridges.length,0),yards:yards.length,steep:steep.length,clash:clash.length,bend:bend.length,crossings:crossings.length})
for(const [k,list] of Object.entries({yards,steep,bend,clash,crossings})){
  if(list.length)console.log(k,list.slice(0,16).map(x=>Object.values(x).join(' ')))
}
if(process.argv.includes('--strict')&&(steep.length||clash.length||yards.length||crossings.length||bend.length))process.exitCode=1

