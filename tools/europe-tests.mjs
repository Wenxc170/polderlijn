// Regression tests for the actual European pack, with the same Network,
// timetable wheel, vehicle physics, signalling and announcements as the page.
// Node 22.18+. No browser, timetable downloads, or network access needed.
import assert from 'node:assert/strict'
import {Network,lane,loop} from '../src/core/network.ts'
import {Simulation,Train} from '../src/core/sim.ts'
import {almanac} from '../src/core/almanac.ts'
import {working} from '../src/core/working.ts'
import {TrainClock} from '../src/core/clockwork.ts'
import {layout,deckRoads,boardRoads,reachable,entryFloor,publicTrack} from '../src/core/platforms.ts'
import {hubWings,hubScale} from '../src/core/hubScale.ts'
import {BroadcastPlanner,approaching} from '../src/core/broadcasts.ts'
import {doorPhase} from '../src/world/boarding.ts'
import {classes,orders,closed,LimitMap} from '../src/view/limitMap.ts'
import {livery} from '../src/core/identity.ts'
import {dist2,KM,clock,Rng} from '../src/core/math.ts'
import {secondsPerTick} from '../src/core/weather.ts'
import {stock} from '../src/data/services.ts'
import {speedSource} from '../src/data/speeds.ts'
import {trackDetails} from '../src/data/region.ts'
import {banks,diagram} from '../src/view/controlChart.ts'
import {Reliability,profile,observations,exposure} from '../src/core/reliability.ts'

const net=new Network(),s=net.byCode,book=almanac(net),all=book.entries
const byId=new Map(all.map(e=>[e.id,e]))
const line=e=>working(net,[],e).line
const sheet=id=>byId.get(id)
let tests=0,index=0
const selected=process.env.EU_TESTS?.split(',').map(Number)
function test(title,fn){
  index++
  if(selected&&!selected.includes(index))return
  try{fn()}catch(err){console.error('FAILED',title);throw err}
  tests++;console.log('ok EU',index,title)
}
function quiet(entries){
  // Restrict only the test's traffic source. Keep the full physical network
  // and normal day wheel. A seek is only performed at the start of a run.
  book.entries=entries
  const sim=new Simulation(net)
  sim.events=sim.weather.auto=false
  return sim
}
function vicinity(codes,km=39){
  const sites=codes.split(' ').map(k=>s[k])
  return all.filter(e=>e.calls.some(c=>sites.some(p=>dist2(p,c.st)<(KM*km)**2)))
}

test('station census, distinct layouts and active service identifiers',()=>{
  const counts={}
  for(const st of net.stations)counts[st.country]=(counts[st.country]||0)+1
  assert.deepEqual(counts,{NL:398,BE:555,LU:66,DE:6160,FR:3,AT:11,CH:16})
  assert.equal(byId.size,all.length)
  assert.equal(all.length,52136)
  assert.equal(secondsPerTick*KM,1000)
  for(const code of ['ASD','UT','RTD','BFBMZ','LUX','DBHBF','DMH','DFF']){
    const list=layout(s[code]).tracks
    assert(list.length>=10&&new Set(list).size===list.length,code)
  }
  assert(s.RTD.groups.length>=2&&s.UT.groups.length>=2)
  assert.equal(s.BFBCL.groups.reduce((n,g)=>n+g.lanes.length,0),6)
  assert(s.DBHBF.lower?.below)
  for(const [n,codes] of [[6,'DKK LEDN SHL HT'],[8,'GVC AH ZL LUX BFGSP BFCV DRM DHB'],
    [10,'DLL'],[12,'DHHB DKD DHH DEE DEDO DEDG DRK DNN BFBMZ BFBN']]){
    for(const key of codes.split(' ')){
      const st=s[key]
      assert.equal(hubScale(st,layout(st).roads.length).physical,n,key)
    }
  }
  assert(s.DHHB.lower.below&&s.DLL.lower.below)
  assert.equal(s.DLL.lower.lanes.length,2)
  assert.deepEqual(boardRoads(s.DLL.lower),['1','2'])
  assert(s.DEDDP.deck&&s.DEDDP.lower.below)
  assert(s.DTCP.deck&&s.DTCP.y-s.DTCP.ground>5)
  assert.equal(layout(s.XCHBS).tracks.length,22)
  assert(!layout(s.XCHBS).tracks.includes('17'))
  assert.deepEqual(layout(s.XATSG).tracks,'123456789'.split(''))
  assert(s.DHHB.wing.annex&&s.DLL.wing.annex)
  assert.deepEqual(deckRoads(s.DVD),['5','8'])
  assert.deepEqual(deckRoads(s.DVD.lower),['1','4'])
  const visits=new Map()
  for(const e of all)if(!e.weekend)e.calls.forEach(({st},i)=>{
    if(!hubWings.has(st.code))return
    const floor=entryFloor(st,e,i)
    visits.set(floor,(visits.get(floor)||0)+1)
  })
  for(const code of hubWings){
    const st=s[code]
    assert(st.groups.length>1,code)
    for(const q of st.groups){
      assert((visits.get(q)||0)>=40,code+q.bankSuffix+' has no regular traffic')
      if(q.annex)assert.equal(q.y,st.y,code)
    }
    assert.deepEqual(st.groups.flatMap(boardRoads).sort(),layout(st).regular.slice().sort(),code)
    assert.deepEqual(banks(st).flatMap(b=>b.tracks).sort(),layout(st).roads.slice().sort(),code)
  }
})

