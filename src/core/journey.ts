import type { Service, Station } from './network.ts'
import type { Call, Run, Simulation, Train } from './sim.ts'
import { KM } from './math.ts'
import { benelux } from '../data/region.ts'

export interface Leg {
  run:Run
  from:Call
  to:Call
}

export type Journey={
  legs:Leg[]
  arrival:number
  km:number
  elapsed:number
  clock:number
}

type Label={time:number,leg?:Leg,previous?:Label}
export const interchange=(st:Station)=>st.rank===3?180:st.rank>=2?120:75
export const horizonHours=benelux?12:9

type IndexedRun=Run&{_order:number,_round:number}

// Round k scans only services touching stations improved in round k-1,
// forecasting trains lazily within the current upper bound. The first boardable
// call on a run is enough. Retain the exact Pareto frontier for transfers and arrival time.
export function journeys(sim:Simulation,source:Station,dest:Station,minimum=0){
  const plans:Journey[]=[]
  if(source===dest)return plans
  const horizon=horizonHours*3600
  sim.syncServices()
  const expanded=new Set<Service>()
  const runsAt=new Map<Station,IndexedRun[]>()
  const addTrainRuns=(t:Train,cap:number)=>{
    if(t.hidden||t.hold||t.model==='CARGO')return
    let turn=0
    for(const run of sim.forecast(t,cap)){
      if(run.schedule[0].depart>horizon)break
      const ir:IndexedRun=Object.assign(run,{_order:t._seq*64+turn++,_round:-1})
      const calls=ir.schedule,end=calls.length-1
      for(let i=0;i<end;i++){
        const c=calls[i]
        if(c.rule===1)continue
        let bucket=runsAt.get(c.st)
        if(!bucket){bucket=[];runsAt.set(c.st,bucket)}
        if(bucket.at(-1)!==ir)bucket.push(ir)
      }
    }
  }
  let extrasChecked=false
  const extraByStation=new Map<Station,Train[]>()
  const expandStation=(st:Station,cap:number)=>{
    for(const svc of st.services){
      if(expanded.has(svc))continue
      expanded.add(svc)
      for(const t of sim.trainsForService(svc))addTrainRuns(t,cap)
    }
    if(!extrasChecked){
      extrasChecked=true
      for(const t of sim.extras){
        for(const node of new Set(t.line.nodes)){
          if(node.services.includes(t.line))continue
          let list=extraByStation.get(node)
          if(!list){list=[];extraByStation.set(node,list)}
          list.push(t)
        }
      }
    }
    const ex=extraByStation.get(st)
    if(ex){
      for(const t of ex){
        if(expanded.has(t.line))continue
        expanded.add(t.line)
        addTrainRuns(t,cap)
      }
    }
  }
  let reached=new Map<Station,Label>([[source,{time:minimum}]])
  let updated=new Set<Station>([source])
  const active:IndexedRun[]=[]
  for(let round=0;round<9&&updated.size;round++){
    const next=new Map(reached)
    const best=reached.get(dest)?.time??horizon
    active.length=0
    for(const st of updated){
      const at=reached.get(st)!
      if(at.time>=best)continue
      expandStation(st,best)
      const list=runsAt.get(st)
      if(!list)continue
      for(const ir of list){
        if(ir._round!==round&&ir.schedule[0].depart<best){
          ir._round=round
          active.push(ir)
        }
      }
    }
    active.sort((a,b)=>a._order-b._order)
    const nextUpdated=new Set<Station>()
    for(const run of active){
      const calls=run.schedule
      if(calls[0].depart>=best)continue
      let from:Call|undefined,previous:Label|undefined
      for(const c of calls){
        if(c.arrive>=best)break
        if(from){
          if(c.rule!==2&&c.arrive<(next.get(c.st)?.time??Infinity)){
            next.set(c.st,{time:c.arrive,leg:{run,from,to:c},previous})
            nextUpdated.add(c.st)
          }
        }else{
          const at=reached.get(c.st)
          // Allow extra time to cross a busy hub if the inbound train still
          // has many kilometres to cover. A close local change stays viable.
          const reserve=at?.leg?Math.min(195,at.time*.038)*(c.st.services.length>9?1:.62):0
          if(c.rule!==1&&at&&at.time+(at.leg?interchange(c.st)+reserve:0)<=c.depart){
            from=c;previous=at
          }
        }
      }
    }
    if(!nextUpdated.size)break
    let label=next.get(dest)
    if(label&&label.time<best){
      const arrival=label.time,legs:Leg[]=[]
      let km=0
      while(label?.leg){
        const {run,from,to}=label.leg,s=run.train.line.offset
        km+=Math.abs(s[to.index]-s[from.index])/KM
        legs.unshift(label.leg)
        label=label.previous
      }
      plans.unshift({legs,arrival,km,elapsed:sim.elapsed,clock:sim.weather.clock})
    }
    reached=next
    updated=nextUpdated
  }
  return plans
}

