import type {Panels} from './panels.ts'
import type {Station} from '../core/network.ts'
import type {Train,Run} from '../core/sim.ts'
import {almanac,origin,destination,publicNumber,type StopEntry,type Entry} from '../core/almanac.ts'
import {layout,roadParts,trackTitle,published,trackFor,fixedRoad,possibleRoads,officialPlatforms,entryFloor,reachable,splitHall,deckRoads,corridorRoads} from '../core/platforms.ts'
import {badge} from '../core/identity.ts'
import {hubScale} from '../core/hubScale.ts'
import {clock,HHMMSS} from '../core/math.ts'
import {diagram,dayGrid,filterName,byTrack,stamp,type Movement,type Plan} from './controlChart.ts'
import {btn,searchStations} from './templates.ts'
import {icon} from './icons.ts'

const key=(a:string,label:string,on=false,extra='')=>btn('rail-'+a,label,on?'hot':'',extra)
const hubs='DBHBF DHHB DMH DFF DKK DTS DNN DKD DDH DLL DAH ASD UT RTD GVC LEDN EHV AH AMF BFN BFBMZ BFL LUX FLE FTH'.split(' ')
const hours=(length:number)=>Array.from({length},(_,hour)=>'<option value="'+hour+'">'+stamp(hour*60)+'</option>').join('')
const regionText=(s:Station)=>s.country==='BE'?'Infrabel · SNCB':s.country==='NL'?'ProRail · NS IFF':
  s.country==='FR'?'SNCF · 跨境精选':s.country==='DE'?officialPlatforms.has(s.code)?'DB InfraGO · OpenStation':'德国 · GTFS.de':s.country==='AT'?'ÖBB':s.country==='CH'?s.code==='XCHBB'?'DB InfraGO · Basel Bad Bf':'SBB':'CFL · ATP NeTEx'

// Explicit opt-in for stations where the operator did not publish the
// track assignment. Allocate the whole day, with a minute of clearance.
function estimate(moves:Movement[],tracks:string[]){
  const last=new Map(tracks.map(k=>[k,-100]))
  for(const m of moves.slice().sort((a,b)=>Math.min(a.arr,a.dep)-Math.min(b.arr,b.dep))){
    const first=Math.min(m.arr,m.dep)
    const e=m.entry!,idx=m.index!,st=e.calls[idx].st
    const roads=splitHall(st)?deckRoads(entryFloor(st,e,idx),/^S\d*$/.test(e.kind)):corridorRoads(st,tracks,/^RB/.test(e.kind))
    const index=(Math.abs(e.number)*13+Number(!m.before))%roads.length
    const free=[...roads.slice(index),...roads.slice(0,index)].find(k=>last.get(k)!<first)
    if(!free)continue
    m.inferred=true;m.track=free
    last.set(free,m.time+1)
  }
}

function planItem({entry:e,i,time}:StopEntry,minute:number):Movement{
  const a=e.calls[i],before=e.calls[i-1]?.st,after=e.calls[i+1]?.st,face=e.tracks[i]
  const fixed=fixedRoad(a.st,e.number)
  const mapped=splitHall(a.st)?reachable(entryFloor(a.st,e,i),face,e.kind,e.number,after):face
  const inferred=mapped!==face&&!!mapped
  const incoming=!!before||!!e.before.length,outgoing=!!after||!!e.after.length
  const arr=incoming?e.start+a.a:Infinity,dep=outgoing?e.start+a.d:Infinity
  const occupying=Math.min(arr,dep)<=minute&&minute<=time
  const soon=minute<Math.min(arr,dep)&&Math.min(arr,dep)-minute<=4
  return {key:'e'+e.id+'i'+i,entry:e,index:i,number:publicNumber(e),
    source:origin(e),dest:destination(e),route:e.op,before,after,time,arr,dep,face,
    track:fixed||(mapped.includes('-')&&roadParts(a.st,mapped).length>1?'':roadParts(a.st,mapped)[0]||''),fixed:!!fixed,inferred,phase:occupying?2:soon?1:0,
    state:occupying?incoming?outgoing?'停靠':'终到':'始发':soon?'即将到发':!incoming?'始发':!outgoing?'终到':time<minute?'已过':'图定'}
}

