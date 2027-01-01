import './ui.css'
import './interior.css'
import './panels.css'
import './control.css'
import { StationControl } from './view/control.ts'
import { Panels } from './view/panels.ts'
import { World } from './view/renderer.ts'
import { Markers } from './view/markers.ts'
import { Hud, views } from './view/hud.ts'
import { Interior } from './view/interior.ts'
import { CabHorn } from './view/horn.ts'
import { PhotoBooth } from './view/photo.ts'
import { Train } from './core/sim.ts'
import { Station } from './core/network.ts'
import { planRoad } from './world/roadPlan.ts'
import type { ViewMode } from './view/camera.ts'
import { clamp } from './core/math.ts'
import { vistas } from './core/experience.ts'
import { floors } from './view/sections.ts'
import { secondsPerTick } from './core/weather.ts'

const boot=document.querySelector<HTMLElement>('#boot')!
const error=(e:unknown)=>{
  console.error(e)
  boot.classList.remove('out')
  document.getElementById('loading')!.textContent='启动失败 · '+String(e)
}
class Game {
  world=new World(document.querySelector('#world')!)
  hud=new Hud(this.world)
  markers=new Markers(this.world,this.hud)
  interior=new Interior()
  panels=new Panels(this.world,this.hud,this.markers)
  horn=new CabHorn(this.panels)
  cameraRoll=new PhotoBooth()
  control=new StationControl(this.panels)
  keys=new Set<string>()
  pointers=new Map<number,{x:number,y:number}>()
  private pendingHover?:PointerEvent
  lastTime=0
  private timeDue=0
  resume=1
  drag=false
  ready=false
  first=true
  constructor(){
    const {sim,camera:rig,canvas}=this.world
    sim.onNotice=(s,i)=>this.hud.notice(s,!!i)
    sim.onRebase=train=>{
      this.panels.desk.stop()
      this.panels.paper.waiting=undefined
      this.markers.hover=null
      if(this.world.map.train)this.world.map.open('',rig)
      rig.train=train
      if(rig.mode!=='free')rig.view(rig.mode,train,true)
    }
    sim.onAlight=t=>{
      if(rig.train!==t)return
      if(rig.mode!=='free'){
        if(t.crossing){
          rig.free()
          this.hud.notice(t.number+' 已驶出沙盘，继续开往 '+t.headsign)
        }else{
          rig.stand(t.floor,t.platform,-t.link.port(t.from))
          this.hud.notice(t.number+' · 已到达 '+t.from.name+'，本次沙盘旅程结束')
        }
        if(this.panels.shown==='train')this.panels.close()
      }
      if(t.crossing){
        if(this.panels.shown==='train')this.panels.close()
        if(this.world.map.train===t)this.world.map.open('',rig)
      }
      rig.train=sim.board(t.crossing?t.to:t.from,2).find(r=>r.train!==t)?.train||sim.running.find(q=>q!==t)!
    }
    let px=0,py=0,count=0,mode=0
    const clearHover=()=>{this.pendingHover=undefined;this.markers.hover=null}
    canvas.addEventListener('pointerdown',e=>{
      this.panels.stopTour()
      canvas.setPointerCapture(e.pointerId)
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      this.drag=true;count=0;mode=e.button===2||e.shiftKey?1:0
      px=e.clientX;py=e.clientY
      clearHover()
    })
    canvas.addEventListener('pointermove',e=>{
      if(!this.drag){
        if(e.pointerType!=='touch')this.pendingHover=e
        return
      }
      if(!this.pointers.has(e.pointerId)||this.pointers.size>2)return
      if(this.pointers.size===2) {
        const old=this.pointers.get(e.pointerId)!
        const other=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)![1]
        const a=Math.hypot(other.x-old.x,other.y-old.y),b=Math.hypot(other.x-e.clientX,other.y-e.clientY)
        if(b>3&&a>3)rig.zoom(Math.log(a/b))
        rig.orbit((e.clientX-old.x)*.8,(e.clientY-old.y)*.8)
        this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});count=100
        return
      }
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      const dx=e.clientX-px,dy=e.clientY-py
      px=e.clientX;py=e.clientY;count+=Math.hypot(dx,dy)
      if(count<3)return
      canvas.style.cursor='grabbing'
      if(mode===1||rig.mode==='follow'||rig.eyeLevel)rig.orbit(dx,dy)
      else rig.pan(dx,dy)
    })
    canvas.addEventListener('pointerup',e=>{
      this.pointers.delete(e.pointerId)
      this.drag=this.pointers.size>0
      if(this.drag){
        const a=[...this.pointers.values()][0]
        px=a.x;py=a.y;count=100
        return
      }
      canvas.style.cursor='grab'
      // Pointer capture can end over a HUD control even after a short tap.
      if(count<5&&e.button===0&&document.elementFromPoint(e.clientX,e.clientY)===canvas){
        const map=this.world.map
        if(map.active&&map.mode==='speed'&&map.speeds.pick(e.clientX,e.clientY,true))return
        const pick=this.markers.pick(e.clientX,e.clientY)
        if(pick instanceof Station)this.panels.visit(pick)
        else if(pick instanceof Train)this.panels.ride(pick,true)
        else if(!rig.eyeLevel&&rig.distance<500){
          const hit=rig.ground({x:px/innerWidth*2-1,y:1-py/innerHeight*2})
          if(hit)sim.net.stationGrid.visit(hit.x,hit.z,85,s=>{
            const loc=s.coords(hit.x,hit.z)
            if(Math.abs(loc.u)<55&&Math.abs(loc.v)<37)this.panels.board(s)
          })
        }
      }
    })
    canvas.addEventListener('pointercancel',()=>{this.drag=false;this.pointers.clear();clearHover()})
    canvas.addEventListener('mouseleave',clearHover)
    canvas.addEventListener('wheel',e=>{
      this.panels.stopTour()
      e.preventDefault()
      rig.zoom(clamp(e.deltaY*.00185,-.45,.45),{x:e.clientX/innerWidth*2-1,y:1-2*e.clientY/innerHeight})
    },{passive:false})
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    document.addEventListener('click',e=>{
      if(this.horn.pointerClick(e))return
      const el=(e.target as Element).closest<HTMLElement>('[data-action]')
      if(el?.dataset.action)this.action(el.dataset.action)
    })
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape'){e.preventDefault();this.action('escape');return}
      if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
      if(this.control.open){
        if(e.key.toLowerCase()==='j'&&!e.repeat)this.control.close()
        if(e.key===' '&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();this.control.act('rail-play')}
        return
      }
      if(e.key.toLowerCase()==='j'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat){this.action('control');return}
      if(e.key.toLowerCase()==='k'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
        e.preventDefault()
        if(!e.repeat)this.action('photo')
        return
      }
      if(this.cameraRoll.dialog.open)return
      if(e.key.toLowerCase()==='n'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
        if(!e.repeat)this.action('listen')
        return
      }
      if(this.horn.key(e))return
      if(e.key.startsWith('Arrow')){e.preventDefault();this.panels.stopTour();this.keys.add(e.key);return}
      const actions:Record<string,string>={' ':'pause','0':'map','1':'free','2':'follow','3':'seat','4':'cab','/':'search',l:'layers',p:'stand',r:'planner',f:'pace',g:'views',m:'sound',t:'weather',u:'ui',d:'dispatch',h:'home',b:'horn','-':'out','=':'in','+':'in','?':'settings'}
      if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return
      const a=actions[e.key.toLowerCase()]
      if(a&&!e.ctrlKey&&!e.altKey&&!e.metaKey){
        e.preventDefault()
        if(a!=='horn'||!e.repeat)this.action(a)
      }
    })
    window.addEventListener('keyup',e=>this.keys.delete(e.key))
    window.addEventListener('blur',()=>{this.keys.clear();this.pointers.clear();this.drag=false;clearHover()})
    document.addEventListener('visibilitychange',()=>{this.lastTime=this.timeDue=0})
    window.addEventListener('resize',()=>{clearHover();this.world.resize();this.markers.resize()})
    requestAnimationFrame(this.frame)
  }
  action(a:string){
    this.pendingHover=undefined
    this.applyAction(a)
    this.panels.audio.syncLocation()
  }
  private applyAction(a:string){
    const {sim,camera:rig}=this.world,h=this.hud
    if(this.cameraRoll.handle(a)){this.keys.clear();return}
    if(this.control.act(a)){this.keys.clear();return}
    if(this.panels.action(a))return
    if(a==='escape'){
      if(document.body.classList.contains('clean'))document.body.classList.remove('clean')
      else rig.free()
      return
    }
    if(a in views)rig.view(a as ViewMode)
    switch(a){
      case 'home':{
        const st=sim.net.byCode.ASD
        rig.train=sim.initial.hidden||sim.initial.from!==st?sim.board(st,1)[0]?.train||sim.running[0]:sim.initial
        rig.toStation(st,false,true);break
      }
      case 'pause':if(h.speed){this.resume=h.speed;h.speed=0}else h.speed=this.resume;break
      case 'pace':{const speeds=[.5,1,2,5,10];h.speed=speeds[(speeds.indexOf(h.speed)+1)%speeds.length];break}
      case 'in':rig.zoom(-.39);break
      case 'out':rig.zoom(.39);break
      case 'map':rig.toMap();break
      case 'flip':rig.side*=-1;break
      case 'deck':rig.upper=!rig.upper;break
      case 'lamp':rig.lamp=!rig.lamp;break
      case 'quiet':rig.quiet=!rig.quiet;break
      case 'north':rig.dest.yaw=0;break
      case 'ui':document.body.classList.toggle('clean');break
    }
    h.render()
  }
  frame=(time:number)=>{
    const wall=this.lastTime?Math.max(0,(time-this.lastTime)/1000):0
    const dt=Math.min(.125,wall)
    this.lastTime=time
    this.horn.check(this.cameraRoll.dialog.open||this.control.open||!this.hud.speed||document.body.classList.contains('clean'))
    if(this.cameraRoll.dialog.open){requestAnimationFrame(this.frame);return}
    const {sim,camera:rig}=this.world
    // Keep train time tied to the foreground clock. Cap camera smoothing
    // separately and repay a slow frame in bounded physics steps.
    const paused=this.cameraRoll.pending||!this.hud.speed||document.hidden
    this.timeDue=paused?0:this.timeDue+wall*this.hud.speed*secondsPerTick
    let motion=Math.min(this.timeDue,Math.max(.6,.23*this.hud.speed))
    this.timeDue-=motion
    this.world.frozen=!motion
    const key=(s:string)=>Number(this.keys.has('Arrow'+s))
    this.panels.tourFrame(dt)
    if(this.keys.size)rig.pan((key('Left')-key('Right'))*475*dt,(key('Up')-key('Down'))*475*dt)
    const desk=this.panels.desk
    sim.watching=desk.passenger.train||rig.train
    sim.update(motion)
    desk.passenger.check()
    const waiting=this.panels.paper.waiting
    if(motion&&waiting){
      // Run all blocks, junctions and dwell timers while a player asks for
      // a night train at a crowded station. Never evict an occupying unit.
      for(let i=0;i<9&&waiting.hidden&&waiting.pendingSlot;i++){
        sim.update(2);motion+=2
      }
      if(!waiting.hidden||!waiting.pendingSlot){
        this.panels.paper.waiting=undefined
        if(waiting.hidden)this.hud.notice('始发站无可用进路，请检查道岔与扣车')
        else if(rig.mode==='free'&&rig.station===waiting.from&&!this.panels.shown){
          this.panels.ride(waiting)
          this.hud.notice(waiting.number+' · 已进站，按 3 入座')
        }
      }
    }
    if(motion&&desk.speedWait){
      // Skip a wait by running the same interlocking in short batches.
      // Do not skip dwell events, line reopenings or the planned boarding.
      const frames=Math.min(18,Math.ceil(dt*420))
      for(let i=0;i<frames&&desk.speedWait;i++){
        sim.update(2);motion+=2
        desk.passenger.check()
      }
    }
    if(this.control.open){
      this.control.update(time)
      this.panels.update(time)
      requestAnimationFrame(this.frame);return
    }
    this.world.update(dt,motion)
    // Coalesce high-frequency hover only. Drag, pinch and tap stay immediate.
    if(this.pendingHover){
      const {clientX:x,clientY:y}=this.pendingHover,{map,canvas}=this.world
      this.pendingHover=undefined
      const track=map.active&&map.mode==='speed'&&map.speeds.pick(x,y)
      this.markers.hover=track?null:this.markers.pick(x,y)
      const cursor=track||this.markers.hover?'pointer':'grab'
      if(canvas.style.cursor!==cursor)canvas.style.cursor=cursor
    }
    this.markers.render()
    if(this.cameraRoll.pending)this.cameraRoll.expose(this.world,this.markers)
    this.interior.update(rig,sim)
    this.panels.update(time)
    this.hud.render()
    if(!this.ready){
      this.ready=true
      boot.classList.add('out')
    }
    requestAnimationFrame(this.frame)
  }
  scene(name:string){
    const {sim,camera:rig}=this.world,t=sim.initial
    this.panels.close()
    this.panels.stopTour();this.panels.desk.stop()
    this.hud.speed=1
    sim.weather.set(9+132/3600,'sun',true)
    sim.weather.auto=false
    rig.train=t
    if(name==='map')rig.toMap(true)
    else if(name==='station')rig.toStation(sim.net.byCode.ASD,true,true)
    else if(name==='window'){rig.view('seat',t,true);rig.upper=true;rig.side=1}
    else if(name==='cab')rig.view('cab',t,true)
    else if(name==='train')rig.view('follow',t,true)
    else if(name==='fog'){rig.toStation(sim.net.byCode.ASD,true,true);sim.weather.set(3.276,'fog',true)}
    else if(name.startsWith('vista')){this.panels.vista(Number(name.slice(5)));rig.snap();document.getElementById('notice')!.classList.remove('open')}
    else if(['trainpanel','stationpanel','search','weather','views','settings','dispatch'].includes(name)){
      sim.weather.auto=name==='weather'
      rig.toStation(sim.net.byCode.ASD,true,true)
      this.panels.open(name.replace('panel',''))
    }
    else if(sim.net.byCode[name])rig.toStation(sim.net.byCode[name],true)
  }
}
declare global {
  interface Window {polder?: {readonly ready:boolean, stats:()=>unknown, scene:(name:string)=>void,game:Game,road:(id:number)=>ReturnType<typeof planRoad>}}
}
// An offline album link uses the public travel guide, independent of the
// review interface. Unknown stations in a regional build keep its home view.
function openBookmark(game:Game){
  const dest=new URLSearchParams(location.hash.slice(1))
  const {net,camera,sim}=game.world
  const view=dest.get('view')
  if(view&&/^\d{1,3}$/.test(view)&&vistas[+view]&&net.byCode[vistas[+view].code]){
    game.panels.vista(+view)
    camera.snap()
    return
  }
  const code=dest.get('hall')||dest.get('station')||''
  if(!/^[A-Z0-9]{1,12}$/.test(code)||!net.byCode[code])return
  const station=net.byCode[code].main,at=dest.get('at')
  if(at&&/^(?:[01]\d|2[0-3])[0-5]\d$/.test(at)){
    const hour=Number(at.slice(0,2))+Number(at.slice(2))/60
    if(sim.day)sim.seek(hour)
    sim.weather.set(hour,'sun',true)
  }
  game.panels.visit(station)
  // Offsets follow the local rail frame. A valley view can be much
  // wider than the yard, especially on a portrait screen.
  const shot=dest.get('frame')
  if(shot&&/^(?:-?\d{1,4},){5}\d{1,4}$/.test(shot)){
    const [u,v,range,yaw,pitch,height]=shot.split(',').map(Number)
    if(Math.abs(u)<=500&&Math.abs(v)<=500&&range>=40&&range<=2600&&pitch>=8&&pitch<=150&&height<=6000){
      camera.dest={...station.local(u,v),y:station.ground+height/100,
        pitch:pitch/100,yaw:yaw/100-Math.atan2(station.axis.z,station.axis.x),
        dist:range*Math.max(1,1.16/camera.camera.aspect)}
    }
  }
  camera.snap()
  if(dest.has('hall')){
    const i=floors(station)?.findIndex(q=>q.passage)??-1
    if(i<0)return
    camera.showLevel(station,i)
    game.action('passage-'+station.code)
    if(dest.get('to')==='lift')game.action('inlift')
    if(dest.get('to')==='platform')game.action('upstairs')
  }
}
requestAnimationFrame(()=>requestAnimationFrame(()=>{
  try {
    const game=new Game()
    if(location.hash)openBookmark(game)
    if(new URLSearchParams(location.search).has('review')){
      const {net,geography}=game.world
      window.polder={get ready(){return game.ready},stats:()=>game.world.stats(),scene:name=>game.scene(name),game,
        road:id=>planRoad(net,geography,net.links[id])}
    }
  }catch(e){error(e)}
}))

