import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {atPlatform,lateNotice,localVoices,nameClip,onBoard,outsideClip,stopName,voices,serviceNote,welcome} from '../src/core/announcements.ts'
import {BroadcastPlanner,approaching} from '../src/core/broadcasts.ts'
import {almanac} from '../src/core/almanac.ts'
import {working} from '../src/core/working.ts'
import {layout} from '../src/core/platforms.ts'
const banks=[...Object.keys(voices),'du','fx','nc',...Array.from('0123456789abcdefp',k=>'g'+k)]
const source=v=>readFileSync(new URL('../src/data/voices-'+v+'.json',import.meta.url),'utf8')

export function paTests(test,net){
  const s=net.byCode
  const train=(operator,seconds=0)=>({line:{operator},number:'105',delay:seconds})
  const keys=b=>b.lines.map(x=>x.voice)
  test('station board and onboard announcements are independent',()=>{
    const ns=train('NS')
    const next=onBoard(ns,s.DT),arrival=onBoard(ns,s.DT,true)
    const sprinter=onBoard({...ns,model:'SLT'},s.CPS)
    assert.deepEqual(sprinter.lines[0].clips,['nc:sprinter'])
    assert(!onBoard({...ns,model:'SLT'},s.DT).lines[0].clips.includes('nc:sprinter'))
    assert.equal(next.zone,'cabin')
    assert.equal(next.lines[0].text,'Dames en heren, het volgende station is Delft.')
    assert.equal(arrival.lines[0].text,'Station Delft.')
    assert.deepEqual(arrival.lines[0].clips,['nc:station','nc:DT'])
    for(const code of ['RTD','RTB']){
      const local={...ns,model:'SNG'}
      assert.deepEqual(onBoard(local,s[code]).lines[0].clips,['nc:next'+code])
      assert.deepEqual(onBoard(local,s[code],true).lines[0].clips,['nc:at'+code])
      assert.deepEqual(onBoard(ns,s[code]).lines[0].clips,['nc:address','nc:next'+code])
    }
    assert.equal(next.chime,'ns')
    const row={road:'4b',number:'IC 2731',headsign:s.MT.name,to:s.MT}
    const platform=atPlatform(s.ASD,row)
    assert.equal(platform.zone,'platform')
    assert.equal(platform.chime,'rotterdam')
    assert.equal(platform.lines[0].text,'Dames en heren, de Intercity naar Maastricht vertrekt zo meteen.')
    assert.deepEqual(platform.lines[0].clips,['du:classic','du:ic','nl:MT','du:soon'])
    const approachingTrain={next:s.ASD,departed:true,number:row.number}
    const entering=atPlatform(s.ASD,{...row,train:approachingTrain,wait:90,estimated:true})
    assert.match(entering.lines[0].text,/Maastricht komt zo aan\.$/)
    assert.equal(entering.lines[0].clips.at(-1),'du:enter')
    for(const t of [{status:'red'},{hold:true}]){
      const blocked=atPlatform(s.ASD,{...row,train:{...approachingTrain,...t},wait:90,estimated:true})
      assert.equal(blocked.lines[0].clips.at(-1),'du:expected')
    }
    const inbound=atPlatform(s.ASD,{...row,train:{...approachingTrain,number:'IC 2730',delay:600},wait:240,estimated:true})
    assert.equal(inbound.lines[0].clips.at(-1),'du:expected')
    const late=atPlatform(s.ASD,{...row,train:{delay:300},wait:120})
    assert.match(late.lines[0].text,/Maastricht heeft vertraging\.$/)
    assert.equal(late.lines[0].clips.at(-1),'du:late')
    assert.match(atPlatform(s.ASD,{...row,wait:600,estimated:true}).lines[0].text,/wordt hier verwacht\.$/)
    assert.match(atPlatform(s.ASD,{...row,wait:600,estimated:false}).lines[0].text,/staat voor u klaar\.$/)
    for(const road of ['1','11b','~1','5-6','','—']){
      assert.deepEqual(atPlatform(s.ASD,{...row,road}),platform)
    }
    const local=atPlatform(s.DT,{road:'4',number:'SPR 5019',headsign:s.DDR.name,to:s.DDR})
    assert.deepEqual(local.lines[0].clips,['du:classic','du:spr','nl:DDR','du:soon'])
    assert.equal(local.lines[0].text,'Dames en heren, de Sprinter naar Dordrecht vertrekt zo meteen.')
    assert.deepEqual(atPlatform(s.EHV,{number:'IC 2730',to:s.AMR,headsign:s.AMR.name}).lines[0].clips,
      ['du:classic','du:ic','nl:AMR','du:soon'])
    const direct=atPlatform(s.RTD,{...row,number:'ICD 1833'})
    assert.match(direct.lines[0].text,/Intercity direct naar Maastricht/)
    assert.equal(direct.lines[0].clips[1],'du:direct')
    assert.match(atPlatform(s.RTD,{...row,number:'ICE 125'}).lines[0].text,/ICE International naar Maastricht/)
    assert.match(atPlatform(s.RTD,{...row,number:'EC 9512'}).lines[0].text,/EuroCity naar Maastricht/)
    assert.match(atPlatform(s.RTD,{...row,number:'ECD 9552'}).lines[0].text,/Eurocity Direct naar Maastricht/)
    assert.match(atPlatform(s.RTD,{...row,number:'RE 18'}).lines[0].text,/sneltrein naar Maastricht/)
    assert.match(atPlatform(s.RTD,{...row,number:'RS 182'}).lines[0].text,/stoptrein naar Maastricht/)
  })
  if(s.BFBMZ)test('Brussels names, regional language, French chime and actual DB delay',()=>{
    const belgian=train('NMBS · SNCB')
    assert.deepEqual(keys(onBoard(belgian,s.BFN)),['vl'])
    assert.deepEqual(keys(onBoard(belgian,s.BFNR)),['fr'])
    assert.deepEqual(keys(onBoard(belgian,s.BREP)),['de'])
    const both=net.stations.filter(st=>st.bilingual)
    assert.equal(both.length,35)
    for(const st of both){
      assert.deepEqual(keys(onBoard(belgian,st)),['fr','vl'])
      assert.deepEqual(keys(atPlatform(st,{number:'IC 1',to:s.BFN,headsign:s.BFN.name})),['fr','vl'])
      assert.notEqual(nameClip(st,'fr'),nameClip(st,'vl'))
    }
    assert.equal(stopName(s.BFBMZ,'fr'),'Bruxelles-Midi')
    assert.equal(stopName(s.BFBMZ,'vl'),'Brussel-Zuid')
    assert.equal(stopName(s.BFN,'fr'),'Anvers-Central')
    assert.deepEqual(keys(onBoard(train('NS · NMBS'),s.BFBCL)),['fr','vl'])
    const sncf=onBoard(train('SNCF Voyageurs · TGV INOUI'),s.BFBMZ)
    assert.deepEqual(keys(sncf),['fr'])
    assert.equal(sncf.chime,'four')
    const type=(st,number,to)=>atPlatform(st,{number,to,headsign:to.name})
    assert.equal(type(s.FLE,'TGV 9809',s.BFBMZ).chime,'four')
    assert.equal(type(s.DAH,'ICE 10',s.BFL).chime,'db')
    assert.deepEqual(onBoard(train('NS International · DB'),s.DAH).lines[0].clips,['de:next','de:DAH'])
    assert.deepEqual(onBoard(train('DB'),s.MT,true,true).lines[0].clips,['de:arrive','de:MT','de:terminal'])
    assert.deepEqual(onBoard(train('SNCF · DB'),s.DAH).lines[0].clips,['fr:next','fr:DAH'])
    assert.equal(lateNotice(train('SNCF · DB',720)),undefined)
    assert.equal(serviceNote(train('SNCF · DB'),true),undefined)
    assert.equal(serviceNote(train('SNCF · DB'),false).lines[0].voice,'fr')
    assert.equal(serviceNote(train('DB Fernverkehr · ICE 11'),false).lines[0].clips[0],'de:halt')
    assert.equal(serviceNote(train('DB'),true).lines[0].clips[0],'de:luggage')
    assert.equal(serviceNote(train('SNCF'),false).lines[0].clips[0],'nc:halt')
    const item=type(s.BFBMZ,'IC 3729',s.BFN)
    assert.deepEqual(item.lines[0].clips,['fr:ic','fr:BFN','fr:soon'])
    assert.deepEqual(item.lines[1].clips,['du:belgianic','vl:BFN','du:soon'])
    assert.equal(item.lines[0].text,'Le train IC pour Anvers-Central va bientôt partir.')
    const route={road:'4',number:'ICE 11',headsign:'Frankfurt(Main)Hbf',to:s.DAH}
    const original=atPlatform(s.BFBMZ,route)
    assert.equal(original.stage,'departure')
    assert.deepEqual(original.lines.map(l=>l.clips.at(-2)),['fr@Frankfurt(Main)Hbf','nl@Frankfurt(Main)Hbf'])
    const airport={...route,headsign:'Frankfurt Flughafen Fernb'}
    assert.deepEqual(atPlatform(s.UT,airport).lines[0].clips,['du:hello','du:ice','nl@Frankfurt Flughafen Fernb','du:soon'])
    assert.deepEqual(atPlatform(s.UT,airport),atPlatform(s.UT,{...airport,road:'~1'}))
    assert.equal(atPlatform(s.UT,{...airport,headsign:'München Hbf'}).lines[0].clips.at(-2),'nl@München Hbf')
    const aachen={...route,number:'S41 5029',headsign:s.DAH.name}
    assert.equal(atPlatform(s.BFL,aachen).lines[0].clips.at(-2),'fr:DAH')
    assert(!atPlatform(s.BFL,route).lines[0].clips.includes('fr:DAH'))
    const est=type(s.BFBMZ,'EST 9303',s.ASD)
    assert.equal(est.lines[0].text,'L’Eurostar pour Amsterdam Centraal va bientôt partir.')
    assert.equal(est.lines[1].text,'De Eurostar naar Amsterdam Centraal vertrekt zo meteen.')
    assert.deepEqual(est.lines[0].clips,['fr:est','fr:ASD','fr:soon'])
    assert.equal(est.lines[1].clips.at(-2),'nl:ASD')
    assert.deepEqual(keys(onBoard(train('NS International · DB'),s.DT)),['de'])
    assert.equal(lateNotice(train('NS',901)),undefined)
    assert.equal(lateNotice(train('DB',179)),undefined)
    assert.match(lateNotice(train('DB',191)).lines[0].text,/3 Minuten/)
    assert.equal(lateNotice(train('DB',900)).lines[0].text,'Meine Damen und Herren, unser Zug hat voraussichtlich 15 Minuten Verspätung.')
    assert.match(lateNotice(train('DB',3661)).lines[0].text,/über eine Stunde/)
  })
  if(s.DAH)test('track changes are silent and TER welcomes only at origin',()=>{
    const t={...train('Arriva · RE18'),id:9,from:s.DAH,next:s.MT,target:s.DHZ,model:'FLIRT3',calling:true,stops:0}
    const row={number:'RE 18922',train:t,to:s.MT,headsign:s.MT.name,road:'1',wait:60}
    const rig={mode:'free',train:t,station:s.DAH,distance:159,center:s.DAH}
    const w={camera:rig,net,sim:{elapsed:0,readyIn:()=>60,board:()=>[row]}}
    const pref={pace:1,speech:true,platformSpeech:true}
    const p=new BroadcastPlanner()
    const call=p.poll(w,pref,1,undefined,true)
    assert.equal(call.lines[0].text,'Der Regionalexpress nach Maastricht fährt in Kürze ab.')
    row.road='12'
    assert(!p.poll(w,pref,18))
    assert.deepEqual(p.poll(w,pref,18,undefined,true),call)
    row.number='RE 18924'
    assert.equal(p.poll(w,pref,35).number,'RE 18924')
    w.sim.board=()=>[]
    assert(!p.poll(w,pref,55,undefined,true),'no departure, no generic filler or track')
    p.reset()
    const ter={...train('CFL · SNCF TER Fluo'),model:'TER2N',number:'TER 88809',id:93,from:s.LUX,origin:s.LUX,
      next:s.LHOW,distanceToStop:450,calling:true,atStation:true,stops:0}
    assert(!welcome({...ter,number:'RE 86561'}))
    Object.assign(rig,{mode:'seat',inside:true,train:ter})
    assert(!p.poll(w,pref,2))
    assert.deepEqual(p.poll(w,pref,3).lines[0].clips,['nc:ter'])
    assert.equal(p.poll(w,pref,10).stage,'next')
    assert(!p.poll(w,pref,17))
    ter.from=s.LHOW
    p.reset();assert(!p.poll(w,pref,21))
    assert.equal(p.poll(w,pref,22).stage,'next')
  })
  test('follow only calls scheduled stops and defers an occupied arrival without duplication',()=>{
    const service={...train('NS'),id:121,model:'VIRM',next:s.DT,from:s.GVC,target:s.GVC,pos:250,
      speed:5,half:45,distanceToStop:80,departed:true,stops:0,stalled:0,status:'run',calling:false}
    const row={number:service.number,wait:50,road:'3',train:service,headsign:s.MT.name,to:s.MT}
    const w={camera:{mode:'follow',train:service},sim:{elapsed:1,readyIn:()=>50,board:()=>[row]},net}
    const pref={speech:true,platformSpeech:true,pace:1}
    const planner=new BroadcastPlanner()
    const poll=(n,active,manual=false,hold=false)=>planner.poll(w,pref,n,active,manual,hold)
    for(const pace of [.5,1,2,5,10])assert.equal(approaching(service,pace),false)
    assert(!poll(0))
    const next=poll(1)
    assert.equal(next.stage,'next')
    assert(next.lines[0].text.includes('Delft'))
    service.target=s.DT
    for(const pace of [.5,1,2,5,10])assert.equal(approaching(service,pace),true)
    assert(!poll(2,next))
    Object.assign(service,{calling:true,departed:false,stops:1,from:s.DT,next:s.MT,callTime:0,origin:s.GVC,pos:0})
    w.sim.elapsed=19
    assert(!poll(3,next))
    assert(!poll(4,undefined,false,true))
    const arrival=poll(5)
    assert.equal(arrival.stage,'arrival')
    assert(arrival.lines[0].text.includes('Delft'))
    assert(!poll(6,arrival))
    assert.equal(poll(6,arrival,true),arrival,'N restarts the current arrival, even if the board is ready')
    const board=poll(9)
    assert.equal(board.stage,'departure');assert.equal(board.zone,'platform')
    assert.equal(board.lines[0].text,'Beste reizigers, de trein naar Maastricht vertrekt zo meteen.')
    assert(!poll(11));assert(!poll(15))
    Object.assign(service,{calling:false,departed:true,pos:15,distanceToStop:345,target:s.MT})
    assert.equal(poll(20).stage,'next')
    assert(!poll(34))
    service.distanceToStop=69
    assert.equal(poll(35).stage,'arrival')
    Object.assign(service,{calling:true,from:s.MT,next:s.DT,stops:2})
    assert.equal(poll(40).stage,'departure')
    Object.assign(w.camera,{mode:'seat',inside:true,quiet:true})
    assert.equal(poll(41,board),null)
    assert(!poll(45,undefined,true))
  })
  test('follow selects only the requested channel and recognises a station without a marker',()=>{
    const t={...train('NS'),id:7,from:s.DT,next:s.MT,target:s.MT,model:'VIRM',calling:true,stops:0}
    const rig={mode:'follow',train:t}
    const w={camera:rig,sim:{elapsed:0,readyIn:()=>90,board:()=>[{train:t,number:'IC 121',wait:90,to:s.MT,headsign:s.MT.name}]},net}
    const pref={pace:1,speech:true,platformSpeech:false}
    const p=new BroadcastPlanner()
    assert.equal(p.poll(w,pref,0,undefined,true).stage,'next')
    pref.speech=false;pref.platformSpeech=true
    assert.equal(p.poll(w,pref,1,undefined,true).zone,'platform')
    Object.assign(rig,{mode:'free',station:null,distance:120,center:s.DT})
    assert.equal(p.poll(w,pref,2,undefined,true).zone,'platform')
    rig.distance=510
    assert(!p.poll(w,pref,3,undefined,true))
    rig.camera={aspect:390/844};rig.station=s.DT
    assert.equal(p.poll(w,pref,3.5,undefined,true).zone,'platform','portrait station zoom')
    Object.assign(rig,{station:s.SHL,center:s.SHL,distance:248*1.19/rig.camera.aspect})
    assert.equal(p.poll(w,pref,4,undefined,true).zone,'platform','Schiphol airport framing')
    Object.assign(rig,{mode:'follow',train:{...t,model:'CARGO'}})
    assert(!p.poll(w,pref,4,undefined,true))
    const f={...t,model:'TGV',line:{operator:'SNCF'},calling:false,status:'red',pos:210,half:42,stalled:19}
    Object.assign(rig,{train:f})
    pref.speech=true
    assert.equal(p.poll(w,pref,5,undefined,true).stage,'halt')
    assert.notEqual(p.poll(w,pref,14)?.stage,'halt')
  })
  test('pausing restarts only interrupted speech and a terminal single run retains the arrival',()=>{
    const t={...train('NS'),id:8,from:s.GVC,next:s.DT,target:s.DT,model:'ICM',calling:false,stops:1,
      departed:true,speed:5,distanceToStop:329,half:37,pos:111,origin:s.GVC}
    const rig={mode:'follow',train:t},w={camera:rig,sim:{elapsed:0,readyIn:()=>53},net}
    const pref={pace:1,speech:true,platformSpeech:true},p=new BroadcastPlanner()
    const active=p.poll(w,pref,0,undefined,true)
    p.suspend(active)
    assert.equal(p.poll(w,pref,25),active)
    p.suspend()
    assert.equal(p.poll(w,pref,50),undefined,'no replay after a completed sentence')
    Object.assign(t,{calling:true,finished:true,stops:2,departed:false,from:s.DT,callTime:0,pos:0})
    const arrival=p.poll(w,pref,51)
    assert.equal(arrival.stage,'arrival')
    assert.match(arrival.lines[0].text,/Delft/)
    assert.equal(p.poll(w,pref,52,arrival),undefined)
    p.suspend(arrival)
    Object.assign(rig,{mode:'free',distance:1200,center:s.ASD})
    assert.equal(p.poll(w,pref,57),undefined)
    assert.equal(p.poll(w,pref,59),undefined)
  })
  test('a repeated origin and a through train at the map edge do not announce a terminus',()=>{
    const t={...train('DB'),id:53,from:s.DT,next:s.MT,origin:s.DT,calling:true,callTime:0,stops:3,
      model:'ICE',dir:1,duties:[],index:2,singleRun:true}
    t.line.nodes=[s.DT,s.GVC,s.DT,s.MT]
    const w={camera:{mode:'seat',inside:true,train:t},sim:{elapsed:1},net}
    const pref={pace:1,speech:true,platformSpeech:false}
    const call=()=>new BroadcastPlanner().poll(w,pref,1,undefined,true).lines[0].clips
    assert.deepEqual(call(),['de:arrive','de:DT'])
    Object.assign(t,{index:0,singleRun:false,duties:[undefined,{after:[{name:'Paris Nord'}]}]})
    assert.deepEqual(call(),['de:arrive','de:DT'])
    t.duties[1].after=[]
    assert.deepEqual(call(),['de:arrive','de:DT','de:terminal'])
  })
  test('short stops, green signals and fast arrivals keep their audible tails',()=>{
    const t={...train('DB Fernverkehr · ICE 11'),id:3,from:s.DT,next:s.MT,target:s.MT,model:'ICE',
      calling:true,stops:0,status:'dwell',pos:0,to:s.MT,headsign:s.MT.name,nextIndex:1,dir:1}
    t.line.nodes=[s.DT,s.MT]
    const rig={mode:'follow',train:t}
    const row={train:t,number:'IC 121',wait:24,to:s.MT,headsign:s.MT.name}
    const w={camera:rig,sim:{elapsed:0,readyIn:()=>24,board:()=>[row]},net}
    const pref={pace:1,speech:false,platformSpeech:true}
    const p=new BroadcastPlanner()
    assert(!p.poll(w,pref,0))
    const call=p.poll(w,pref,1)
    assert.equal(call.zone,'platform')
    Object.assign(t,{calling:false,departed:true,speed:14,half:35,distanceToStop:485,pos:210,status:'run'})
    assert.equal(p.poll(w,pref,5,call),undefined,'pulling away cannot cut a platform sentence short')
    assert(approaching(t,1),'ICE still has enough time for a terminal message')
    pref.speech=true
    assert.equal(p.poll(w,pref,6).lines[0].clips.at(-1),'de:terminal')
    t.headsign='Paris Nord'
    assert.equal(p.poll(w,pref,7,undefined,true).lines[0].clips.at(-1),'de:MT','through destination is off map')
    Object.assign(t,{status:'red',stalled:27})
    const held=p.poll(w,pref,8,undefined,true)
    assert.equal(held.stage,'halt')
    t.status='run'
    assert.equal(p.poll(w,pref,9,held),undefined,'clearing the signal must not cut a sentence short')
    pref.speech=false
    assert.equal(p.poll(w,pref,10,held),null,'muting still cancels immediately')
  })
  test('every service, destination and delay uses valid speech, with no platform numbers',()=>{
    const have=new Set()
    for(const v of banks){
      const bank=JSON.parse(source(v))
      const ends=bank.data.map(block=>{
        const buf=Buffer.from(block,'base64')
        assert.equal(buf.toString('ascii',0,4),'OggS')
        assert(buf.includes('OpusHead'))
        // The granule position and pre-skip use 48 kHz units for Ogg Opus.
        const last=buf.lastIndexOf('OggS'),opus=buf.indexOf('OpusHead')
        return (Number(buf.readBigUInt64LE(last+6))-buf.readUInt16LE(opus+10))/480
      })
      const offsets=ends.map(()=>0)
      const intervals=new Set()
      for(const [id,[part,at,len]] of Object.entries(bank.index)){
        assert(!have.has(id)&&id.startsWith(v),id)
        const key=part+'/'+at+'/'+len
        // Identical spoken station names share one clip, including cases
        // where two named platforms form a single spoken interchange.
        assert(at>=0&&len>0&&at+len<=ends[part]+.1,id+' clip bounds')
        if(!intervals.has(key)){
          assert(at>=offsets[part],id+' partial overlap')
          offsets[part]=at+len
          intervals.add(key)
        }
        have.add(id)
      }
    }
    const seen=new Set()
    const need=id=>{assert(have.has(id),'missing announcement '+id);seen.add(id)}
    const check=item=>item.lines.forEach(line=>{
      line.clips.forEach(need)
      const speaker=line.voice==='vl'?'nl':line.voice
      const clips=line.clips.map(id=>id.startsWith('g')?'de':/^(du|vl)/.test(id)?'nl':id.slice(0,2))
      const field=clips[0]==='nc'||clips[0]==='fx'
      assert(clips.every(v=>v===(field?clips[0]:speaker)),line.text+' · '+line.clips)
      if(speaker==='de'||item.zone==='platform')assert(!field)
      if(item.zone==='platform'){
        assert.match(line.clips.at(-1),/:(soon|enter|late|expected|ready)$/)
        assert(!/\b(spoor|spoorwijziging|voie|gleis|bahngleis)\b/i.test(line.text),line.text)
        assert(!line.clips.some(k=>/:(?:\d+|track|spoor|voie|changeFR|change)$/.test(k)),line.clips)
      }
    })
    check(onBoard({...train('NS'),model:'SLT'},s.CPS))
    check(serviceNote(train('SNCF'),false))
    check(welcome({...train('CFL · TER Fluo'),model:'TER2N',number:'TER 88809'}))
    for(const id of ['fx:nsBell','fx:rotterdam','fx:duisburg','fx:doorFR','fx:checkOut','de:luggage',
      'de:halt','fr:halt','fr:welcome','du:terminal','fr:terminal','de:terminal'])need(id)
    if(s.BFBMZ)check(atPlatform(s.BFBMZ,{number:'ICE 11',road:'6',to:s.DAH,headsign:s.DAH.name}))
    for(const st of net.stations){
      for(const v of localVoices(st))need(nameClip(st,v))
      check(atPlatform(st,{to:s.DT,headsign:s.DT.name,number:'SPR 1'}))
      check(onBoard(train('Local'),st))
      check(onBoard(train('Local'),st,true))
      if(st.country==='NL'){
        for(const model of ['VIRM','SLT']){
          const ns={...train('NS'),model}
          check(onBoard(ns,st))
          check(onBoard(ns,st,true))
          check(atPlatform(st,{to:st,headsign:st.name,number:model==='VIRM'?'IC 1':'SPR 1'}))
        }
      }
      const roadNames=new Set(layout(st).roads)
      for(const road of roadNames)check(atPlatform(st,{to:s.DT,headsign:s.DT.name,number:'SPR',road}))
      assert(localVoices(st).length)
    }
    const covered=new Set()
    for(const trip of almanac(net).entries){
      const end=trip.after.at(-1)?.name
      const to=trip.calls.at(-1).st
      if(!covered.has(trip.group)){
        covered.add(trip.group)
        const {line}=working(net,[],trip),t={line,model:line.model,number:trip.kind+' '+trip.number}
        for(const {st} of trip.calls){
          check(onBoard(t,st))
          check(onBoard(t,st,true,st===to&&!end))
        }
      }
      trip.tracks.forEach((road,j)=>{
        const st=trip.calls[j].st,number=trip.kind+' '+trip.number
        if(end)for(const v of localVoices(st))need(outsideClip(end,v))
        check(atPlatform(st,{road,number,to,headsign:end||to.name}))
      })
    }
    for(let m=3;m<=61;m++)check(lateNotice(train('DB',m*60)))
    assert(seen.size>=net.stations.length)
  })
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {Network}=await import('../src/core/network.ts')
  const {packVoices}=await import('./voices-pack.mjs')
  const {unpackVoices}=await import('../src/core/voiceContainer.ts')
  const {deflateRawSync}=await import('node:zlib')
  paTests((name,fn)=>{fn();console.log('OK',name)},new Network())
  let original=0,packed=0,prior=0,current=0,words=0,blocks=0,ms=0
  for(const v of banks){
    const text=source(v),bank=JSON.parse(text),bytes=packVoices(bank)
    original+=Buffer.byteLength(text);packed+=bytes.length
    prior+=deflateRawSync(text,{level:9}).length
    current+=deflateRawSync(bytes,{level:9}).length
    words+=Object.keys(bank.index).length
    const copy=unpackVoices(bytes)
    // A decoder detaches its ArrayBuffer. Replaying the same block must
    // produce identical bytes even after the decoded PCM has been evicted.
    for(let i=bank.data.length-1;i>=0;i--){
      const a=copy.data(i)
      structuredClone(a,{transfer:[a.buffer]})
      const start=performance.now(),opus=copy.data(i)
      ms+=performance.now()-start;blocks++
      assert.equal(Buffer.from(opus).toString('base64'),bank.data[i])
    }
    assert.throws(()=>unpackVoices(bytes.subarray(0,-1)),/Incomplete/)
  }
  assert(current<prior)
  console.log('Lossless speech banks',{banks:banks.length,words,blocks,original,packed,prior,current,
    savings:prior-current,msPerBlock:+(ms/blocks).toFixed(3)})
}
