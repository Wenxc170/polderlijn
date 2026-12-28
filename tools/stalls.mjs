import {Network} from '../src/core/network.ts'
import {Simulation} from '../src/core/sim.ts'
import {readFileSync} from 'node:fs'
const opt=(key,val)=>process.argv.find(x=>x.startsWith('--'+key+'='))?.split('=')[1]??val
const file=opt('water',''),spans=new Map()
if(file)for(const r of JSON.parse(readFileSync(file,'utf8'))){
  if(!spans.has(r.link))spans.set(r.link,[])
  spans.get(r.link).push(r)
}
const net=new Network((x,z,e,d)=>spans.get(e.code)?.some(t=>d>=t.from+11&&d<t.to-11))
const sim=new Simulation(net)
sim.events=sim.weather.auto=true
sim.rng.state=Number(opt('seed',812092));sim.weather.rng.state=sim.rng.state+13
const max=Number(opt('hours',28))*3600, stop=Number(opt('stall',2700)),watch=opt('watch','').split(',')
const step=Number(opt('step',3)),from=Number(opt('from',81000)),every=Number(opt('every',120))
const print=t=>[t.id,t.number,t.from.code+'-'+t.target.code,Math.floor(t.pos)+'/'+Math.round(t.link.length),t.entering?'in':t.leaving?'out':'',t.platform,t.hasEntry?'>'+t.entry:'',t.status,Math.round(t.stalled),'bl'+t.occupied.join(',')].join(' ')
const show=st=>{
  const active=[...sim.platforms.get(st)].map(([k,t])=>k+'='+t.id).join(' ')
  const lock=sim.passages.get(st).map(p=>p.train.id+(p.inbound?'in':'out')).join(' ')
  console.log('At',Math.round(sim.elapsed),st.code,active,'locked',lock)
  for(const t of sim.running.filter(t=>t.from===st||t.target===st)){
    const deps=[]
    if(t.atStation){
      const owner=sim.blocks.get(t.link.blockKey(st,0,t.platform))
      if(owner&&owner!==t)deps.push('block '+owner.id)
      if(!sim.routeClear(t,st,t.link,t.platform,false))deps.push('out')
    }
    if(t.departed||sim.short(t.link,t)||t.link.mode==='single'){
      const b=Math.floor(t.pos/t.link.span)
      const own=b+1<t.link.blocks&&sim.blocks.get(t.link.blockKey(t.from,b+1,t.platform))
      if(own&&own!==t)deps.push('next '+own.id)
      if(!t.hasEntry&&!sim.choice(t,t.target,t.link,false))deps.push('bay '+t.target.code+' '+[...sim.platforms.get(t.target).values()].map(u=>u.id).join('/'))
      else if(!sim.routeClear(t,t.target,t.link,t.entry,true))deps.push('in '+t.target.code)
    }
    console.log(' ',print(t),deps.join(' '))
  }
}
console.time('sim')
let last=0,next=from,peak=0,leader
for(let i=0;i*step<max;i++){
  sim.update(step)
  for(const t of sim.trains)if(!t.hidden&&t.stalled>peak){peak=t.stalled;leader=t}
  if(sim.elapsed>=next&&watch[0]){
    for(const code of watch)show(net.byCode[code])
    next+=every
  }
  if(sim.elapsed>last+21600){
    console.log('Until',Math.round(sim.elapsed),Math.round(peak),sim.arrivals)
    last+=21600
  }
  if(peak>=stop){
    console.log('Peak',print(leader))
    const todo=new Set([leader.from,leader.target])
    for(const t of sim.running)if(t.stalled>peak-540){todo.add(t.from);todo.add(t.target)}
    // Follow the chain to its cause, including a younger tailback that
    // blocks the first train in the queue. Keep output bounded on large jams.
    const waiting=[...sim.running].filter(t=>t.stalled>690)
    for(const t of waiting){todo.add(t.target);todo.add(t.from)}
    for(const st of [...todo].slice(0,30))show(st)
    console.log('waiting',waiting.map(t=>t.id+' '+t.from.code+'→'+t.target.code+'['+t.to.code+'] '+Math.floor(t.stalled)).join(' · '))
    console.log('faults',sim.issues.map(i=>i.link.code+' '+i.type))
    break
  }
}
console.timeEnd('sim')
console.log('peak',peak,sim.arrivals,sim.incidentId)

