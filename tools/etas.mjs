import {Network} from '../src/core/network.ts'
import {Simulation} from '../src/core/sim.ts'
const n=new Network(),sim=new Simulation(n)
const seed=Number(process.argv[2])||78
sim.rng.state=seed
sim.weather.rng.state=seed+79
sim.weather.auto=!process.argv.includes('--sun')
sim.events=!process.argv.includes('--calm')
const hours=Number(process.argv[3])||5
const watch=new Map()
for(const t of sim.running){
  if(t.model==='CARGO')continue
  const calls=[]
  for(const run of sim.forecast(t,3600*hours))for(const call of run.schedule){
    if(call.arrive===0||run.trip!==t.trips&&call===run.schedule[0])continue
    calls.push({s:call.st.code,arr:call.arrive,to:call.index,trip:run.trip+(call.depart===Infinity?1:0)})
  }
  watch.set(t,{i:t.stops,calls})
}
const stats=new Map()
let old=0,checked=0
for(let i=0;i<hours*1800;i++){
  sim.update(2)
  for(const [t,c] of watch){
    if(t.hidden||t.stops===c.i)continue
    c.i=t.stops
    const call=c.calls.shift()
    if(!call||t.index!==call.to||t.trips!==call.trip){watch.delete(t);continue}
    const region=t.from.country
    const group=Math.floor(sim.elapsed/1800)
    checked++
    for(const k of [region+' '+Math.floor(sim.elapsed/5400),t.stock.max>=140?'express':'other',group+' '+sim.weather.mode]){
      let data=stats.get(k)
      if(!data)stats.set(k,data=[])
      data.push([sim.elapsed/call.arr,(sim.elapsed-call.arr)/60])
    }
  }
  if(old<sim.elapsed-1800)old+=1800
}
const r=v=>Number(v.toFixed(2))
let sum=0,count=0
console.log('arrivals',checked,'seed',seed)
for(const [key,lines]of [...stats].sort()){
  if(lines.length<100)continue
  lines.sort((a,b)=>a[0]-b[0])
  const error=lines.reduce((s,c)=>s+Math.abs(c[1]),0)
  const values=[.1,.5,.9].map(k=>r(lines[Math.floor(lines.length*k)][0]))
  if(/^[A-Z]/.test(key)){sum+=error;count+=lines.length}
  console.log(key,lines.length,values.join(' '),'mae',r(error/lines.length))
}
console.log('abs mean error',r(sum/count))

