// Run the actual requested service builder against every dated public working.
// A matching count alone does not prove that the correct stations were visited.
import {Network} from '../src/core/network.ts'
import {Simulation,Train} from '../src/core/sim.ts'
import {working} from '../src/core/working.ts'
import {almanac,international} from '../src/core/almanac.ts'
import {benelux} from '../src/data/region.ts'
import {layout} from '../src/core/platforms.ts'
import assert from 'node:assert/strict'
const n=new Network(),sim=new Simulation(n),book=almanac(n)
const types={diagram:0,section:0,joined:0},supplied={},dispatch=new Map()
for(const e of book.entries){
  const {line,source}=working(n,sim.trains,e)
  types[source]++
  const q=new Train(123,line,0,1)
  q.duties=[e]
  assert.equal(book.match(q),e,q.number)
  assert(line.nodes.length===line.links.length+1)
  assert.equal(line.nodes[0],e.calls[0].st)
  assert.equal(line.nodes.at(-1),e.calls.at(-1).st)
  for(const [i,link] of line.links.entries()){
    assert(!link.closed)
    assert.equal(link.other(line.nodes[i]),line.nodes[i+1])
  }
  const actual=line.nodes.flatMap((st,i)=>q.calls(i)?[[st.code,q.usage(st,1,i)]]:[])
  assert.deepEqual(actual,e.calls.map(c=>[c.st.code,c.rule]),q.number)
  if(international(e)){
    const count=supplied[e.kind]??=0
    supplied[e.kind]=count+1
  }
  const owner=sim.trains.find(t=>t.duties.includes(e))
  const mode=owner&&!owner.hidden&&owner.duties[owner.dir===1?0:1]===e?'running':
    sim.canSummon(e)?'request':owner&&!owner.hidden&&!owner.singleRun?'turn':'not available'
  assert.notEqual(mode,'not available',q.number)
  dispatch.set(mode,(dispatch.get(mode)||0)+1)
}
console.log(benelux?'Benelux':'Nederland',book.entries.length,types,Object.fromEntries(dispatch))
console.log('international',Object.values(supplied).reduce((s,k)=>s+k,0),supplied)
if(!process.argv.includes('--run'))process.exit(0)
const cases=benelux?['TGV 2864','ICE 225','EST 9114','EC 9274','IC 2756','NJ 468','ES 401','NJ 403']:['IC 2756','ICE 225','ES 401','NJ 420','N 1410']
for(const id of cases){
  const s=new Simulation(n)
  s.events=s.weather.auto=false
  const e=book.find(id)[0],t=s.summon(e)
  assert(t,id)
  const stops=[]
  let alighted=0
  s.onAlight=q=>{if(q===t)alighted++}
  for(let i=0;i<13500;i++){
    s.update(2)
    if(t.hidden){
      if(!t.pendingSlot)break
      continue
    }
    s.watching=t
    if(t.calling&&t.trips===0&&stops.at(-1)!==t.from.code)stops.push(t.from.code)
    if(t.finished&&stops.at(-1)!==t.from.code)stops.push(t.from.code)
    if(!t.singleRun&&t.trips>0){stops.push(t.from.code);break}
    if(i%30===0){
      assert.equal(s.running.filter(u=>u.duties[u.dir>0?0:1]===e).length,1,id)
      assert([t.pose(),t.pose(t.half),t.pose(-t.half)].every(p=>[p.x,p.z,p.y].every(Number.isFinite)))
      const tracks=s.tracks.at(t.from),info=layout(t.from)
      for(const v of tracks.values())assert(!v.track||info.roads.includes(v.track))
      assert(new Set([...tracks.values()].map(v=>v.track).filter(Boolean)).size===[...tracks.values()].filter(v=>v.track).length)
      assert(t.stalled<2400)
    }
  }
  assert.deepEqual(stops,e.calls.map(c=>c.st.code),id)
  if(t.singleRun){
    assert(alighted===1&&t.hidden&&t.occupied.length===0)
    assert(!s.extras.has(t)&&!s.departureSlots.has(t.line)||t.sleeper)
    assert(!s.tracks.at(t.from).has(t))
  }
  console.log('arrived',id,stops.join(' → '),Math.round(t.meters/1e3)+' km')
}
