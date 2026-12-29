// Real pointer/key holds, release and audio checks on an actual Web Audio graph.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'

export async function listening(page,dir,mobile=false){
  const reports=[]
  const check=async(fn,name)=>{
    const result=await page.evaluate(fn)
    assert(result,name);reports.push(name)
  }
  const snap=name=>page.screenshot({path:join(dir,name+'.png')})
  const wait=ms=>page.waitForTimeout(ms)
  const click=name=>page.locator('[data-action="'+name+'"]').first().click({timeout:5000})
  const pressed=async()=>await page.locator('.cab-keys button').getAttribute('aria-pressed')==='true'
  const press=k=>page.keyboard.press(k)
  const waitFor=fn=>page.waitForFunction(fn,undefined,{timeout:8000})
  await page.evaluate(()=>{
    const g=window.polder.game
    g.scene('cab');g.world.sim.events=false;g.world.camera.quiet=false
    if(g.panels.audio.on)g.action('sound')
  })
  await wait(600)
  const key=page.locator('.cab-keys button')
  const box=await key.boundingBox()
  assert(box&&box.width>10&&box.height>10&&box.x>=0,'accessible cab horn')
  const x=box.x+box.width*.5,y=box.y+box.height*.5
  const touch=mobile?await page.context().newCDPSession(page):undefined
  if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]})
  else{await page.mouse.move(x,y);await page.mouse.down()}
  await waitFor(()=>window.polder.game.panels.audio.blowing)
  await check(()=>window.polder.game.panels.audio.on&&!window.polder.game.hud.muted,'press unlocks audio from mute')
  await page.evaluate(()=>{
    const a=window.polder.game.panels.audio
    const meter=window.meter=a.context.createAnalyser()
    meter.fftSize=8192
    meter.smoothingTimeConstant=0
    a.master.connect(meter)
    window.trumpets=()=>{
      const bins=new Float32Array(meter.frequencyBinCount)
      meter.getFloatFrequencyData(bins)
      return [326,392].map(n=>{
        const ix=Math.round(n*meter.fftSize/a.context.sampleRate)
        return Math.max(...bins.slice(ix-1,ix+2))
      })
    }
    window.record=async(key='finish')=>{
      const sink=a.context.createMediaStreamDestination()
      a.master.connect(sink)
      const rec=new MediaRecorder(sink.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:96000})
      const chunks=[]
      rec.ondataavailable=e=>chunks.push(e.data)
      window[key]=()=>new Promise(resolve=>{
        rec.onstop=async()=>{
          a.master.disconnect(sink)
          for(const track of sink.stream.getTracks())track.stop()
          const reader=new FileReader()
          reader.onloadend=()=>resolve(reader.result.split(',')[1])
          reader.readAsDataURL(new Blob(chunks))
        }
        rec.stop()
      })
      rec.start(250)
    }
    return window.record()
  })
  if(!touch)await page.mouse.move(x+92,y-84)
  await wait(2130)
  assert(await pressed())
  const held=await page.evaluate(()=>window.trumpets())
  assert(held.every(v=>v> -46),'both sustained trumpets after two seconds '+held)
  await snap('held')
  if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  else await page.mouse.up()
  await wait(120)
  assert(!await pressed())
  await check(()=>!window.polder.game.panels.audio.blowing,'release after dragging outside')
  const save=async(name,key='finish')=>{
    const file=await page.evaluate(key=>window[key](),key)
    writeFileSync(join(dir,name+'.webm'),Buffer.from(file,'base64'))
  }
  await wait(290);await save('horn')
  await page.keyboard.down('b')
  await wait(310)
  await page.evaluate(()=>window.valve=window.polder.game.panels.audio.valve.start)
  await page.keyboard.down('b');await wait(830)
  await check(()=>window.polder.game.panels.audio.valve?.start===window.valve,'repeat never restarts the valve')
  await page.mouse.move(x,y);await page.mouse.down()
  await page.keyboard.up('b')
  await check(()=>window.polder.game.panels.audio.blowing,'a second input keeps the valve open')
  await page.mouse.up()
  await page.keyboard.down('b')
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await check(()=>!window.polder.game.panels.audio.blowing,'blur cancels')
  await page.keyboard.up('b')
  await page.keyboard.down('b');await press('3');await wait(160)
  await check(()=>!window.polder.game.panels.audio.blowing,'leaving the cab cancels')
  await page.keyboard.up('b')
  await press('m')
  await check(()=>!window.polder.game.panels.audio.pa.current,'mute stops both channels')
  await page.evaluate(()=>window.polder.scene('window'));await wait(180)
  await press('n')
  await waitFor(()=>!document.getElementById('broadcast').hidden)
  await check(()=>window.polder.game.panels.audio.pa.current.zone==='cabin','from mute N selects cabin')
  await snap('pa-seat')
  await page.evaluate(()=>window.polder.game.action('stand-BFBMZ'))
  await wait(210)
  await check(()=>window.polder.game.panels.audio.pa.current?.zone!=='cabin','platform does not inherit the cabin voice')
  await waitFor(()=>!document.getElementById('broadcast').hidden)
  await check(()=>{
    const item=window.polder.game.panels.audio.pa.current
    return item?.zone==='platform'&&item.lines.map(x=>x.voice).join()==='fr,vl'
  },'Brussels platform languages')
  await snap('pa-platform')
  await waitFor(()=>document.querySelector('#broadcast span').lang==='nl-BE')
  await snap('pa-perron')
  await press('m')
  await click('settings')
  await wait(300)
  await snap('pa-settings')
  await click('platformspeech')
  await check(()=>!window.polder.game.panels.audio.platformSpeech&&window.polder.game.panels.audio.speech,'can mute just the station')
  await click('platformspeech')
  await click('speech')
  await check(()=>window.polder.game.panels.audio.platformSpeech&&!window.polder.game.panels.audio.speech,'can mute just the carriage')
  await click('speech')
  await page.evaluate(()=>window.record())
  const clips={}
  const sample=async(country,platform=false)=>{
    const action='sample-'+country
    const stem=(platform?'station-':'sample-')+country
    await page.evaluate(()=>window.record('cue'))
    await click(action)
    await waitFor(()=>window.polder.game.panels.audio.pa.preview&&window.polder.game.panels.audio.pa.line&&!document.getElementById('pa-readout').hidden)
    await wait(340)
    await check(()=>window.polder.game.panels.audio.pa.nodes.some(n=>n instanceof AudioBufferSourceNode),'embedded voice '+country)
    assert.equal(await page.evaluate(()=>window.polder.game.panels.audio.pa.current.zone),platform?'platform':'cabin')
    assert.equal(await page.locator('[data-action="'+action+'"]').getAttribute('aria-pressed'),'true')
    const box=await page.locator('#pa-readout').boundingBox()
    assert(box&&box.y>0&&box.y+box.height<=page.viewportSize().height,'readable demo caption')
    if(country==='fr')await check(()=>window.polder.game.panels.audio.pa.nodes.filter(n=>n instanceof OscillatorNode).length===8,'original four-pulse chime')
    clips[stem]=await page.evaluate(()=>window.polder.game.panels.audio.pa.current)
    await snap(stem)
    await page.waitForFunction(()=>!window.polder.game.panels.audio.pa.preview,undefined,{timeout:17000})
    await save(stem,'cue')
  }
  for(const country of mobile?['de']:['nl','be','fr','de'])await sample(country)
  await save('samples')
  await click('demo-platform')
  await page.evaluate(()=>window.record())
  for(const country of mobile?['be']:['nl','be','fr','de'])await sample(country,true)
  await save('platforms')
  writeFileSync(join(dir,'clips.json'),JSON.stringify(clips,null,2))
  await click('sample-be')
  await wait(230)
  await click('sample-nl')
  await wait(140)
  await check(()=>window.polder.game.panels.audio.pa.sample==='nl','new preview interrupts old chime')
  await click('sample-nl')
  await check(()=>!window.polder.game.panels.audio.pa.preview&&document.querySelector('#pa-readout').hidden,'press same preview to stop')
  await click('demo-cabin')
  await click('sample-nl')
  await click('close')
  await check(()=>!window.polder.game.panels.audio.pa.current,'leaving settings stops the example')
  await page.evaluate(()=>{const g=window.polder.game;if(g.panels.audio.on)g.action('sound');g.world.sim.events=true})
  const result={held,reports}
  console.log('Listening',JSON.stringify(result))
  return result
}

