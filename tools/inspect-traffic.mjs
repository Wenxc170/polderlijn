import { Network } from '../src/core/network.ts'
import { Simulation } from '../src/core/sim.ts'
const net=new Network(),sim=new Simulation(net)
const args=process.argv.slice(2)
if(args.includes('--clear'))sim.events=sim.weather.auto=false
const seconds=+(args[0]||26000)
const step=+(args[1]||3)
for(let i=0;i<seconds;i+=step)sim.update(step)
const list=sim.trains.slice().sort((a,b)=>b.stalled-a.stalled)
console.log('most delayed',list.slice(0,10).map(t=>[t.number,t.from.code,t.target.code,t.status,~~t.stalled,~~t.delay]))
const label=t=>t.number+' '+t.from.code+' → '+t.target.code+' '+t.status+' @'+~~t.pos+'/'+~~t.link.length+' ('+t.platform+'→'+t.entry+') d'+~~t.stalled+(t.hasEntry?' r':'')+(t.leaving?' ←':'')+(t.entering?' →':'')+' at '+Math.ceil(t.waitUntil-sim.elapsed)
const focus=args.slice(2).map(code=>net.byCode[code]).filter(Boolean)
if(!focus.length)focus.push(list[0].from,list[0].target)
for(const st of focus){
  console.log(st.name,st.lanes,sim.switches.get(st)?.link.code)
  for(const [slot,t] of sim.platforms.get(st))console.log('bay',slot,label(t))
  for(const r of sim.passages.get(st))console.log('route',r.inbound?'in':'out',label(r.train))
  for(const e of st.edges)console.log('edge',e.code,e.port(st),e.mode,Math.round(e.length),sim.faultFor.get(e)?.type,sim.trains.filter(t=>!t.hidden&&t.link===e).map(label))
}

