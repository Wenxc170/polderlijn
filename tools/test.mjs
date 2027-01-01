// Fast deterministic unit checks. Only the dev test runner needs Node >= 22.18.
import assert from 'node:assert/strict'
import {Network,lane,loop} from '../src/core/network.ts'
import {Simulation,Train,incidents} from '../src/core/sim.ts'
import {departures} from '../src/core/departures.ts'
import {clock,dist,HHMMSS,terrain} from '../src/core/math.ts'
import {Weather,climates} from '../src/core/weather.ts'
import {Quality} from '../src/core/quality.ts'
import {Passenger,missed} from '../src/core/journey.ts'
import {stock} from '../src/data/services.ts'
import {benelux} from '../src/data/region.ts'
import {almanac,origin,destination,international} from '../src/core/almanac.ts'
import {layout,trackParts,published,trackFor} from '../src/core/platforms.ts'
import {journeys} from '../src/core/journey.ts'
import {paTests} from './pa-tests.mjs'
import {crossingTests} from './crossing-tests.mjs'
const net=new Network()
const s=net.byCode
const soak=(sim,n)=>{for(let i=0;i<n*2;i++)sim.update(.5)}
const quiet=()=>{
  const sim=new Simulation(net)
  sim.events=sim.weather.auto=false
  return sim
}
let count=0
const test=(name,fn)=>{
  try{fn()}catch(e){console.error('FAILED',name);throw e}
  console.log('ok',++count,name)
}
test('overlapping station terraces leave the street approaches level',()=>{
  for(const st of net.stations){
    const size=st.urban?142:88
    for(const u of [-size,-size*.5,0,size*.5,size]){
      for(const v of [-size*.65,0,size*.53]){
        const p=st.local(u,v)
        assert(Math.abs(terrain(p.x,p.z)-st.ground)<.23,st.code+' '+u+' '+v)
      }
    }
  }
})
test('timetable minute boundaries and operational log',()=>{
  const sim=quiet(),t=sim.initial
  for(let i=0;i<75;i++)sim.update(.03)
  assert.equal(sim.board(s.ASD,9).find(r=>r.train===t).time,'09:04')
  assert.equal(HHMMSS(86399.99999999),'00:00:00')
  assert.equal(HHMMSS(86399.99),'23:59:59')
  sim.order(t,'hold');sim.order(t,'priority')
  assert(t.hold&&t.priority&&sim.recent[0].includes(t.number))
  sim.order(t,'hold');sim.order(t,'priority')
  assert(!t.hold&&!t.priority)
  sim.setSwitch(s.ASD,t.link)
  assert(sim.recent[0].includes('锁定'))
  const issue=sim.incident('switch',t.link)
  assert(issue&&sim.board(s.ASD,9).find(r=>r.train===t).wait>300)
  soak(sim,Math.ceil(issue.end-sim.elapsed)+3)
  assert(!sim.switches.size&&sim.recent.some(t=>t.includes('已解除')))
})
test('adaptive detail, recovery and explicit quality choice',()=>{
  const budget=new Quality()
  const frames=(n,fps)=>{while(n--)budget.sample(fps)}
  frames(2,15);frames(2,65)
  assert.equal(budget.pressure,0)
  frames(3,28);assert(!budget.reflect&&budget.level===1)
  frames(3,13);assert.equal(budget.pixels,594000)
  frames(36,60);assert(budget.reflect&&budget.level===1)
  budget.set(2);frames(90,8)
  assert.equal(budget.level,2)
  budget.set(0);frames(90,65)
  assert(!budget.reflect&&budget.level===0)
})
const bench=(series=2700,from='ASD',dir=1)=>{
  const sim=quiet()
  for(const p of sim.platforms.values())p.clear()
  for(const r of sim.passages.values())r.length=0
  sim.blocks.clear()
  const l=net.services.find(l=>l.series===series)
  const t=new Train(1,l,l.nodes.indexOf(s[from]),dir)
  t.lastCalled=t.from;t.status='dwell'
  sim.trains=[t]
  sim.platforms.get(t.from).set(t.platform,t)
  return {sim,t}
}
test('national topology and service coverage',()=>{
  const seen=new Set([s.ASD])
  for(const st of seen)for(const e of st.edges)seen.add(e.other(st))
  assert.equal(seen.size,benelux?1030:398)
  assert.equal(net.stations.length,seen.size)
  assert.equal(net.stations.filter(a=>a.rank===3).length,8)
  assert.equal(net.stations.filter(st=>st.special).length,3)
  assert.equal(net.links.length,benelux?1129:434)
  for(const e of net.links){
    assert.equal(net.services.some(v=>v.links.includes(e)),!e.closed,e.code)
    assert(e.blocks>0&&e.blocks<499&&e.length>150)
    if(e.mode==='single')assert.equal(e.blockKey(e.a,0),e.blockKey(e.b,0))
    else assert.notEqual(e.blockKey(e.a,0),e.blockKey(e.b,0))
  }
  for(const st of seen){
    assert(st.services.some(l=>(st.special&&!l.fast)||l.calls[l.nodes.indexOf(st)]),st.name)
    assert(Math.abs(Math.hypot(st.axis.x,st.axis.z)-1)<1e-5)
  }
  for(const l of net.services){
    assert(l.calls[0]&&l.calls.at(-1)&&l.headway>0)
    assert.equal(l.nodes.length,l.links.length+1)
    const repeats=l.category==='S10'&&l.nodes.filter(st=>st.code==='BFJT').length===2?1:0
    assert.equal(new Set(l.nodes).size,l.nodes.length-repeats)
    assert.equal(l.length,l.offset.at(-1))
    for(let i=0;i<l.links.length;i++)assert.equal(l.links[i].other(l.nodes[i]),l.nodes[i+1])
    if(l.model!=='CARGO')for(const direction of l.references){
      if(!direction.length&&l.model==='NIGHTJET'&&direction===l.references[1])continue
      assert.equal(direction.length,l.fleet)
      for(const r of direction){
        assert.equal(r.length,1+(l.overrides.get(r[0])||l.calls).filter(Boolean).length)
        assert(r.slice(2).every((time,i)=>time>=r[i+1]))
      }
    }
    if(l.model==='CARGO')assert.equal(l.calls.filter(Boolean).length,2)
  }
})
test('continuous geometry, direction, entry and exit alignment',()=>{
  for(const e of net.links){
    for(const p of e.points())assert([p.x,p.y,p.z,p.grade,p.dx,p.dz].every(Number.isFinite))
    for(const from of [e.a,e.b]){
      const dest=e.other(from)
      for(const a of from.lanes)for(const b of dest.lanes){
        const p=e.travel(0,from,a,b),q=e.travel(e.length,from,a,b)
        assert(dist(p,from.local(0,a))<.001&&Math.abs(p.y-from.y)<.001,e.code+' departure')
        assert(dist(q,dest.local(0,b))<.001&&Math.abs(q.y-dest.y)<.001,e.code+' arrival')
        assert(p.dx*from.axis.x*e.port(from)+p.dz*from.axis.z*e.port(from)>.999)
      }
    }
  }
})
test('fleet placement, IDs, board, event stops and night activation',()=>{
  const sim=quiet()
  const fleet=net.services.reduce((n,l)=>n+l.fleet,0)
  assert.equal(fleet,benelux?633:337)
  assert.equal(sim.trains.length,fleet)
  assert.equal(new Set(sim.trains.map(t=>t.id)).size,fleet)
  assert.equal(new Set(sim.trains.map(t=>t.model)).size,benelux?37:25)
  assert(sim.trains.every(t=>stock[t.model]))
  assert(sim.board(s.ASD,9).some(r=>r.train===sim.initial&&r.platform===4))
  for(const st of net.stations)if(!st.special)assert(sim.board(st).length>0,st.name)
  assert.equal(sim.board(s.EHST).length,0)
  sim.eventsOpen=true
  for(const st of net.stations.filter(n=>n.special))assert(sim.board(st).every(r=>!r.train.line.fast)&&sim.board(st).length)
  sim.eventsOpen=false
  assert.equal(sim.running.length,fleet-(benelux?9:8))
  sim.weather.set(23.5)
  soak(sim,100)
  assert(sim.running.some(t=>t.model==='NACHT'))
  sim.weather.set(10)
  soak(sim,2400)
  assert(!sim.running.some(t=>t.model==='NACHT'))
  assert(![...sim.blocks.values()].some(t=>t.hidden))
})
test('priority, conflicting departures, manual switch and expiry',()=>{
  const {t,sim}=bench()
  const q=new Train(2,t.line,t.index,t.dir)
  q.platform=loop;q.priority=true
  sim.trains.push(q);sim.platforms.get(q.from).set(loop,q)
  const alt=t.from.edges.find(e=>e!==t.link)
  sim.setSwitch(t.from,alt)
  soak(sim,2)
  assert.equal(t.status,'switch');assert.equal(q.status,'switch')
  assert.equal(sim.signal(t.link,t.from),0)
  sim.setSwitch(t.from)
  soak(sim,2)
  assert(q.departed&&!t.departed)
  assert.equal(t.status,'red')
  sim.setSwitch(t.from,alt)
  soak(sim,363)
  assert(sim.switches.size===0&&t.meters>1)
})
test('overnight depot moves, watched train and morning restart',()=>{
  const sim=quiet()
  sim.weather.set(.5)
  sim.watching=sim.initial
  for(let i=0;i<6000;i++)sim.update(2)
  assert(sim.running.length<45)
  assert(!sim.initial.hidden)
  assert(sim.running.some(t=>t.model==='CARGO'))
  assert.equal(sim.running.filter(t=>t.model==='NACHT').length,4)
  for(const t of sim.trains.filter(t=>t.hidden)){
    assert(t.atStation&&t.occupied.length===0&&!t.entering&&!t.leaving)
    assert(!Array.from(sim.platforms.get(t.from).values()).includes(t))
  }
  sim.weather.set(7.6)
  for(let i=0;i<1600;i++)sim.update(2)
  assert(sim.running.length>=320)
  assert(sim.running.every(t=>t.model!=='NACHT'))
})
test('regional electrification and working to a reverse number',()=>{
  const sim=quiet()
  const zw=s.ZH.edges.find(e=>e.other(s.ZH)===s.GN)
  assert(!zw.wired&&zw.mode==='double')
  assert(!sim.incident('wire',zw,false))
  assert(net.services.find(l=>l.series===18900).electric)
  const t=sim.initial
  const row=sim.board(t.to,100).find(r=>r.train===t)
  assert.equal(row.number,t.numberIn(-t.dir))
  assert.equal(row.dir,-t.dir)
  const departure=departures(sim,t.to,100).find(d=>d.number===row.number)
  assert.equal(departure.dir,t.line.links[t.dir>0?t.line.links.length-1:0].port(t.to))
  assert.equal(row.to,t.origin)
  assert(t.number!==row.number)
})
test('hold and release keeping the platform occupied',()=>{
  const {sim,t}=bench()
  t.hold=true
  soak(sim,65)
  assert(t.status==='hold'&&t.delay>64.5&&t.meters===0)
  t.hold=false
  soak(sim,51)
  assert(t.pos>53&&t.speed>0&&!sim.platforms.get(t.from).has(t.platform))
  assert.equal(sim.blocks.get(t.link.blockKey(t.from,0)),t)
})
test('recoverable faults, speed restrictions, turnback, platform change',()=>{
  for(const f of Object.keys(incidents)){
    if(f==='bridge')continue
    const {sim,t}=bench(2700,'ASS')
    const issue=sim.incident(f,t.link,false)
    assert.equal(issue.type,f)
    assert(!sim.incident(f,t.link))
    const original=t.link
    soak(sim,40)
    if(f==='turn')assert(t.dir===-1&&t.trips===1&&t.link!==original)
    else if(f==='change'){
      soak(sim,120)
      assert(Math.abs(t.entry)===loop||t.from===s.ASD&&Math.abs(t.platform)===loop)
    }else if(incidents[f][3]===0)assert(t.status==='fault'&&t.pos===0)
    else assert(t.kmh<=incidents[f][3]+1)
    assert(sim.issues.includes(issue))
    soak(sim,Math.ceil(issue.end-sim.elapsed)+2)
    assert(!sim.faultFor.has(original)&&sim.issues.length===0)
  }
})
test('lift starts after the train clears, locks both directions and closes before release',()=>{
  const {sim,t}=bench(2200,'ZWD')
  const link=t.link
  assert.equal(link.code,'ZWD–DDR')
  assert(!sim.incident('bridge',link))
  link.bridges.push([164,238])
  soak(sim,10)
  assert(t.departed)
  const issue=sim.incident('bridge',link)
  assert.equal(issue.openedAt,undefined)
  assert.equal(sim.signal(link,link.a),0)
  const q=new Train(2,t.line,t.index,t.dir)
  sim.trains.push(q)
  for(let i=0;i<420&&issue.openedAt===undefined;i++){
    sim.update(1)
    if(t.link===link&&t.departed)assert.equal(issue.openedAt,undefined)
    assert(!q.departed)
  }
  assert(issue.openedAt>10)
  assert.equal(sim.signal(link,link.b),0)
  soak(sim,120)
  assert(!q.departed&&sim.issues.includes(issue))
  soak(sim,19)
  assert(q.departed&&!sim.issues.includes(issue))
  link.bridges.length=0
})
test('weather transitions, clock wrapping, fog interval and speed cap',()=>{
  const w=new Weather();w.auto=false
  for(const mode of Object.keys(climates)){
    w.set(23.999,mode,true)
    w.update(4)
    assert(w.hour<.01&&w.day===0&&w.nightTrain)
    assert.equal(w.factor,climates[mode].speed)
  }
  w.set(3.29,'fog',true)
  assert(w.odd)
  w.set(4,'sun',true)
  assert(!w.odd)
  assert.equal(clock(86465),'00:01')
  const {sim,t}=bench()
  sim.weather.set(10,'snow',true)
  soak(sim,60)
  assert(t.kmh<=140*climates.snow.speed+1)
})
test('outlook survives midnight, partial ticks and lightning',()=>{
  const w=new Weather()
  w.set(23.997,'storm',true)
  const state=w.rng.state,due=w.due
  const sampled=w.outlook.slice(0,8)
  assert.equal(w.rng.state,state)
  const predictions=sampled.map(f=>w.forecastFactor(due+f.start+.1))
  let time=0
  for(const [i,f]of sampled.entries()){
    const at=due+f.start+.1
    while(time<at){
      const dt=Math.min(1.25,at-time)
      w.update(dt);time+=dt
    }
    assert.equal(w.mode,f.mode)
    assert.equal(w.factor,predictions[i])
    assert(Math.abs(w.due-(f.end-f.start-.1))<.000001)
  }
  assert(w.lightning>0)
  w.auto=false
  const mode=w.mode
  w.update(36000)
  assert.equal(w.mode,mode)
  assert.equal(w.forecastFactor(18000),w.factor)
})
test('pass-throughs, passenger calls and real board changes',()=>{
  const {sim,t}=bench()
  assert.equal(t.next,s.ASA)
  const eta=sim.board(s.ASA)[0].wait
  soak(sim,95)
  assert(sim.board(s.ASA)[0].wait<eta-60)
  for(let i=0;i<420&&!t.stops;i++)sim.update(1)
  assert.equal(t.lastCalled,s.ASA)
  assert(t.calling)
  assert.equal(t.next,s.UT)
})
test('single-track working and turnarounds',()=>{
  const {sim,t}=bench(37200,'HLGH')
  const q=new Train(2,t.line,1,-1)
  q.platform=-lane
  sim.trains.push(q)
  sim.platforms.get(q.from).set(q.platform,q)
  const link=t.link
  assert.equal(link.mode,'single')
  for(let j=0;j<420;j++){
    sim.update(1)
    assert(!(t.link===link&&q.link===link&&t.departed&&q.departed))
  }
  assert(t.stops&&q.stops)
  assert(t.meters>1&&q.meters>1)
})
if(benelux){
  test('Benelux coverage, traffic side and the three cross-border corridors',()=>{
    const counts={NL:398,BE:555,LU:66,DE:8,FR:3}
    for(const [country,n]of Object.entries(counts))assert.equal(net.stations.filter(st=>st.country===country).length,n)
    for(const [from,to,hand] of [
      ['ASD','ASDM',1],['BFN','BFCV',-1],['BFBN','BFBCO',-1],
      ['LBSR','LUX',-1],['LUX','LCH',1],['BNDK','BDPB',-1],['BFVS','EDN',-1]]){
      const e=s[from].edges.find(e=>e.other(s[from])===s[to])
      assert.equal(e.handed,hand,from+' '+to)
    }
    const route=series=>net.services.find(l=>l.series===series)
    assert.equal(route(18900).nodes.at(-1),s.BFL)
    assert.equal(route(9200).nodes.at(-1),s.BFBMZ)
    assert(s.LUX.services.some(l=>l.nodes.includes(s.BFL)))
    assert(s.LUX.services.some(l=>l.nodes.includes(s.BFNR)))
  })
  test('Belgian and Dutch GTFS/IFF reference numbers, direction and repeated stops',()=>{
    const {t}=bench(9500,'LLS',1)
    assert.equal(t.number,'ECD 9528')
    assert.equal(t.referenceAt(s.BFN,1),'11:37')
    assert.equal(t.referenceAt(s.BFBCL,1),'')
    assert.equal(t.numberIn(-1),'ECD 9523')
    assert.equal(t.referenceAt(s.BFBCL,-1),'06:53')
    const {t:ring}=bench(100008,'BFDR')
    const visits=ring.line.nodes.flatMap((st,i)=>st===s.BFJT?[ring.referenceAt(st,1,i)]:[])
    assert.deepEqual(visits,['08:43','09:22'])
    const {t:local}=bench(100072,'BFN')
    assert.equal(local.referenceAt(s.BFWE,1),'09:24')
    assert.equal(local.referenceAt(s.BFWE,-1),'')
    assert(local.referenceAt(s.BBUDA,1)&&local.referenceAt(s.BFBCK,1))
    const {t:cfl}=bench(100097,'LUX')
    assert.equal(cfl.number,'RB 4808')
    assert.equal(cfl.referenceAt(s.LWB,1),'09:24')
  })
  test('S10 passengers distinguish the two visits to Jette',()=>{
    const {sim,t}=bench(100008,'BFDR')
    const run=sim.forecast(t).next().value
    const [a,b]=run.schedule.filter(q=>q.st===s.BFJT)
    const leg={run,from:b,to:run.schedule.at(-1)}
    const p=new Passenger(sim)
    p.start({legs:[leg]})
    // Moving a mock train by hand skips the dispatcher's arrival hook.
    // Give both visits an open-door dwell, then test the closing interval.
    t.waitUntil=sim.elapsed+20
    t.index=a.index;t.lastCalled=s.BFJT;p.check()
    assert(!missed(leg)&&!p.boarded)
    t.index=b.index;p.check()
    assert(p.boarded)
    assert(!missed(leg,sim))
    t.waitUntil=sim.elapsed+.1
    assert(missed(leg,sim))
    t.departed=true
    assert(missed(leg))
  })
  test('Schaerbeek reversing diagrams cannot occupy the last through road',()=>{
    const {sim,t}=bench(100075,'BFBN',-1)
    const station=s.BFSR,bays=sim.platforms.get(station)
    assert.equal(t.target,station)
    assert(!sim.short(t.link,t))
    const train=new Train(2,t.line,t.index,t.dir)
    const slot=sim.choice(train,station,train.link,false)
    assert.equal(Math.abs(slot),loop)
    bays.set(slot,train)
    assert.equal(sim.choice(t,station,t.link,false),0)
    const through=bench(100020,'BFBN',-1).t
    assert.equal(through.target,station)
    assert.equal(Math.abs(sim.choice(through,station,through.link,true)),lane)
  })
  test('BFSR turnback queue waits south of the short Brussels tunnel sections',()=>{
    const {sim,t}=bench(100075,'BANDL',-1)
    assert.equal(t.target,s.BFBMZ)
    const first=new Train(2,t.line,t.line.nodes.indexOf(s.BFBCL),-1)
    sim.trains.push(first)
    assert.equal(sim.choice(t,t.target,t.link,true),0)
    // A through path remains open while the opposing departure is trapped.
    const through=bench(100020,'BFBCK',1).t
    assert.equal(through.target,s.BFBMZ)
    assert(sim.choice(through,through.target,through.link,true))
    first.index=0;first.dir=1
    assert.equal(sim.choice(t,t.target,t.link,true),0)
    first.departed=true
    assert(sim.choice(t,t.target,t.link,true))
  })
}
test('published weekday timetable and Saturday seaside supplement',()=>{
  const b=almanac(net)
  const wkday=b.entries.filter(e=>!e.weekend)
  assert.equal(wkday.length,benelux?10828:6340)
  assert.equal(b.entries.length,benelux?10854:6340)
  assert.equal(wkday.reduce((k,e)=>k+e.calls.length,0),benelux?118679:60426)
  for(const e of b.entries){
    assert(e.number>0&&e.calls.length>1&&e.start>=0)
    let prev=0
    for(const c of e.calls){
      assert(c.st&&c.a>=prev&&c.a<=c.d&&[0,1,2].includes(c.rule))
      prev=c.d
    }
  }
  const sim=quiet()
  let n=0
  for(const t of sim.trains)for(const dir of [1,-1]){
    if(!t.profile(dir))continue
    const e=b.match(t,dir)
    assert(e&&e.kind===t.line.category&&e.number===t.profile(dir)[0],t.numberIn(dir))
    n++
  }
  assert.equal(n,benelux?1247:656)
  assert.equal(b.find('S43 18922').length,1)
  assert.equal(b.find('421').length,benelux?2:1)
  const direct=b.find('ECD 9523')[0]
  assert(direct.calls.some(c=>c.st===s.RTD&&direct.start+c.d===501))
  if(benelux){
    assert(direct.calls.some(c=>c.st===s.BFBCL&&direct.start+c.d===413))
    assert(b.at(s.BLZS).length===26&&b.at(s.BLZS).every(c=>c.entry.weekend))
  }
})
test('platform inventory, island partition and public assignments',()=>{
  const b=almanac(net)
  let tracks=0,assignments=0
  for(const st of net.stations){
    const info=layout(st)
    assert(info.tracks.length>0&&info.regular.length>0)
    tracks+=info.tracks.length
    if(info.groups.length)assert.deepEqual(info.groups.flat().sort(),info.tracks.slice().sort(),st.code)
    assert.equal(new Set(info.tracks).size,info.tracks.length)
  }
  for(const e of b.entries)for(const [i,c]of e.calls.entries()){
    const info=layout(c.st)
    if(e.tracks[i])assignments++
    for(const k of trackParts(e.tracks[i]))assert(info.regular.includes(k),c.st.code+' '+k)
  }
  assert.equal(tracks,benelux?2771:1012)
  assert.equal(assignments,benelux?118546:60204)
  assert.deepEqual(layout(s.ASD).groups,[['1','2'],['4','5'],['7','8'],['10','11'],['13','14'],['15']])
  assert.equal(layout(s.UT).tracks.length,16)
  assert.deepEqual(layout(s.ES).roads,['1','2','3','4a','4b'])
  if(benelux){
    for(const code of ['DAW','DHZ','RSD'])assert(b.at(s[code]).every(r=>r.entry.tracks[r.i]))
    assert.equal(b.find('ICE 310')[0].tracks[0],'9')
  }
  assert(!layout(s.ASD).regular.includes('13'))
  if(benelux){
    assert.equal(layout(s.BFBMZ).tracks.length,22)
    assert.equal(layout(s.LUX).tracks.length,13)
    assert.deepEqual(layout(s.LBT).tracks,['1','2','3','5','7'])
    assert.deepEqual(layout(s.LRD).tracks,['1','2','3','4','7'])
    assert.deepEqual(layout(s.LOE).tracks,['4','5'])
    assert.deepEqual(layout(s.LWB).unknown,['3'])
    assert.deepEqual(trackParts('4 E–H'),['4'])
    assert.equal(b.find('TGV 2864')[0].tracks[0],'14')
    assert.equal(b.at(s.LUX).filter(r=>r.entry.tracks[r.i]==='4 E–H').length,72)
    assert.equal(b.at(s.LUX).filter(r=>!r.entry.tracks[r.i]).length,8)
    assert.deepEqual(layout(s.FLE).groups,[['43','45'],['44','46']])
    assert.deepEqual(layout(s.DAH).tracks,['1','2','3','6','7','8','9'])
  }
  const ams=b.find('IC 2731')[0]
  assert.equal(ams.tracks[4],'4b')
  assert.equal(ams.tracks[6],'18')
})
test('manual receiving road, clearance lock, 24 s exchange, tail release',()=>{
  const sim=quiet(),st=s.ASD,t=sim.trains.find(t=>t.publicId===7423),p=sim.tracks
  assert.equal(t.next,st)
  assert.equal(published(t,st),'2b')
  assert.equal(trackFor(sim,st,sim.initial),'4b')
  assert.match(p.command(t,st,'4'),/正在使用/)
  assert.match(p.command(t,st,'29'),/未列入/)
  p.command(t,st,'5')
  assert.equal(p.requested(t,st),'5')
  assert.equal(trackFor(sim,st,t),'5')
  let reserved=false,arrived=false
  for(let i=0;i<400;i++){
    sim.update(1)
    const list=[...p.at(st).values()].map(v=>v.track).filter(Boolean)
    assert.equal(new Set(list).size,list.length)
    if(!reserved&&t.hasEntry&&t.target===st){
      assert.match(p.command(t,st,'7'),/进路已预留/)
      reserved=true
    }
    if(!arrived&&t.calling&&t.from===st){
      assert(p.at(st).get(t).manual)
      assert.equal(p.at(st).get(t).track,'5')
      assert.equal(p.exchange(t,st),24)
      assert(t.waitUntil-sim.elapsed>58)
      arrived=true
    }
    if(arrived&&!p.at(st).has(t))break
  }
  assert(reserved&&arrived&&!p.at(st).has(t))
})
test('international through calls, two sets of train numbers and the London time zone',()=>{
  const b=almanac(net),all=b.entries.filter(international)
  assert.equal(all.length,benelux?1138:375)
  assert.equal(destination(b.find('EuroCity 9222')[0]),'Bruxelles-Midi')
  assert.equal(origin(b.find('DB ICE 140')[0]),'Berlin Südkreuz')
  assert.equal(destination(b.find('NJ 421')[0]),'Innsbruck Hbf')
  assert.equal(destination(b.find('Eurostar 9133')[0]),'London St. Pancras Int.')
  assert.equal(destination(b.find('RB51 20261')[0]),'Dortmund Hbf')
  for(const e of all){
    const points=[...e.before,...e.calls.map(q=>({name:q.st.name,a:e.start+q.a,d:e.start+q.d})),...e.after]
    let time=0
    for(const {name,a,d} of points){
      const tz=name.startsWith('London')?60:0
      assert(name&&!/^[A-Z]{2,7}$/.test(name)&&a<=d&&a+tz>=time,e.kind+' '+e.number+' at '+name)
      time=d+tz
    }
    if(e.alias)assert(b.find(e.kind+' '+e.alias).includes(e))
  }
  if(!benelux)return
  assert.equal(destination(b.find('DB 11')[0]),'Frankfurt(Main)Hbf')
  assert.equal(destination(b.find('SNCF 9812')[0]),'Montpellier Saint-Roch')
  assert.equal(b.find('TGV 2800')[0].number,2801)
  assert.equal(b.find('TER 88501')[0].number,88500)
  assert.equal(b.find('RE13 20061')[0].calls[1].st,s.DKN)
  const est=b.find('Eurostar 9435')[0]
  assert.equal(origin(est),'Paris Nord')
  assert.equal(destination(est),'Dortmund Hbf')
  assert.equal(est.calls.at(-1).st,s.DAH)
  assert.equal(net.links.filter(e=>e.quad).length,5)
  for(const e of net.links.filter(e=>e.quad)){
    const keys=[e.a,e.b].flatMap(st=>[lane,loop].map(k=>e.blockKey(st,0,k)))
    assert.equal(new Set(keys).size,4)
  }
})
test('Eurostar passenger restrictions survive turnback',()=>{
  const sim=quiet()
  const t=sim.trains.find(t=>[9328,9303].includes(t.publicId))
  const dir=t.publicId===9328?t.dir:-t.dir
  assert.equal(t.usage(s.RTD,dir),2)
  assert.equal(t.usage(s.RTD,-dir),1)
  sim.trains=[t]
  // With Belgium enabled a change at Antwerp is valid in either direction.
  for(const j of [...journeys(sim,s.ASD,s.RTD),...journeys(sim,s.RTD,s.ASD)]){
    assert(j.legs.length>1&&j.legs.every(l=>l.from.rule!==1&&l.to.rule!==2))
    assert.equal(j.legs[0].to.st.country,'BE')
  }
  if(benelux)assert(journeys(sim,s.ASD,s.BFN).length)
})
test('night trains use timed depot moves, public stopping rules and no phantom return',()=>{
  const book=almanac(net)
  const overnight=book.entries.filter(e=>e.kind==='NJ'||e.kind==='ES')
  assert.equal(overnight.length,benelux?7:6)
  for(const entry of overnight){
    const sim=quiet()
    const t=sim.trains.find(t=>t.duties.includes(entry))
    assert(t.sleeper&&t.hidden)
    const start=entry.reference[1]
    sim.weather.set(start/60-.05)
    sim.update(.5)
    assert(t.hidden)
    sim.weather.set(start/60-80/3600)
    sim.update(1)
    assert.equal(t.publicId,entry.number)
    for(let j=0;j<720&&t.hidden;j++)sim.update(2)
    assert(!t.hidden&&t.calling,t.number)
    const runs=Array.from(sim.forecast(t))
    assert.equal(runs.length,1)
    const calls=runs[0].schedule
    assert.deepEqual(calls.map(c=>[c.st.code,c.rule]),entry.calls.map(c=>[c.st.code,c.rule]))
    if(entry.number===401&&benelux)assert(t.line.nodes.includes(s.RSD)&&!t.line.nodes.includes(s.BNDK))
    assert.equal(sim.summon(entry),undefined)
    sim.watching=t
    let alight=false
    sim.onAlight=q=>{
      if(q===t){assert(q.finished&&q.calling&&q.from===entry.calls.at(-1).st);alight=true}
    }
    // Starting from an occupied platform, exercise one terminal operation
    // with the real block signalling and a selected train.
    if(entry.number!==421)continue
    for(let j=0;j<3550&&!t.hidden;j++)sim.update(2)
    assert(alight&&t.trips===1&&t.hidden)
    // After a depot return the duty can be reset to its origin, and the
    // vacated platform may already have been reallocated in this step.
    assert.equal(t.occupied.length,0)
    for(const bays of sim.platforms.values())for(const owner of bays.values())assert.notEqual(t,owner)
  }
})
paTests(test,net)
crossingTests(test,net,quiet)
console.log(count+' suites passed.')

