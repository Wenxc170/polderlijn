import { clock, pad, mod } from '../core/math.ts'
import {floors} from './sections.ts'
import { climates, modes, type Climate } from '../core/weather.ts'
import { type Simulation, Train, incidents, type Incident } from '../core/sim.ts'
import { type Station } from '../core/network.ts'
import { badges, circuits, type Experience, vistas } from '../core/experience.ts'
import { chinese, regionName } from '../world/geography.ts'
import { icon, type Icon } from './icons.ts'
import { almanac,destination,origin } from '../core/almanac.ts'
import { badge,district,stockLabel } from '../core/identity.ts'
import { stateNames,states } from '../data/germany.ts'
import { observations,observed } from '../core/reliability.ts'
import {layout,published,trackTitle,trackFor} from '../core/platforms.ts'
import { benelux,countries,germany, type Country } from '../data/region.ts'

export const btn=(action:string,label:string,cls='',opt='')=>`<button class="${cls}" data-action="${action}" ${opt}>${label}</button>`
export const tag=(t:Train)=>badge(t)
export const toggle=(action:string,label:string,checked:boolean,subtitle='')=>btn(action,`<span>${label}${subtitle?'<small>'+subtitle+'</small>':''}</span><i></i>`,'toggle '+(checked?'yes':''),'role="switch" aria-checked="'+checked+'"')
const rows=(html:string)=>'<div class="rows">'+html+'</div>'
const section=(s:string,r='')=>'<div class="section"><h4>'+s+'</h4><small>'+r+'</small></div>'
const arrow=icon('next',14)
export const mini=(action:string,text:string,kind='')=>btn(action,text,'mini '+kind)
export const countTime=(sec:number)=>Math.floor(Math.max(0,sec)/60)+':'+pad(mod(Math.max(0,sec),60))
export const simple=(t:Train)=>`<span class="route">${t.origin.name}${icon('arrow',13)}${t.to.name}</span>`
const reason=(t:Train)=>t.hold?'调度扣车':t.delay>=60?'+'+Math.floor(t.delay/60)+' 分':t.priority?'优先':t.waitText
export function trainRow(t:Train,detail=true){
  return btn('ride-'+t.id,tag(t)+'<span class="subtext"><b>'+t.to.name+'</b><small>'+district(t)+' · '+t.model+' · '+t.from.name+'</small></span>'+(detail?'<small class="'+(t.delay>179?'late':'')+'">'+reason(t)+'</small>':'')+arrow,'row')
}
export function stationRow(s:Station){
  const cn=(chinese[s.code]||regionName(s))+(s.tramLines?' · 轻轨换乘':'')
  return btn('visit-'+s.code,'<i class="station-code">'+s.code+'</i><span class="subtext"><b>'+s.name+'</b><small>'+cn+'</small></span>'+arrow,'row')
}
const clean=(str:string)=>str.normalize('NFKD').replace(/[\u0300-\u036f'./\s-]/g,'').toLowerCase().replaceAll('ß','ss')
const stationTokens=new WeakMap<Station,string[]>()
export function searchStations(sim:Simulation,query:string){
  const q=clean(query)
  const stationMatch=(s:Station)=>{
    let a=stationTokens.get(s)
    if(!a){
      a=[s.name,s.code,chinese[s.code]||'',regionName(s),states[s.state]||'',stateNames[s.state]||'',countries[s.country],s.country,...s.aliases,...(s.code==='MTBL'?['MTR','Maastricht Randwyck']:[])].map(clean)
      stationTokens.set(s,a)
    }
    return a
  }
  const list=sim.net.stations.filter(s=>stationMatch(s).some(f=>f.includes(q)))
  const weight=(s:Station)=>{
    if(!q)return s.rank
    const a=stationMatch(s)
    return (a.includes(q)?500:a.some(f=>f.startsWith(q))?20:0)+s.rank
  }
  list.sort((a,b)=>weight(b)-weight(a)||a.name.localeCompare(b.name))
  return list
}
export function searchRows(sim:Simulation,query:string,category:string){
  const q=clean(query)
  const list=searchStations(sim,query)
  const trains=sim.running.filter(t=>[t.number,t.stock.name,t.model,t.line.operator,t.to.name,t.from.name,String(t.line.series)].some(f=>clean(f).includes(q)))
  trains.sort((a,b)=>Number(String(b.publicId)===q)-Number(String(a.publicId)===q)||a.publicId-b.publicId)
  let out=''
  const total=category==='all'
  const printed=(total||category==='trains')&&/\d$/.test(q)?almanac(sim.net).find(query):[]
  const exact=sim.running.filter(t=>String(t.publicId)===q||clean(t.number)===q||printed.includes(t.duties[t.dir>0?0:1]!))
  if(printed.length){
    if(exact.length)out+=section('在线列车',exact.length+' 列')+rows(exact.slice(0,60).map(t=>trainRow(t,false)).join(''))
    out+=section('铁路时刻册',printed.length+' 班 · 当地时间')+rows(printed.slice(0,90).map(e=>{
      const when=e.before[0]?.d??e.start+e.calls[0].d
      return btn('print-'+e.id,badge(e)+'<span class="subtext"><b>'+destination(e)+
        '</b><small>'+clock(when*60)+(when>=1440?' +1':'')+' · '+origin(e)+' 出发</small></span><small>'+(e.date?e.date.slice(4,6)+'.'+e.date.slice(6):e.weekend?'01.16':'01.12')+'</small>'+arrow,'row')
    }).join(''))
  }
  if(list.length&&(total||category==='stations')){
    if(germany&&total&&!q)out+=section('德国铁路枢纽','DB · S-Bahn')+rows('DBHBF DHHB DKK DFF DMH DTS DLL DDH'.split(' ').map(code=>stationRow(sim.net.byCode[code])).join(''))
    const part=total?(q?list.slice(0,11):list.filter(s=>s.rank===3&&s.country==='NL')):list.slice(0,140)
    out+=section(total&&!q?'八座中央车站':'车站',total&&!q?'Centraal':list.length+' 座')+rows(part.map(stationRow).join(''))
    if(benelux&&total&&!q)out+=section('比利时与卢森堡','SNCB · CFL')+rows(['BFN','BFBCL','BFBMZ','BFGSP','BFL','LUX'].map(code=>stationRow(sim.net.byCode[code])).join(''))
  }
  if(!printed.length&&trains.length&&(total||category==='trains')){
    const part=total?trains.slice(0,q?18:5):trains.slice(0,120)
    out+=section('在线列车',trains.length+' 列')+rows(part.map(t=>trainRow(t,false)).join(''))
  }
  return out||'<p class="empty">没找到匹配项。试试站名、站码、车型或车次。</p>'
}

export function trainSheet(sim:Simulation,t:Train){
  const st=t.publicStop
  const entry=t.profile()&&almanac(sim.net).match(t)
  const info=sim.faultFor.get(t.link)
  const platform=t.calling?trackFor(sim,t.from,t):''
  const phase=t.status==='run'&&!t.hold&&!t.priority&&t.delay<60?t.motion:reason(t)
  const status=t.calling?reason(t)+(platform?' · '+platform+' 道':''):phase+' · '+t.kmh+' km/h'
  const through=entry?.after.length?btn('print-'+entry.id,'沙盘至 '+t.to.name+' · 续往 '+destination(entry)+arrow,'continuation'):''
  const stops:number[]=[]
  for(let i=t.index;i>=0&&i<t.line.nodes.length;i+=t.dir)if(i===t.index?t.calling:t.calls(i))stops.push(i)
  const pct=100*Math.max(0,1-(t.distanceToStop/(Math.abs(t.line.offset[t.nextIndex]-t.line.offset[t.previousIndex])||1)))
  const road=stops.map((visit,i)=>{
    const s=t.line.nodes[visit]
    const now=i===0&&t.calling
    const d=Math.max(0,Math.abs(t.line.offset[visit]-t.line.offset[t.index])-t.pos)
    const info=['','仅下车','仅上车'][t.usage(s,t.dir,visit)]||(now?'本站':(d/192).toFixed(1)+' km')
    return btn('visit-'+s.code,`<span class="track-dot"></span><b>${s.name}</b><small>${info}</small><time>${t.referenceAt(s,t.dir,visit)}</time>`,'stop'+(i===0?' first':''))
  }).join('')
  const action=(name:string,key:Icon,label:string)=>btn(name,icon(key,17)+label,'mini')
  if(t.crossing&&entry){
    const route=t.line.onward!,progress=100*(1-t.distanceToStop/(route.end-t.line.offset[route.index]))
    return `<div class="ticket"><div>${tag(t)}<b>${stockLabel(t)}</b></div>
      <h3>${t.headsign}</h3><div class="operator">${t.line.operator}</div>
      <div><span>跨境续行 · ${status}</span><span>${t.stock.cars} 节</span></div></div>
      <div class="equal travel">${action('follow','follow','跟车')}${action('seat','seat','靠窗')}${action('cab','cab','司机室')}</div>
      ${section('驶出沙盘','距图界 '+(t.distanceToStop/192).toFixed(1)+' km')}
      <div class="route-progress"><div style="width:${progress}%"></div></div>
      ${section('境外停站',btn('print-'+entry.id,'完整时刻表'+arrow,'muted-button'))}
      <div class="stops">${entry.after.map(s=>'<div class="stop"><span class="track-dot"></span><b>'+s.name+'</b><time>'+clock(s.a*60)+'</time></div>').join('')}</div>
      <p class="subnote">列车已驶离 ${t.to.name}，将在沙盘边界淡出。境外到站时间按当地时刻显示。</p>`
  }
  return `<div class="ticket"><div>${tag(t)}<b>${stockLabel(t)}</b></div>
    <h3>${t.to.name}</h3>${through}
    <div class="operator">${t.line.operator}${t.extra?' · 试乘':''}${t.line.note?' · '+t.line.note:''}</div>
    <div><span>${status}</span><span>${t.stock.cars} 节${t.stock.deck?' · 双层':''}</span></div></div>
    ${t.signalDetail?'<p class="signal-note">'+icon('signal',16)+t.signalDetail+'</p>':''}
    <div class="equal travel">${action('follow','follow','跟车')}${action('seat','seat','靠窗')}${action('cab','cab','司机室')}</div>
    ${section(t.calling?'当前停靠':'下一站',t.calling&&sim.readyIn(t)>0?'发车倒计时 '+countTime(sim.readyIn(t)):'始发 '+t.origin.name)}
    ${btn('board-'+st.code,'<b>'+st.name+'</b><span>时刻表 '+arrow+'</span>','station-jump')}
    <div class="route-progress"><div style="width:${pct}%"></div></div>
    ${info?faultRow(info,sim):''}
    ${section('行车调度',btn('control-'+st.code+'-'+t.id,icon('dispatch',15)+' 车站调度台'+arrow,'muted-button'))}
    <div class="track-comparison">${st.name}　图定 ${published(t,st)||'—'} 道　联控 ${trackTitle(st,sim.tracks.at(st).get(t)?.track||sim.tracks.requested(t,st))}</div>
    <div class="equal">${mini('priority-'+t.id,t.priority?'取消优先':'优先放行',t.priority?'on':'')}${mini('hold-'+t.id,t.hold?'解除扣车':t.calling?'本站扣车':'下站扣车',t.hold?'warn':'')}</div>
    ${section('沿途停站',btn('showline',icon('line',15)+' 全程图','muted-button')+(entry?btn('print-'+entry.id,'查参考时刻'+arrow,'muted-button'):''))}
    <div class="stops">${road}</div>
    ${t.clock?'<p class="subnote">右列为图定发车时间，末站为到达时间。信号、限速和调度指令会影响实际到发。'+(t.floor.below?'当前位于下层站场。':'')+'</p>':t.profile()?'<p class="subnote">右列为'+(t.line.note?'周末':'工作日')+'参考时刻，末站显示到达时间。'+(t.extra?'试乘按站序运行，'+(t.extra.source==='joined'?'通过区间由现有线路拼接。':t.extra.source==='section'?'通过区间取自同走廊列车。':'采用现有交路。')+'实际到发受调度影响。':t.sleeper?'夜卧列车到达图内末站后结束本次运行。':'沙盘独立调度，折返后担当 '+t.numberIn(-t.dir)+'。')+'</p>':''}`
}
export function boardSheet(sim:Simulation,s:Station){
  const heading=`<div class="board-head"><div><em>${s.code}</em><b>${chinese[s.code]||regionName(s)}</b></div>
    <h3>${s.name}</h3><span>${s.lat.toFixed(3)}° N　${s.lon.toFixed(3)}° E</span></div>
    <div class="equal station-tools">${mini('visit-'+s.code,icon('focus',15)+' 定位')}${mini('stand-'+s.code,icon('platform',15)+' 站台')}${mini('plan-'+s.code,icon('ticket',15)+' 出发','on')}</div>`
  const entries=sim.board(s,9)
  const board=entries.map(r=>{
    const t=r.train,late=t.delay>179
    const face=r.road
    return btn('ride-'+t.id,`<time>${r.time}<small class="${late?'late':''}">${t.hold?'扣车':late?'+'+Math.floor(t.delay/60)+' 分':r.number!==t.number?'折返后':r.estimated?'预计':'本站'}</small></time>
      <span class="subtext"><b>${r.headsign}</b><small>${badge(t,r.number)} ${r.headsign!==r.to.name?'沙盘至 '+r.to.name:r.via.length>1?'经 '+r.via[0].name:t.model}</small></span>
      <strong class="bay">${face||'—'}</strong>${arrow}`,'row departure')
  }).join('')
  const lifts=s.edges.filter(e=>e.liftSpan).map(e=>{
    const check=sim.faultFor.get(e)
    const info=check?.type==='bridge'?'查看开桥进度':check?'查看区间管制':'申请开桥'
    return btn('lift-'+e.id,info+' · '+e.other(s).name+' 方向'+arrow,'row')
  }).join('')
  const late=observed(s)
  const scope=s.country==='DE'?'2026.09 · '+(states[s.state]||'德国')+' · 市郊及区域列车':
    s.country==='LU'?'2025 · 卢森堡全国终到':'2025 · 本站'+(s.country==='BE'?'国内列车':'')
  return heading+`${s.tramLines?'<p class="subnote">换乘轻轨 '+s.tramLines+'</p>':''}
    ${floors(s)?btn('section-'+s.code,icon('stairs',19)+' 车站分层<span>'+floors(s)!.length+' 层 · 查看剖面</span>'+arrow,'signal-link'):''}
    ${btn('control-'+s.code,icon('dispatch',19)+' 车站调度台<span>'+layout(s).tracks.length+' 股道 · 图定与联控</span>'+arrow,'signal-link')}
    ${s.edges.map(e=>sim.faultFor.get(e)).map(i=>i?btn('post-'+s.code,incidents[i.type][0]+' · '+i.link.other(s).name+' 方向'+arrow,'row restricted'):'').join('')}
    ${lifts?rows(lifts):''}
    ${s.edges.some(e=>e.closed)?'<div class="fault"><h4>Gouwespoorbrug · 施工</h4><p>阿尔芬与博德赫拉芬间更换铁路桥，列车在两端折返。参考期至 2027 年 7 月 13 日。</p>'+mini('worksite','前往工地')+'</div>':''}
    ${section('沙盘出发 · '+clock(sim.weather.clock),s.special?'仅活动期间停靠':btn('agenda-'+s.code,icon('clock',15)+' 查时刻册'+arrow,'muted-button'))}
    ${s.special?toggle('special','开放赛事站停靠',sim.eventsOpen):''}
    <div class="board">${board||'<p class="empty">本站暂无客运停靠。</p>'}</div>
    <p class="subnote">方框内为联控股道，未分配时参考图定，~ 为推演。点车站调度台查看各股道使用情况。</p>
    ${late==null?'':'<p class="subnote">'+scope+' · '+(s.country==='LU'?'晚点超过 5 分钟':'到站晚点满 6 分钟')+'占 '+(late*100).toFixed(1)+'%。</p>'}`
}
function faultRow(i:Incident,sim:Simulation){
  const [cn,nl,text]=incidents[i.type]
  const bridge=i.type==='bridge'
  const phase=i.openedAt===undefined?-1:sim.elapsed-i.openedAt
  const state=bridge?phase<0?'等待列车驶离':(phase<17?'升桥':phase<111?'船舶通行':'合桥')+' · '+countTime(i.end-sim.elapsed):'预计 '+clock(sim.weather.clock+i.end-sim.elapsed)+' 恢复'
  const related=sim.trains.filter(t=>!t.hidden&&!t.finished&&t.link===i.link).sort((a,b)=>b.stalled-a.stalled||a.id-b.id)
  return `<article class="fault">
    <div class="fault-title"><span>${cn}</span><small>${state}</small></div>
    <h4>${i.link.a.name} ↔ ${i.link.b.name}</h4><small>${nl}</small>
    <p>${text}</p>
    ${related.length?'<div class="affected">'+related.map(t=>btn('ride-'+t.id,'<b>'+t.number+'</b><span>'+t.from.code+' → '+t.target.code+'</span><small>'+(t.hold?'扣车':t.calling&&t.stalled<1?'待发':t.stalled>1?'待避 '+countTime(t.stalled):t.kmh+' km/h')+'</small>'+arrow)).join('')+'</div>':''}
    <div class="equal">${mini('locate-'+i.id,'查看区间')}${mini('post-'+i.link.a.code,i.link.a.code+' 联控')}${mini('post-'+i.link.b.code,i.link.b.code+' 联控')}</div></article>`
}
export function eventFrequency(sim:Simulation){
  const frequency=sim.events?sim.frequency:'off'
  const gap={off:'停止生成新事件',real:'按地区、车种、时段与车流',low:'每 35–75 分钟',normal:'每 13–28 分钟',high:'每 3–7 分钟'}
  return section('随机调度事件',gap[frequency])+'<div class="equal frequency">'+
    [['off','关闭'],['real','拟真'],['low','低频'],['normal','常规'],['high','繁忙']].map(([id,name])=>btn('frequency-'+id,name,'mini'+(frequency===id?' on':''),'aria-pressed="'+(frequency===id)+'"')).join('')+'</div>'
}
function reliabilitySheet(sim:Simulation){
  const {de,nl,be,lu}=observations,r=sim.reliability
  const pct=(n:number)=>(n*100).toFixed(1)+'%'
  const row=(label:string,...vals:string[])=>'<div><span>'+label+'</span>'+vals.map(n=>'<b>'+n+'</b>').join('')+'</div>'
  const area=(label:string,value:number,note:string)=>row(label,pct(value),note)
  const figures=sim.day&&sim.realistic?section('本次运行','列车 · 次')+'<div class="dash-stats">'+
    '<span><b>'+r.inherited+'</b>车组晚到</span><span><b>'+r.fresh+'</b>新增晚点</span><span><b>'+r.recovered+'</b>追回至 3 分内</span></div>':''
  const beneluxHist=section(benelux?'比荷卢':'荷兰','2025 · 历史晚点率')+
    '<div class="risk-table">'+area('荷兰',nl.all.late,'到站 ≥ 6 分钟')+
    (benelux?area('比利时',be.late,'国内到站 ≥ 6 分钟')+area('卢森堡',lu.late,'终到超过 5 分钟'):'')+'</div>'
  const stateHist=germany?section('德国各州','2026.09 · 到站晚 ≥ 6 分钟')+
    '<div class="risk-table states">'+row('州','市郊','区域','长途')+
    Object.entries(de).map(([code,s])=>row(code==='DE'?'德国合计':states[code],pct(s.S.late),pct(s.R.late),pct(s.F.late))).join('')+'</div>':''
  return figures+'<p class="subnote">拟真模式按车流和历史新增晚点估算故障。车组晚到会推迟出库，列车可利用运行余量逐段追回。下表统计已开行列车，晚点率包含前站传来的延误。</p>'+
    beneluxHist+stateHist+'<p class="subnote">数据来自 Rijden de Treinen、Infrabel、ILR 和 DB 到发记录。故障类型、时长及比卢区间增量均为模拟估计。调度台的在线晚点统计统一以 3 分钟为界。</p>'
}
export function dispatchSheet(sim:Simulation,tab:string,country='all',page=0){
  const running=sim.running,issues=sim.issues
  let body=''
  if(tab==='region')body=reliabilitySheet(sim)
  else if(tab==='trains'){
    const late=running.filter(t=>!t.punctual)
    const inArea=(t:Train)=>country==='all'||district(t)===country
    const sorted=late.filter(inArea).sort((a,b)=>b.delay-a.delay||a.id-b.id)
    const counts=new Map<string,number>()
    for(const t of late)counts.set(district(t),(counts.get(district(t))||0)+1)
    const controls=running.filter(t=>t.hold||t.priority)
    const tags=['all',...Object.keys(countries)].map(k=>{
      const n=k==='all'?late.length:counts.get(k)||0
      const name=k==='all'?'全部':countries[k as Country]
      return btn('delays-'+k,name+' <b>'+n+'</b>',k===country?'chosen':'','aria-pressed="'+(k===country)+'"')
    }).join('')
    const shown=16,p=Math.min(page,Math.max(0,Math.ceil(sorted.length/shown)-1))
    const pages=sorted.length>shown?'<div class="delay-pages">'+btn('delaypage-'+(p-1),icon('back',16),'mini',p?'aria-label="上一页"':'disabled')+
      '<small>'+(p+1)+' / '+Math.ceil(sorted.length/shown)+'</small>'+btn('delaypage-'+(p+1),icon('next',16),'mini',(p+1)*shown<sorted.length?'aria-label="下一页"':'disabled')+'</div>':''
    const routes=[...sim.switches].map(([s,l])=>btn('post-'+s.code,'<b>'+s.code+' → '+l.link.other(s).code+'</b><small>锁定剩余 '+countTime(l.until-sim.elapsed)+'</small>'+arrow,'row')).join('')
    body=(routes?section('方向锁定',sim.switches.size+' 站')+rows(routes):'')+
      (controls.length?section('人工指令',controls.length+' 列')+rows(controls.map(t=>trainRow(t)).join('')):'')+
      section('晚点列车','按所在国家 · 晚点满 3 分钟')+'<div class="delay-filter">'+tags+'</div>'+pages+
      (sorted.length?rows(sorted.slice(p*shown,(p+1)*shown).map(t=>trainRow(t)).join('')):'<div class="empty green">'+icon('check',19)+' 当前范围没有晚点列车</div>')
  }else{
    const works=sim.net.links.find(e=>e.closed)
    body=eventFrequency(sim)+section('运行事件',issues.length+' 处')
      +(issues.length?issues.map(i=>faultRow(i,sim)).join(''):'<div class="empty green">'+icon('check',19)+' 当前没有临时管制</div>')
      +(works?section('计划施工','至 2027.07.13')+'<article class="fault"><h4>'+works.a.name+' ↔ '+works.b.name+'</h4><p>Gouwespoorbrug 铁路桥更换施工，列车在区间两端折返。</p>'+mini('worksite','查看施工区间')+'</article>':'')
      +section('运行记录',clock(sim.weather.clock))
      +(sim.recent.slice(0,8).map(s=>'<div class="record">'+s+'</div>').join('')||'<p class="subnote">本页记录线路管制和恢复时间。可在车站调度台查看进路与列车占用情况。</p>')
  }
  return `<div class="dash-stats">
    <span><b>${running.length}</b>在线列车</span><span><b>${sim.arrivals?sim.punctuality+'%':'—'}</b>准点到站</span><span><b>${running.filter(t=>t.delay>=180).length}</b>晚点列车</span>
    </div>
    ${btn('control',icon('dispatch',19)+' 车站调度台<span>股道与进路　J</span>'+arrow,'signal-link')}
    <div class="tabs">${[['issues','路网事件'],['trains','列车调度'],['region','地区晚点率']].map(([id,n])=>btn('tab-'+id,n,id===tab?'checked':'')).join('')}</div>
    ${body}`
}
export function weatherSheet(sim:Simulation) {
  const w=sim.weather
  return `<div class="big-time" data-front="${w.mode}${w.temperature}"><b id="time-display">${clock(w.clock)}</b><span>${icon(w.mode,28)}${w.current.name}　${w.temperature}°C</span></div>
    <input aria-label="一天中的时间" type="range" min="0" max="1439" step="1" id="clock-slider" value="${Math.floor(w.clock/60)}">
    <div class="equal">${[[6.5,'破晓'],[12,'正午'],[19.1,'黄昏'],[3.26,'深夜']].map(([time,n])=>mini('time-'+time,String(n))).join('')}</div>
    ${section('天气','Weer')}
    <div class="weather-grid">${modes.map(m=>btn('climate-'+m,icon(m,23)+climates[m].name,m===w.mode?'checked':'')).join('')}</div>
    ${toggle('weather-auto','天气自动变化',w.auto)}
    ${w.auto?`<div class="outlook">${w.outlook.slice(0,3).map(f=>{
      const c=climates[f.mode]
      return `<div><b>${clock(w.clock+w.due+f.start)}</b><span>${icon(f.mode,18)}${c.name}</span><small>限速 ${Math.round(c.speed*100)}%</small></div>`
    }).join('')}</div>`:''}
    <p class="subnote" id="limits">当前天气限速为正常上限的 ${Math.round(w.factor*100)}%。23:00 至次日 06:00 开行夜班车，日间客车到达终点后陆续回库。</p>`
}
export function stampArt(i:number,ink:string,where='NL',mark?:number){
  const dots=Array.from({length:30},(_,i)=>'<path d="M30 1.4v2" transform="rotate('+i*12+' 30 30)"/>').join('')
  const path=[
    'M10 39h40M13 39V26l5-6 5 6v13m4 0V18h6v21M37 39V26l5-6 5 6v13M30 18v-6M16 30h4m20 0h4M26 28h8',
    'M22 42l5-18h7l4 18M30 23 22 11l-4 3 24 19M30 23 17 34l-3-4 29-18M17 42h27M28 42v-8h4v8',
    'M10 32h40l-7 8H17ZM16 31V21h9v11m3-1v-5h9v6m4-1V20h4v11M13 45q4-3 8 0t8 0 8 0 8 0',
    'M14 30 24 24l1-10 3-2 5 9 11-5q8-3 4 3L37 27l2 11-3 3-6-11-10 3-3 5-3-1 1-5Z',
    'M15 41V27h9v14m1 0V17l4-5 4 5v24m2 0V24l5-6 5 6v17M12 41h36M27 22h4',
    'M10 38h40M12 35q18-32 36 0M13 30h34M18 25v13m6-19v19m6-21v21m6-19v19m6-13v13',
    'M11 39h38M14 39V27h32v12M20 27a10 10 0 0 1 20 0M30 17v-5M26 39v-6a4 4 0 0 1 8 0v6M19 31v4m22-4v4',
    'M12 37l18-25 18 25M14 19h32L30 39ZM10 39h40M30 12v27M27 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M11 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0M43 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    'M11 40h38M14 38V22l5-8 5 8v16m12 0V22l5-8 5 8v16M24 29a6 6 0 0 1 12 0M29 39v-8h3v8M17 25h4m18 0h4',
    'M11 33h38l-7 7H18ZM19 33V17m11 16V12m11 21V17M14 21h10M14 27h10m1-10h10M25 25h10m1-4h10M36 27h10M11 44q5-4 10 0t10 0 10 0',
    'M11 38h38M11 34h38M16 34v-7h28v7M19 27v-7h22v7M24 20v-4h12v4M30 16v-6M17 38v5m26-5v5',
    'M10 33 46 14m-20 11v4m-7 0h16l3 4v5l-3 3H19l-3-3v-5ZM17 35h20m-13-6v6m6-6v6',
    'M14 40h33M17 40V18h7v22m5 0V27h8v13m4 0V14h5v26M17 24h7m5 8h8M10 36l31-19',
    'M12 40q6-19 36-23M18 42q12-15 31-15M14 23V11m-4 7 4-3 4 3m-7 5 3-3 3 3M25 44q5-5 18-6',
    'M9 36q17-41 42 0M12 36q20-32 36 0M17 36q17-23 26 0M11 40h38M13 34h34',
    'M10 36h40M10 40h40M11 27q19-18 38 0M15 34V16h6v18M39 34V16h6v18M26 27v7m8-7v7M9 44q4-3 8 0t8 0 8 0 8 0 8 0',
    'M9 33h42M10 33q6-22 13 0 7-36 14 0 7-22 13 0M11 36h38M17 37v4m8-4v4m10-4v4m8-4v4M13 44q4-3 8 0t8 0 8 0 8 0',
    'M9 40h42M13 40V24h6v-5h7v-5h8v5h7v5h6v16M17 29h5m-5 6h5m16-6h5m-5 6h5M27 40V24h6v16M30 19v3m-3 9h6',
    'M10 30l20-17 20 17M14 28v13h32V28M30 17v24M15 29h30M16 40l11-10m6 0 11 10M22 26l8-6 8 6M11 41h38',
    'M14 39h32l-3-19H17ZM19 24h22l1 8H18ZM30 25v6M21 36h3m12 0h3M24 19l6-7 6 7M11 14h38M20 39l-4 5m24-5 4 5',
    'M21 41V22l9-11 9 11v19M18 22h24M13 41h34M23 36h14M30 25a4 4 0 1 1 0 8 4 4 0 1 1 0-8M30 27v2h2'
  ][mark??[0,1,2,3,4,5,10,13,2,8,0,6,0,8,1,5,6,4,7,3,8,4,9,10,10,14,14,11,12,5,8,11,12,8,13][i]??i%6]
  return `<svg class="seal" viewBox="0 0 60 60" fill="none" stroke="${ink}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="30" cy="30" r="25"/>${dots}<path d="${path}"/><text x="30" y="51" font-family="Arial" font-size="6" font-weight="bold" text-anchor="middle" fill="${ink}" stroke="none">${where} ${pad(i+1)}</text></svg>`
}
export function viewsSheet(exp:Experience,tab='sights',country='all'){
  const b=exp.book,net=exp.sim.net
  const head=`<div class="stats-caption"><b>${b.visited.length} / ${net.stations.length} 站</b><span>乘车 ${(b.meters/1000).toFixed(1)} km</span></div>
    <div class="tabs">
      ${btn('sights','风景戳 '+b.spots.length+'/'+vistas.length,tab==='sights'?'checked':'')}
      ${circuits.length?btn('circuits',icon('line',15)+' 主题巡游',tab==='circuits'?'checked':''):''}
      ${btn('passport','纪念章 '+b.earned.length+'/'+badges.length,tab==='passport'?'checked':'')}
    </div>`
  if(tab==='circuits')return head+'<p class="subnote">选一条路线出发。每处风景停留约 16 秒，拖动画面即可退出。</p>'+
    circuits.map(({title,via,ink,order},i)=>{
      const seen=order.filter(k=>b.spots.includes(k)).length
      const rail=order.map(k=>'<i class="'+(b.spots.includes(k)?'collected':'')+'"></i>').join('')
      return btn('circuit-'+i,`<span class="tour-line"><b>${title}</b><small>${via}</small>
        <span class="tour-strip"><em>${rail}</em>${seen} / ${order.length} 景</span></span>
        <span class="go">${icon('play',17)}</span>`,'itinerary','style="--ink:'+ink+'" aria-label="开始巡游 · '+title+'"')
    }).join('')
  if(tab==='passport')return head+'<p class="subnote">旅行记录保存在当前浏览器。</p>'+
    badges.map(([id,n,text],i)=>'<div class="row vista">'+stampArt(i,b.earned.includes(id)?'#b66436':'#a3b2ba',germany?'EUR':benelux?'BXL':'NL')+'<span class="subtext"><b>'+n+'</b><small>'+text+'</small></span>'+(b.earned.includes(id)?icon('check',18):'')+'</div>').join('')
  const available=new Set<string>(['all',...vistas.map(v=>net.byCode[v.code].country)])
  const filter=benelux?'<div class="countries">'+Object.entries({all:'全部',...countries}).filter(([id])=>available.has(id)).map(([id,s])=>btn('country-'+id,s,country===id?'on':'')).join('')+'</div>':''
  const spotList=vistas.map((v,i)=>{
    const where=net.byCode[v.code].country
    if(country!=='all'&&where!==country)return ''
    const seen=b.spots.includes(i)
    const ink=['#923526','#447445','#265084','#887033','#a95736','#395767'][i%6]
    return btn('vista-'+i,stampArt(i,seen?ink:'#99a7af',where,v.mark)+'<span class="subtext"><b>'+v.title+'</b><small>'+net.byCode[v.code].name+' · '+clock(Math.round(v.hour*3600))+'</small><small>'+v.detail+'</small></span>'+(seen?icon('check',16):arrow),'row vista')
  }).join('')
  return head+filter+btn('tour',icon('play',14)+' 自动巡游','primary')+
    '<p class="subnote">点选一处风景，镜头、时间和天气会一起切换。</p>'+spotList
}

