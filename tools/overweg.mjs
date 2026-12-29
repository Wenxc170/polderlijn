// Short, real-time capture from the actual offline game. Records just the
// WebGL canvas and the game's Web Audio bus. No microphone or desktop stream.
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {launch,root} from './browser.mjs'

const dir=join(root,'review','runs','crossing')
mkdirSync(dir,{recursive:true})
const url=pathToFileURL(join(root,process.argv.includes('--dist')?'dist/index.html':'Polderlijn-Benelux.html'))
url.search='?review=1'
const browser=await launch(),errors=[]
try{
  const page=await browser.newPage({viewport:{width:1440,height:810},offline:true})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
  await page.goto(url.href)
  await page.waitForFunction(()=>window.polder?.ready)
  await page.evaluate(()=>{
    const {game:g}=window.polder,w=g.world,{sim,camera,roads}=w
    g.scene('vista47');g.hud.speed=0
    sim.events=sim.weather.auto=false
    while(sim.elapsed<65){
      const dt=Math.min(.2,65-sim.elapsed)
      sim.update(dt);w.life+=dt/3
      roads.gate.update(sim,w.life)
    }
    const p=roads.gate.center
    camera.dest.yaw=1.008-Math.atan2(p.dz,p.dx)
    camera.dest.dist=69
    camera.dest.pitch=.355
    w.quality=2;w.resize()
    camera.snap()
  })
  await page.keyboard.press('m')
  await page.waitForTimeout(1400)
  const {video,...stats}=await page.evaluate(async()=>{
    const g=window.polder.game,{world:w}=g,{camera,sim,canvas}=w
    const audio=g.panels.audio,sink=audio.context.createMediaStreamDestination()
    audio.master.connect(sink)
    const stream=canvas.captureStream(30)
    stream.addTrack(sink.stream.getAudioTracks()[0])
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:5700000,audioBitsPerSecond:96000})
    const chunks=[],states=[]
    const video=new Promise(resolve=>{
      rec.ondataavailable=e=>chunks.push(e.data)
      rec.onstop=()=>{
        for(const t of stream.getTracks())t.stop()
        audio.master.disconnect(sink)
        const reader=new FileReader()
        reader.onloadend=()=>resolve(reader.result.split(',')[1])
        reader.readAsDataURL(new Blob(chunks))
      }
    })
    const from=sim.elapsed,begin=performance.now(),start=camera.dest.yaw
    let count=0,last=''
    rec.start(500)
    g.hud.speed=1
    while(sim.elapsed<137&&performance.now()-begin<36000){
      await new Promise(requestAnimationFrame)
      const {alarm,down}=w.roads.gate
      const phase=!alarm?'clear':down===0?'alarm':down===1?'closed':'moving'
      if(phase!==last){states.push([Math.round((performance.now()-begin)/100)/10,phase]);last=phase}
      const u=Math.min(1,(sim.elapsed-from)/72),s=u*u*(3-2*u)
      camera.dest.yaw=start+.248*s
      camera.dest.dist=69-10.4*s
      camera.dest.pitch=.355-.076*s
      count++
    }
    rec.stop()
    g.hud.speed=0
    const ms=performance.now()-begin
    return {video:await video,states,ms,fps:Math.round(count*1000/ms),width:canvas.width,height:canvas.height}
  })
  assert.deepEqual(errors,[])
  assert(stats.states.some(s=>s[1]==='closed')&&stats.states.at(-1)[1]==='clear')
  assert(video.length>64000)
  writeFileSync(join(dir,'crossing.webm'),Buffer.from(video,'base64'))
  writeFileSync(join(dir,'stats.json'),JSON.stringify(stats,null,2))
  console.log(stats)
}finally{await browser.close()}