test('every journey, including repeated stops, has the advertised call mask and no concealed reversal',()=>{
  let calls=0,through=0
  const cache=new Map()
  for(const e of all){
    let l=cache.get(e.group)
    if(!l){l=line(e);cache.set(e.group,l)}
    const p=new TrainClock(l,e,e.reference[1]*60)
    let j=0
    for(let i=0;i<l.nodes.length;i++){
      const st=l.nodes[i],a=l.links[i-1],b=l.links[i],mark=p.marks[i]
      if(l.calls[i]){
        const expected=e.calls[j++]
        if(entryFloor(st,e,j-1)!==(a||b).floor(st)||a&&b&&a.floor(st)!==b.floor(st))
          throw Error('Forecast uses another bank '+e.id+' '+st.code)
        if((a||b).floor(st).passOnly)throw Error('Call on unplatformed track '+e.id+' '+st.code)
        if(!mark||expected.st!==st||mark.index!==i||!Number.isFinite(mark.a+mark.d)||mark.a>mark.d)
          throw Error('Invalid call '+e.id+' '+i+' '+st.code)
        calls++
      }else{
        if(mark||!a||!b||a.port(st)===b.port(st)||a.floor(st)!==b.floor(st))
          throw Error('False stop or reversal '+e.id+' '+i+' '+st.code)
        through++
      }
    }
    if(j!==e.calls.length||p.calls.length!==j)throw Error('Missing call '+e.id)
  }
  // Both Wolfenbüttel and Salzgitter trains share the first junction.
  assert(!s.DHWOH.edges.some(e=>e.other(s.DHWOH)===s.QJ083))
  assert.deepEqual(s.QJ085.edges.map(e=>e.other(s.QJ085).code).sort(),['DHST','DHWOH','QJ083'])
  assert.deepEqual(s.DBFBB.edges.map(e=>e.other(s.DBFBB).code).filter(k=>k==='DBGA'||k==='QJ019'||k==='QJ804'),['QJ804'])
  assert.deepEqual(s.QJ804.edges.map(e=>e.other(s.QJ804).code).sort(),['DBFBB','QJ019','QJ805'])
  // The one non-stop Hemboog service previously used a disjoint chord.
  const night=line(all.find(e=>e.number===4117&&e.calls.some(c=>c.st===s.ZD)))
  const i=night.nodes.indexOf(s.ASS)
  assert(i>0&&!night.calls[i])
  assert.equal(night.links[i].floor(s.ASS),s.ASS.wing)
  assert.deepEqual([cache.size,calls,through],[7972,691387,275930])
})

test('through roads and public platform numbers match the actual decks',()=>{
  for(const st of [s.DBHBF,s.BFN,s.DVD,s.DEDDP]){
    const inventory=st.groups.flatMap(f=>deckRoads(f))
    assert.deepEqual(inventory.slice().sort(),layout(st).roads.slice().sort())
    const counts=new Map(st.groups.map(g=>[g,0]))
    for(const e of all){
      const k=e.calls.findIndex(c=>c.st===st)
      if(k<0)continue
      const l=line(e),i=l.nodes.indexOf(st),f=entryFloor(st,e,k)
      for(const link of [l.links[i-1],l.links[i]])if(link)assert.equal(link.floor(st),f,e.group)
      counts.set(f,counts.get(f)+1)
      const road=reachable(f,e.tracks[k],e.kind,e.number)
      if(road)assert(deckRoads(f,e.kind==='S').includes(publicTrack(road)),e.group+' '+road)
      if(st===s.BFN&&i>0&&i+1<l.nodes.length)assert.equal(f,st.lower,e.group)
      if(e.lineName==='S15'&&st===s.DBHBF)assert.equal(road,'22')
    }
    if(st===s.DEDDP)assert.deepEqual([...counts.values()],[251,144])
    if(st===s.BFN)assert.deepEqual([...counts.values()],[269,259,325])
    if(st===s.DBHBF)assert.deepEqual([...counts.values()],[1107,864])
  }
})