export class StationControl {
  p:Panels
  dialog=document.createElement('dialog')
  st!:Station
  live=false
  timeline=false
  grid=false
  fit=true
  estimates=false
  weekend=false
  filter=''
  selected=''
  offset=0
  now=540
  plans:Movement[]=[]
  active=new Set<string>()
  current?:Movement
  day:StopEntry[]=[]
  playback=false
  span=1560
  lastTime=0
  cache=new WeakMap<HTMLElement,string>()
  notify=''
  until=0
  constructor(p:Panels){
    this.p=p
    const d=this.dialog
    d.id='control-room'
    d.setAttribute('aria-label','车站调度台')
    d.innerHTML=`<div class="signal-room">
    <header class="rail-title">
      <div class="rail-badge">${icon('dispatch',26)}</div><div class="rail-id"><b>车站调度台</b><small>POLDERLIJN　/　POST T</small></div>
      <label class="rail-search">${icon('search',17)}<input type="search" placeholder="切换车站 · 站名或代码" aria-label="切换车站" spellcheck="false" autocomplete="off"><span hidden></span></label>
      <div class="rail-modes"></div><div class="rail-actions">${key('locate',icon('focus',17)+'<span>前往本站</span>')}${key('close',icon('close',21),false,'aria-label="返回沙盘"')}</div>
    </header>
    <div class="rail-body">
      <main>
        <section class="rail-station"></section>
        <section class="rail-diagram"></section>
        <section class="rail-caption"></section>
        <section class="rail-time">
          <div class="rail-run"></div>
          <div class="rail-clock"></div>
          <select aria-label="跳到指定小时" id="rail-hour"></select>
          <input type="range" id="rail-minute" min="0" max="1559" step="1" aria-label="图定时刻">
          <div class="rail-date"></div>
        </section>
      </main>
      <aside><section class="rail-list-head"></section><div class="rail-rows"></div><section class="rail-info"></section></aside>
    </div>
    <footer><div class="rail-credit"></div><div class="rail-status"></div></footer>
    </div>`
    document.body.appendChild(d)
    const search=this.search
    const lookup=()=>{
      const choices=this.get('.rail-search span'),net=this.sim.net
      const list=search.value?searchStations(this.sim,search.value).filter(s=>!s.tram):hubs.map(k=>net.byCode[k]).filter(Boolean)
      choices.hidden=false
      choices.innerHTML=list.slice(0,24).map(st=>key('st-'+st.code,'<i>'+st.code+'</i>'+st.name)).join('')||'<small>没有匹配的车站</small>'
    }
    search.onfocus=lookup
    search.oninput=lookup
    d.addEventListener('focusin',e=>{
      if((e.target as Element).id==='rail-track'&&this.current)this.selected=this.current.key
    })
    d.addEventListener('change',e=>{
      const el=e.target as HTMLSelectElement
      if(el.id==='rail-sequence')this.act('rail-call-'+el.value)
    })
    d.addEventListener('pointerdown',e=>{
      if(!(e.target as Element).closest('.rail-search'))this.clearSearch()
    })
    search.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();d.querySelector<HTMLButtonElement>('.rail-search button')?.click()}
    })
    this.get<HTMLInputElement>('#rail-minute').oninput=e=>this.jump(+(e.target as HTMLInputElement).value)
    this.get<HTMLSelectElement>('#rail-hour').onchange=e=>this.jump(+(e.target as HTMLSelectElement).value*60)
    const area=this.get('.rail-diagram')
    area.addEventListener('scroll',()=>this.pinAxes(),{passive:true})
    new ResizeObserver(()=>this.pinAxes()).observe(area)
  }
  get<T extends HTMLElement=HTMLElement>(sel:string){return this.dialog.querySelector<T>(sel)!}
  get search(){return this.get<HTMLInputElement>('.rail-search input')}
  get sim(){return this.p.world.sim}
  get book(){return almanac(this.sim.net)}
  get open(){return this.dialog.open}
  clearSearch(){this.search.value='';this.search.blur();this.get('.rail-search span').hidden=true}
  html(id:string,markup:string){
    const el=this.get('.rail-'+id)
    if(this.cache.get(el)===markup)return
    const active=(document.activeElement as HTMLElement)?.dataset.action
    const focus=active&&el.contains(document.activeElement)
    el.innerHTML=markup;this.cache.set(el,markup)
    if(focus)el.querySelector<HTMLElement>('[data-action="'+active+'"]')?.focus({preventScroll:true})
  }
  choose(st:Station,train?:Train,call?:StopEntry){
    this.clearSearch()
    this.st=st;this.filter='';this.selected=train?'t'+train.id:''
    this.estimates=false
    this.playback=false;this.offset=0;this.notify=''
    const all=this.book.at(st)
    this.weekend=call?call.entry.weekend:all.length>0&&all.every(v=>v.entry.weekend)
    if(call){
      this.live=false;this.selected='e'+call.entry.id+'i'+call.i
      this.now=call.time
    }
    this.get('.rail-rows').scrollTop=0
    this.load()
    this.center()
    if(call)this.reveal()
  }
  trace(entry:Entry,i:number){
    const st=entry.calls[i]?.st
    if(!st)return
    const call=this.book.at(st).find(r=>r.entry===entry&&r.i===i)
    if(!call)return
    if(!this.open){
      this.p.stopTour();this.timeline=this.grid=false
      this.dialog.showModal()
      this.get<HTMLButtonElement>('[data-action="rail-close"]').focus({preventScroll:true})
    }
    this.get('.signal-room').scrollTop=0
    this.choose(st,undefined,call)
  }
  center(){
    const area=this.get('.rail-diagram')
    area.scrollTo(Math.max(0,area.scrollWidth*(this.timeline ? .38 : .5)-area.clientWidth*.5),0)
    if(!this.timeline&&!this.grid)this.pinAxes()
    this.reveal(true)
  }
  pinAxes(){
    if(!this.open||!this.timeline&&!this.grid&&!splitHall(this.st))return
    const area=this.get('.rail-diagram'),svg=area.querySelector('svg')
    if(!svg?.clientWidth)return
    const unit=svg.viewBox.baseVal.width/svg.clientWidth
    if(!this.timeline&&!this.grid){
      // Keep each name, route description and track range inside the visible
      // strip while the wider topology below it can still pan end to end.
      const start=area.scrollLeft*unit
      const span=svg.viewBox.baseVal.width-(area.scrollWidth-area.clientWidth)*unit
      const width=Math.max(436,span)
      for(const head of svg.querySelectorAll<SVGGElement>('[data-bank-title]')){
        head.setAttribute('transform','translate('+start+' 0) scale('+span/width+' 1)')
        const [,role,range]=head.querySelectorAll('text')
        const caption=width<565?head.dataset.short:head.dataset.wide
        if(caption&&range.textContent!==caption)range.textContent=caption
        role.setAttribute('x',String(Math.min(172,width*.29)))
        range.setAttribute('x',String(width-20))
      }
      return
    }
    for(const axis of svg.querySelectorAll<SVGGElement>('[data-pin]')){
      const pin=axis.dataset.pin!
      const x=pin.includes('x')?area.scrollLeft*unit:0
      const y=pin.includes('y')?area.scrollTop*unit:0
      axis.setAttribute('transform','translate('+x+' '+y+')')
    }
  }
  reveal(center=false){
    if(!this.open||!this.timeline&&!this.grid)return
    const area=this.get('.rail-diagram'),svg=area.querySelector('svg')
    if(!svg?.clientWidth)return
    const scale=svg.clientWidth/900
    const label=(id:string)=>svg.querySelector<SVGGElement>('[data-action="rail-'+id+'"]')?.getBBox()
    const hour=this.grid?label('hour-'+Math.floor(this.now/60)):null
    if(hour){
      const x=scale*(hour.x+hour.width/2)
      if(center||x-area.scrollLeft<130*scale||x-area.scrollLeft>area.clientWidth-23*scale)
        area.scrollLeft=x-(area.clientWidth+110*scale)/2
    }
    const track=this.filter||this.current?.track
    const row=track&&(!center||this.filter)?label('track-'+track):null
    if(row){
      const y=scale*(row.y+row.height/2)
      if(y-area.scrollTop<60*scale||y-area.scrollTop>area.clientHeight-18*scale)
        area.scrollTop=y-area.clientHeight*.6
    }
    this.pinAxes()
  }
  load(){
    this.day=this.book.at(this.st).filter(q=>q.entry.weekend===this.weekend)
    this.span=Math.max(26,Math.floor((this.day.at(-1)?.time||0)/60)+1)*60
    this.get<HTMLInputElement>('#rail-minute').max=String(this.span-1)
    this.get<HTMLSelectElement>('#rail-hour').innerHTML=hours(this.span/60)
    this.now=Math.min(this.now,this.span-1)
    this.active=new Set(this.day.flatMap(({entry:e,i})=>roadParts(this.st,e.tracks[i])))
    this.render()
  }
  show(st:Station,train?:Train){
    this.p.stopTour()
    this.live=!!train||st.special
    this.now=Math.floor(this.sim.weather.clock/60)%1440
    this.timeline=this.grid=false
    this.choose(st,train)
    this.dialog.showModal()
    this.center()
    this.get('.signal-room').scrollTop=0
    this.get<HTMLButtonElement>('[data-action="rail-close"]').focus({preventScroll:true})
    this.clearSearch()
    this.lastTime=performance.now()
  }
  close(){this.dialog.close();this.playback=false}
  jump(m:number){
    const changed=Math.floor(m/60)!==Math.floor(this.now/60)
    this.now=Math.max(0,Math.min(this.span-1,m))
    this.offset=0;this.selected='';this.render()
    if(changed&&this.grid)this.reveal()
  }
  flash(message:string){
    this.notify=message;this.until=performance.now()+5200
  }
  update(time:number){
    if(!this.open)return
    const step=this.live?450:770
    if(time-this.lastTime<step)return
    this.lastTime=time
    if(time>=this.until&&this.notify){this.notify='';this.render()}
    if(this.live){
      if(document.activeElement?.id!=='rail-track')this.render()
    }else if(this.playback)this.jump((this.now+1)%this.span)
  }
  liveRows(){
    const s=this.st,sim=this.sim,stands=sim.tracks.at(s)
    const out:Movement[]=[]
    for(const t of sim.day?sim.day.at(s)||[]:sim.trains){
      if(t.hidden||t.model==='CARGO'||!t.line.nodes.includes(s))continue
      const stand=stands.get(t),here=t.from===s&&t.atStation
      if(!stand&&t.next!==s)continue
      const at=t.from===s?t.index:t.nextIndex
      const forecast:Run|undefined=sim.forecast(t).next().value
      const call=forecast?.schedule.find(c=>c.index===at&&c.st===s)
      const request=sim.tracks.requested(t,s)
      const face=stand?.planned||published(t,s,t.dir,at)
      const fixed=fixedRoad(s,t.publicId)
      const predicted=trackFor(sim,s,t,at)
      const track=stand?.track??(request||fixed||(!predicted.includes('-')?roadParts(s,predicted)[0]:'')||'')
      const near=!!stand&&!here,departing=t.from===s&&!t.atStation
      const arr=here&&!t.calling||departing?Infinity:here?this.now-(sim.elapsed-t.callTime)/60:
        call?this.now+call.arrive/60:Infinity
      const dep=t.finished?Infinity:here?this.now+(call?.depart??sim.readyIn(t))/60:call?this.now+call.depart/60:Infinity
      const time=departing?this.now:isFinite(dep)?dep:arr
      const state=t.finished?'图内终点':here?t.hold?'扣车':t.waitText:departing?'出站':near?t.entering?'进站':'预留':request?'改派':'接近'
      const before=t.line.nodes[at-t.dir],after=t.line.nodes[at+t.dir]
      out.push({key:'t'+t.id,train:t,node:at,entry:t.duties[t.dir===1?0:1],track,face,number:t.number,
        source:t.origin.name,dest:t.to.name,route:t.line.operator,before,after,time,arr,dep,
        fixed:!!fixed,phase:here||departing?2:near?1:0,state})
    }
    return out.sort((a,b)=>b.phase-a.phase||a.time-b.time)
  }
  render(){
    const s=this.st,live=this.live,sim=this.sim,info=layout(s)
    if(live)this.now=sim.weather.clock/60
    const moves=this.plans=live?this.liveRows():this.day.map(r=>planItem(r,this.now))
    const canEstimate=!live&&!this.active.size&&moves.some(m=>!m.fixed)
    if(canEstimate&&this.estimates)estimate(moves,info.tracks)
    const list=this.filter?moves.filter(m=>byTrack(m,this.filter)):moves
    const start=live?0:list.findIndex(m=>m.time>=this.now)
    const first=Math.min(Math.max(0,list.length-10),Math.max(0,(start<0?list.length:start)+this.offset))
    const page=list.slice(first,first+10)
    const chosen=this.current=list.find(q=>q.key===this.selected)||page.find(q=>q.phase===2)||page[0]
    const plan:Plan={sim,st:s,now:this.now,live,moves,chosen,filter:this.filter,active:this.active}
    const locks=s.groups.flatMap(g=>sim.switches.get(g)??[])
    const lock=locks[0]
    this.html('modes',key('ref',icon('clock',16)+' 图定回放',!live)+key('live',icon('signal',17)+' 沙盘联控',live))
    const count=info.groups.length?info.groups.length+' 座站台'+(s.country==='LU'||officialPlatforms.has(s.code)?'':'（估）')+'　':''
    const basis=s.code==='ES'?' · 4a / 4b 分隔':info.unknown.length?' · '+info.unknown.length+' 条编号待核':''
    const scale=hubScale(s,info.tracks.length)
    const model=info.tracks.length>=5&&s.groups.length>1?' · '+scale.tier+' 沙盘 '+scale.banks+' 组 '+scale.physical+' 线':''
    this.html('station',`<div><div><i>${s.code}</i><span>${s.country}　/　${regionText(s)}${model}</span></div>
      <h2>${s.name}</h2><small>${count}${info.tracks.length} 条客运股道${basis}　·　${live?sim.tracks.at(s).size+' 列占用或预留':moves.length+' 次停靠'+(this.active.size?'　·　图定使用 '+this.active.size+' 道':'')}</small></div>
      <div class="rail-view">${key('topo','站场拓扑',!this.timeline&&!this.grid)}${key('graph','占用时距图',this.timeline)}${live?'':key('grid','全天使用',this.grid)}${key('fit',icon(this.fit?'plus':'minus',15),false,'aria-label="调整图幅"')}</div>`)
    this.get('.rail-diagram').classList.toggle('fit',this.fit)
    this.html('diagram',this.grid?dayGrid(plan):diagram(plan,this.timeline))
    this.pinAxes()
    const keyEstimate=key('estimate',this.estimates?'推演中 · 关闭':'未公布 · 推演排台',this.estimates)
    this.html('caption',this.grid?
      '<span><i></i>选中</span><span><i></i>停靠较多</span><span><i></i>停靠较少</span>'+
      (canEstimate?keyEstimate:'<small>按小时计次 · 点击色块查看车次</small>'):'<span><i></i>'+(live?'在台':'到发')+' / 选中</span><span><i></i>'+(live?'进站预留':'4 分内')+'</span><span><i></i>'+(live?'接近':'后续')+'</span>'+
      (live?lock?key('unlock',locks.length>1?'全部解锁 · '+locks.length+' 处':'解锁 '+lock.link.other(s).code+'　'+Math.ceil((lock.until-sim.elapsed)/60)+' 分'):this.timeline?'<small>横轴为沙盘预计时间</small>':'<small>点站码锁定出站方向 6 分钟</small>':
        canEstimate?keyEstimate:
        this.timeline?'<small>图定到发区间 · 点车号定位</small>':'<small>点股道筛选，点两端站码切站</small>'))
    this.html('clock',live?HHMMSS(sim.weather.clock):stamp(this.now))
    const running=live?this.p.hud.speed:this.playback
    const run=key('play',icon(running?'pause':'play',16),false,'aria-label="播放或暂停"')
    this.html('run',live?run+key('pace',(this.p.hud.speed||0)+'×'):key('prev',icon('back',15),false,'aria-label="前一分钟"')+run+key('next',icon('next',15),false,'aria-label="后一分钟"'))
    this.get<HTMLInputElement>('#rail-minute').value=String(Math.floor(this.now))
    this.get<HTMLSelectElement>('#rail-hour').value=String(Math.floor(this.now/60))
    this.get('#rail-minute').hidden=live
    this.get('#rail-hour').hidden=live
    const day=this.weekend?'01.16 周六':'01.12 周二'
    this.html('date',live?(lock?'进路已锁定':'自动联锁'):
      (this.book.at(s).some(q=>q.entry.weekend!==this.weekend)?key('day','2027.'+day+icon('flip',15)):'2027.'+day))
    this.html('list-head','<div><strong>'+(live?'现场列车':'图定到发')+'</strong>'+key('all',this.filter?filterName(s,this.filter)+' ×':'全站 '+list.length+' 班',!!this.filter)+'</div>'+
      (list.length>10?'<div>'+key('up',icon('back',15),false,'aria-label="上一页" '+(!first?'disabled':''))+'<small>'+(first+1)+'–'+(first+page.length)+'</small>'+
        key('down',icon('next',15),false,'aria-label="下一页" '+(first+page.length>=list.length?'disabled':''))+'</div>':''))
    const rows=page.map(m=>{
      const end=!isFinite(m.dep),face=live?trackTitle(s,m.track):m.fixed?m.track+'*':m.inferred?'~'+m.track:m.face||'—'
      const sub=live?m.state:!isFinite(m.arr)?'始发':end?'终到':m.arr===m.dep?'到发':'发车'
      return key('pick-'+m.key,`<div class="rail-tick">${stamp(m.time)}<small>${sub}</small></div>
        <span><b>${end?'从 '+m.source:m.dest}</b><small>${badge((m.train||m.entry)!,m.number)}　${m.route}</small></span>
        <i>${face}</i>`,chosen===m,'title="'+hintFor(m)+'"')
    }).join('')
    this.html('rows',rows||'<div class="rail-empty">'+(this.filter?'该股道暂无列车。'+key('all','查看全站'):live?'目前没有接近本站的列车。':'此日未收录定期客运停靠。')+'</div>')
    if(!live&&chosen&&this.selected){
      const strip=this.get('.rail-rows'),row=strip.querySelector<HTMLElement>('button.hot')
      if(row){
        const parent=strip.getBoundingClientRect(),item=row.getBoundingClientRect()
        if(item.top<parent.top||item.bottom>parent.bottom)strip.scrollTop+=item.top-parent.top-6
      }
    }
    this.html('info',chosen?this.details(chosen):'<p>可在上方检索另一座车站，或切换图定与沙盘时钟。</p>')
    const notes=s.code==='ES'?'* 据 DB 站图，4b 通往德国，4a 通往荷兰，两端设车挡':
      s.code==='ESE'||s.code==='GBR'?'* 据站图，本站只有一条客运股道':s.country==='LU'?(info.unknown.length?'~ 为未核实编号，其余见 ATP 站点表':s.code==='LUX'?'A–D、E–H 为同一股道的停车分区':'图定股道按车次、站序和到发时刻匹配'):
      'a / b 是停车区，连字号表示并列候选股道'
    this.html('credit','<b>'+(live?'沙盘联控':'班表回放')+'</b>　'+(live?'运行密度与股道映射按模型压缩。临时改派延长 24 秒乘降。':notes+'。'))
    this.html('status',this.notify|| (this.grid?'按发车时间计数，终到取到达时间。候选股道只计一次。':this.timeline?'轨道条仅表示已知或预计的到发时段':live?'站码下方为闭塞占用，上排出站，下排进站':'道岔及方向为路网示意，未按工程图绘制'))
  }
  details(m:Movement){
    const s=this.st,t=m.train,e=m.entry
    let actions='',message='',detail=''
    if(t){
      const stand=this.sim.tracks.at(s).get(t),request=this.sim.tracks.requested(t,s)
      const locked=!!stand||t.next!==s||t.hasEntry&&t.target===s
      const inventory=layout(s)
      const select=possibleRoads(t,s).map(k=>'<option value="'+k+'" '+(request===k?'selected':'')+'>'+trackTitle(s,k)+' 道'+(s.code==='ES'||inventory.regular.includes(k)?'':' · 无图定')+'</option>').join('')
      const note=stand?.reason||(request?'调令':m.fixed?'据站图':m.face?'图定':'待分配')
      detail='<div class="rail-order"><span>'+note+' · '+trackTitle(s,m.track)+' 道</span>'+(locked?'<b>进路已预留</b>':
        '<select id="rail-track" aria-label="申请接车股道"><option value="">自动</option>'+select+'</select>'+key('order','申请改派'))+'</div>'
      actions=key('hold',t.hold?'解除扣车':'扣车',t.hold)+key('priority',t.priority?'取消优先':'优先',t.priority)+key('watch',icon('follow',14)+' 跟车')
      message=t.waitText+'　'+t.kmh+' km/h · '+(t.delay>60?'晚点 '+Math.floor(t.delay/60)+' 分':'正点')
    }else if(e){
      const i=m.index!
      const step=(j:number)=>{
        const st=e.calls[j]?.st,arrow=icon(j<i?'back':'next',13)
        return key('call-'+j,j<i?arrow+(st?.code||'首站'):(st?.code||'末站')+arrow,false,st?'title="'+st.name+'"':'disabled')
      }
      const options=e.calls.map(({st,a,d},j)=>{
        const time=e.start+(j===e.calls.length-1?a:d)
        return '<option value="'+j+'" '+(j===i?'selected':'')+'>'+(j+1)+' / '+e.calls.length+'　'+stamp(time)+'　'+st.name+(e.tracks[j]?' · '+e.tracks[j]+' 道':'')+'</option>'
      }).join('')
      detail='<div class="rail-path">'+step(i-1)+'<label><span>沿途切站　'+(i+1)+' / '+e.calls.length+'</span>'+icon('flip',13)+
        '<select id="rail-sequence" aria-label="切换至本车沿途停站">'+options+'</select></label>'+step(i+1)+'</div>'
      const online=this.sim.trains.find(t=>!t.hidden&&t.duties[t.dir>0?0:1]===e)
      actions=key('print','完整时刻表 '+icon('next',14))+(online?key('connect','联控此车',true):this.sim.canSummon(e)?key('request','调时试乘',true):key('live','查看沙盘',true))
      message=m.route+(online?' · 运行中':'')+'　'+(!isFinite(m.arr)?'始发':!isFinite(m.dep)?'终到':'停 '+(m.dep-m.arr)+' 分')
    }
    return `<div class="rail-chief">${badge((m.train||m.entry)!,m.number)}<b>${m.fixed?'据站图 '+m.track+' 道':m.inferred?'推演 '+m.track+' 道':m.face?'图定 '+m.face+' 道':'图定股道未公布'}</b></div>
      <div class="rail-route">${m.source} → ${m.dest}</div>
      <div class="rail-exact"><span>到 ${stamp(m.arr)}</span><span>发 ${stamp(m.dep)}</span><small>${message}</small></div>
      ${detail}<div class="rail-buttons">${actions}</div>`
  }
  act(a:string){
    const [prefix,k,id]=a.split('-')
    const p=this.p,sim=this.sim,rig=p.world.camera
    if(prefix==='trace'){
      this.trace(this.book.entries[+k],+id)
      return true
    }
    if(prefix==='post'&&sim.net.byCode[k]){
      this.show(sim.net.byCode[k]);this.act('rail-live');return true
    }
    if(prefix==='control'){
      const t=id?sim.trains.find(t=>t.id===+id):undefined
      const st=sim.net.byCode[k]|| (p.shown==='station'?p.target:rig.stationInfo||rig.train.publicStop)
      this.show(st,t);return true
    }
    if(!this.open)return false
    if(a==='escape'){this.close();return true}
    if(prefix!=='rail')return false
    const m=this.current,t=m?.train,s=this.st
    this.clearSearch()
    switch(k){
      case 'call':if(m?.entry)this.trace(m.entry,+id);return true
      case 'close':this.close();return true
      case 'locate':this.close();p.visit(s);return true
      case 'st':this.choose(sim.net.byCode[id]);return true
      case 'ref':
      case 'live':
        this.playback=this.grid=false;this.live=k==='live';this.offset=0;this.selected='';this.filter=''
        this.now=Math.floor(sim.weather.clock/60)%1440
        this.render();this.center();return true
      case 'hour':this.jump(+id*60);return true
      case 'slice':{
        const [road,h]=id.split('_')
        const hit=this.plans.find(q=>Math.floor(q.time/60)===+h&&byTrack(q,road))
        if(!hit)break
        this.playback=false;this.filter=road;this.selected=hit.key;this.offset=0;this.now=hit.time
        if(road!=='unknown'&&road!=='pair'){this.grid=false;this.timeline=true}
        this.get('.rail-rows').scrollTop=0
        this.render();this.center()
        return true
      }
      case 'topo':case 'graph':case 'grid':
        this.timeline=k==='graph';this.grid=k==='grid'
        this.render();this.center();return true
      case 'fit':this.fit=!this.fit;this.render();this.center();return true
      case 'estimate':this.estimates=!this.estimates;this.selected='';this.filter='';this.offset=0;break
      case 'day':this.weekend=!this.weekend;this.filter='';this.offset=0;this.selected='';this.load();return true
      case 'play':
        if(this.live)p.hud.speed=p.hud.speed?0:1
        else this.playback=!this.playback
        break
      case 'pace':{
        const speeds=[.5,1,2,5,10]
        p.hud.speed=speeds[(speeds.indexOf(p.hud.speed)+1)%speeds.length];break
      }
      case 'prev':case 'next':this.jump(this.now+(k==='next'?1:-1));return true
      case 'up':case 'down':{
        const list=this.filter?this.plans.filter(r=>byTrack(r,this.filter)):this.plans
        const first=this.live?0:list.findIndex(q=>q.time>=this.now)
        const at=first<0?list.length:first
        const page=Math.max(0,Math.min(list.length-10,at+this.offset))
        this.offset=Math.max(0,Math.min(list.length-10,page+(k==='up'?-10:10)))-at;this.selected=''
        break
      }
      case 'track':case 'all':
        this.filter=k==='all'||id===this.filter?'':id;this.selected='';this.offset=0
        this.get('.rail-rows').scrollTop=0
        break
      case 'pick':{
        const n=this.plans.find(m=>m.key===id)
        if(!n)break
        this.selected=id
        if(this.filter&&!byTrack(n,this.filter))this.filter=''
        if(!this.live){
          this.playback=false;this.now=n.time
          this.offset=0;this.get('.rail-rows').scrollTop=0
        }
        break
      }
      case 'switch':case 'unlock':{
        if(!this.live)break
        const e=id?sim.net.physical.find(v=>v.id===+id):undefined
        if(e&&sim.switchFor(s,e)?.link===e){
          sim.switches.delete(splitHall(s)?e.floor(s):s)
          sim.log(s.code+' · '+e.other(s).code+' 方向已恢复自动联锁')
          this.flash('已解除 '+e.other(s).name+' 方向锁定')
        }else{
          sim.setSwitch(s,e)
          this.flash(e?'已锁向 '+e.other(s).name:'已恢复自动进路')
        }
        break
      }
      case 'priority':case 'hold':if(t)this.flash(sim.order(t,k));break
      case 'order':if(t){
        this.selected=m!.key
        const v=this.get<HTMLSelectElement>('#rail-track')?.value||''
        this.flash(sim.tracks.command(t,s,v))
        this.filter=''
      }break
      case 'watch':if(t){this.close();p.ride(t,true)}return true
      case 'request':if(m?.entry){
        if(!sim.canSummon(m.entry)){this.render();return true}
        this.close()
        p.paper.handle('callrun',String(m.entry.id))
      }return true
      case 'print':if(m?.entry){
        this.close()
        p.action('agenda-'+s.code)
        p.action('print-'+m.entry.id)
      }return true
      case 'connect':if(m?.entry){
        const q=sim.running.find(v=>v.duties[v.dir>0?0:1]===m.entry)
        if(q){this.live=true;this.choose(q.calling?q.from:q.next,q);return true}
      }break
    }
    this.render()
    if(k==='pick')this.reveal()
    return true
  }
}
const hintFor=(m:Movement)=>m.number+' · '+m.source+' → '+m.dest

