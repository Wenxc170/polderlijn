import { icon, logo, type Icon } from './icons.ts'
import { clock, mod } from '../core/math.ts'
import type { World } from './renderer.ts'
import { chinese, regionName } from '../world/geography.ts'
import type { ViewMode } from './camera.ts'
import {benelux,germany} from '../data/region.ts'
import {badge,stockLabel} from '../core/identity.ts'
import {hallNote,floorTag,liftReadout} from '../core/concourse.ts'
import {trackFor} from '../core/platforms.ts'
import {floors,hallBanks,servesBank} from './sections.ts'

export const views:Record<ViewMode,string>={free:'沙盘',follow:'跟车',seat:'靠窗',cab:'驾驶室'}
export const button=(name:string,symbol:Icon,label:string,show=false,key='')=>`<button data-action="${name}" aria-label="${label}" title="${label}${key?'  '+key:''}" class="${show?'labeled':'square'}">${icon(symbol,show?19:21)}${show?'<span>'+label+'</span>':''}</button>`
const make=()=>`<header class="top-left">
  <button class="brand" title="返回阿姆斯特丹  H" data-action="home">${logo}<span><strong>欧洲铁路模拟</strong></span></button>
  ${button('search','search','搜索车站或车次',false,'/')}
</header>
<header class="top-right"><div class="timebar">
  <button id="climate" data-action="weather" title="时间与天气  T"></button>
  <i></i>${button('pause','pause','暂停 / 继续',false,'Space')}
  <button id="pace" data-action="pace" title="变速  F">1×</button>
</div>
<div class="utilities">${button('sound','mute','开启声音',false,'M')}${button('photo','camera','旅行相机',false,'K')}${button('settings','settings','设置与操作说明',false,'?')}</div>
</header>
<div class="right-edge">
  <div class="explore">
    ${button('map','map',germany?'欧洲路网':benelux?'跨境路网':'全国路网',false,'0')}
    ${button('views','picture','旅行手册',false,'G')}
    ${button('dispatch','signal','调度中心',false,'D')}
    <b id="count"></b>
  </div>
  <div class="zoom">
    <button data-action="north" aria-label="正北" title="恢复正北"><svg viewBox="0 0 32 32" id="compass" width="32" height="32"><circle cx="16" cy="16" r="14.7" fill="#e5e9e9"/><path d="M16 3.3 21 17 16 15.3 11 17Z" fill="#d44939"/><path d="m16 28.7 5-11.6-5-1.8-5 1.8Z" fill="#1c385d"/></svg></button>
    ${button('in','plus','放大',false,'+')}${button('out','minus','缩小',false,'−')}
  </div>
</div>
<button id="info" data-action="info"></button>
<div id="sections"></div>
<div id="route-menu" hidden></div>
<div id="tour" hidden></div>
<div id="journey" hidden></div>
<div id="broadcast" role="status" aria-live="polite" aria-atomic="true" hidden>
  ${icon('speaker',18)}<div><b></b><small></small></div><span></span>
</div>
<div class="ride-actions"></div>
<nav class="views">${(Object.keys(views) as ViewMode[]).map((m,i)=>button(m,m,views[m],true,String(i+1))).join('')}</nav>
<div id="perf"></div>
<button id="unhide" data-action="ui" title="恢复界面  U">${icon('expand')}</button>`