test('pure tram stops are absent, mixed stations keep rail service and pass-only points are operational',()=>{
  const sites=net.stations.filter(st=>st.tramLines)
  assert.equal(sites.length,133)
  assert.equal(net.links.length,net.routes.length)
  assert(all.every((e,i)=>e.id===i&&e.calls.every(c=>c.st&&!c.st.junction)))
  const seen=new Set()
  for(const runs of book.groups.values()){
    const e=runs[0],l=line(e)
    for(const st of l.nodes)if(st.junction&&!st.code.startsWith('QJ'))seen.add(st)
  }
  assert.equal(seen.size,48)
  assert(net.stations.every(st=>!st.junction&&!st.tram))
  assert(sites.every(st=>book.at(st).length&&st.approaches.length))
  assert.equal(all.filter(e=>e.op==='DB Regio · FEX').length,165)
  assert.equal(all.filter(e=>e.op==='City-Bahn Chemnitz · RB92').length,32)
  assert(!all.some(e=>/^(AVG · |KVV · |RegioTram Kassel · RT|City-Bahn Chemnitz · C\d)/.test(e.op)))
})

test('no DB through paths use the adjacent Karlsruhe street platforms',()=>{
  const separated='DZRY0 DZ1HW2 DZ251F DZCKZM DZDK9E DZBP1S DZ95IN DZ64EI'.split(' ')
  const platforms=new Set(separated.map(k=>s[k]))
  for(const k of separated)assert(!s[k],k)
  const cache=new Map()
  for(const e of all){
    if(!cache.has(e.group))cache.set(e.group,line(e))
    const l=cache.get(e.group)
    assert(!l.nodes.some(st=>platforms.has(st)),e.group)
  }
})

test('speed layer, vehicle limits, station approach, viaduct, tunnels and temporary orders',()=>{
  const e=s.HFD.edges.find(q=>q.other(s.HFD)===s.RTD)
  assert(e&&!e.quad&&e.mode==='fast')
  assert(Math.abs(e.length/KM-48.1)<.5)
  assert.deepEqual(e.zones.map(z=>z[1]),[130,200,300,220,160,100,65])
  assert.equal(e.speedAt(.6*e.length),300)
  assert.equal(e.speedAt(.9631*e.length),100)
  assert.deepEqual(e.tunnels.map(q=>q.name),['Ringvaartaquaduct','Groene Harttunnel','Rotterdam-Noordtunnel'])
  for(const tunnel of e.tunnels)assert(e.isUnderground((tunnel.a+tunnel.b)/2))
  assert(e.flyovers.some(([a,b])=>a<.65*e.length&&b>.755*e.length))
  assert(e.flyovers.some(([a,b])=>a<=.96*e.length&&b>=.966*e.length))
  assert(e.point(.963*e.length).y>6)
  const west=s.RTD.edges.filter(l=>l.port(s.RTD)===-1).map(l=>l.other(s.RTD).code)
  assert.deepEqual(west.sort(),['HFD','RTN','SDM'])
  assert(!classes.some(([, ,c])=>c===closed))
  assert.equal(classes.at(-1)[0],Infinity)
  const v=new LimitMap(),sim=quiet([sheet(1203)])
  const fixed=s.APN.edges.find(q=>q.other(s.APN)===s.BDG)
  assert(fixed.closed)
  assert.equal(v.limit({e:fixed,limit:140}),0)
  assert.equal(v.limit({e,limit:300}),300)
  assert.match(v.detail(),/区间限速/)
  assert.doesNotMatch(v.detail(),/HSL-Zuid/)
  assert(!orders(sim).has(e))
  sim.incident('works',e,false)
  assert.equal(orders(sim).get(e),40)
  sim.setFrequency('off');assert(!sim.events)
  sim.setFrequency('low');assert(sim.events&&sim.frequency==='low')
  assert(sim.due-sim.elapsed>=2100)
  sim.setFrequency('high');assert(sim.due-sim.elapsed<=440)
})

test('station-pair references, local speed limits and separate express tracks',()=>{
  const link=(a,b)=>s[a].edges.find(e=>e.other(s[a])===s[b])
  for(const [a,b,v,source]of [
    ['LKBN','LMKH',55,'CFL 1b'],['LUX','LPFK',90,'CFL 1'],['LBSR','LUX',130,'CFL 5'],
    ['DMKIS','DMSAF',230,'DB 5503'],['DMGRZ','DMOL',200,'DB 5503'],
    ['SHL','HFD',130,'机场接入'],['HFD','RTD',300,'高速线'],
    ['BFBMZ','BFBCK',50,'RINF 0060'],['BFBCL','BFBCO',50,'RINF 0030'],
    ['BFSR','BFBN',100,'RINF 0250'],['BFGSP','BFBMZ',160,'RINF 0503 · 2026 存档'],
    ['DFLIS','DFMT',300,'RINF · DB 2690'],['QJ172','QJ173',300,'RINF · DB 5919'],
    ['DMKIG','DNALB',300,'RINF · DB 5934'],['QJ065','QJ066',280,'RINF · DB 1733'],
    ['DBBRI','DBNAU',230,'RINF · DB 6100'],['DBBA','DBKDF',200,'RINF · DB 6135'],
    ['DBFA','DBOK',80,'RINF · DB 6020'],['DBFRI','DBORS',50,'RINF · DB 6032']
  ]){
    const e=link(a,b)
    assert.equal(e.limit,v,e.code)
    const ref=trackDetails.get(e.a.code+' '+e.b.code)
    assert(speedSource(e.a.code,e.b.code,ref?.[2],ref?.[3]).startsWith(source),e.code)
  }
  const city=link('LUX','LBSR')
  assert.deepEqual(city.zones.map(x=>x[1]),[130,60])
  const pair=link('DMKIS','DMSAF')
  assert(pair.quad&&pair.regionalLimit===160)
  assert(net.links.filter(e=>e.regionalLimit).length>=11)
  for(const link of net.links){
    let end=0
    for(const [fraction,limit]of link.zones||[]){
      assert(end<fraction&&fraction<=1&&limit<=link.limit&&limit>0,link.code)
      assert.equal(link.speedAt((end+fraction)*link.length/2),limit,link.code)
      end=fraction
    }
    if(link.zones)assert.equal(end,1)
  }
})

