// pnpm journeys [seed] [SHL-RTD ...] [--full]
// All travellers share one running clock and the same physical trains.
import assert from 'node:assert/strict'
import {Simulation} from '../src/core/sim.ts'
import {almanac} from '../src/core/almanac.ts'
import {departures} from '../src/core/departures.ts'
import {journeys,Passenger,interchange,legLinks,missed,horizonHours} from '../src/core/journey.ts'
import {clock,HHMMSS} from '../src/core/math.ts'

const regular={
  'ASD-MT':[2731],'SHL-RTD':[9524],'UTZL-RTD':[7329,2624],'LWT-LUX':[1734,459],
  'LUX-FTH':[88521],'BFL-DAH':[13],'DAH-BFL':[9426],'DMP-DMH':[6839],'BFBMZ-FLE':[9826]
}
const more=['DBHBF-DBPOF','DBHBF-DBFRI','BFBMZ-BFN','HFD-RTD','BLB-RTD','LUX-LWT','MT-DAH','DKK-DFF','DMH-DMP']

// Isolate a tight transfer. The connecting train is still in the station,
// but walking from the delayed train takes longer than its remaining dwell.
function delayedConnection(net,book){
  const {LWT,LKBN,LUX}=net.byCode,all=book.entries
  book.entries=all.filter(e=>e.calls.some(c=>c.st===LKBN||c.st===LWT||c.st===LUX))
  const sim=new Simulation(net),p=new Passenger(sim)
  sim.events=sim.weather.auto=false
  sim.seek(9+2/60)
  book.entries=all
  const plan=journeys(sim,LWT,LUX)[0],first=plan.legs[0].run.train
  const booked=plan.legs[1].run.train
  const events=[]
  p.report=(event,st)=>{
    events.push(event)
    if(event==='board'&&st===LWT)first.hold=true
    if(event==='transfer'){
      const left=booked.clock.marks[plan.legs[1].from.index].d-sim.elapsed
      assert(st===LKBN&&booked.calling&&booked.from===st&&left>0&&left<interchange(st))
    }
    if(event==='board'&&st===LKBN)assert(p.train!==booked)
    if(event==='finish')assert(st===LUX)
  }
  p.start(plan)
  while(sim.elapsed<7200&&p.leg){
    if(sim.weather.clock>=9*3600+22*60)first.hold=false
    sim.update(2);p.check()
  }
  assert.deepEqual(events,['board','transfer','miss','board','finish'])
  console.log('Kautenbach: missed',booked.number,'and reached Luxembourg at',clock(sim.weather.clock))
}

export function europeanJourneys(net,seed,examples,full){
  const custom=examples.length>0
  const codes=custom?examples:Object.keys(regular).concat(full?more:[])
  const pairs=codes.map(code=>{
    const [a,b]=code.split('-').map(c=>net.byCode[c])
    assert(a&&b,'Unknown station in '+code)
    return {a,b,code}
  })
  const book=almanac(net),all=book.entries
  // Only limit the trains launched by the minute wheel in the quick run.
  // Use the full timetable for every route search, including transfers.
  const sample=!full&&!custom
  const stations=new Set(pairs.flatMap(({a,b})=>[a,b]))
  const fleet=sample?all.filter(e=>e.calls.some(c=>stations.has(c.st))):all
  const available=new Set(fleet)
  book.entries=fleet
  const sim=new Simulation(net)
  sim.rng.state=seed;sim.weather.rng.state=seed+79
  sim.events=sim.weather.auto=false
  sim.seek(9+2/60)
  book.entries=all
  const passengers=[]
  let legs=0,reserved=0
  for(const {a,b,code} of pairs){
    const plans=journeys(sim,a,b)
    assert(plans.length,'No route '+code)
    for(const [i,q] of plans.entries()){
      assert(q.legs[0].from.st===a&&q.legs.at(-1).to.st===b,code)
      if(i)assert(plans[i-1].arrival<q.arrival&&plans[i-1].legs.length>q.legs.length,code)
      for(const [k,leg] of q.legs.entries()){
        const {run,from,to}=leg,t=run.train,prev=q.legs[k-1]
        assert(!missed(leg)&&!legLinks(leg).some(e=>e.closed),code)
        assert(t.model!=='CARGO'&&(!t.hidden||t.clock.waiting),code)
        assert(from.rule!==1&&to.rule!==2&&from.depart<to.arrive,code)
        assert(t.calls(from.index)&&t.calls(to.index)&&t.clock.marks[from.index]&&t.clock.marks[to.index],code)
        if(prev)assert(from.st===prev.to.st&&prev.to.arrive+interchange(from.st)<=from.depart,code)
      }
    }
    const plan=plans[0],p=new Passenger(sim),tickets=plan.legs.map(l=>l.run.number)
    if(!custom&&regular[code])assert.deepEqual(plan.legs.map(l=>l.run.train.publicId),regular[code],code)
    if(code==='SHL-RTD')assert(legLinks(plan.legs[0]).some(e=>e.code==='HFD–RTD'))
    for(const {run,from} of plan.legs){
      const t=run.train
      assert(available.has(t.duties[0]),'Use --full for '+code)
      if(!t.hidden)continue
      reserved++
      assert(t.clock.waiting&&from.platform===0)
      if(!custom){
        const rows=departures(sim,from.st,384)
        assert(rows.some(r=>r.number===run.number&&r.scheduled===clock(plan.clock+from.depart)),'Missing departure '+run.number)
      }
    }
    let finish=false,ready=0,count=0,misses=0
    p.report=(event,st)=>{
      if(event==='board'){
        const t=p.train
        assert(!t.hidden&&t.calling&&t.from===st&&t.index===p.leg.from.index,code)
        assert(sim.elapsed>=ready-1e-6,'Connection too short '+code)
        assert(sim.platforms.get(t.floor).get(t.platform)===t,'No bay '+t.number)
        assert(sim.board(st,512).some(r=>r.train===t&&r.number===t.number),'Missing train '+t.number)
        if(!misses)assert.equal(t.number,tickets[count])
        count++;legs++
      }else if(event==='transfer'||event==='miss'){
        ready=sim.elapsed+interchange(st)
        if(event==='miss')misses++
      }else if(event==='finish'){
        finish=st===b
        assert(finish&&count>0&&p.km>0)
        if(!misses)assert(count===tickets.length&&Math.abs(plan.km-p.km)<.001)
        if(!custom)assert.equal(misses,0,code)
        if(sample)assert.equal(clock(sim.weather.clock),clock(plan.clock+plan.arrival),code)
        console.log(code,tickets.join(' / '),clock(plan.clock+plan.arrival),'→',HHMMSS(sim.weather.clock)+(misses?' '+misses+' replans':''))
      }else assert.fail('Cancelled '+code+' at '+st.code)
    }
    p.start(plan)
    passengers.push({p,code,finished:()=>finish})
  }
  if(!custom)assert(reserved>0)
  const max=(custom?horizonHours:4)*3600
  for(let i=0;i<max&&passengers.some(({p})=>p.leg);i+=3){
    sim.update(3)
    for(const {p} of passengers)p.check()
  }
  for(const {finished,code} of passengers)assert(finished(),'Unfinished '+code)
  console.log(codes.length,'journeys,',legs,'boardings,',reserved,'future bookings.',sample?'Endpoint traffic. Use --full for all trains.':'Full traffic.')
  if(!custom)delayedConnection(net,book)
}
