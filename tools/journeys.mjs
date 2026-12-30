import assert from 'node:assert/strict'
import {Network} from '../src/core/network.ts'
import {Simulation} from '../src/core/sim.ts'
import {journeys,Passenger,interchange,legLinks} from '../src/core/journey.ts'
import {clock} from '../src/core/math.ts'
import {benelux,germany} from '../src/data/region.ts'
import {europeanJourneys} from './europe-journeys.mjs'

const n=new Network()
const examples=process.argv.slice(2).filter(v=>!v.startsWith('--'))
const seed=/^\d+$/.test(examples[0])?Number(examples.shift()):78
const codes=examples.length?examples:benelux?['ASD-LUX','BFBCL-ASD','LUX-ASD','BLZS-HLGH','EEM-LRD','LBU-EDN','BFBMZ-FLE','LUX-FTH','ASD-DAH']:['ASD-MT','ASD-HIL','APN-BDG','EEM-EDN','VS-HLGH']
if(germany)europeanJourneys(n,seed,examples,process.argv.includes('--full'))
else for(const code of codes){
  const sim=new Simulation(n),p=new Passenger(sim)
  sim.rng.state=seed;sim.weather.rng.state=seed+79
  const [a,b]=code.split('-').map(c=>n.byCode[c])
  const plans=journeys(sim,a,b)
  assert(plans.length,code)
  for(const [j,plan] of plans.entries()){
    assert(plan.legs[0].from.st===a&&plan.legs.at(-1).to.st===b)
    assert(j===0||plans[j-1].arrival<plan.arrival&&plans[j-1].legs.length>plan.legs.length)
    for(const [i,leg] of plan.legs.entries()){
      const {run,from,to}=leg,prev=plan.legs[i-1]
      assert(!legLinks(leg).some(e=>e.closed))
      assert(!run.train.hidden&&run.train.model!=='CARGO')
      assert(from.depart<to.arrive&&run.train.calls(from.index,run.dir)&&run.train.calls(to.index,run.dir))
      assert(from.platform>=1&&from.platform<=from.st.lanes.length)
      if(prev)assert(from.st===prev.to.st&&prev.to.arrive+interchange(from.st)<=from.depart)
    }
  }
  let finished=false,rides=0,rerouted=0
  const events=[]
  p.report=(event,st)=>{
    events.push(clock(sim.weather.clock)+' '+event+' '+st.code+(event==='board'?' '+p.leg.run.number:''))
    if(event==='finish')finished=st===b
    if(event==='board')rides++
    if(event==='miss')rerouted++
    if(event==='transfer'&&code==='ASD-HIL')p.train.hold=true
  }
  const plan=plans[0]
  p.start(plan)
  console.time(code)
  for(let i=0;i<(benelux?15:9)*1800&&p.leg;i++){
    sim.watching=p.train
    sim.update(2)
    p.check()
  }
  console.timeEnd(code)
  console.log(code,'arrival',clock(plan.clock+plan.arrival),clock(sim.weather.clock),Math.round(p.km)+'km',events.join(' / '))
  assert(finished&&rides>0&&p.km>0)
  if(code==='ASD-HIL')assert(rerouted>0)
}