export function legLinks({run,from,to}:Leg){
  return run.train.line.links.slice(Math.min(from.index,to.index),Math.max(from.index,to.index))
}

export type Change='board'|'transfer'|'finish'|'miss'|'cancel'

export function missed(leg:Leg){
  const {run,from}=leg,t=run.train
  return t.hold||t.hidden||!t.calls(from.index,run.dir)||t.trips>run.trip||t.trips===run.trip&&(
    t.dir!==run.dir||(t.index-from.index)*t.dir>0||t.index===from.index&&t.departed
  )
}

// An itinerary follows physical trainsets. If a fault causes a short turn
// or a missed connection, replan at the station where the passenger is.
export class Passenger {
  sim:Simulation
  plan?:Journey
  index=0
  boarded=false
  waitingSince=0
  transfers=0
  km=0
  report?:(event:Change,st:Station)=>void
  constructor(sim:Simulation){this.sim=sim}
  get leg(){return this.plan?.legs[this.index]}
  get train(){return this.leg?.run.train}
  get dest(){return this.plan?.legs.at(-1)?.to.st}
  start(plan:Journey){
    this.plan=plan
    this.index=this.transfers=this.km=0
    this.boarded=false
    this.waitingSince=this.sim.elapsed
    this.check()
  }
  stop(){
    this.plan=undefined
    this.boarded=false
  }
  private reroute(st:Station){
    const plan=journeys(this.sim,st,this.dest!,interchange(st))[0]
    if(!plan){
      this.stop()
      this.report?.('cancel',st)
      return
    }
    this.plan=plan;this.index=0;this.boarded=false
    this.waitingSince=this.sim.elapsed
    this.report?.('miss',st)
  }
  check(){
    const leg=this.leg
    if(!leg)return
    const {run,from,to}=leg,t=run.train
    if(!this.boarded){
      if(missed(leg)){this.reroute(from.st);return}
      // An S10 train calls at Jette twice in a single diagram. Bind the
      // ticket to a visit, not just the station or the physical trainset.
      if(t.trips===run.trip&&t.dir===run.dir&&t.index===from.index&&t.calling){
        run.number=t.number
        this.boarded=true
        this.report?.('board',from.st)
      }
      return
    }
    if(!t.calling)return
    if(t.index===to.index&&t.from===to.st){
      this.km+=Math.abs(t.line.offset[to.index]-t.line.offset[from.index])/KM
      this.boarded=false
      this.index++
      if(!this.leg){
        this.stop()
        this.report?.('finish',to.st)
      }else{
        this.transfers++
        this.waitingSince=this.sim.elapsed
        if(missed(this.leg))this.reroute(to.st)
        else this.report?.('transfer',to.st)
      }
    }else if(t.dir!==run.dir||t.trips!==run.trip||!t.calls(to.index,run.dir)){
      this.km+=Math.abs(t.line.offset[t.index]-t.line.offset[from.index])/KM
      this.reroute(t.from)
    }
  }
}

