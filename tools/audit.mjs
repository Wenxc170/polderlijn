// Simulation soak test. Run with Node 24, optionally with --events or --strict.
import { Network } from '../src/core/network.ts'
import { Simulation } from '../src/core/sim.ts'
import { Grid } from '../src/core/math.ts'
import { layout } from '../src/core/platforms.ts'
import { almanac } from '../src/core/almanac.ts'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
const flags=new Set(process.argv.slice(2))
const spans=process.argv.find(v=>v.startsWith('--water='))?.slice(8)
const wet=new Map()
if(spans)for(const row of JSON.parse(readFileSync(spans,'utf8'))){
  if(!wet.has(row.link))wet.set(row.link,[])
  wet.get(row.link).push(row)
}
const net=new Network(spans?(_x,_z,e,d)=>wet.get(e.code)?.some(p=>d>=p.from+11&&d<p.to-11):undefined)
if(spans)console.log('Active spans',net.links.reduce((n,e)=>n+e.bridges.length,0),'movable',net.links.filter(e=>e.liftSpan).length)
const sim=new Simulation(net)
const book=almanac(net)
const requests=flags.has('--requests')?book.entries.filter(e=>['EC','ECD','EST','ICE','TGV','TER','S10','SPR','IC'].includes(e.kind)):[]
let requested=0,delivered=0,cancelled=0,assignments=0,queuing=0
const trying=new Set()
const seed=Number(process.argv.find(x=>x.startsWith('--seed='))?.split('=')[1]||0)
if(seed){sim.rng.state=seed;sim.weather.rng.state=seed+13}
const hours=Number(process.argv[2])||6
const dx=Number(process.argv.find(x=>x.startsWith('--step='))?.split('=')[1])||3.0
sim.events=sim.weather.auto=flags.has('--events')
let maxBlocked=0, maxDelay=0, errors=0, top=[], positionGaps=0, ghostStops=0, longest=0
let n=0,missingDay=0
const near=new Map(),memo=new Map()
const longWaits=new Map(),longestWait=[],trace=process.argv.find(v=>v.startsWith('--trace='))?.slice(8)
const sampleTrains=()=>{
  const grid=new Grid(80)
  for(const t of sim.trains){
    if(t.hidden)continue
    const p=t.pose()
    let group
    grid.visit(p.x,p.z,95,q=>{
      if((p.x-q.x)**2+(p.z-q.z)**2>(q.train.half+t.half+5)**2||Math.abs(p.y-q.y)>4.3)return
      if(!group)group=samples(t)
      const other=q.group||(q.group=samples(q.train))
      if(group.some(a=>other.some(b=>(a.x-b.x)**2+(a.z-b.z)**2<2.6**2&&Math.abs(a.y-b.y)<3.95))){
        const a=t.link.code,b=q.train.link.code
        const key=a<b?a+' / '+b:b+' / '+a
        const value=near.get(key)||{count:0,example:''}
        value.count++
        if(!value.example){
          const detail=t=>t.number+' '+t.from.code+'->'+t.target.code+' @'+Math.round(t.pos)+'/'+Math.round(t.link.length)+' ('+t.platform+'→'+t.entry+') '+t.status
          value.example=Math.round(sim.elapsed)+'s '+detail(t)+' / '+detail(q.train)
        }
        near.set(key,value)
      }
    })
    grid.insert(p.x,p.z,{train:t,...p,group})
  }
}
const samples=t=>{
  const points=[],k=Math.floor(t.half-1)
  for(let i=-k;i<=k;i+=2)points.push(t.pose(i))
  return points
}
console.time('soak')
for(let i=0;i<hours*3600/dx;i++){
  // Six simultaneous extras, then an occasional new request. The user
  // can switch the exhibition clock across midnight while one is en route.
  if(requests.length&&(i<6||i%Math.round(900/dx)===0)){
    const e=requests[(i*223+requested*541+seed)%requests.length]
    if(sim.canSummon(e)){
      const t=sim.summon(e)
      assert(t)
      requested++;trying.add(t)
    }
  }
  sim.update(dx)
  for(const t of trying)if(t.hidden&&!t.pendingSlot){
    if(t.from===t.line.nodes.at(-1))delivered++
    else {
      cancelled++
      console.log('No opening at origin',t.number,t.from.code,'at',Math.round(sim.elapsed),
        [...sim.platforms.get(t.from).values()].map(v=>[v.number,v.from.code,v.target.code,v.status,Math.round(v.stalled)]))
    }
    trying.delete(t)
  }
  if(flags.has('--hourly')&&i%Math.round(3600/dx)===0){
    console.log(Math.floor(sim.weather.hour)+' h',sim.running.length,'active',sim.running.filter(t=>t.model==='NACHT').length,'night',sim.running.filter(t=>t.stalled>180).length,'queues')
  }
  if(trace&&i%20===0){
    const st=net.byCode[trace]
    const waits=sim.trains.filter(t=>!t.hidden&&t.stalled>=420&&(t.from===st||t.target===st))
    if(waits.length)console.log(Math.round(sim.elapsed), waits.map(t=>[t.number,t.from.code,t.target.code,Math.round(t.stalled)].join('/')).join(' '),
      [...sim.platforms.get(st)].map(([k,t])=>[k,t.number,t.from.code,t.target.code,t.status,Math.floor(sim.readyIn(t))].join(':')).join(' '))
  }
  if(i%2===0&&!flags.has('--fast'))sampleTrains()
  for(const t of sim.trains){
    const prev=memo.get(t)
    if(prev&&prev.stops!==t.stops&&!t.calls(t.index))ghostStops++
    if(t.hidden)continue
    const tm=t.stalled
    if(prev&&prev.tm>300&&tm<prev.tm){
      longWaits.set(prev.link,(longWaits.get(prev.link)||0)+1)
      longestWait.push(prev.tm)
    }
    if(tm>maxBlocked){maxBlocked=tm;top=[t.number,t.from.code,t.target.code,t.status,Math.floor(sim.elapsed)]}
    maxDelay=Math.max(maxDelay,t.delay)
    const st=sim.platforms.get(t.from),dest=sim.platforms.get(t.target)
    assert(!t.hasEntry||dest.get(t.entry)===t,'Lost approach platform '+t.number)
    assert(!t.atStation||st.get(t.platform)===t,'Lost departure platform '+t.number)
    assert(t.pos>=0&&t.pos<t.link.length&&Number.isFinite(t.speed)&&Number.isFinite(t.delay),'Lost train '+t.number)
    assert(t.occupied.every(k=>sim.blocks.get(k)===t),'Overwritten train block '+t.number)
    if(t.departed){
      const key=t.link.blockKey(t.from,Math.floor(t.pos/t.link.span),t.platform)
      if(sim.blocks.get(key)!==t)errors++
    }
    if(prev&&prev.met===t.meters&&t.speed>.001&&t.status!=='red'){
      if(n<3)console.log('static movement',sim.elapsed,t.id,t.status,t.pos,t.link.code,t.speed)
      n++
    }
    memo.set(t,{stops:t.stops,met:t.meters,tm,link:t.link.code})
  }
  for(const [st,arr]of sim.platforms){
    const roads=sim.tracks.at(st)
    if(roads.size){
      const used=new Set()
      for(const [t,stand]of roads){
        assert(!t.hidden&&stand.train===t)
        assert(t.from===st||t.target===st)
        if(!stand.track){queuing++;continue}
        assert(layout(st).roads.includes(stand.track))
        assert(!used.has(stand.track),st.code+' duplicate road '+stand.track)
        used.add(stand.track)
        assignments++
      }
    }
    for(const [slot,t]of arr){
      if(t.hidden||!(st===t.target&&t.hasEntry&&t.entry===slot||st===t.from&&slot===t.platform)){
        if(!positionGaps)console.log('orphan bay',sim.elapsed,st.code,slot,t.number,t.status,t.hasEntry,t.from.code,t.target.code)
        positionGaps++
      }
    }
  }
  for(const [st,routes]of sim.passages){
    for(const r of routes){
      assert(r.link===r.train.link&&(!r.inbound?r.train.leaving&&r.train.from===st:r.train.entering&&r.train.target===st),'Orphaned switch route')
    }
  }
  for(const [key,t]of sim.blocks){
    if(t.hidden||!t.occupied.includes(key))errors++
  }
}
console.timeEnd('soak')
console.log({assignments,queuing,requested,delivered,cancelled,remaining:trying.size})
console.log('Waits over 5/10/20 min',...[300,600,1200].map(n=>longestWait.filter(v=>v>n).length))
console.log('Top waits', [...longWaits].sort((a,b)=>b[1]-a[1]).slice(0,7).map(([k,n])=>k+' '+n).join(', '))
console.log({hours,arrivals:sim.arrivals,onTime:sim.punctuality,maxBlocked:Math.round(maxBlocked),top,maxDelay:Math.round(maxDelay),n,errors,positionGaps,ghostStops,incidents:sim.incidentId})
const conflicts=[...near.entries()].sort((a,b)=>b[1].count-a[1].count)
console.log('Overlapping coach samples',conflicts.length,'locations',conflicts.reduce((sum,a)=>sum+a[1].count,0),'samples')
for(const [key,v]of conflicts.slice(0,flags.has('--all')?Infinity:14))console.log(key,v.count,v.example)
if(flags.has('--strict'))assert(!errors&&!positionGaps&&!ghostStops&&!near.size&&!n&&maxBlocked<2400)