test('continental Eurostar, London, EuroCity, DB and NS retain distinct identities and priority classes',()=>{
  const stockOf=id=>new Train(id,line(sheet(id)),0,1)
  const red=stockOf(1203),blue=stockOf(4857),icd=stockOf(2)
  assert.equal(red.model,'PBKA');assert.equal(blue.model,'EUROSTAR')
  assert.notEqual(livery(sheet(1203)).bg,livery(sheet(4857)).bg)
  assert.notEqual(livery(sheet(1203)).bg,livery(all.find(e=>e.kind==='EC')).bg)
  assert.notEqual(livery(sheet(10730)).bg,livery(sheet(414)).bg)
  assert.equal(stock[red.model].max,300)
  assert(red.tier===stockOf(10730).tier&&red.tier>icd.tier&&icd.tier>stockOf(414).tier)
  assert(stockOf(414).tier>stockOf(20327).tier)
})

test('scheduled train speed envelopes in both directions at normal ticks and accelerated ticks',()=>{
  for(const [id,peak] of [[1203,300],[2,200],[844,200],[10730,300],[10760,300],[4857,300]]){
    const e=sheet(id),sim=quiet([e])
    sim.seek((e.reference[1]-1)/60)
    let top=0,previous=-1,finished=false,calls=0
    const end=(e.reference.at(-1)-e.reference[1]+4)*60
    const dt=id===2||id===10760?.25:1
    for(let i=0;i<end;i+=dt){
      sim.update(dt)
      const t=sim.day.active.get(e)
      if(!t||t.hidden)continue
      if(t.index!==previous){
        previous=t.index
        if(t.calling){
          calls++
          if(t.index)assert(Math.abs(t.callTime-t.clock.marks[t.index].a)<2,e.number+' missed '+t.from.code)
        }
      }
      if(t.departed){
        assert(t.kmh<=t.maxSpeed+1,e.number+' '+t.link.code+' running '+t.kmh+' on '+t.maxSpeed)
        top=Math.max(top,t.kmh)
      }
      if(t.calling&&t.from===t.to&&t.index===t.clock.calls.at(-1).index){
        assert(e.after.length?t.line.onward&&!t.finished:t.finished,e.number+' wrong end of diagram')
        finished=true;break
      }
    }
    assert(finished&&calls===e.calls.length,'incomplete '+e.number+' '+calls)
    assert.equal(top,peak,'peak '+e.number)
  }
})

test('the exhibition clock follows published arrivals and departures across speed changes',()=>{
  for(const id of [1210,126,20327]){
    const e=sheet(id),sim=quiet([e]),start=e.reference[1]-1
    sim.seek(start/60)
    const seen=new Set(),departed=new Set(),origin=sim.elapsed,life=sim.sceneTime
    let wall=0,done=false
    for(let i=0;wall*secondsPerTick<(e.reference.at(-1)-start+4)*60;i++){
      const pace=[1,.5,0,2,5,10][Math.floor(i/253)%6]
      const frame=1/15
      wall+=frame*pace
      sim.update(frame*pace*secondsPerTick)
      const time=sim.weather.clock
      assert(Math.abs(sim.elapsed-origin-(time-start*60))<.001)
      assert(Math.abs(sim.sceneTime-life-wall)<.001)
      const t=sim.day.active.get(e)
      if(!t||t.hidden)continue
      const k=t.clock.calls.findIndex(c=>c.index===t.index)
      if(k<0){assert(!t.calling);continue}
      const call=e.calls[k]
      assert.equal(t.from,call.st)
      if(t.calling&&!seen.has(k)){
        seen.add(k)
        if(k)assert(Math.abs(t.callTime-origin-(1+call.a-e.calls[0].d)*60)<.65,e.number+' arrival at '+call.st.code)
      }
      if(t.departed&&!departed.has(k)){
        departed.add(k)
        // A same-minute arrival and departure still include a door cycle.
        const slip=sim.elapsed-t.clock.calls[k].d
        assert(slip>=-.001&&slip<3.8,e.number+' departure at '+call.st.code+' '+slip)
        assert.equal(Math.floor(time/60),e.reference[k+1])
      }
      if(t.calling&&k===e.calls.length-1){
        assert(e.after.length?t.line.onward&&!t.finished:t.finished,e.number+' wrong end of diagram')
        done=true;break
      }
    }
    assert(done&&seen.size===e.calls.length&&departed.size===seen.size-1)
    if(id===1210)assert.deepEqual(e.reference,[9328,550,567,598,633,666])
  }
})