export class Hud {
  world:World
  speed=1
  muted=true
  perf=false
  root=document.querySelector<HTMLElement>('#hud')!
  noticeTimer=0
  private fields=new Map<string,{el:HTMLElement,html:string}>()
  private widgets:HTMLElement[]
  private rectangles?:{x:number,y:number,w:number,h:number}[]
  constructor(world:World) {
    this.world=world
    this.root.innerHTML=make()
    this.widgets=Array.from(this.root.querySelectorAll<HTMLElement>('#route-menu,#info,.top-left,.top-right,.views,.right-edge'))
    const observer=new ResizeObserver(()=>this.invalidateBounds())
    for(const el of this.widgets)observer.observe(el)
  }
  invalidateBounds(){this.rectangles=undefined}
  // The same widgets stay mounted. Visibility, font and breakpoint changes
  // invalidate geometry without flushing layout on every diagram frame.
  bounds(){
    if(this.rectangles)return this.rectangles
    const rects=[]
    for(const el of this.widgets){
      const {x,y,width:w,height:h}=el.getBoundingClientRect()
      if(w&&h)rects.push({x,y,w,h})
    }
    return this.rectangles=rects
  }
  button(action:string) {return this.root.querySelector<HTMLButtonElement>('[data-action="'+action+'"]')!}
  notice(text:string,fault=false){
    const el=document.querySelector<HTMLElement>('#notice')!
    el.innerHTML=(fault?icon('signal'):icon('bell'))+'<span></span>'
    el.lastElementChild!.textContent=text
    el.classList.add('open')
    clearTimeout(this.noticeTimer)
    this.noticeTimer=window.setTimeout(()=>el.classList.remove('open'),3800)
  }
  set(sel:string,html:string){
    const field=this.fields.get(sel)
    if(field?.html===html)return false
    const el=field?.el??this.root.querySelector<HTMLElement>(sel)!
    el.innerHTML=html
    this.fields.set(sel,{el,html})
    return true
  }
  render() {
    const {sim,camera:rig}=this.world,{weather:w}=sim,t=rig.train
    const data=this.root.dataset,inside=String(rig.eyeLevel),board=String(!!rig.platform?.focus)
    if(data.inside!==inside)data.inside=inside
    if(data.board!==board)data.board=board
    const isDark=w.day<.35
    document.body.classList.toggle('night',isDark)
    const wc=w.mode==='sun'&&isDark?'moon':w.mode
    this.set('#climate','<span class="meteo '+wc+'">'+icon(wc,24)+'</span><b>'+clock(w.clock)+'</b><small>'+w.temperature+'°</small>'+icon('down',13))
    this.set('[data-action="pause"]',icon(this.speed?'pause':'play',21))
    this.set('#pace',this.speed?this.speed+'×':'暂停')
    if(this.set('[data-action="sound"]',icon(this.muted?'mute':'speaker',21)))
      this.button('sound').title=this.muted?'开启声音  M':'静音  M'
    const compass=this.root.querySelector<SVGElement>('#compass')!
    compass.style.transform='rotate('+rig.yaw+'rad)'
    const count=this.root.querySelector<HTMLElement>('#count')!
    if(count.textContent!==String(sim.issues.length)){
      count.textContent=String(sim.issues.length)
      count.hidden=!sim.issues.length
    }
    for(const mode of Object.keys(views))this.button(mode).classList.toggle('active',mode===rig.mode)
    this.button('map').classList.toggle('active',rig.overview)
    const {budget}=this.world
    this.set('#perf',this.perf?this.world.fps+' fps · '+(this.world.renderer.info.render.triangles/1000).toFixed(0)+'k △'+(budget.mode<0?' · '+['均衡','减反射','节能','低分辨率'][budget.pressure]:''):'')
    let html=''
    const overview=rig.overview&&rig.mode==='free'
    const diagram=this.world.map
    const menu=this.root.querySelector<HTMLElement>('#route-menu')!
    const hide=!overview&&!diagram.active
    if(menu.hidden!==hide){menu.hidden=hide;this.invalidateBounds()}
    const viewKey=[diagram.mode,diagram.area.id,diagram.stations.size,diagram.train?.number,diagram.train?.trips,diagram.mode==='speed'?diagram.speeds.key:diagram.running.length,diagram.train?.hidden,isDark].join('|')
    if(!menu.hidden&&viewKey!==diagram.key){
      diagram.key=viewKey
      const mounted=this.set('#route-menu',diagram.menu())
      if(mounted)this.fields.delete('#map-details')
      if(diagram.mode){
        const pick=menu.querySelector<HTMLSelectElement>('#line-filter')!
        if(pick.value!==diagram.mode)pick.value=diagram.mode
        menu.firstElementChild!.classList.toggle('speed-menu',diagram.mode==='speed')
        if(this.set('#map-details',diagram.menuDetails()))this.invalidateBounds()
      }
      if(mounted)this.invalidateBounds()
    }
    document.body.classList.toggle('diagram',diagram.active)
    const st=rig.stationInfo
    const atHall=rig.station,levels=floors(atHall),cut=rig.section
    if(data.section!==String(!!cut))data.section=String(!!cut)
    let layers=''
    if(atHall&&levels&&!diagram.active&&!rig.platform&&!rig.auto&&(cut||rig.distance<580)){
      if(cut){
        layers='<div class="floor-context"><strong>'+atHall.name+' · '+cut.q.title+'</strong><span>'+cut.q.subtitle+'</span></div>'+
          '<div class="floor-tabs" role="group" aria-label="车站分层">'+levels.map((q,i)=>
          '<button data-action="floor-'+i+'" title="'+q.title+'" aria-label="'+q.tag+' 层 '+q.title+
          '" aria-pressed="'+(i===cut.index)+'">'+q.tag+'</button>').join('')+'</div>'+
          button('exterior','close','返回车站外观',false,'Esc')
      }else layers=button('section-'+atHall.code,'stairs','车站分层',true)
    }
    this.set('#sections',layers)
    const pf=rig.platform
    const at=pf?sim.platforms.get(pf.st)?.get(pf.lane):undefined
    const waiting=at?.calling&&at.from===pf?.st.main
    const enter=waiting&&!at.finished&&at.model!=='CARGO'&&at.usage(at.from)!==1&&sim.readyIn(at)>1.6
    if(overview&&!diagram.train){
      const area=diagram.active&&diagram.area.id!=='all'?diagram.area:null
      const flag=area?area.id==='germany'?'DE':'BE · NL · LU':germany?'DE · NL · BE · LU':benelux?'NL · BE · LU':'NL'
      const title=area?.label||(germany?'欧洲路网':benelux?'Benelux':'Nederland')
      html=`<div class="bar"><em>${flag}</em><strong>${area?'区域路网':germany?'全网概览':benelux?'跨境路网':'全国路网'}</strong>${icon('next',17)}</div><h2>${title}</h2><div class="detail"><i></i>${area?.stops.length??sim.net.stations.length} 座车站<span>·</span>${area?.running??sim.running.length} 列车在线</div>`
    }else if(pf?.access){
      const lift=pf.access==='lift'
      const [,title,info]=hallNote(pf.st)
      html='<div class="bar"><em>'+(lift?floorTag(pf.st):floors(pf.st.main)?.find(q=>servesBank(q,pf.st))?.tag??'0')+'</em><strong>'+(lift?'玻璃电梯':title)+'</strong>'+icon('next',17)+'</div>'+
        '<h2>'+pf.st.name+'</h2><div class="detail">'+(lift?(liftReadout(pf.st,pf.lane,sim.sceneTime)+(this.speed?'':' · 已暂停')):info)+'</div>'
    }else if(pf){
      const unit=at?badge(at):'出发时刻表'
      const activity=waiting?(at.finished?'图内终点':enter?'可上车':at.hold?'调度扣车':at.usage(at.from)===1?'只下客':'停止检票'):at?.target===pf.st.main?'即将进站':at?'驶离':'候车中'
      const actual=at&&trackFor(sim,pf.st.main,at)
      html=`<div class="bar"><em>${actual?actual+' 道':'站台'}</em><strong>${unit}</strong>${icon('next',17)}</div>
       <h2>${pf.st.name}</h2><div class="detail"><i></i>${activity}${at?'<span>·</span> <b>'+at.to.name+'</b>':''}</div>`
    }else if(st){
      html=`<div class="bar"><em>${st.code}</em><strong>${chinese[st.code]||regionName(st)}</strong>${icon('next',17)}</div><h2>${st.name}</h2><div class="detail">${icon('clock',15)+' 出发时刻表 <span>·</span> '+st.services.length+' 组线路'}</div>`
    }else {
      const station=t.calling?t.from.name:t.nextName
      const track=t.calling?trackFor(sim,t.from,t):''
      const status=t.finished?'图内终点':t.hold||t.status==='red'||t.status==='switch'||t.status==='fault'?t.waitText:t.calling?track?track+' 道':'停站':t.kmh+' km/h'
      const next=t.calling?'':t.crossing?'跨境续行':'下一站'
      html=`<div class="bar">${badge(t)}<strong>${stockLabel(t)}</strong>${icon('next',17)}</div>
      <h2>${next?'<small>'+next+'</small>':''}${station}</h2>
      <div class="detail"><i class="${t.status==='red'||t.hold?'amber':''}"></i>${status}<span>·</span> 开往 <b>${t.headsign}</b></div>`
    }
    this.set('#info',html)
    let ride=''
    if(cut){
      ride=(cut.q.bank?button('stand-'+cut.st.code,'platform','进入站台',true):cut.q.passage?button('passage-'+cut.st.code,'stairs','走进站厅',true):'')+
        button('control-'+cut.st.code,'dispatch','调度台',true)+button('exterior','free','返回外观',true)
    }else if(pf?.access){
      const banks=hallBanks(pf.st)
      const floor=floors(pf.st)?.find(q=>q.bank&&pf.st.main[q.bank]===pf.st)
      const destination=pf.st.code==='DBHBF'||pf.st.code==='BFN'?floor?.tag+' 层':'站台'
      ride=button('inlift','stairs',pf.access==='lift'?'回站厅':'跟随电梯',true)+
        (banks.length>1?button('hallbank','dispatch','换站场',true):'')+
        button('upstairs','platform','去'+destination,true)+button('floorback','free','返回分层',true)+button('free','close','返回外观',false,'P')
    }else if(pf){
      ride=button('nextbay','dispatch','换站台',true)+button('opposite','flip','另一端',true)
      ride+=button('readboard','focus',pf.focus==='sign'?'看总表':pf.focus==='hall'?'看站名':pf.focus==='name'?'回站台':'看站牌',true)
      if(hallBanks(pf.st).length)ride+=button('tohall','stairs','站厅',true)
      if(enter)ride+=button('embark','seat','上车',true)
      else ride+=button('info','clock',pf.st.tram?'车站信息':'时刻表',true)
      ride+=button('free','close','离开站台',false,'P')
    }else if(rig.mode==='seat'){
      ride=button('flip','flip',rig.side>0?'右窗':'左窗',true)
      if(t.sleeper)ride+=button('lamp',rig.lamp?'sun':'moon',rig.lamp?'熄灯':'阅读灯',true)
      if(t.stock.deck)ride+=button('deck','stairs',rig.upper?'上层':'下层',true)
      ride+=button('quiet',rig.quiet?'mute':'speaker',rig.quiet?'静音车厢':'普通车厢',true)
    }
    this.set('.ride-actions',ride)
  }
}

