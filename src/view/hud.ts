import { icon, logo, type Icon } from './icons.ts'
import { clock, mod } from '../core/math.ts'
import type { World } from './renderer.ts'
import { chinese, regionName } from '../world/geography.ts'
import type { ViewMode } from './camera.ts'
import {benelux} from '../data/region.ts'
import {trackFor} from '../core/platforms.ts'

export const views:Record<ViewMode,string>={free:'沙盘',follow:'跟车',seat:'靠窗',cab:'驾驶室'}
export const button=(name:string,symbol:Icon,label:string,show=false,key='')=>`<button data-action="${name}" aria-label="${label}" title="${label}${key?'  '+key:''}" class="${show?'labeled':'square'}">${icon(symbol,show?19:21)}${show?'<span>'+label+'</span>':''}</button>`
const make=()=>`<header class="top-left">
  <button class="brand" title="返回阿姆斯特丹  H" data-action="home">${logo}<span><strong>Polderlijn</strong><small>${benelux?'荷比卢铁路':'微缩荷兰铁路'}</small></span></button>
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
    ${button('map','map',benelux?'跨境路网':'全国路网',false,'0')}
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
  constructor(world:World) {
    this.world=world
    this.root.innerHTML=make()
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
    const e=this.root.querySelector<HTMLElement>(sel)!
    if(e.dataset.last!==html){e.innerHTML=html;e.dataset.last=html}
  }
  render() {
    const {sim,camera:rig}=this.world,{weather:w}=sim,t=rig.train
    this.root.dataset.inside=String(rig.eyeLevel)
    const isDark=w.day<.35
    document.body.classList.toggle('night',isDark)
    const wc=w.mode==='sun'&&isDark?'moon':w.mode
    this.set('#climate','<span class="meteo '+wc+'">'+icon(wc,24)+'</span><b>'+clock(w.clock)+'</b><small>'+w.temperature+'°</small>'+icon('down',13))
    this.set('[data-action="pause"]',icon(this.speed?'pause':'play',21))
    this.set('#pace',this.speed?this.speed+'×':'暂停')
    this.set('[data-action="sound"]',icon(this.muted?'mute':'speaker',21))
    this.button('sound').title=this.muted?'开启声音  M':'静音  M'
    const compass=this.root.querySelector<SVGElement>('#compass')!
    compass.style.transform='rotate('+rig.yaw+'rad)'
    const count=this.root.querySelector<HTMLElement>('#count')!
    count.textContent=String(sim.issues.length);count.hidden=!sim.issues.length
    for(const mode of Object.keys(views))this.button(mode).classList.toggle('active',mode===rig.mode)
    this.button('map').classList.toggle('active',rig.overview)
    const {budget}=this.world
    this.set('#perf',this.perf?this.world.fps+' fps · '+(this.world.renderer.info.render.triangles/1000).toFixed(0)+'k △'+(budget.mode<0?' · '+['均衡','减反射','节能','低分辨率'][budget.pressure]:''):'')
    let html=''
    const overview=rig.overview&&rig.mode==='free'
    const diagram=this.world.map
    const menu=this.root.querySelector<HTMLElement>('#route-menu')!
    menu.hidden=!overview&&!diagram.active
    const viewKey=[diagram.mode,diagram.train?.number,diagram.train?.trips,diagram.running.length,diagram.train?.hidden,isDark].join('|')
    if(!menu.hidden&&viewKey!==diagram.key){diagram.key=viewKey;this.set('#route-menu',diagram.menu())}
    document.body.classList.toggle('diagram',diagram.active)
    const st=rig.stationInfo
    const pf=rig.platform
    const at=pf?sim.platforms.get(pf.st)?.get(pf.lane):undefined
    const waiting=at?.calling&&at.from===pf?.st
    const enter=waiting&&!at.finished&&at.model!=='CARGO'&&at.usage(at.from)!==1&&sim.readyIn(at)>1.6
    if(overview&&!diagram.train){
      html=`<div class="bar"><em>${benelux?'NL · BE · LU':'NL'}</em><strong>${benelux?'跨境路网':'全国路网'}</strong>${icon('next',17)}</div><h2>${benelux?'Benelux':'Nederland'}</h2><div class="detail"><i></i>${sim.net.stations.length} 座车站<span>·</span>${sim.running.length} 列车在线</div>`
    }else if(pf){
      const unit=at?.number||'出发时刻表'
      const activity=waiting?(at.finished?'图内终点':enter?'可上车':at.hold?'调度扣车':at.usage(at.from)===1?'只下客':'停止检票'):at?.target===pf.st?'即将进站':at?'驶离':'候车中'
      const actual=at&&trackFor(sim,pf.st,at)
      html=`<div class="bar"><em>${actual?actual+' 道':'站台'}</em><strong>${unit}</strong>${icon('next',17)}</div>
       <h2>${pf.st.name}</h2><div class="detail"><i></i>${activity}${at?'<span>·</span> <b>'+at.to.name+'</b>':''}</div>`
    }else if(st){
      html=`<div class="bar"><em>${st.code}</em><strong>${chinese[st.code]||regionName(st)}</strong>${icon('next',17)}</div><h2>${st.name}</h2><div class="detail">${icon('clock',15)} 出发时刻表 <span>·</span> ${st.services.length} 组线路</div>`
    }else {
      const station=t.calling?t.from:t.next
      const track=t.calling?trackFor(sim,t.from,t):''
      const status=t.finished?'图内终点':t.hold||t.status==='red'||t.status==='switch'||t.status==='fault'?t.waitText:t.calling?track?track+' 道':'停站':t.kmh+' km/h'
      const next=t.calling?'':'下一站'
      const type=t.model==='VIRM'?'双层城际':t.stock.name
      html=`<div class="bar"><em>${t.number}</em><strong>${t.model} <span>·</span> ${type}</strong>${icon('next',17)}</div>
      <h2>${next?'<small>'+next+'</small>':''}${station.name}</h2>
      <div class="detail"><i class="${t.status==='red'||t.hold?'amber':''}"></i>${status}<span>·</span> 开往 <b>${t.to.name}</b></div>`
    }
    this.set('#info',html)
    let ride=''
    if(pf){
      ride=button('nextbay','dispatch','换站台',true)+button('opposite','flip','另一端',true)
      if(enter)ride+=button('embark','seat','上车',true)
      else ride+=button('info','clock','时刻表',true)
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

