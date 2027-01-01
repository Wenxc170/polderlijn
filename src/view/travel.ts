import { clock } from '../core/math.ts'
import { trackFor } from '../core/platforms.ts'
import {badge} from '../core/identity.ts'
import type { Station } from '../core/network.ts'
import { Passenger, journeys, legLinks, missed, horizonHours, type Journey } from '../core/journey.ts'
import { btn, mini, searchStations, stationRow } from './templates.ts'
import { icon } from './icons.ts'
import type { Panels } from './panels.ts'

const duration=(sec:number)=>{
  const mins=Math.max(1,Math.round(sec/60))
  return (mins>=60?Math.floor(mins/60)+' 时 ':'')+mins%60+' 分'
}
const changes=(j:Journey)=>j.legs.length===1?'直达':'换乘 '+(j.legs.length-1)+' 次'

export class TravelDesk {
  panels:Panels
  passenger:Passenger
  source:Station
  dest?:Station
  plans:Journey[]=[]
  choice=0
  field:'source'|'dest'|''=''
  speedWait=false
  showingMap=false
  constructor(panels:Panels){
    this.panels=panels
    const {world,hud}=panels,{sim,camera:rig}=world
    this.source=sim.initial.from
    const p=this.passenger=new Passenger(sim)
    p.report=(event,st)=>{
      this.speedWait=false
      if(event==='transfer'||event==='finish')panels.exp.arrive(st)
      else panels.exp.visit(st)
      if((event==='transfer'||event==='finish')&&panels.exp.previousTrain&&
        panels.exp.lastStation&&panels.exp.lastStation.country!==st.country)panels.exp.stamp('border')
      if(event==='board'){
        rig.view('seat',p.train!,true)
        hud.notice(p.leg!.run.number+' · 已上车，下一程到 '+p.leg!.to.st.name)
      }else{
        rig.toStation(st,true)
        if(event==='finish'){
          if(p.transfers>0)panels.exp.stamp('transfer')
          hud.notice('抵达 '+st.name+' · '+p.km.toFixed(1)+' km')
        }else if(event==='cancel')hud.notice('已在 '+st.name+' 下车，暂无可接续的班次')
        else{
          rig.train=p.train!
          hud.notice((event==='miss'?'已改签':'请换乘')+' · '+p.leg!.run.number)
        }
      }
      this.panels.markers.route=p.plan
      this.renderBar()
    }
  }
  get selected(){return this.plans[this.choice]}
  get bar(){return document.getElementById('journey')!}
  stop(){
    this.speedWait=this.showingMap=false
    this.passenger.stop()
    this.panels.markers.route=undefined
    this.bar.hidden=true
  }
  renderBar(){
    const p=this.passenger,leg=p.leg
    const j=this.showingMap?this.selected:p.plan
    this.bar.hidden=!j
    if(!j)return
    const via=leg?leg.to.st:j.legs.at(-1)!.to.st
    const label=leg?(p.boarded?'乘车中':'候车')+' · '+leg.run.number:'行程地图'
    const action=leg&&!p.boarded?btn('express',this.speedWait?'停止快进':'快进候车','fast-wait'):''
    const home=leg?'returntrip':'planner'
    this.panels.hud.set('#journey',btn(home,icon('ticket',18)+'<b>'+label+'</b>'+icon('arrow',13)+'<span>'+via.name+'</span>','trip-detail')+
      action+btn('endtrip',icon('close',17),'endtrip','aria-label="结束行程"'))
  }
  find(){
    this.field=''
    this.choice=0
    this.plans=this.dest?journeys(this.panels.world.sim,this.source,this.dest):[]
    this.panels.refresh()
  }
  list(query:string){
    const box=this.panels.layer.querySelector<HTMLElement>('#station-results')
    if(!box)return
    const other=this.field==='source'?this.dest:this.source
    const stations=searchStations(this.panels.world.sim,query).filter(s=>s!==other&&!s.tram)
    box.innerHTML=stations.slice(0,80).map(s=>stationRow(s).replace('visit-','choose-')).join('')||'<p class="empty">没有找到其他车站。</p>'
    box.scrollTop=0
  }
  show(st?:Station){
    const rig=this.panels.world.camera
    const here=rig.station||rig.train.from
    if(!st&&!this.showingMap&&!this.passenger.plan&&here!==this.source)st=here
    if(this.showingMap)this.stop()
    if(st){
      this.source=st;this.dest=undefined
      this.plans=[];this.choice=0
    }
    this.field=this.dest?'':'dest'
    if(!st&&!this.dest)this.source=here
    this.panels.switchTo('planner')
    if(this.dest)this.find()
  }
  html(){
    const stop=(a:string,name:string,s?:Station)=>btn(a,'<i></i><small>'+name+'</small><b>'+(s?.name||'请选择车站')+'</b>'+icon('next',16),'place'+(this.field===a?' selected':''))
    const q=this.selected
    let out='<div class="endpoints">'+stop('source','出发',this.source)+stop('dest','抵达',this.dest)+'</div>'
    if(this.passenger.plan)out+='<p class="subnote">有一段行程正在进行。开始新旅程时会结束上一段。</p>'
    if(this.field)return out+'<div class="inputbox">'+icon('search',18)+'<input type="search" autocomplete="off" spellcheck="false" id="trip-search" aria-label="选择车站" placeholder="搜索站名或站码"></div><div id="station-results"></div>'
    out+='<div class="equal">'+mini('swap',icon('flip',15)+' 对调起终点')+mini('replan',icon('refresh',15)+' 更新班次')+'</div>'
    if(!q){
      const special=[this.source,this.dest].some(s=>s?.special&&!s.eventStop)
      return out+'<p class="empty">'+(special?'赛事站尚未开放。可在车站信息开启临时停靠。':'在线列车中没有找到 '+horizonHours+' 小时内抵达的行程。可调整出发时间，待列车出库后重查。')+'</p>'
    }
    if(this.plans.length>1){
      out+='<div class="tabs">'+[0,this.plans.length-1].map(i=>btn('itinerary-'+i,(i?'少换乘':'先抵达')+' · '+changes(this.plans[i]),i===this.choice?'checked':'')).join('')+'</div>'
    }
    const time=(s:number)=>clock(q.clock+s)
    const start=q.legs[0].from.depart
    out+='<div class="trip-times"><b>'+time(start)+' '+icon('arrow',15)+' '+time(q.arrival)+'</b><span>'+duration(q.arrival-start)+' · '+q.km.toFixed(1)+' km</span></div>'
    q.legs.forEach(({run,from,to},i)=>{
      const stopCount=Math.abs(run.schedule.indexOf(to)-run.schedule.indexOf(from))
      const item=(at:number,name:string)=>'<div><time>'+time(at)+'</time><b>'+name+'</b></div>'
      const road=trackFor(this.panels.world.sim,from.st,run.train,from.index)
      const small='<small>'+badge(run.train,run.number)+' '+run.train.model+(road?' · '+road+' 站台':'')+' · '+stopCount+' 站</small>'
      if(i)out+='<small class="change-at">换乘 · 预留 '+duration(from.depart-q.legs[i-1].to.arrive)+'</small>'
      out+='<div class="leg">'+item(from.depart,from.st.name)+small+item(to.arrive,to.st.name)+'</div>'
    })
    return out+'<div class="equal">'+mini('tripmap',icon('map',17)+' 查看线路')+mini('depart',icon('ticket',17)+' 开始旅程','on')+'</div>'+
      '<p class="subnote">按沙盘实时车况估算。出发后会在站台等车，自动入座、换乘。若错过接续列车，将从所在站重新找车。</p>'
  }
  map(){
    const plan=this.selected
    if(!plan)return
    this.stop()
    this.panels.close()
    this.showingMap=true
    this.panels.markers.route=plan
    const rig=this.panels.world.camera
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
    for(const leg of plan.legs)for(const e of legLinks(leg))for(let i=0;i<e.pointCount;i++){
      const p=e.sample(i)
      left=Math.min(left,p.x);right=Math.max(right,p.x)
      top=Math.min(top,p.z);bottom=Math.max(bottom,p.z)
    }
    const range=Math.max(2200,(right-left)*2.45/rig.camera.aspect,(bottom-top)*2.68)
    rig.free()
    rig.dest={x:(left+right)/2,z:(top+bottom)/2+(rig.width<780?.066:.024)*range,y:0,dist:range,pitch:1.395,yaw:0}
    this.renderBar()
  }
  handle(a:string,k:string,id:string){
    const {world,hud}=this.panels,{camera:rig,net}=world
    const p=this.passenger
    if(a==='planner'||k==='plan'){this.show(net.byCode[id]);return true}
    if(a==='endtrip'){this.stop();return true}
    if(a==='express'){
      this.speedWait=!this.speedWait
      if(!hud.speed)hud.speed=1
      this.renderBar()
      return true
    }
    if(a==='returntrip'&&p.leg){
      this.panels.close()
      rig.train=p.train!
      if(p.boarded)rig.view('seat',p.train!,true)
      else rig.toStation(p.leg.from.st)
      return true
    }
    if(this.panels.shown!=='planner')return false
    if(a==='source'||a==='dest'){
      this.field=a
      this.panels.refresh()
    }else if(k==='choose'){
      if(this.field==='source')this.source=net.byCode[id]
      else this.dest=net.byCode[id]
      if(this.dest)this.find()
      else{this.field='dest';this.panels.refresh()}
    }else if(a==='swap'&&this.dest){
      const st=this.dest;this.dest=this.source;this.source=st;this.find()
    }else if(a==='replan')this.find()
    else if(k==='itinerary'){this.choice=Number(id);this.panels.refresh()}
    else if(a==='tripmap')this.map()
    else if(a==='depart'&&this.selected){
      if(missed(this.selected.legs[0],p.sim)){
        this.find()
        hud.notice('原班次已变动，已刷新行程')
        return true
      }
      this.stop()
      this.panels.close()
      this.panels.markers.route=this.selected
      rig.toStation(this.source,true)
      rig.train=this.selected.legs[0].run.train
      if(!hud.speed)hud.speed=1
      p.start(this.selected)
      this.renderBar()
    }else return false
    return true
  }
}