test('IC 2731 and 2733 at the morning peak with active competing traffic, doors and announcements',()=>{
  const sim=quiet(vicinity('ASD UT HT EHV MT'))
  const checks=[414,419].map(id=>({e:sheet(id),visits:[],through:[],planner:new BroadcastPlanner(),heard:[],last:-1}))
  sim.seek(8+25/60)
  for(let second=0;second<218*60;second++){
    sim.update(1)
    for(const c of checks){
      const t=sim.day.active.get(c.e)
      if(!t||t.hidden)continue
      const note=c.planner.poll({camera:{mode:'follow',train:t},net,sim},{speech:true,platformSpeech:true,pace:1},second)
      if(note&&note.stage==='arrival')c.heard.push(note.lines.map(q=>q.text).join(' '))
      if(t.index!==c.last){
        c.last=t.index
        if(t.calling){
          c.visits.push(t.from.code)
          if(t.index)assert(Math.abs(t.callTime-t.clock.marks[t.index].a)<2,t.number+' '+t.from.code)
        }else if(['BKL','MAS','UTZL'].includes(t.from.code)){
          c.through.push(t.from.code)
          assert.equal(t.next.code,'UT')
          assert(t.kmh>80,t.number+' slow at '+t.from.code)
        }
      }
      if(!t.calling)assert.equal(doorPhase(t,sim),0)
      if(!t.finished&&!t.calls(t.index+1)){
        assert(!approaching(t,1))
        if(t.remaining<56)assert(t.kmh>0,'unbooked halt '+t.number+' '+t.target.code)
      }
      if(t.finished)assert.equal(clock(sim.weather.clock),c.e.id===414?'11:30':'12:00')
    }
  }
  for(const c of checks){
    assert.deepEqual(c.visits,c.e.calls.map(v=>v.st.code))
    assert.deepEqual(c.through,['BKL','MAS','UTZL'])
    assert(c.heard.some(text=>text.includes('Utrecht Centraal')))
    assert(!c.heard.some(text=>/Breukelen|Maarssen|Zuilen/.test(text)))
  }
})

test('the Blijdorp curve remains clear for EST 9340 during the IC 3534 departure',()=>{
  const sim=quiet(vicinity('RTD',59)),e=sheet(1203)
  sim.seek(11+25/60)
  const seen=new Set(),locations=new Set()
  let max=0,other=false
  for(let i=0;i<29*60;i++){
    sim.update(1)
    const t=sim.day.active.get(e)
    if(sim.day.active.get(sheet(2024))?.from===s.RTD)other=true
    assert(t&&!t.hidden)
    assert.notEqual(t.status,'red','unexpected signal on '+t.link.code)
    if(t.calling)seen.add(t.from.code)
    if(t.from===s.HFD){
      assert(!t.calling&&t.next===s.RTD)
      for(const z of t.link.tunnels)if(t.pos>=z.a&&t.pos<=z.b)locations.add(z.name)
    }
    if(t.calling&&t.from===s.RTD)assert(Math.abs(t.callTime-t.clock.marks[t.index].a)<.01)
    max=Math.max(max,t.kmh)
  }
  assert(other)
  assert.deepEqual([...seen],['SHL','RTD'])
  assert.equal(locations.size,3)
  assert.equal(max,300)
})