// Real service selection with automatic cues. The ICE delay is produced
// by the normal dispatch hold, never by replacing its delay or PA data.
export async function aircheck(page,dir){
  await page.evaluate(()=>{
    const g=window.polder.game
    g.scene('window');g.hud.speed=.5
    const {sim,camera}=g.world
    sim.events=sim.weather.auto=false
    camera.quiet=false
    window.lateICE=sim.running.find(t=>t.number==='ICE 312')
    sim.order(window.lateICE,'hold')
  })
  if(!await page.evaluate(()=>window.polder.game.panels.audio.on))await page.keyboard.press('m')
  const reports=[]
  const heard=async(name,key)=>{
    await page.waitForFunction(key=>{
      const g=window.polder.game,a=g.panels.audio.pa
      return !a.preview&&a.current?.number===g.world.camera.train.number&&a.line?.voice===key
        &&a.nodes.some(n=>n instanceof AudioBufferSourceNode)
    },key,{timeout:11000})
    const item=await page.evaluate(()=>{
      const g=window.polder.game,{camera}=g.world,pa=g.panels.audio.pa
      const {number,next,line,delay}=camera.train
      return {number,to:next.name,operator:line.operator,late:Math.floor(delay/60),text:pa.line.text,chime:pa.current.chime}
    })
    assert(item.text)
    reports.push(item)
    await page.screenshot({path:join(dir,'live-'+name+'.png')})
    return item
  }
  const first=await heard('ns','nl')
  assert(first.text.includes(first.to))
  await page.locator('[data-action="quiet"]').click()
  await page.waitForTimeout(300)
  assert(await page.evaluate(()=>!window.polder.game.panels.audio.pa.current&&!window.polder.game.world.camera.train.hidden))
  await page.locator('[data-action="quiet"]').click()
  for(const [name,key] of [['flanders','vl'],['wallonia','fr'],['brussels','fr'],['tgv','fr']]){
    await page.evaluate(name=>{
      const {sim,camera}=window.polder.game.world
      const t=sim.running.find(t=>{
        if(name==='tgv')return t.number==='TGV 9810'
        const s=t.next
        return t.line.operator==='NMBS · SNCB'&&s.country==='BE'&&
          (name==='brussels'?s.bilingual:!s.bilingual&&s.language===(name==='flanders'?'nl':'fr'))
      })
      if(!t)throw Error('Service missing '+name)
      camera.view('seat',t,true)
    },name)
    const info=await heard(name,key)
    if(name==='brussels')assert.equal((await heard('brussel','vl')).number,info.number)
    if(name==='tgv')assert.equal(info.chime,'four')
  }
  await page.evaluate(()=>{
    const g=window.polder.game,{sim,camera}=g.world,t=window.lateICE
    for(let i=0;i<300&&t.delay<444;i++)sim.update(2)
    if(!t.hold||t.delay<444)throw Error('ICE did not accrue dispatch delay')
    camera.view('cab',t,true)
  })
  const delay=await heard('delay','de')
  assert.equal(delay.late,7)
  assert(delay.text.includes('7 Minuten Verspätung'))
  await page.keyboard.down('b')
  await page.waitForTimeout(12600)
  const seconds=await page.evaluate(()=>{
    const a=window.polder.game.panels.audio
    return a.blowing?a.context.currentTime-a.valve.start:0
  })
  assert(seconds>12)
  await page.keyboard.press('Space')
  await page.waitForTimeout(190)
  assert(await page.evaluate(()=>!window.polder.game.panels.audio.blowing))
  await page.keyboard.up('b')
  await page.evaluate(()=>{
    const g=window.polder.game
    g.world.sim.order(window.lateICE,'hold')
    g.world.sim.events=true
    delete window.lateICE
    g.action('sound');g.scene('station')
  })
  console.log('Automatic broadcasts',reports.map(x=>x.text),'held horn',seconds.toFixed(2))
  return {reports,seconds}
}
