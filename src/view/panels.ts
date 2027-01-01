import { Station } from '../core/network.ts'
import {floors,hallBanks,servesBank} from './sections.ts'
import {platformSide} from '../core/fixtures.ts'
import type { Train } from '../core/sim.ts'
import { clock, dist2, terrain } from '../core/math.ts'
import { modes, secondsPerTick, type Climate } from '../core/weather.ts'
import { Experience, circuits, vistas, saved, save } from '../core/experience.ts'
import { Soundscape } from '../core/sound.ts'
import { type World } from './renderer.ts'
import { Markers } from './markers.ts'
import { TravelDesk } from './travel.ts'
import { Timetable } from './timetable.ts'
import { Connections } from './connections.ts'
import { type Hud } from './hud.ts'
import { icon } from './icons.ts'
import {recordings} from './credits.ts'
import { boardSheet, btn, dispatchSheet, eventFrequency, mini, searchRows, toggle, trainSheet, viewsSheet, weatherSheet } from './templates.ts'
import {countries,germany} from '../data/region.ts'

const titles:Record<string,string>={
  search:'搜索路网',weather:'时间与天气',train:'列车详情',station:'车站信息',
  dispatch:'调度中心',views:'旅行手册',settings:'设置与操作',planner:'行程规划',almanac:'铁路时刻册'
}
export class Panels {
  layer=document.querySelector<HTMLElement>('#layer')!
  world:World
  hud:Hud
  markers:Markers
  audio:Soundscape
  exp:Experience
  desk:TravelDesk
  paper=new Timetable(this)
  shown=''
  category='all'
  cross=new Connections()
  query=''
  target:Station
  tab='issues'
  delayCountry='all'
  delayPage=0
  settingsTab='settings'
  private autoSound=true
  travelTab='sights'
  country='all'
  last=0
  pendingVista=-1
  autoTour=false
  tourIndex=0
  tourElapsed=0
  tourDuration=16
  tourAngle=0
  tourRange=0
  tourOrder:number[]=[]
  routeTitle=''
  constructor(world:World,hud:Hud,markers:Markers){
    this.world=world;this.hud=hud;this.markers=markers
    this.target=world.sim.initial.from
    this.exp=new Experience(world.sim)
    this.desk=new TravelDesk(this)
    this.exp.visit(this.target)
    this.audio=new Soundscape(world)
    const options=saved('polderlijn-settings',this.options())
    world.quality=options.quality
    world.focus=options.focus
    hud.perf=options.perf
    markers.labels=options.labels
    this.autoSound=options.autoSound
    this.audio.volume=options.volume;this.audio.speech=options.speech
    this.audio.platformSpeech=options.platformSpeech;this.audio.subtitles=options.subtitles
    if(options.delayCountry in countries)this.delayCountry=options.delayCountry
    const freq=options.frequency==='normal'||options.frequency==='high'||options.frequency==='low'?options.frequency:'real'
    world.sim.setFrequency(options.events?freq:'off')
    world.resize()
    document.addEventListener('change',e=>{
      const select=e.target as HTMLSelectElement
      if(select.id==='line-filter'){
        world.map.open(select.value,world.camera)
        select.blur()
      }
    })
    this.layer.addEventListener('input',e=>{
      const el=e.target as HTMLInputElement
      if(el.id==='clock-slider'){
        this.layer.querySelector('#time-display')!.textContent=clock(+el.value*60)
      }
      if(el.id==='volume'){
        this.audio.volume=Number(el.value)/100
        const vol=document.querySelector('#percent')
        if(vol)vol.textContent=el.value+'%'
        this.saveOptions()
      }
      if(el.id==='network-search'){this.query=el.value;this.cross.page=0;this.search()}
      if(el.id==='trip-search')this.desk.list(el.value)
    })
    this.layer.addEventListener('keydown',e=>{
      if(e.isComposing)return
      if(e.key==='Enter'&&(e.target as HTMLElement).id==='trip-search'){
        e.preventDefault()
        this.layer.querySelector<HTMLButtonElement>('#station-results .row')?.click()
      }
      if(e.key==='Enter'&&this.shown==='search'&&(e.target as HTMLElement).id==='network-search'){
        e.preventDefault()
        this.layer.querySelector<HTMLButtonElement>('#found .row')?.click()
      }
    })
    this.layer.addEventListener('change',e=>{
      if((e.target as HTMLInputElement).id==='clock-slider'){
        world.sim.seek(+(e.target as HTMLInputElement).value/60)
        this.refresh()
      }
      if((e.target as HTMLSelectElement).id==='paperhour')this.paper.hour(+(e.target as HTMLSelectElement).value)
    })
    document.addEventListener('pointerdown',e=>{
      if(e.target===world.canvas&&this.shown)this.close()
    })
  }
  options(){
    return {quality:this.world.budget.mode,focus:this.world.focus,perf:this.hud.perf,labels:this.markers.labels,
      platformSpeech:this.audio.platformSpeech,subtitles:this.audio.subtitles,
      autoSound:this.autoSound,volume:this.audio.volume,speech:this.audio.speech,events:this.world.sim.events,
      frequency:this.world.sim.frequency,delayCountry:this.delayCountry}
  }
  saveOptions(){save('polderlijn-settings',this.options())}
  // Only the first explicit ride or station gesture can unlock audio.
  // Never undo a mute action on a view change, even after a reload.
  private startRideAudio(){
    const {audio,hud}=this
    if(!this.autoSound||audio.context||!audio.volume||navigator.userActivation?.isActive===false)return
    audio.toggle(false).then(()=>{hud.muted=!audio.on}).catch(()=>{
      hud.muted=true;hud.notice('点按右上角扬声器开启声音')
    })
    hud.muted=!audio.on
  }
  close(){
    this.layer.innerHTML=''
    this.shown=''
    document.body.removeAttribute('data-panel')
  }
  open(panel:string){
    if(this.shown===panel){this.close();return}
    this.shown=panel
    if(panel==='search'){this.query='';this.category='all'}
    if(panel==='dispatch')this.tab='issues'
    if(panel==='views')this.travelTab='sights'
    document.body.dataset.panel=panel
    const isLeft=['search','train','station','planner','almanac'].includes(panel)
    this.layer.innerHTML=`<aside class="panel ${isLeft?'left':'right'} ${panel==='views'?'travelbook':panel}" aria-label="${titles[panel]}">
      <div class="p-head"><h3>${titles[panel]}</h3>
        ${panel==='train'?btn('boardcurrent',icon('clock',16)+' 时刻表','muted-button'):''}
        ${panel==='station'||panel==='almanac'?btn('search',icon('search',16)+' 搜索','muted-button'):''}
        ${panel==='search'?btn('planner',icon('ticket',16)+' 行程规划','muted-button'):''}
        ${btn('close',icon('close',19),'x','aria-label="关闭"')}</div>
      <div class="p-body"></div>
    </aside>`
    this.refresh()
    if(panel==='search')this.layer.querySelector('input')?.focus()
  }
  switchTo(name:string){
    if(name===this.shown)this.refresh()
    else this.open(name)
  }
  search(){
    const results=this.layer.querySelector<HTMLElement>('#found')!
    results.innerHTML=this.category==='cross'?this.cross.html(this.world.sim,this.query):searchRows(this.world.sim,this.query,this.category)
    results.scrollTop=0
  }
  updateTime(){
    const clockEl=this.layer.querySelector('#time-display')
    if(clockEl)clockEl.textContent=clock(this.world.sim.weather.clock)
  }
  refresh(){
    const {sim,camera:rig}=this.world
    if(!this.shown)return
    const body=this.layer.querySelector<HTMLElement>('.p-body')!
    const original=body.scrollTop
    const active=body.contains(document.activeElement)?(document.activeElement as HTMLElement)?.dataset.action:''
    let content=''
    switch(this.shown){
      case 'search':
        content=`<div class="inputbox">${icon('search')}<input id="network-search" type="search" spellcheck="false" placeholder="${this.category==='cross'?'城市、运营商或车次，如 伦敦、DB':'站名、站码或车次，如 UT、2731'}" aria-label="站名、站码或车次"></div><div class="tabs">${[['all','全部'],['stations','车站'],['trains','列车'],['cross','国际']].map(([id,t])=>btn('cat-'+id,t,id===this.category?'checked':'')).join('')}</div><div id="found"></div>`
        break
      case 'planner':content=this.desk.html();break
      case 'almanac':content=this.paper.html();break
      case 'train':content=trainSheet(sim,rig.train);break
      case 'station':content=boardSheet(sim,this.target);break
      case 'dispatch':content=dispatchSheet(sim,this.tab,this.delayCountry,this.delayPage);break
      case 'weather':content=weatherSheet(sim);break
      case 'views':content=viewsSheet(this.exp,this.travelTab,this.country);break
      case 'settings':content=this.settings();break
    }
    if(body.innerHTML!==content)body.innerHTML=content
    if(this.shown==='search'){
      const input=this.layer.querySelector<HTMLInputElement>('#network-search')!
      input.value=this.query;this.search()
    }
    body.scrollTop=original
    if(this.shown==='planner'&&this.desk.field){
      this.desk.list('')
      body.querySelector<HTMLInputElement>('#trip-search')?.focus()
      return
    }
    if(active)body.querySelector<HTMLElement>('[data-action="'+active+'"]')?.focus({preventScroll:true})
  }
  settings(){
    const {world:w,hud,markers,audio}=this
    const help=[['平移沙盘','左键拖动 / 方向键'],['旋转与俯仰','右键拖动 / Shift + 拖动'],['缩放','滚轮 / 双指捏合 / ±'],['选择车站、列车','单击模型或地图站名'],['沙盘、跟车、靠窗、司机室','1 / 2 / 3 / 4'],['车内转头','拖动'],['全国路网、回到阿姆斯特丹','0 / H'],['暂停、调整速度','空格 / F'],['搜索、行程规划、旅行手册','/　R　G'],['线路图、站台','L / P'],['调度中心、车站调度台','D / J'],['时间、天气','T'],['声音、司机室按住鸣笛','M / B'],['重播当前广播','N'],['拍摄照片、明信片、纪念票','K'],['隐藏界面、退出','U / Esc']]
    const helpMode=this.settingsTab==='guide'
    return `<div class="tabs">${btn('prefs','偏好',helpMode?'':'checked')}${btn('guide','操作指南',helpMode?'checked':'')}</div>`+
      (helpMode?`<dl class="keys">${help.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')}</dl>
        <p class="subnote">按 J 进入车站调度台。拖动时间轴回放图定股道，切到「沙盘联控」选择接近的列车，可改派、优先放行或扣车。点站场两侧站码锁定出站方向。单线区间要等对向列车通过才会放行。</p>
        <p class="subnote">在「全天使用」点一个色块，查这条股道一小时内的到发。查车号时选「铁路时刻册」下的结果，点「股道追踪」可沿同一班车逐站切换。选择「调时试乘」会把沙盘调到图内首站发车前。</p>
        <p class="subnote">按 / 后选「国际」，可按运营商、车号或目的地筛选。点车次看全程，黄色跟车键可进入沙盘正在运行的区段。浅灰色的图外站点只列当地时刻。</p>
        <p class="subnote">1× 下现实 1 秒约为 ${secondsPerTick.toFixed(1)} 个模拟秒，列车按右上角时钟到发。工作日运行图以 2027 年 1 月 12 日为主，部分德铁车次采用 2026 年 12 月 22 日计划。调节时钟会按新时刻重排列车，结束当前行程。车次牌按运营商着色，晚点按列车所在国家筛选。</p>
        <p class="subnote">在车站点「出发」可选择目的地，查看换乘路线。按 P 站在站台上，拖动环顾、滚轮变焦，可换站台或直接上车。按 G 打开旅行手册，在「主题巡游」里选路线，或按时间自动巡游，拖动画面即可退出。</p>
        <p class="subnote">首次选车、看站或进入站台会开启声音。按 M 静音后切换视角会保持静音。按 N 可重播当前位置的广播。司机室里按住 B 或喇叭按钮可持续鸣笛。</p>
        <p class="subnote">跟车、靠窗和司机室都能听到下一站和进站广播。列车不停靠的车站会跳过。跟车停稳后，若停留时间足够，还能听到站台的发车通知。按 P 进入站台或推近车站，可以听到列车类型和目的地。股道请看发车屏。静音车厢内不播报。</p>
        ${recordings()}
        <p class="subnote">Source: NMBS-SNCB – Open Data – 2026-12-26<br>Administration des transports publics · Luxembourg · 2026-12-24<br>DELFI e.V. / GTFS.de · 2026-12-26 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a><br>SNCF Voyageurs · 2026-12-27 · <a href="https://data.sncf.com/pages/licence/" target="_blank" rel="noopener">ODbL</a><br>车次、停站与时刻经过提取和压缩。站台和线形资料含 © ProRail、Infrabel 和 DB InfraGO。底图与路网参考 Natural Earth。荷兰铁路桥参考 <a href="https://mapservices.prorail.nl/arcgis/rest/services/Kunstwerken_gebouwen_002/FeatureServer/7" target="_blank" rel="noopener">© ProRail</a>，比利时铁路桥位置参考 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a>。<br>Administrative boundaries: © EuroGeographics<br>地形按模型比例重新采样自 <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Mapzen Terrain Tiles</a>。Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers. Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich. Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration.<br>铃声和部分语句取自铁路实录，动态站名等由 Piper 合成。法语训练语料 <a href="https://doi.org/10.7488/ds/1705" target="_blank" rel="noopener">SIWIS</a> · J. Yamagishi, P.-E. Honnet, P. Garner, A. Lazaridis · Edinburgh 2017 · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p>`:
        `<div class="section"><h4>画质</h4><small>WebGL 2</small></div>
         <div class="equal">${['自动','节能','均衡','精细'].map((s,i)=>mini('quality-'+(i?i-1:'auto'),s,w.budget.mode===i-1?'on':'')).join('')}</div>
         ${toggle('focus','微缩景深',!!w.focus)}
         ${toggle('labels','路网地名',markers.labels)}
         ${toggle('performance','帧率和三角形数',hud.perf)}
         ${eventFrequency(w.sim)}
         <div class="section"><h4>车站与列车广播</h4><small>N 重播当前广播</small></div>
         ${toggle('speech','车内广播',audio.speech,'跟车、靠窗、司机室 · 发车后和进站前播报')}
         ${toggle('platformspeech','站台广播',audio.platformSpeech,'跟车停稳、站台、车站近景 · 列车类型和目的地')}
         ${toggle('subtitles','广播字幕',audio.subtitles)}
         <div class="section"><h4>音量</h4><small id="percent">${Math.round(audio.volume*100)}%</small></div>
         <input id="volume" type="range" min="0" max="100" value="${Math.round(audio.volume*100)}" aria-label="音量">
         <div class="equal">${mini('sound',icon(hud.muted?'mute':'speaker',17)+(hud.muted?'开启声音 · M':'静音 · M'))}</div>
         <div class="equal tools">${mini('ui',icon('camera',16)+' 隐藏界面')}${mini('fullscreen',icon('expand',16)+' 切换全屏')}</div>
         <div class="equal tools">${mini('photo',icon('camera',16)+' 旅行相机 · K')}</div>
         <p class="subnote">${germany?'德国、荷兰、比利时、卢森堡及法奥瑞边境':'微缩铁路'}共 ${w.net.stations.length.toLocaleString('en-US')} 座车站。1× 下现实 1 秒约为 ${secondsPerTick.toFixed(1)} 个模拟秒，列车按右上角时钟到发。</p>
         <div class="fine">欧洲铁路模拟　2.3</div>`)
  }
  visit(s:Station,overview=false){
    this.close();this.pendingVista=-1
    if(!this.autoTour)this.startRideAudio()
    const {camera:rig,sim}=this.world
    rig.toStation(s)
    const current=sim.running.filter(t=>t.calling&&t.from===s).sort((a,b)=>Number(b.line.fast)-Number(a.line.fast))[0]
    if(current)rig.train=current
    else {
      const match=sim.board(s,1)[0]
      if(match)rig.train=match.train
    }
    this.target=s
    if(overview)this.open('station')
  }
  ride(t:Train,info=false){
    this.startRideAudio()
    this.close();this.pendingVista=-1;this.world.camera.view('follow',t)
    if(info)this.open('train')
  }
  vista(i:number){
    const v=vistas[i],{net,camera:rig,sim}=this.world
    const st=net.byCode[v.code]
    // Rebuild the timetable first. Otherwise the next frame replaces
    // the local train we just chose with an unrelated train in Berlin.
    if(sim.day)sim.seek(v.hour)
    sim.weather.set(v.hour,v.weather,true)
    this.visit(st)
    this.pendingVista=i
    let p=st.local(v.u??0,v.v??0),height=st.tunnel?-1:st.y+3,dir=Math.atan2(st.axis.z,st.axis.x)
    let note=st.name
    if(v.position){
      const [code,at,offset=0]=v.position
      const link=st.edges.find(l=>l.code===code)!
      const pos=link.point(at,offset)
      p=pos;dir=Math.atan2(pos.dz,pos.dx);rig.station=null
      height=pos.y+1.2
      if(v.lift&&link.liftSpan&&!sim.faultFor.has(link))sim.incident('bridge',link,false)
      if(link.tunnels.length&&!this.autoTour){
        // Pick an actual approaching service instead of an unrelated
        // train that happens to be waiting in the nearest yard.
        let best=Infinity
        for(const t of sim.running){
          if(t.finished||t.model==='CARGO'||t.hold)continue
          const i=t.line.links.indexOf(link)
          if(i<0)continue
          const along=t.line.offset[i]+(t.line.nodes[i]===link.a?at:link.length-at)
          const left=(along-t.line.offset[t.index])*t.dir-t.pos
          if(left<-t.half||left>=best)continue
          best=left;rig.train=t
          note=t.number+' · 按 2 跟车'
        }
      }
    }else if(v.bridge){
      const bridge=net.links.filter(e=>!v.lift||e.liftSpan).flatMap(e=>e.bridges.map(([a,b])=>({e,q:e.point((a+b)*.5),len:b-a}))).sort((a,b)=>dist2(a.q,st)-dist2(b.q,st))[0]
      if(bridge){p=bridge.q;height=bridge.q.y+1;dir=Math.atan2(bridge.q.dz,bridge.q.dx)}
      if(v.lift&&bridge){
        sim.incident('bridge',bridge.e,false)
        height=bridge.q.y+5
      }
      rig.station=null
    }
    rig.dest={...p,y:v.height===undefined?height:(v.landform?terrain(p.x,p.z):st.ground)+v.height,pitch:v.pitch,dist:v.range*Math.max(1,1.16/rig.camera.aspect),yaw:v.yaw-dir}
    if(rig.mode==='free'&&v.weather==='fog'&&!sim.initial.hidden){rig.train=sim.initial}
    if(!this.autoTour)this.hud.notice(v.title+' · '+note)
  }
  stopTour(){
    if(!this.autoTour)return
    this.autoTour=false
    this.tourOrder=[]
    this.routeTitle=''
    this.hud.root.querySelector<HTMLElement>('#tour')!.hidden=true
    this.world.canvas.style.opacity=''
    this.pendingVista=-1
  }
  tourShot(idx:number){
    this.autoTour=true
    const {camera:rig,net}=this.world
    if(!this.tourOrder.length)this.tourOrder=vistas.map((_,i)=>i)
      .filter(i=>this.country==='all'||net.byCode[vistas[i].code].country===this.country)
      .sort((a,b)=>(vistas[a].hour+15.31)%24-(vistas[b].hour+15.31)%24)
    if(!this.tourOrder.length){this.stopTour();this.hud.notice('这一区域还没有巡游景点');return}
    this.tourIndex=(idx+this.tourOrder.length)%this.tourOrder.length
    this.tourElapsed=0
    const i=this.tourOrder[this.tourIndex],v=vistas[i]
    this.vista(i)
    this.tourDuration=v.lift?38:v.code==='LPFK'||v.code==='BFNR'?26:16
    this.tourAngle=rig.dest.yaw
    this.tourRange=rig.dest.dist
    rig.dest.yaw-=.121;rig.dest.dist*=1.08
    rig.snap()
    if(!this.hud.speed)this.hud.speed=1
    const panel=this.hud.root.querySelector<HTMLElement>('#tour')!
    panel.hidden=false
    panel.innerHTML=`<small>${this.tourIndex+1} / ${this.tourOrder.length}</small><span class="tour-name">${this.routeTitle?'<em>'+this.routeTitle+'</em>':''}<b>${v.title}</b></span>`+
      btn('previous',icon('next',18),'previous','aria-label="上一景"')+
      btn('skip',icon('next',18),'','aria-label="下一景"')+btn('endtour',icon('close',17),'','aria-label="结束巡游"')+'<i></i>'
  }
  tourFrame(dt:number){
    if(!this.autoTour||!this.hud.speed)return
    this.tourElapsed+=dt
    const t=this.tourElapsed/this.tourDuration
    const rig=this.world.camera
    rig.dest.yaw=this.tourAngle+(2*t-1)*.121
    rig.dest.dist=this.tourRange*(1.08-.15*t)
    this.hud.root.querySelector<HTMLElement>('#tour i')!.style.transform='scaleX('+t+')'
    this.world.canvas.style.opacity=String(Math.max(0,Math.min(1,this.tourElapsed*2,(this.tourDuration-this.tourElapsed)*2)))
    if(t>=1)this.tourShot(this.tourIndex+1)
  }
  board(st:Station){
    this.startRideAudio()
    this.target=st.main;this.switchTo('station')
  }
  action(a:string):boolean{
    const [k,id]=a.split('-'),{sim,camera:rig,net}=this.world,h=this.hud,st=this.target
    if(['follow','cab','seat','embark','depart','returntrip'].includes(a))this.startRideAudio()
    const t=k==='priority'||k==='hold'?sim.trains.find(q=>q.id===+id)??rig.train:rig.train,w=sim.weather
    if(a==='tour'||k==='circuit'){
      const route=k==='circuit'?circuits[+id]:undefined
      this.desk.stop()
      this.routeTitle=route?.title??''
      this.tourOrder=route?.order??[]
      this.tourShot(0)
      return true
    }
    if(this.autoTour&&(a==='skip'||a==='previous')){
      this.tourShot(this.tourIndex+(a==='skip'?1:-1))
      return true
    }
    if(this.autoTour&&!['sound','ui','pause','pace','horn'].includes(a)){
      this.stopTour()
      if(a==='escape'||a==='endtour')return true
    }
    if(this.desk.handle(a,k,id))return true
    if(this.paper.handle(k,id))return true
    if(k==='vista'||a==='home')this.desk.stop()
    if(titles[a]){
      this.open(a);return true
    }
    if(a==='close'||a==='escape'&&this.shown){this.close();return true}
    const chart=this.world.map
    if(k==='section'||k==='floor'){
      const s=k==='section'?net.byCode[id]:rig.section?.st
      if(!s)return true
      this.close();this.markers.hover=null
      this.desk.stop()
      if(chart.mode)chart.open('',rig)
      rig.showLevel(s,k==='section'?0:Number(id));this.target=s
      return true
    }
    if(rig.section&&(a==='exterior'||a==='escape'||a==='free')){
      rig.toStation(rig.section.st)
      return true
    }
    if(k==='area'){
      this.markers.hover=null
      chart.selectArea(id,rig)
      return true
    }
    if(a==='limits'||a==='limitsall'){
      this.close();this.markers.hover=null
      if(a==='limitsall')chart.selectArea(chart.area.id,rig)
      else chart.open('speed',rig)
      return true
    }
    if(a==='layers'||a==='showline'||a==='escape'&&chart.mode){
      this.close()
      chart.open(a==='showline'?'service':chart.mode?'':'track',rig)
      this.markers.hover=null
      return true
    }
    if(chart.mode&&['home','map','free','cab','seat','follow'].includes(a))chart.open('',rig)
    if(a==='info'){
      if(rig.overview&&!this.world.map.train)this.open('search')
      else if(rig.stationInfo)this.board(rig.stationInfo)
      else this.open('train')
      return true
    }
    if(k==='board'){this.board(net.byCode[id]);return true}
    if(k==='boardcurrent'){this.board(t.publicStop);return true}
    if(k==='stand'||k==='passage'&&rig.section?.q.passage){
      const s=(id?net.byCode[id]:this.shown==='station'?st:rig.station||t.publicStop).main
      this.close()
      if(rig.platform&&!id){rig.free();return true}
      const level=rig.section?.st===s?rig.section.q:undefined
      const match=level?.bank?s[level.bank]:undefined
      const groups=level?.banks??(match?[match]:s.groups)
      const present=groups.flatMap(q=>Array.from(sim.platforms.get(q)!.values())).find(a=>a.calling&&a.from===s)
      const train=t.from===s&&t.calling&&groups.includes(t.floor)?t:present
      const row=train?undefined:sim.board(s,match?32:1).find(r=>groups.includes(r.floor))
      const floor=train?.floor??row?.floor??groups[0]
      const lane=train?.platform??floor.lanes[(row?.platform||floor.lanes.length)-1]??floor.lanes[0]
      if(train)rig.train=train
      else if(row)rig.train=row.train
      this.startRideAudio()
      rig.stand(floor,lane,train?.link.port(s)??(s.edges.every(e=>e.port(s)===s.edges[0].port(s))?-s.edges[0].port(s):1),undefined,k==='passage'?'passage':undefined)
      this.target=s
      return true
    }
    if(rig.platform&&(a==='tohall'||a==='hallbank')){
      const {st:s,lane,dir,access}=rig.platform
      const banks=hallBanks(s)
      if(!banks.length)return true
      const index=Math.max(0,banks.indexOf(s)),change=a==='hallbank'
      const bank=banks[change?(index+1)%banks.length:index]
      const target=bank===s?lane:bank.lanes.find(k=>sim.platforms.get(bank)?.has(k))??bank.lanes[0]
      const at=sim.platforms.get(bank)?.get(target)
      if(at)rig.train=at
      rig.stand(bank,target,at?.link.port(s.main)??dir,undefined,change?access:'passage')
      return true
    }
    if(rig.platform?.access&&['inlift','upstairs','floorback'].includes(a)){
      const {st:s,lane,dir,access}=rig.platform
      if(a==='floorback')rig.showLevel(s.main,Math.max(0,floors(s.main)?.findIndex(q=>servesBank(q,s))??0))
      else rig.stand(s,lane,dir,undefined,a==='upstairs'?undefined:access==='lift'?'passage':'lift')
      return true
    }
    if(rig.platform&&['embark','nextbay','opposite','readboard'].includes(a)){
      const {st:s,lane,dir,focus}=rig.platform
      if(a==='readboard'){
        rig.stand(s,lane,dir,focus==='sign'?'hall':focus==='hall'?'name':focus==='name'?undefined:'sign')
        return true
      }
      const other=a==='nextbay'&&s.platform(lane)===s.lanes.length
      const cycle=s.groups.filter(g=>!g.passOnly)
      const floor=other?cycle[(cycle.indexOf(s)+1)%cycle.length]:s
      const bay=a==='nextbay'?floor.lanes[other?0:s.platform(lane)]:lane
      const train=sim.platforms.get(floor)?.get(bay)
      if(a==='embark'){
        if(train?.calling&&!train.finished&&train.from===s.main&&train.model!=='CARGO'&&train.usage(s.main)!==1&&sim.readyIn(train)>1.6){
          this.desk.stop()
          rig.side=platformSide(s,bay)*train.link.port(s)
          rig.view('seat',train,true)
        }else h.notice('车门已关闭')
        return true
      }
      if(train)rig.train=train
      rig.stand(floor,bay,a==='opposite'?-dir:dir,focus)
      return true
    }
    if(k==='visit'){this.visit(net.byCode[id]);return true}
    if(k==='ride'){
      const selected=sim.trains.find(q=>q.id===+id)
      if(selected&&!selected.hidden){
        if(this.shown==='station'){
          const departure=sim.board(st,12).find(row=>row.train===selected)
          if(departure&&departure.number!==selected.number)h.notice(selected.number+' 折返后担当 '+departure.number)
        }
        this.ride(selected,true)
      }
      else h.notice('这班车已收车')
      return true
    }
    if(k==='vista'){this.vista(+id);return true}
    if(k==='worksite'){
      const e=net.links.find(e=>e.closed)!
      const [a,b]=e.bridges[0]||[215,355]
      const pos=e.point((a+b)*.5)
      this.close()
      rig.lookAt(pos,127)
      rig.dest.y=pos.y+3;rig.dest.yaw=.54-Math.atan2(pos.dz,pos.dx);rig.dest.pitch=.396
      h.notice('Gouwespoorbrug · 区间施工封锁')
      return true
    }
    if(k==='lift'){
      const e=net.links[+id]
      const event=sim.faultFor.get(e)??sim.incident('bridge',e)
      if(event){
        this.close()
        if(!h.speed)h.speed=1
        return this.action('locate-'+event.id)
      }
      return true
    }
    if(k==='locate'){
      const i=sim.issues.find(issue=>issue.id===+id)
      if(i){
        const e=i.link
        const lift=i.type==='bridge'&&e.liftSpan
        const s=lift?(lift[0]+lift[1])*.5:e.length*.5
        const p=e.point(s)
        rig.lookAt(p,i.type==='bridge'?159:clampRange(e.length))
        rig.dest.y=p.y+(lift?7:2);rig.dest.yaw=.48-Math.atan2(p.dz,p.dx);rig.dest.pitch=lift?.32:.55
      }
      return true
    }
    if(k==='cat'){
      this.category=id;this.cross.page=0
      if(id==='cross'){this.cross.mode='all';this.cross.live=false}
      this.refresh()
      if(id!=='cross')this.layer.querySelector('input')?.focus()
      return true
    }
    if(k==='onboard'){
      const target=sim.running.find(q=>q.id===+id)
      if(target&&target.duties[target.dir>0?0:1]?.id===+a.split('-')[2])this.ride(target,true)
      else {this.search();h.notice('这班列车已收车或折返')}
      return true
    }
    if(k==='cross'||k==='crossmode'||k==='crosspage'){
      if(k==='cross')this.cross.mode=id
      if(k==='crossmode')this.cross.live=id==='live'
      this.cross.page=k==='crosspage'?+id:0
      this.search();return true
    }
    if(k==='tab'){this.tab=id;this.refresh();return true}
    if(k==='delays'){
      this.delayCountry=id;this.delayPage=0;this.saveOptions();this.refresh();return true
    }
    if(k==='delaypage'){
      this.delayPage=Math.max(0,+id);this.refresh();return true
    }
    if(k==='frequency'&&(id==='real'||id==='low'||id==='normal'||id==='high'||id==='off')){
      sim.setFrequency(id)
      this.saveOptions();this.refresh();return true
    }
    if(k==='hold'||k==='priority')h.notice(sim.order(t,k))
    else if(a==='special')sim.eventsOpen=!sim.eventsOpen
    else if(a==='sights'||a==='passport'||a==='circuits'||k==='country'){
      if(k==='country')this.country=id
      else this.travelTab=a
      const body=this.layer.querySelector<HTMLElement>('.p-body')
      if(body)body.scrollTop=0
    }
    else if(k==='climate'&&modes.includes(id as Climate)){w.set(w.hour,id as Climate,!h.speed);w.auto=false}
    else if(k==='time')sim.seek(Number(id))
    else if(a==='weather-auto')w.auto=!w.auto
    else if(a==='guide'||a==='prefs')this.settingsTab=a==='guide'?'guide':'settings'
    else if(a==='sound'||a==='horn'||a==='listen'){
      const audio=this.audio
      const start=async()=>{
        if(a==='sound'||!audio.on)await audio.toggle(false)
        h.muted=!audio.on
        if(a==='sound'){
          this.autoSound=audio.on
          this.saveOptions()
        }
        if(!h.muted){
          if(a==='horn')audio.horn()
          if(a==='listen'&&!audio.listen())h.notice(!h.speed?'继续运行后按 N 重播':!audio.volume?'请先调高音量':'请跟随客车或靠近车站，并开启相应广播')
        }
        if(this.shown==='settings')this.refresh()
      }
      void start().catch(()=>h.notice('浏览器未能开启音频'))
      return true
    }
    else if(k==='quality'){this.world.quality=id==='auto'?-1:+id;this.world.resize()}
    else if(a==='focus'){this.world.focus=this.world.focus?0:1}
    else if(a==='performance')h.perf=!h.perf
    else if(a==='labels')this.markers.labels=!this.markers.labels
    else if(a==='speech')this.audio.speech=!this.audio.speech
    else if(a==='platformspeech')this.audio.platformSpeech=!this.audio.platformSpeech
    else if(a==='subtitles'){
      this.audio.subtitles=!this.audio.subtitles
      if(this.audio.pa){this.audio.pa.subtitles=this.audio.subtitles;this.audio.pa.sync()}
    }
    else if(a==='fullscreen'){
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
      else document.documentElement.requestFullscreen?.().catch(()=>h.notice('可按 F11 切换全屏'))
    }else {
      if(['home','map','ui','free','cab','seat','follow'].includes(a))this.close()
      return false
    }
    if(this.shown==='settings')this.saveOptions()
    this.refresh()
    return true
  }
  update(time:number) {
    const {camera:rig,sim}=this.world
    this.audio.update(this.hud.speed)
    this.exp.update(rig.train,rig.inside,rig.mode==='cab')
    const scale=Math.max(1,1.18/rig.camera.aspect)
    if(rig.station&&rig.distance<406*scale&&dist2(rig.station,rig.center)<118**2)this.exp.visit(rig.station)
    if(this.pendingVista>=0&&rig.distance<367*scale&&Math.hypot(rig.current.x-rig.dest.x,rig.current.z-rig.dest.z)<10){
      this.exp.postmark(this.pendingVista);this.pendingVista=-1
    }
    if(time-this.last>850){
      if(this.shown==='weather'){
        const slider=document.querySelector<HTMLInputElement>('#clock-slider')!
        const w=sim.weather
        if(!slider.matches(':active,:focus-visible')){
          slider.value=String(Math.floor(w.clock/60))
          if(this.layer.querySelector<HTMLElement>('.big-time')?.dataset.front!==w.mode+w.temperature)this.refresh()
        }
        if(!slider.matches(':active'))this.updateTime()
      }else if(['station','train','dispatch'].includes(this.shown)&&!this.layer.matches(':has(button:active)'))this.refresh()
      this.last=time
    }
  }
}
function clampRange(distance:number){return Math.max(125,Math.min(320,distance*.7))}

