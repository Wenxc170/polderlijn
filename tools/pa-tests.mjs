import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {atPlatform,lateNotice,localVoices,nameClip,onBoard,outsideClip,stopName,voices} from '../src/core/announcements.ts'
import {almanac} from '../src/core/almanac.ts'
import {layout} from '../src/core/platforms.ts'

export function paTests(test,net){
  const s=net.byCode
  const train=(operator,seconds=0)=>({line:{operator},number:'105',delay:seconds})
  const keys=b=>b.lines.map(x=>x.voice)
  test('station board and onboard announcements are independent',()=>{
    const ns=train('NS')
    const next=onBoard(ns,s.DT),arrival=onBoard(ns,s.DT,true)
    assert.equal(next.zone,'cabin')
    assert.equal(next.lines[0].text,'Beste reizigers, het volgende station is Delft.')
    assert.notEqual(arrival.lines[0].text,next.lines[0].text)
    assert.equal(next.chime,'saloon')
    const row={road:'4b',number:'IC 2731',headsign:s.MT.name,to:s.MT}
    const platform=atPlatform(s.ASD,row)
    assert.equal(platform.zone,'platform')
    assert.equal(platform.chime,'concourse')
    assert.equal(platform.lines[0].text,'Spoor 4b. De trein naar Maastricht.')
    assert.deepEqual(platform.lines[0].clips.slice(0,3),['nl:track','nl:4','nl:B'])
    for(const road of ['~1','5-6','','—']){
      const q=atPlatform(s.ASD,{...row,road})
      assert.doesNotMatch(q.lines[0].text,/Spoor/)
      assert.equal(q.lines[0].clips.length,2)
    }
    assert.equal(atPlatform(s.DT).lines[0].clips[0],'nl:safety')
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
      assert.deepEqual(keys(atPlatform(st)),['fr','vl'])
      assert.notEqual(nameClip(st,'fr'),nameClip(st,'vl'))
    }
    assert.equal(stopName(s.BFBMZ,'fr'),'Bruxelles-Midi')
    assert.equal(stopName(s.BFBMZ,'vl'),'Brussel-Zuid')
    assert.equal(stopName(s.BFN,'fr'),'Anvers-Central')
    assert.deepEqual(keys(onBoard(train('NS · NMBS'),s.BFBCL)),['fr','vl'])
    const sncf=onBoard(train('SNCF Voyageurs · TGV INOUI'),s.BFBMZ)
    assert.deepEqual(keys(sncf),['fr'])
    assert.equal(sncf.chime,'four')
    assert.equal(atPlatform(s.FLE).chime,'four')
    assert.equal(atPlatform(s.DAH).chime,'concourse')
    assert.deepEqual(keys(onBoard(train('NS International · DB'),s.DT)),['de'])
    assert.equal(lateNotice(train('NS',901)),undefined)
    assert.equal(lateNotice(train('DB',179)),undefined)
    assert.match(lateNotice(train('DB',191)).lines[0].text,/3 Minuten/)
    assert.equal(lateNotice(train('DB',900)).lines[0].text,'Meine Damen und Herren, unser Zug hat voraussichtlich 15 Minuten Verspätung.')
    assert.match(lateNotice(train('DB',3661)).lines[0].text,/über eine Stunde/)
  })
  test('every destination, platform and delay uses a valid clip in the local bank',()=>{
    const have=new Set()
    for(const v in voices){
      const bank=JSON.parse(readFileSync(new URL('../src/data/voices-'+v+'.json',import.meta.url),'utf8'))
      const ends=bank.data.map(block=>{
        const buf=Buffer.from(block,'base64')
        assert.equal(buf.toString('ascii',0,4),'OggS')
        assert(buf.includes('OpusHead'))
        // The granule position and pre-skip use 48 kHz units for Ogg Opus.
        const last=buf.lastIndexOf('OggS'),opus=buf.indexOf('OpusHead')
        return (Number(buf.readBigUInt64LE(last+6))-buf.readUInt16LE(opus+10))/480
      })
      const offsets=ends.map(()=>0)
      for(const [id,[part,at,len]] of Object.entries(bank.index)){
        assert(!have.has(id)&&id.startsWith(v),id)
        assert(at>=offsets[part]&&len>0&&at+len<=ends[part]+.1,id+' clip bounds')
        offsets[part]=at+len
        have.add(id)
      }
    }
    const seen=new Set()
    const need=id=>{assert(have.has(id),'missing announcement '+id);seen.add(id)}
    const check=item=>item.lines.forEach(line=>line.clips.forEach(need))
    for(const st of net.stations){
      for(const v in voices)need(nameClip(st,v))
      check(atPlatform(st))
      check(onBoard(train('Local'),st))
      check(onBoard(train('Local'),st,true))
      const roadNames=new Set(layout(st).roads)
      for(const road of roadNames)check(atPlatform(st,{to:s.DT,headsign:s.DT.name,number:'SPR',road}))
      assert(localVoices(st).length)
    }
    for(const trip of almanac(net).entries){
      const end=trip.after.at(-1)?.name
      if(end)need(outsideClip(end))
      const to=trip.calls.at(-1).st
      trip.tracks.forEach((road,j)=>{
        if(road)check(atPlatform(trip.calls[j].st,{road,number:trip.number,to,headsign:end||to.name}))
      })
    }
    for(let m=3;m<=61;m++)check(lateNotice(train('DB',m*60)))
    assert(seen.size>=net.stations.length)
  })
}
