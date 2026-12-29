import {launch,checkGL,root} from './browser.mjs'
import {profileRide} from './ride.mjs'
import {inspectDistricts} from './clearance.mjs'
import {interact} from './interaction.mjs'
import {exercise} from './signals.mjs'
import {budget} from './budget.mjs'
import {listening,aircheck} from './listening.mjs'
import {surveyRoads} from './roads.mjs'
import {surveyFrontages} from './frontages.mjs'
import {existsSync,mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const tag=process.argv[2]||'check'
if(!/^[a-z0-9_-]+$/i.test(tag))throw Error('Invalid run name')
const dir=join(root,'review','runs',tag)
mkdirSync(dir,{recursive:true})
const mobile=tag.startsWith('mobile'),tablet=tag.startsWith('tablet')
const width=Number(process.env.W||(mobile?390:tablet?980:1440)),height=Number(process.env.H||(mobile?844:tablet?710:900))
const standalone=tag.includes('file-')
const built=tag.startsWith('before-')?join(root,'.cache','Polderlijn-1.2.html')
  :standalone?join(root,'Polderlijn-Benelux.html'):join(root,'dist','index.html')
const url=pathToFileURL(built)
url.search='?review=1'
const browser=await launch(),errors=[],results={}
try {
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:mobile?2:1,hasTouch:mobile})
  page.setDefaultTimeout(25000)
  page.on('console',m=>{
    if(m.type()==='error'||m.type()==='warning'){
      console.log(m.type(),m.text().slice(0,3000))
      if(m.type()==='error')errors.push(m.text())
    }
  })
  page.on('pageerror',e=>{console.log(e.stack);errors.push(String(e.stack))})
  page.on('requestfailed',r=>{console.log(r.url().slice(0,130),r.failure());errors.push(r.url().slice(0,130))})
  results.viewport={width,height,dpr:mobile?2:1}
  console.log(results.browser=browser.version(),results.gpu=await checkGL(page))
  if((standalone||tag.startsWith('before-'))&&!existsSync(built))throw Error('Standalone release missing: '+built)
  if(!existsSync(built)){
    await page.setContent('<canvas></canvas>')
    console.log('WebGL check before first build')
  }else{
    await page.goto(url.href)
    await page.waitForFunction(()=>window.polder?.ready)
    for(const preset of (process.argv.length>3 ? process.argv.slice(3) : ['map','station','window','fog'])){
      if(!/^[a-z0-9_-]+$/i.test(preset))throw Error('Invalid preset')
      if(preset==='aircheck'){
        results.liveAudio=await aircheck(page,dir)
        continue
      }
      if(preset==='listening'){
        results.audio=await listening(page,dir,mobile)
        continue
      }
      if(preset==='roads'){
        results.roads=await surveyRoads(page,dir)
        continue
      }
      if(preset==='signals'){
        results.signals=await exercise(page,dir)
        continue
      }
      if(preset==='actions'){
        results.actions=await interact(page,dir)
        continue
      }
      if(preset==='bridges'){
        const list=await page.evaluate(()=>{
          const {net}=window.polder.game.world
          return net.links.flatMap(e=>e.bridges.map(([a,b])=>{
            const p=e.point((a+b)*.5)
            return {link:e.code,length:Math.round(e.length),from:Math.round(a),to:Math.round(b),width:Math.round(b-a),alt:Math.round(p.y*10)/10,
              loc:[+(p.x/13161.6+5.35).toFixed(4),+(52.15-p.z/21346.56).toFixed(4)]}
          }))
        })
        writeFileSync(join(dir,'bridges.json'),JSON.stringify(list,null,2))
        console.log('bridges',list.length)
        continue
      }
      if(preset==='frontages'){
        results.frontages=await surveyFrontages(page,dir)
        continue
      }
      if(preset==='clearance'){
        results.clearance=await inspectDistricts(page,dir)
        continue
      }
      if(preset==='shores'||preset.startsWith('shores_')||preset.startsWith('land_')){
        const report=await page.evaluate(({codes,wide})=>{
          const {net,geography}=window.polder.game.world
          const rows=[]
          for(const id of codes){
            const st=net.byCode[id]
            if(!st)continue
            rows.push([id,Math.round(Math.atan2(st.axis.z,st.axis.x)*180/Math.PI),st.lanes.length,...st.edges.map(e=>e.port(st))].join(' '))
            for(let y=wide?-540:-240;y<=(wide?540:240);y+=20){
              let line=String(y).padStart(4)+' '
              for(let x=wide?-540:-320;x<=(wide?540:320);x+=10){
                const pt=st.local(x,y)
                line+=x===0&&y===0?'#':!net.clear(pt.x,pt.z,7)?'=':geography.dry(pt.x,pt.z)?'.':'~'
              }
              rows.push(line)
            }
          }
          return rows.join('\n')
        },{codes:preset==='shores'?'ZVT VS HDR HLGH EKZ STV EEM HLG NM ZZS HIL'.split(' '):preset.split('_').slice(1),wide:preset.startsWith('land_')})
        writeFileSync(join(dir,'shores.txt'),report)
        continue
      }
      if(preset==='profile'){
        results.profile=await profileRide(page,dir)
        await page.screenshot({path:join(dir,'profile.png')})
        continue
      }
      await page.evaluate(name=>{
        const game=window.polder.game,{sim,camera}=game.world
        game.panels.stopTour()
        if(game.control.open)game.control.close()
        game.panels.desk.stop()
        game.panels.close()
        const [action,param,place,extra]=name.split('_')
        if(action==='layer'){
          const t=place?sim.running.find(t=>t.line.series===Number(place)):sim.initial
          if(!t)throw Error('no service '+place)
          if(extra)sim.weather.set(Number(extra),'sun',true)
          game.world.map.open('',camera)
          if(param==='traffic')sim.incident('signal',t.link,false)
          game.world.map.open(param,camera,t)
          camera.snap()
          window.polder.restore=()=>game.world.map.open('',camera)
        }else if(action==='trace'){
          window.polder.scene('station')
          const e=game.control.book.find(param)[0]
          if(!e)throw Error('unknown train '+param)
          game.action('trace-'+e.id+'-'+(place||0))
          if(extra)game.action('rail-'+extra)
          window.polder.restore=()=>game.control.close()
        }else if(action==='panel'){
          window.polder.scene(param)
          game.action('control-'+param)
          if(place==='live'||place==='manual')game.action('rail-live')
          if(place==='graph')game.action('rail-graph')
          if(place==='estimate'||extra==='estimate')game.action('rail-estimate')
          if(place==='grid')game.action('rail-grid')
          if(place==='manual'){
            const approach=game.control.plans.find(q=>q.phase===0)
            if(approach)game.action('rail-pick-'+approach.key)
          }
          window.polder.restore=()=>game.control.close()
        }else if(action==='snap'){
          window.polder.scene(param)
        }else if(action==='secret'){
          window.polder.scene(param)
          sim.weather.set(3+17/60+Number(place)/3600,'fog',true)
          game.hud.speed=0
          camera.side=extra?-1:1
        }else if(action==='journey'){
          window.polder.scene(param)
          const desk=game.panels.desk
          desk.show(sim.net.byCode[param])
          if(place)game.action('choose-'+place)
          if(extra){game.action(extra);camera.snap()}
        }else if(action==='tour'){
          game.panels.tourShot(Number(param||0))
        }else if(action==='stamps'){
          window.polder.scene('views')
          if(param==='book')game.action('passport')
          else if(param)game.action('country-'+param)
        }else if(action==='worksite'){
          game.panels.action('worksite')
          camera.snap()
        }else if(action==='desk'){
          window.polder.scene(param)
          const st=sim.net.byCode[param]
          game.hud.speed=0
          game.action('post-'+param)
          if(place==='lock')game.action('rail-switch-'+st.edges.find(e=>!e.closed).id)
          window.polder.restore=()=>game.control.close()
        }else if(action==='fault'){
          window.polder.scene('station')
          sim.incident(param||'switch',sim.initial.link)
          game.action('dispatch')
        }else if(action==='board'){
          window.polder.scene(param)
          game.panels.board(sim.net.byCode[param])
        }else if(action==='agenda'){
          window.polder.scene(param)
          game.action('agenda-'+param)
          if(place)game.panels.paper.hour(+place)
        }else if(action==='cross'){
          window.polder.scene('station')
          game.action('search');game.action('cat-cross')
          if(param)game.action('cross-'+param)
          if(place==='live')game.action('crossmode-live')
          else if(place){game.panels.query=place;game.panels.refresh()}
        }else if(action==='published'||action==='find'){
          window.polder.scene(extra||'station')
          game.action('search')
          game.panels.query=param;game.panels.refresh()
          if(action==='published'){
            const chosen=game.panels.paper.book.find(param)[+(place||0)]
            game.action('print-'+chosen.id)
          }
        }else if(action==='run'){
          game.panels.close();game.hud.speed=0
          const e=game.panels.paper.book.find(param)[0]
          if(!e)throw Error('No entry '+param)
          const t=sim.running.find(t=>t.duties[t.dir===1?0:1]===e)||sim.summon(e)
          if(!t)throw Error('No available set '+param)
          for(let j=0;j<720&&t.hidden;j++)sim.update(2)
          if(t.hidden)throw Error('No spare berth '+param)
          for(let j=0;j<Number(extra||0);j++)sim.update(1)
          camera.view(['seat','cab'].includes(place)?place:'follow',t,true)
          if(place==='panel')game.panels.open('train')
          if(place==='graph')game.action('showline')
          if(place==='control')game.control.show(t.from,t)
        }else if(action==='sleeper'){
          game.panels.close()
          game.hud.speed=0
          const entry=game.panels.paper.book.find(param).find(e=>['NJ','ES'].includes(e.kind))
          const t=sim.trains.find(t=>t.duties.includes(entry))
          if(t.hidden)sim.summon(entry)
          for(let i=0;i<750&&t.hidden;i++)sim.update(2)
          if(t.hidden||t.publicId!==+param)throw Error('No night train '+param)
          for(let i=0;i<Number(extra||0);i++)sim.update(1)
          camera.view(place==='panel'?'follow':place==='window'?'seat':place||'follow',t,true)
          if(name.endsWith('_off'))camera.lamp=false
          else camera.lamp=true
          if(place==='panel')game.panels.open('train')
        }else if(action==='line'){
          game.panels.close()
          const t=sim.running.find(t=>t.line.series===Number(param))
          if(!t)throw Error('Missing series '+param)
          camera.view(place==='panel'?'follow':place||'follow',t,true)
          if(place==='panel')game.panels.open('train')
        }else if(action==='cable'){
          const st=sim.net.byCode.LPFK
          game.hud.speed=0
          const advance=(Number(param)+154-sim.elapsed%154)%154
          for(let i=0;i<advance;i++)sim.update(Math.min(1,advance-i))
          sim.weather.set(12,'sun',true);sim.weather.auto=sim.events=false
          camera.free()
          camera.dest={...st.local(6,Number(place)),y:st.ground+13,pitch:.428,dist:Number(extra),yaw:.778-Math.atan2(st.axis.z,st.axis.x)}
          camera.snap()
        }else if(action==='pf'){
          const st=sim.net.byCode[param]
          game.hud.speed=0
          sim.weather.set(+name.split('_')[4]||10,'sun',true);sim.weather.auto=sim.events=false
          if(place)camera.stand(st,st.lanes[+place-1],+extra||1)
          else game.action('stand-'+param)
        }else if(action==='gate'){
          const [c,d,view,pos,hour]=name.split('_').slice(1)
          const st=sim.net.byCode[c],t=c==='ASD'?sim.initial:sim.running.find(t=>t.from===st&&t.calling)
          if(!t)throw Error('No train waiting '+c)
          const old=[t.callTime,t.waitUntil]
          window.polder.restore=()=>{[t.callTime,t.waitUntil]=old}
          game.hud.speed=0
          t.callTime=sim.elapsed-(+d)
          t.waitUntil=sim.elapsed+Math.max(0,47-(+d))
          sim.weather.set(Number(hour||10),'sun',true);sim.weather.auto=sim.events=false
          camera.train=t
          if(view==='seat'||view==='low'){
            camera.view('seat',t,true);camera.upper=view!=='low'
            camera.side=Math.sign(t.platform)*t.link.port(st)
          }else{
            camera.free()
            const k=Math.sign(t.platform)*(view==='back'?-1:1)
            const x=Number(pos||15)
            camera.dest={...st.local(x,t.platform+k*1.519),y:st.y+1.966,pitch:.149,dist:view==='wide'?22:6.87,yaw:(view==='wide'?.31:0)+(k===1?0:Math.PI)-Math.atan2(st.axis.z,st.axis.x)}
            camera.snap()
          }
        }else if(action==='overweg'){
          game.hud.speed=0
          sim.weather.auto=sim.events=false
          const {gate}=game.world.roads
          const [age,yaw=109,pitch=32,range=67,hour=10]=name.split('_').slice(1).map(Number)
          if(sim.elapsed>age+1)throw Error('Gate frames require increasing simulation times')
          while(sim.elapsed<age-.001){
            const dt=Math.min(.333,age-sim.elapsed)
            sim.update(dt);game.world.life+=dt/3;gate.update(sim,game.world.life)
          }
          const p=gate.center
          sim.weather.set(hour,'sun',true)
          camera.free()
          camera.dest={x:p.x,z:p.z,y:1.92,pitch:pitch/100,dist:range,yaw:yaw/100-Math.atan2(p.dz,p.dx)}
          camera.snap()
          return {alarm:gate.alarm,down:gate.down}
        }else if(action==='road'){
          const e=sim.net.links.find(l=>l.a.code+'-'+l.b.code===param)
          if(!e)throw Error('Unknown road corridor '+param)
          const [d,r,yaw=15,pitch=107,hour=12,z=0]=name.split('_').slice(2).map(Number)
          const p=e.point(d,z)
          sim.weather.set(hour,'sun',true);sim.weather.auto=sim.events=false
          game.hud.speed=0
          camera.free()
          camera.dest={x:p.x,y:p.y+1.2,z:p.z,pitch:pitch/100,dist:r||295,yaw:yaw/100-Math.atan2(p.dz,p.dx)}
          camera.snap()
        }else if(action==='yard'){
          const [u,z,r,yaw,pitch,hour,age]=name.split('_').slice(2).map(Number)
          const st=sim.net.byCode[param]
          game.panels.close()
          game.hud.speed=0
          for(let i=0;i<age;i++)sim.update(1)
          sim.weather.set(hour||13,'sun',true);sim.weather.auto=sim.events=false
          camera.free()
          camera.dest={...st.local(u,z),y:st.ground+5,pitch:pitch/100,dist:r,yaw:yaw/100-Math.atan2(st.axis.z,st.axis.x)}
          camera.snap()
        }else if(action==='tunnel'||action==='spoor'||action==='lift'||action==='segment'||action==='quad'){
          game.panels.close()
          game.hud.speed=0
          sim.weather.set(11.57,'sun',true);sim.weather.auto=sim.events=false
          const link=sim.net.links.find(e=>e.a.code+'-'+e.b.code===param)
          if(!link)throw Error('link not found '+param)
          const t=sim.trains.find(t=>!t.hidden&&t.line.links.includes(link))
          if(!t)throw Error('No train available for '+param)
          const before={index:t.index,dir:t.dir,pos:t.pos,speed:t.speed,status:t.status,departed:t.departed,platform:t.platform,entry:t.entry}
          const muted=[]
          window.polder.restore=()=>{Object.assign(t,before);for(const a of muted)a.hidden=false}
          t.index=t.line.nodes.indexOf(link.a)
          t.dir=t.index<t.line.nodes.indexOf(link.b)?1:-1
          const from=action==='tunnel'?link.tunnels[0].a:action==='spoor'||action==='lift'?(link.bridges[0][0]+link.bridges[0][1])*.5:0
          const offset=Number(extra||0)
          t.pos=from+offset-(place==='cab'?t.half-1.9:0)
          t.speed=5;t.status='run';t.departed=true;t.defaultLanes()
          if(action==='quad'){t.platform=Math.sign(t.platform)*11.55;t.entry=Math.sign(t.entry)*11.55}
          // These are synthetic camera placements outside the normal dispatcher.
          // Do not place a test consist inside a train already using this block.
          const point=t.pose()
          for(const a of sim.running)if(t!==a){
            const q=a.pose()
            const gap=Math.hypot(q.x-point.x,q.z-point.z)
            if(gap<a.half+t.half+5){muted.push(a);a.hidden=true}
          }
          if(action==='lift'){
            t.departed=false;t.pos=0
            for(const train of sim.trains)if(train.link===link&&train.departed)train.hidden=true
            const issue=sim.faultFor.get(link)||sim.incident('bridge',link,false)
            if(!issue)throw Error('No movable span '+link.code)
            issue.openedAt=issue.start=sim.elapsed-offset
            issue.end=issue.openedAt+128
          }
          if(place==='free'){
            const q=link.point(action==='lift'?from:t.pos)
            camera.free()
            camera.dest={x:q.x,z:q.z,y:Math.max(0,q.y),pitch:action==='lift'?.29:.39,dist:action==='lift'?148:209,yaw:.32-Math.atan2(q.dz,q.dx)}
            camera.snap()
          }else camera.view(place,t,true)
        }else if(action==='buffer'){
          game.panels.close()
          game.hud.speed=0
          sim.weather.set(12.5,'sun',true)
          sim.weather.auto=sim.events=false
          const st=sim.net.byCode[param]
          const t=sim.trains.find(t=>t.atStation&&t.from===st&&!t.hidden)||sim.trains.find(t=>!t.hidden&&t.line.nodes.includes(st))
          if(!t.atStation||t.from!==st){
            const bay=st.lanes.find(v=>!sim.platforms.get(st).has(v))
            if(bay===undefined)throw Error('No test bay at '+param)
            t.index=t.line.nodes.indexOf(st)
            t.dir=t.index===0?1:-1
            t.pos=0;t.speed=0;t.departed=false;t.defaultLanes();t.platform=bay
          }
          camera.view(place||'follow',t,true)
        }else if(action==='airport'){
          game.panels.close()
          game.hud.speed=0
          sim.weather.set(11.5,'sun',true)
          sim.weather.auto=sim.events=false
          for(let i=0;i<Number(place||0);i++)sim.update(1)
          camera.view(param,sim.trains.find(t=>t.line.series===1800&&t.slot===0),true)
        }else if(action==='skip') {
          game.panels.close()
          game.hud.speed=0
          sim.weather.auto=sim.events=false
          for(let i=0;i<+param;i++)sim.update(1)
          camera.view(place||'follow',sim.initial,true)
        }else if(action==='range'){
          window.polder.scene(place||'station')
          camera.dest.dist=+param
          camera.dest.pitch=Math.min(1.46,.42+Math.log(+param/150)*.205)
          camera.snap()
        }else if(action==='climate'){
          window.polder.scene(place||'station')
          sim.weather.set(param==='storm'?18:9.1,param,true)
        }else if(action==='out'){
          game.panels.close()
          sim.weather.set(10,'sun',true)
          const t=sim.running.find(t=>t.model===param&&t.departed&&t.pos>365&&t.remaining>350)
            ||sim.running.filter(t=>t.model===param&&t.departed).sort((a,b)=>b.link.length-a.link.length)[0]
          if(!t)throw Error('no '+param)
          camera.view(place||'follow',t,true)
        }else if(action==='adapt'){
          const w=game.world
          w.quality=-1
          for(let i=0;i<3*Number(param);i++)w.budget.sample(24)
          w.resize()
          window.polder.scene(place)
        }else if(action==='low'){
          game.world.quality=0;game.world.resize()
          window.polder.scene(param)
        }else window.polder.scene(name)
        document.getElementById('notice')?.classList.remove('open')
      },preset)
      await page.waitForTimeout(900)
      if(preset.startsWith('snap_')){
        await page.keyboard.press('k')
        await page.click('[data-action="photo-'+preset.split('_')[2]+'"]',{timeout:4000})
        const pic=page.waitForEvent('download',{timeout:4000})
        await page.click('[data-action="photo-save"]')
        const download=await pic
        await download.saveAs(join(dir,preset+'-print.png'))
        await page.screenshot({path:join(dir,preset+'.png')})
        await page.keyboard.press('Escape')
        console.log('Souvenir',download.suggestedFilename())
        continue
      }
      const meta=await page.evaluate(async()=>{
        let t=performance.now(),times=[]
        while(times.length<72 && performance.now()-t<3500)times.push(await new Promise(requestAnimationFrame))
        const ms=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
        return {...window.polder.stats(),fps:+(1000*(times.length-1)/(times.at(-1)-times[0])).toFixed(1),p95ms:+(ms[Math.floor(ms.length*.95)]||0).toFixed(1)}
      })
      console.log(preset,meta.fps+' fps',meta.p95ms+'ms',meta.draws+' draws',Math.round(meta.triangles/1000)+'k triangles',meta.geometry+' geometries',meta.ride,meta.at,meta.to,meta.pos)
      results[preset]=meta
      if(tag.includes('budget'))meta.cost=await budget(page)
      await page.screenshot({path:join(dir,preset+'.png'),timeout:15000})
      await page.evaluate(()=>{window.polder.restore?.(); delete window.polder.restore})
    }
  }
}finally{
  await browser.close()
  writeFileSync(join(dir,'stats.json'),JSON.stringify({...results,errors},null,2))
  if(errors.length)process.exitCode=1
}

