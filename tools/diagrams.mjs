// Check trainset assignments across layovers, short workings and overnight stabling.
import {Network} from '../src/core/network.ts'
import {Simulation} from '../src/core/sim.ts'
import {almanac} from '../src/core/almanac.ts'
import {benelux} from '../src/data/region.ts'
import assert from 'node:assert/strict'
const hours=Number(process.argv[2])||24
const n=new Network(),sim=new Simulation(n),b=almanac(n)
const pool=new Set(),used=new Set(),weekend=new Set(),tally=new Map()
let assignments=0,swaps=0,shown=0
for(const t of sim.trains){
  for(const e of t.duties)for(const q of b.groups.get(e.group))pool.add(q)
}
assert.equal(pool.size,benelux?8789:5299)
const previous=new Map()
function verify(){
  const busy=new Set()
  for(const t of sim.trains){
    if(!t.profile())continue
    const before=previous.get(t)
    const changed=!before||t.trips!==before.trip||before.hidden!==t.hidden
    for(const dir of [1,-1]){
      if(!t.profile(dir)){assert(t.model==='NIGHTJET'&&dir===-1);continue}
      const e=t.duties[dir>0?0:1]
      assert(pool.has(e))
      assert(!busy.has(e),t.numberIn(dir)+' also assigned elsewhere')
      busy.add(e)
      if(!changed)continue
      assert.equal(b.match(t,dir),e)
      const initial=b.index.get(t.base(dir)[0]).find(q=>q.group===e.group)
      assert(initial&&e.op===initial.op&&initial.kind===e.kind)
      assert.equal(initial.calls.length,e.calls.length)
      for(let j=0;j<e.calls.length;j++){
        const original=initial.calls[j],c=e.calls[j]
        assert(c.rule===original.rule&&c.st===original.st&&c.d>=c.a)
      }
    }
    if(changed&&!t.hidden){
      assignments++
      const entry=t.duties[t.dir>0?0:1]
      if(t.publicId!==t.base()[0])swaps++
      used.add(entry)
      if(entry.weekend)weekend.add(entry)
      tally.set(entry.kind,(tally.get(entry.kind)||0)+1)
      if(t===sim.initial&&shown++<6)console.log('Amsterdam diagram',t.trips,t.number,'then',t.numberIn(-t.dir))
    }
    if(changed)previous.set(t,{trip:t.trips,hidden:t.hidden})
  }
  assert.equal(busy.size,benelux?1247:656)
}
verify()
for(let k=1;k<=hours*1800;k++){
  sim.update(2)
  if(k%10===0)verify()
}
console.log({region:benelux?'Benelux':'NL',hours,pool:pool.size,assignments,swaps,used:used.size,saturday:weekend.size,classes:tally.size})