test('single track between Memmingen and Dietmannsried clears after opposing non-stop trains',()=>{
  const sim=quiet(vicinity('DMGNB'))
  sim.seek(9+2/60)
  const passed=new Set()
  for(let i=0;i<197*60;i++){
    sim.update(1)
    for(const id of [20327,11548]){
      const t=sim.day.active.get(sheet(id))
      if(t&&!t.hidden&&t.from===s.DMGNB){
        passed.add(id)
        assert(t.departed&&!t.calling)
        if(t.pos<56)assert(t.kmh>0)
      }
    }
    if(i%30===0)for(const [edge,lock]of sim.directions){
      for(const t of lock.trains)assert(!t.finished&&!t.hidden&&t.line.links.lastIndexOf(edge)>=t.index,'stale lock '+edge.code)
    }
  }
  assert.equal(passed.size,2)
})
test('München Hbf keeps both approaches open in the morning peak',()=>{
  const sim=quiet(vicinity('DMH'))
  const throat=new Set('DMH DMHAB DMMDN DMMHG DML'.split(' '))
  const arrivals=new Set(),watch=[10939,11396,11128].map(sheet)
  const waiting=new Map(),pairs=new Set()
  sim.seek(8+10/60)
  for(let i=0;i<255*60;i++){
    sim.update(1)
    if(i%5)continue
    for(const e of watch){
      const t=sim.day.active.get(e)
      if(t?.calling&&t.from===s.DMH)arrivals.add(e.id)
    }
    for(const t of sim.running){
      if(t.departed&&t.link.regionalLimit){
        const side=Math.abs(t.platform)
        pairs.add(side)
        assert.equal(side,t.useLoop(t.index)?loop:lane,t.number)
        assert(t.kmh<=1+t.maxSpeed,t.number)
      }
      if(t.status!=='red'||!throat.has(t.from.code)||t.kmh>0){waiting.delete(t);continue}
      const start=waiting.get(t)??i
      assert(i-start<720,t.number+' blocked '+t.link.code)
      waiting.set(t,start)
    }
  }
  assert.deepEqual(arrivals,new Set(watch.map(e=>e.id)))
  assert.deepEqual(pairs,new Set([lane,loop]))
})
test('Frankfurt Südbahnhof protects the far-end switches and Niederrad clears both directions',()=>{
  const arrival=net.physical.find(e=>e.code==='DFFS–DFSP')
  const exits=net.physical.filter(e=>e.code==='DFFS–DFSTL')
  // Frankfurt Süd's second bank is an adjacent surface approach. Protect
  // the actual fan near Stresemannallee, independently of deck height.
  assert.equal(exits.length,2)
  assert(exits.every(e=>!e.floorA.tunnel))
  assert(exits.some(e=>e.extent(248)>10)&&arrival.turnoutEnd(s.DFFS)>=248)
  // The new Frankfurt fan separates earlier on both Stresemannallee
  // tracks. Measure the last conflict at 1 m intervals, independently of
  // the coarse rail index, instead of assuming a fixed 248 m turnout.
  for(const e of exits){
    let far=0
    for(const q of net.physical){
      if(q.main===e.main||q.a!==s.DFFS&&q.b!==s.DFFS||q.port(s.DFFS)!==e.portA)continue
      for(let x=125;x<e.length;x++){
        const p=e.point(x)
        for(let d=0;d<Math.min(685,q.length);d+=2){
          const at=q.a===s.DFFS?d:q.length-d,r=q.point(at)
          if(Math.abs(p.y-r.y)<6.6&&Math.hypot(p.x-r.x,p.z-r.z)<4.72+e.extent(x)+q.extent(at))far=x>far?x:far
        }
      }
    }
    assert(far>180&&e.turnoutEnd(s.DFFS)>=far,'unprotected switch at '+far)
  }
  const sim=quiet(vicinity('DFF'))
  sim.seek(4)
  const watch=new Set([11122,11438,11483,40256].map(sheet))
  for(let i=0;i<270*60&&watch.size;i++){
    sim.update(1)
    if(i%4)continue
    for(const e of watch){
      const t=sim.day.active.get(e)
      if(t?.from===s.DFF&&t.calling)watch.delete(e)
    }
  }
  assert.deepEqual([...watch].map(e=>e.number),[])
})
test('layered topology keeps separate buffers, reachability and independent route locks',()=>{
  const sim=quiet([sheet(1210)])
  for(const [st,ns]of [[s.BFN,[6,4,4]],[s.DBHBF,[4,2,8,1]],[s.DTS,[16,2]],
    [s.DFF,[25,4]],[s.DMH,[32,2]],[s.DHHB,[8,4]],[s.DAK,[6,2]],[s.DMP,[5,4]],[s.DMMDN,[2,2]],
    [s.DLL,[20,2]],[s.DEDDP,[4,2]],[s.DHH,[12]],[s.DKD,[16]],[s.DEDG,[12]],[s.DKK,[11]],[s.DVD,[2,2]],
    [s.BFBMZ,[22]],[s.BFBN,[12]],[s.BFBCL,[6]],[s.LUX,[13]],[s.SHL,[6]],[s.HT,[5]],[s.GVC,[12]],
    [s.ASD,[11]],[s.ASS,[6,2,2]],[s.ASDM,[2,2]],[s.UT,[16]],[s.RTD,[13]]]){
    const parts=banks(st)
    assert.deepEqual(parts.map(b=>b.tracks.length),ns)
    assert.deepEqual(parts.flatMap(b=>b.tracks).sort(),layout(st).roads.slice().sort())
    const sides=parts.map(b=>new Set(b.links.map(e=>e.port(st))).size)
    assert.deepEqual(sides,st===s.BFN?[1,1,2]:st===s.DBHBF?[2,2,2,1]:st===s.DAK?[1,1]:
      [s.DFF,s.DMH,s.DTS,s.DLL].includes(st)?[1,2]:st===s.GVC?[1]:parts.map(()=>2),st.code)
    if(st!==s.DBHBF){
      const actual=parts.flatMap(b=>b.links)
      const wanted=st.approaches.flatMap(e=>e.variants?[...e.variants.values()]:[e]).filter(e=>!e.floor(st).passOnly)
      assert.deepEqual(actual.map(e=>e.id).sort(),wanted.map(e=>e.id).sort(),st.code)
    }
    const svg=diagram({st,sim,live:true,moves:[],active:new Set()},false)
    assert(!svg.includes('NaN')&&!svg.includes('undefined'))
    assert.equal((svg.match(/data-bank=/g)||[]).length,parts.length)
    for(const b of parts)for(const e of b.links){
      assert.equal(sim.net.physical.find(v=>v.id===e.id),e)
      assert(b.tracks.every(k=>deckRoads(e.floor(st)).includes(k)))
      if(!b.local)assert(svg.includes('rail-switch-'+e.id+'"'))
    }
  }
  const [upper,mid,deep]=banks(s.BFN)
  for(const b of [upper,mid,deep])sim.setSwitch(s.BFN,b.links[0])
  assert.equal(sim.switches.size,3)
  assert.equal(sim.switchFor(s.BFN,mid.links[0]).link,mid.links[0])
  // A second approach to the same destination can join another bank
  // there. A direction lock must stop the opposite route, not its twin.
  const blocked=deep.links.find(e=>e.main!==deep.links[0].main)
  assert(blocked)
  assert.equal(sim.signal(blocked,s.BFN),0)
  sim.setSwitch(s.BFN)
  assert.equal(sim.switches.size,0)
  const [city,,low,s15]=banks(s.DBHBF)
  assert.deepEqual(s15.tracks,['22'])
  assert.deepEqual(s15.links.map(l=>l.other(s.DBHBF).code),['DBWED'])
  sim.setSwitch(s.DBHBF,low.links[0])
  assert(!sim.switchFor(s.DBHBF,city.links[0]))
  assert(!sim.switchFor(s.DBHBF,s15.links[0],{line:{category:'S'}}))
  sim.update(120)
  sim.setSwitch(s.DBHBF,city.links[0])
  sim.update(241)
  sim.update(.1)
  assert.equal(sim.switches.size,1)
  assert(sim.switches.has(s.DBHBF))
})
test('startup obeys braking curves even immediately before a falling junction speed limit',()=>{
  const sim=quiet(vicinity('DZ1GOP',12))
  sim.seek(7)
  let found=false,approach=false
  // Observe both sides of the 160 → 50 restriction, including the
  // approach from Passau under the revised traction profile.
  for(let i=0;i<480;i++){
    sim.update(.25)
    for(const t of sim.running)if(t.clock&&t.departed){
      if(t.from===s.DNPA&&t.target===s.QJ155)approach=true
      if(t.from===s.QJ155&&t.target===s.DZ1GOP){found=true;assert(t.kmh<=51)}
      assert(t.kmh<=t.maxSpeed+1,t.number+' at '+t.link.code)
    }
  }
  assert(approach&&found)
})
test('sleeping-car joins leave a usable route for early departures from rail hubs',()=>{
  for(const [hub,hour,mins,check] of [['DNN',4,115,[20962,38507,40065,48239]],['DKKO',4,90,[26320]],['DLH',22,113,[29559]]]){
    const sim=quiet(vicinity(hub,50))
    sim.seek(hour)
    const missed=new Set(check)
    for(let i=0;i<mins*60;i++){
      sim.update(1)
      for(const id of missed){
        const t=sim.day.active.get(sheet(id))
        if(t&&!t.hidden&&t.departed){
          assert(sim.elapsed-t.clock.depart<390,t.number+' waited for sleeping cars')
          missed.delete(id)
        }
      }
    }
    assert.equal(missed.size,0)
  }
})
test('historical exposure and origin delays are separate, with an off switch and no extra calls',()=>{
  const sim=quiet([sheet(1210)])
  assert.equal(sim.frequency,'real')
  sim.setFrequency('real')
  assert(sim.realistic)
  const data=observations
  assert.equal(Object.keys(data.de).length,17)
  assert.equal(data.nl.all.late,.03419)
  assert.equal(data.be.late,.0727)
  assert.equal(profile(s.DBHBF,'S'),data.de.BE.S)
  for(const area of Object.values(data.de))for(const p of [area.S,area.R,area.F]){
    assert(p.peak>0&&p.normal>0&&p.night>0&&p.fresh>0&&p.fresh<1)
    assert(p.start.every((v,i)=>v>=0&&v<1&&(!i||p.start[i-1]>=v)))
  }
  for(const [site,kind]of [[s.ASD,'IC'],[s.DBHBF,'S'],[s.DMH,'ICE'],[s.BFN,'IC']]){
    const r=new Reliability(),t={from:site,line:{category:kind}}
    for(let i=0;i<16000;i++)r.origin(t,i%24)
    const p=profile(site,kind)
    const expected=Array.from({length:24},(_,h)=>p.start[0]*exposure(site,h,p)).reduce((a,b)=>a+b)/24
    assert(Math.abs(r.inherited/16000-expected)<.012,site.code+' '+kind+' '+r.inherited/16000+' expected '+expected)
  }
  sim.setFrequency('off')
  sim.seek(9.1)
  sim.update(3600)
  assert(!sim.events&&!sim.issues.length&&!sim.reliability.fresh&&!sim.reliability.inherited)
})
test('Neuss lets Eurostar pass before the two-track section and Pasing releases S20',()=>{
  for(const [hub,km,hour,run,id,end,budget] of [
    ['DKM',34,15.5,99,10726,'DAH',90],
    ['DKM',34,11.9,120,10728,'DAH',90],
    ['DMP',20,5.9,70,42044,'DMHP',240]
  ]){
    const sim=quiet(vicinity(hub,km)),e=sheet(id)
    sim.seek(hour)
    let lag=Infinity
    for(let i=0;i<run*60;i++){
      sim.update(1)
      const t=sim.day.active.get(e)
      if(t&&!t.hidden&&t.from===s[end]&&t.calling){
        lag=sim.elapsed-t.clock.marks[t.index].a
        break
      }
    }
    assert(lag>=0&&lag<budget,e.reference[0]+' at '+end+' lag '+lag)
  }
})
test('Nürnberg dispatches both approaches under delayed evening turnbacks',()=>{
  const sim=quiet(vicinity('DNN',21)),seed=27
  sim.setFrequency('real')
  sim.seek(16.9)
  sim.reliability.starts=new Rng(960312+seed*43)
  sim.reliability.stops=new Rng(370258+seed*499)
  sim.reliability.faults=new Rng(700223+seed*331)
  const wing=new Set(),through=new Set()
  for(let i=0;i<223*60;i++){
    sim.update(1)
    if(i%15)continue
    for(const t of sim.trains){
      if(!t.clock||t.finished||t.from!==s.DNN)continue
      if(t.hidden){
        assert(sim.elapsed-t.clock.available<1200,'depot '+t.number)
        continue
      }
      if(!t.departed)assert(t.stalled<1200,'blocked '+t.number)
      else if(t.floor===s.DNN.wing)wing.add(t.target)
      else if(t.floor===s.DNN)through.add(t.target)
    }
  }
  for(const out of [s.DNDHF,s.DNNSE])assert(wing.has(out)&&through.has(out))
})
test('Kiel reserves an inbound route on the single line through Hassee',()=>{
  for(const seed of [25,31]){
    const sim=quiet(vicinity('DAK',19))
    sim.setFrequency('real')
    sim.seek(11.85)
    sim.reliability.starts=new Rng(960312+seed*43)
    sim.reliability.stops=new Rng(370258+seed*499)
    sim.reliability.faults=new Rng(700223+seed*331)
    for(let i=0;i<157*60;i++)sim.update(1)
    for(const t of sim.trains){
      if(t.hidden||t.finished||!t.clock)continue
      if([t.from,t.target].some(st=>st===s.DAK||st===s.DAKH))
        assert(t.stalled<900,'seed '+seed+' stalled '+t.number+' at '+t.from.code)
    }
  }
})
test('Houten islands, passing tracks and the Sprinter door side',()=>{
  const sim=quiet(vicinity('HTN',19))
  sim.seek(8.69)
  const stops=new Set(),fast=new Set()
  for(const st of [s.HTN,s.HTNC]){
    assert(st.deck)
    assert.equal(st.lanes.length,2)
    assert.equal(st.runningLanes.length,4)
    assert.equal(layout(st).tracks.length,2)
  }
  for(let i=0;i<65*60;i++){
    sim.update(1)
    for(const t of sim.running){
      if(t.hidden||!t.floor.centreIsland||t.pos>24)continue
      const st=t.floor,k=t.number+'@'+st.code
      if(t.calling){
        assert.equal(Math.abs(t.platform),lane,k)
        const side=doorPhase(t,sim)
        if(side){
          const dir=t.link.port(t.from)*(t.finished?-1:1)
          assert(side*dir*st.railOffset(t.platform)<0,k+' doors must face the island')
          stops.add(k)
        }
      }else if(!t.calls(t.index)&&t.line.fast){
        assert.equal(Math.abs(t.platform),loop,k)
        assert.equal(doorPhase(t,sim),0)
        fast.add(k)
      }
    }
  }
  for(const name of ['HTN','HTNC'])for(const set of [stops,fast])
    assert(Array.from(set).some(k=>k.endsWith('@'+name)),name)
})
book.entries=all
console.log(tests,'European suites passed.')

