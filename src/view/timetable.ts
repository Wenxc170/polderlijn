import { almanac, brand, destination, origin, publicNumber, type Entry, type External } from '../core/almanac.ts'
import { badge } from '../core/identity.ts'
import { clock } from '../core/math.ts'
import { fixedRoad } from '../core/platforms.ts'
import type { Train } from '../core/sim.ts'
import type { Station } from '../core/network.ts'
import type { Panels } from './panels.ts'
import { icon } from './icons.ts'
import { btn, mini } from './templates.ts'

const size=9
function stamp(weekend:boolean){
  return weekend?'2027.01.16　周六':'2027.01.12　周二'
}
const minute=(m:number)=>clock(m*60)+(m>=1440?'<sup>+1</sup>':'')
const mark=['','仅下车','仅上车']

/** The date printed on a ticket is independent of the exhibition clock. */
export class Timetable {
  p:Panels
  st?:Station
  selected?:Entry
  waiting?:Train
  weekend=false
  arrival=false
  page=0
  fromSearch=''
  fromTab=''
  scroll=0
  constructor(p:Panels){this.p=p}
  get book(){return almanac(this.p.world.net)}
  listings(){
    const list=this.st?this.book.at(this.st):[]
    return list.filter(({entry,i})=>entry.weekend===this.weekend&&(this.arrival?
      (i>0||entry.before.length>0)&&entry.calls[i].rule!==2:
      (i<entry.calls.length-1||entry.after.length>0)&&entry.calls[i].rule!==1))
      .map(({entry:e,i})=>({e,i,time:e.start+(this.arrival?e.calls[i].a:e.calls[i].d)}))
      .sort((a,b)=>a.time-b.time)
  }
  show(){
    this.p.switchTo('almanac')
    this.p.layer.querySelector<HTMLElement>('.p-body')!.scrollTop=0
  }
  hour(h:number){
    const list=this.listings()
    const first=list.findIndex(r=>r.time>=h*60)
    this.page=first<0?Math.max(0,list.length-size):first
    this.show()
  }
  handle(k:string,id:string){
    const {net,sim}=this.p.world
    switch(k){
      case 'agenda':{
        const st=this.st=net.byCode[id]
        const list=this.book.at(st)
        this.weekend=list.some(r=>r.entry.weekend)&&(!list.some(r=>!r.entry.weekend)||!!this.selected?.weekend&&this.p.shown==='almanac')
        this.selected=undefined
        this.fromSearch=''
        this.fromTab=''
        this.arrival=false
        if(!this.listings().length)this.arrival=true
        this.hour(Math.floor(sim.weather.clock/3600)%24)
        break
      }
      case 'print':
        if(this.p.shown!=='almanac'){
          this.st=undefined
          this.fromSearch=this.p.shown==='search'?this.p.query:''
          this.fromTab=this.p.shown==='search'?this.p.category:''
          this.scroll=this.p.layer.querySelector('#found')?.scrollTop||0
        }
        this.selected=this.book.entries[+id]
        this.show()
        break
      case 'paperback':
        this.selected=undefined
        if(this.st)this.show()
        else{
          this.p.open('search');this.p.query=this.fromSearch;this.p.category=this.fromTab||'all';this.p.refresh()
          this.p.layer.querySelector('#found')!.scrollTop=this.scroll
        }
        break
      case 'sheet':
        if(id==='week')this.weekend=!this.weekend
        else this.arrival=id==='in'
        this.hour(Math.floor(sim.weather.clock/3600)%24);break
      case 'leaf':this.page=+id;this.show();break
      case 'turnstock':{
        const e=this.book.entries[+id],q=sim.running.find(t=>t.duties.includes(e))
        if(!q){this.p.refresh();break}
        this.p.ride(q,true)
        if(this.book.match(q)!==e)this.p.hud.notice(q.number+' 抵达 '+q.to.name+' 后担当 '+publicNumber(e))
        break
      }
      case 'callrun':
      case 'overnight':{
        const e=this.book.entries[+id],p=this.p
        const t=sim.summon(e)
        if(!t){p.refresh();p.hud.notice('这组车正在执行另一趟任务');break}
        this.waiting=undefined
        p.desk.stop()
        p.hud.speed=1
        if(t.hidden){
          this.waiting=t
          p.visit(t.from)
          p.hud.notice(t.number+' · 正在加速等待空闲股道')
        }else{
          p.ride(t)
          p.hud.notice(t.number+' · 已进站，按 3 入座')
        }
        break
      }
      case 'look':{
        const t=sim.trains.find(t=>t.id===+id)
        if(t&&!t.hidden&&this.book.match(t)===this.selected)this.p.ride(t,true)
        else{this.p.hud.notice('列车已经折返或收车');this.p.refresh()}
        break
      }
      case 'booktrip':{
        const desk=this.p.desk
        const seq=this.selected!.calls
        desk.source=seq[0].st;desk.dest=seq.at(-1)!.st
        if(desk.showingMap)desk.stop()
        desk.find()
        this.p.switchTo('planner')
        break
      }
      default:return false
    }
    return true
  }
  html(){
    if(this.selected)return this.detail(this.selected)
    const st=this.st!
    const list=this.listings(),n=list.length,i=this.page
    const day=this.book.at(st).some(r=>r.entry.weekend!==this.weekend)
    const choose=day?btn('sheet-week',(this.weekend?'工作日':'其他运行日')+icon('flip',13)):''
    const caption=this.weekend?'补充班次 · 点击车次查看运行日':'工作日 · 无公开车号时显示线路与发车时间'
    const hours=Array.from({length:Math.floor(Math.max(1380,list.at(-1)?.time||0)/60)+1},(_,h)=>
      '<option value="'+h+'" '+(h===Math.floor((list[i]?.time||0)/60)?'selected':'')+'>'+clock(h*3600)+(h>=24?' +1':'')+'</option>').join('')
    const previous=btn('leaf-'+Math.max(0,i-size),'上一页','mini',!i?'disabled':'')
    const next=btn('leaf-'+(i+size),'下一页','mini',i+size>=n?'disabled':'')
    const rows=list.slice(i,i+size).map(({e,i:at,time})=>{
      const to=this.arrival?origin(e):destination(e)
      const via=e.calls[at+(this.arrival?-1:1)]?.st
      return btn('print-'+e.id,'<time>'+minute(time)+'</time><span class="subtext"><b>'+to+'</b><small>'+
        badge(e)+' '+(!via||via.name===to?e.op:'经 '+via.name)+'</small></span><strong class="bay">'+(e.tracks[at]||(fixedRoad(st,e.number)?fixedRoad(st,e.number)+'*':'—'))+'</strong>'+icon('next',15),'row')
    }).join('')
    return '<div class="paper"><div><b>'+(this.weekend?'其他运行日':stamp(false))+'</b>'+choose+'</div><h3>'+st.name+'</h3><div>'+caption+'</div></div>'+
      btn('control-'+st.code,icon('dispatch',18)+' 车站调度台<span>查看股道使用</span>'+icon('next',15),'signal-link')+
      '<div class="tabs">'+btn('sheet-out','出发',this.arrival?'':'checked')+btn('sheet-in','到达',this.arrival?'checked':'')+btn('board-'+st.code,'沙盘实况'+icon('next',13))+'</div>'+
      (n?'<div class="pager">'+previous+'<select aria-label="起始小时" id="paperhour">'+hours+'</select>'+next+'</div>'+
        '<div class="section"><h4>'+(this.arrival?'始发站':'终到站')+' · 图定股道</h4><small>'+(i+1)+'–'+Math.min(i+size,n)+' / '+n+' 班</small></div>'+
        '<div class="board">'+rows+'</div>':'<p class="empty">这一天没有符合条件的班次。</p>')+
      '<p class="subnote">点车次查沿途时刻。+1 表示次日。'+(['ES','ESE','GBR'].includes(st.code)?'* 股道依据站图标注。':'时刻为图定时间，实际到发请看沙盘实况。')+'</p>'
  }
  detail(e:Entry){
    const {sim}=this.p.world
    const online=sim.running.find(t=>t.publicId===e.number&&this.book.match(t)===e)
    const all=e.calls,a=all[0],b=all.at(-1)!
    const back=this.st||this.fromTab?btn('paperback','返回'+(this.st?'站表':'搜索')+icon('flip',13)):''
    const extra=e.before.length+e.after.length
    const foreign=(rows:External[],start:boolean)=>rows.map(({name,a,d},i)=>
      '<div class="stop outer"><span class="track-dot"></span><b>'+name+
      (name.startsWith('London')?'<small>英国时间 · GMT</small>':'')+'</b><time>'+
      (start&&i===0?'—':minute(a))+'</time><time>'+(!start&&i===rows.length-1?'—':minute(d))+'</time></div>').join('')
    const border='<div class="outer-label">图外接续 · 仅列时刻</div>'
    const row=all.map(({st,a,d,rule},i)=>{
      const dark=this.st===st
      const enter=!!(i||e.before.length),leave=i<all.length-1||!!e.after.length
      const label=rule&&(rule===1?leave:enter)?'<small>'+mark[rule]+'</small>':''
      return btn('agenda-'+st.code,'<span class="track-dot"></span><b>'+st.name+label+(e.tracks[i]?'<small> · '+e.tracks[i]+' 道</small>':fixedRoad(st,e.number)?'<small> · '+fixedRoad(st,e.number)+' 道（据站图）</small>':'')+'</b><time>'+
        (enter?minute(e.start+a):'—')+'</time><time>'+(leave?minute(e.start+d):'—')+'</time>','stop'+(dark?' first':''))
    }).join('')
    const transfer=a.rule!==1&&b.rule!==2&&a.st!==b.st?mini('booktrip',icon('ticket',15)+' 沙盘行程'):''
    const position=Math.max(0,all.findIndex(r=>r.st===this.st))
    const chart=mini('trace-'+e.id+'-'+position,icon('dispatch',15)+' 股道追踪')
    const night=e.kind==='NJ'||e.kind==='ES'
    const summon=!online&&sim.canSummon(e)
    const turn=!online&&!summon&&sim.running.find(t=>!t.singleRun&&t.duties.includes(e))
    const play=summon?mini((night?'overnight-':'callrun-')+e.id,icon('clock',15)+' 调时试乘 '+minute(e.reference[1]),'on'):
      online?mini('look-'+online.id,icon('follow',15)+' 跟随列车','on'):
      turn?mini('turnstock-'+e.id,icon('follow',15)+' 跟随待折返车','on'):mini('visit-'+a.st.code,icon('focus',15)+' 前往首站')
    const other=e.listedAs?' · '+publicNumber(e.listedAs):''
    const aka=e.alias?'　'+(e.alignment?'DB ':e.kind==='TER'?'SNCF ':'CFL ')+e.alias:''
    const title=brand(e)!==e.kind&&brand(e)!==e.op&&e.number>0?brand(e)+' '+e.number:publicNumber(e)
    const date=e.date?e.date.slice(0,4)+'.'+e.date.slice(4,6)+'.'+e.date.slice(6):stamp(e.weekend)
    return '<div class="paper"><div><b>'+date+'</b>'+back+'</div><h3>'+badge(e,title)+'</h3><div><span>'+e.op+aka+other+'</span><b>'+(all.length+extra)+' 站</b></div>'+
      (extra?'<div class="through-dest">'+origin(e)+' → '+destination(e)+'</div>':'')+'</div>'+
      '<div class="equal paper-tools">'+play+chart+transfer+'</div><div class="paper-line"><b>'+(extra?'全程 · 各站当地时间':'图内停站')+'</b><time>到达</time><time>出发</time></div>'+
      '<div class="paper-stops">'+(e.before.length?border+foreign(e.before,true):'')+row+(e.after.length?border+foreign(e.after,false):'')+'</div>'+
      '<p class="subnote">点沙盘内的站名查全天班次。+1 为次日。'+
      (summon?'试乘会调到图内首站发车前，等待空闲股道后跟车。途中服从沙盘调度。':turn?turn.number+' 折返后担当本车次。':online?'本车次正在沙盘运行，实际到发时间由调度决定。':sim.extras.size>=6?'六列试乘列车均在执行任务，请等待一列到达终点。':'车组正在执行其他任务或等待进路。')+'</p>'
  }
}

