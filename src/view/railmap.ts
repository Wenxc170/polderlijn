import {LimitMap,classes,orders,speedNight} from './limitMap.ts'
import {type Service,type Station,type Link} from '../core/network.ts'
import type {Train,Simulation} from '../core/sim.ts'
import {clamp} from '../core/math.ts'
import {icon} from './icons.ts'
import type {CameraRig} from './camera.ts'
import {Matrix4} from 'three'
import {badge,livery} from '../core/identity.ts'
import {MapArea} from './mapArea.ts'
import {international} from '../core/almanac.ts'

const layers:Record<string,string>={
  track:'线路与车站',speed:'轨道限速',traffic:'运行与管制',electric:'牵引供电',
  ic:'长途 · ICE / IC / ICD',spr:'通勤 · Sprinter / S-Bahn',local:'地方铁路',intl:'国际列车',night:'夜车 · 夜卧 / Nachtnet',freight:'货运',service:'所选车次'
}
const colors:Record<string,string>={
  track:'#245182',speed:'#285eb5',traffic:'#127b68',electric:'#205e9e',
  ic:'#154b8b',spr:'#02847e',intl:'#a52d4d',local:'#75498a',freight:'#9b5234',night:'#493ba1',service:'#113d81'
}
const muted='#a2b2ad',yellow='#ffca32',red='#c3363c',orange='#e58a10',blue='#1486ba'
const night:Record<string,string>={
  ...speedNight,'#7645b4':'#e1aaff',
  [red]:'#ff7d78',[orange]:'#ffbf49','#138976':'#58dfbd','#b25b28':'#ffad77',
  [colors.track]:'#a7dcff',[colors.traffic]:'#70e1be',[colors.electric]:'#b1c8ff',[muted]:'#6285a1',
  [colors.ic]:'#94cdff',[colors.spr]:'#5ae8d6',[colors.local]:'#e7aef4',[colors.intl]:'#ff8e9f',
  [colors.freight]:'#ffc09d',[colors.night]:'#cfbaff',[colors.service]:'#a4daff'
}
const intl=['EST','EC','ECD','TGV','OTC','NJ','ES','ECE','RJ','EN']
const crosses=(s:Service)=>intl.includes(s.category)||s.model==='FLIRT3'||s.nodes.some(t=>t.country!==s.nodes[0].country)
const test=(mode:string,l:Service)=>{
  if(mode==='ic')return ['ICE','IC','ICD','FLX','RJ','EC','TGV','ECD','EST','WB'].includes(l.category)
  if(mode==='spr')return l.category==='SPR'||/^S\d*$/.test(l.category)
  if(mode==='local')return ['RE','RS','RB','L','P','RT','MEX','TER'].includes(l.category)
  if(mode==='intl')return crosses(l)
  if(mode==='night')return l.model==='NACHT'||['NJ','ES','EN'].includes(l.category)
  if(mode==='freight')return l.model==='CARGO'
  return true
}
const key=(c:string,name:string)=>'<span><i class="'+(name==='封锁'?'closed':'')+'" style="--day:'+c+';--night:'+(night[c]||c)+'"></i>'+name+'</span>'
const neutral=new Set(['track','speed','traffic','electric'])

// Screen-space strokes are kept separate from the miniature to preserve
// readable line widths at both national scale and at a junction.
export class RailMap {
  mode=''
  train?:Train
  sim:Simulation
  included=new Set<Service>()
  stations=new Set<Station>()
  edges=new Set<Link>()
  moving=new Set<Train>()
  displayed=new Set<Train>()
  running:Train[]=[]
  stroke=new Map<Link,string>()
  shapes=new Map<Link,Path2D>()
  paint=new Map<string,Path2D>()
  projection=new Matrix4()
  stamp=''
  turn=-1
  key=''
  active=false
  speeds=new LimitMap()
  private closureStamp=''
  area:MapArea
  constructor(sim:Simulation){this.sim=sim;this.area=new MapArea(sim.net)}
  selectArea(id:string,rig:CameraRig){
    if(!this.mode||!this.area.set(id,this.train))return
    this.speeds.reset()
    this.stamp=this.key=''
    this.displayed.clear()
    this.filter()
    this.area.fit(rig,this.mode==='speed',this.train)
  }
  open(mode:string,rig:CameraRig,train=rig.train){
    this.speeds.reset()
    this.stamp=''
    if(mode in layers&&mode){
      this.mode=mode
      if(mode==='service'){
        this.train=train;rig.train=train
        if(!this.area.available(train))this.area.set('all')
        this.area.fit(rig,false,train)
      }else if(!this.active||this.train){
        this.train=undefined
        this.area.fit(rig,mode==='speed')
      }else if(this.area.center?.dist===rig.dest.dist&&this.area.center.x===rig.dest.x&&this.area.center.z===rig.dest.z){
        this.area.fit(rig,mode==='speed')
      }
      this.filter()
    }else{
      this.mode='';this.active=false;this.train=undefined
      this.moving.clear();this.running.length=0
      this.shapes.clear();this.stamp=''
    }
    this.key='';this.paint.clear()
  }
  filter(){
    const {stations,edges,included,sim,train,mode}=this
    edges.clear();stations.clear();included.clear()
    if(neutral.has(mode)){
      for(const e of this.area.links)edges.add(e)
      for(const s of this.area.stops)stations.add(s)
      this.turn=-1
      this.paint.clear()
      return
    }
    for(const l of train?[train.line]:[...sim.net.services,...new Set(sim.running.map(q=>q.line))]){
      if(train?l!==train.line:!test(mode,l))continue
      if(this.area.id!=='all'&&!l.nodes.some(s=>this.area.contains(s)))continue
      included.add(l)
      for(const e of l.links)if(this.area.contains(e.a)||this.area.contains(e.b))edges.add(e.main)
      l.nodes.forEach((s,i)=>{
        if(s.junction||!this.area.contains(s))return
        if(train?train.calls(i):l.calls[i]||[...l.overrides.values()].some(p=>p[i]))stations.add(s)
      })
    }
    this.turn=train?.trips??-1
    this.paint.clear()
  }
  update(rig:CameraRig){
    if(!this.mode)return
    if(rig.mode!=='free'||rig.platform||rig.dest.dist<2650&&rig.distance<2720){
      this.open('',rig)
      return
    }
    this.active=rig.distance>2500
    if(!this.active)return
    const {sim,train,running,mode}=this
    if(train&&train.trips!==this.turn)this.filter()
    this.moving.clear();running.length=0
    if(this.area.resized(rig))this.area.fit(rig,mode==='speed',train)
    this.area.running=0
    for(const t of sim.running){
      if(this.area.id!=='all'&&!this.area.shows(t))continue
      this.area.running++
      // National timetable entries use independent Service objects. Show
      // trains on this stretch of railway, including opposing services
      // and parallel relief lines, even when their destinations differ.
      if(mode==='speed'||(train?!this.edges.has(t.link.main):mode==='intl'&&t.duties[0]?!international(t.duties[0]):!test(mode,t.line)))continue
      running.push(t)
      if(mode==='traffic'||mode==='service'||!neutral.has(mode)||rig.distance<30900)this.moving.add(t)
    }
    if(mode==='speed')return
    const closures=orders(sim)
    const orderKey=sim.issues.map(q=>q.id).join(',')
    if(this.closureStamp!==orderKey)this.paint.clear()
    this.closureStamp=orderKey
    const color=colors[mode]
    this.stroke.clear()
    for(const e of this.edges){
      let c=color
      if(mode==='track')c=e.mode==='single'?'#138976':e.quad||e.variants&&e.variants.size>1?'#7645b4':color
      if(mode==='electric')c=e.wired?color:'#b25b28'
      if(mode==='traffic'&&closures.has(e))c=orange
      if(e.closed||closures.get(e)===0)c=red
      this.stroke.set(e,c)
    }
    if(mode==='traffic')for(const t of running){
      if(!t.hold&&t.stalled<12&&t.punctual)continue
      if(!sim.faultFor.has(t.link))this.stroke.set(t.link.main,orange)
    }
  }
  // Cache the projected polylines until the camera changes.
  project(rig:CameraRig,point:(x:number,y:number,z:number,bound?:number)=>{x:number,y:number}|null){
    const {width:w,height:h,current:r,camera:c}=rig
    const stamp=[w,h,r.x.toFixed(1),r.z.toFixed(1),r.dist.toFixed(1),r.pitch.toFixed(5),r.yaw.toFixed(5)].join('|')
    if(stamp===this.stamp)return
    this.stamp=stamp;this.shapes.clear();this.paint.clear()
    const m=this.projection.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).elements
    if(this.mode==='speed'){
      // Avoid generating and projecting an unused second path for every
      // speed section. An edge fits in a sphere about A of radius length.
      const visible:Link[]=[]
      const planeX=Math.hypot(m[0],m[4],m[8])+1.1,planeY=Math.hypot(m[1],m[5],m[9])+1.1
      for(const e of this.area.links){
        const {x,y,z}=e.a,d=m[3]*x+m[7]*y+m[11]*z+m[15]
        if(d+e.length<=0)continue
        if(Math.abs(m[0]*x+m[4]*y+m[8]*z+m[12])>d*1.1+planeX*e.length||
           Math.abs(m[1]*x+m[5]*y+m[9]*z+m[13])>d*1.1+planeY*e.length)continue
        visible.push(e)
      }
      this.speeds.build(visible,(x,y,z)=>point(x,y,z,Infinity),r.dist/h,w,h,this.area.trim)
      return
    }
    for(const e of this.area.links){
      if(Math.abs(e.a.x-r.x)>r.dist*Math.max(2,2*c.aspect)+e.length||Math.abs(e.a.z-r.z)>r.dist*Math.max(2,2*c.aspect)+e.length)continue
      let hit=false,start=true
      const path=new Path2D(),max=e.pointCount-1,stride=Math.max(2,Math.floor(max/(4+e.length/193)))
      const trim=this.area.trim.get(e)
      for(let j=0;j<max+stride;j+=stride){
        const u=Math.min(j,max)/max
        const {x,y,z}=trim?e.point(e.length*(u*.5+(trim<0?.5:0))):e.sample(Math.min(j,max))
        const d=m[3]*x+m[7]*y+m[11]*z+m[15]
        if(d<.1){start=true;continue}
        const a=w*.5*(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/d)
        const b=h*.5*(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/d)
        if(a>-120&&a<w+120&&b>-120&&b<h+120)hit=true
        if(start)path.moveTo(a,b)
        else path.lineTo(a,b)
        start=false
      }
      if(hit)this.shapes.set(e,path)
    }
  }
  draw(g:CanvasRenderingContext2D,rig:CameraRig,point:(x:number,y:number,z:number)=>{x:number,y:number}|null){
    this.project(rig,point)
    const {mode,train,stroke}=this,screen=rig.distance/rig.height
    const scale=clamp(112/screen,.61,1.3),extra=neutral.has(mode)?1:1.63
    g.save();g.lineCap=g.lineJoin='round'
    const paint=this.paint,dark=this.sim.weather.day<.353
    this.displayed.clear()
    if(mode==='speed'){
      this.speeds.draw(g,this.sim,scale,dark)
    }else{
      if(mode==='traffic')paint.clear()
      if(!paint.size)for(const [e,shape] of this.shapes){
        const color=stroke.get(e)||muted
        if(!paint.has(color))paint.set(color,new Path2D())
        paint.get(color)!.addPath(shape)
      }
      const layers=[...paint.entries()].sort(([a],[b])=>Number(a===red)-Number(b===red)||Number(b===muted)-Number(a===muted))
      for(const [c,p] of layers){
        g.lineWidth=c===muted?.996:(c===red||c===orange?4:2.665)*scale*extra
        g.strokeStyle=dark?night[c]||c:c;g.globalAlpha=c===muted?.57:1
        if(c===red)g.setLineDash([7,9])
        g.stroke(p)
        if(c===red)g.setLineDash([])
      }
    }
    g.globalAlpha=1
    const dots=new Path2D(),heads=new Path2D()
    for(const s of this.stations){
      const hub=s.rank===3||train&&(s===train.to||s===train.origin)
      if(screen>108&&!hub&&s.rank<1&&!train)continue
      if(mode==='speed'&&!hub&&(screen>64||s.rank<1&&screen>14))continue
      const p=point(s.x,s.y+1,s.z)
      if(!p)continue
      const r=mode==='speed'?hub?3.6:1.88:hub?5.1:train?3.4:(1.59+.548*s.rank)*scale
      const path=hub?heads:dots
      path.moveTo(p.x+r,p.y);path.arc(p.x,p.y,r,0,2*Math.PI)
    }
    for(const path of [dots,heads]){
      g.fillStyle=path===heads?yellow:'#fffdf8'
      g.strokeStyle='#153961';g.lineWidth=path===heads?1.83:1.13*scale
      g.fill(path);g.stroke(path)
    }
    for(const t of this.moving){
      if(t===train)continue
      const alarm=mode==='traffic'&&(t.hold||t.stalled>12||!t.punctual)
      if(mode==='traffic'&&!alarm&&screen>43)continue
      const q=t.pose(),p=point(q.x,q.y+1,q.z)
      if(!p)continue
      const r=clamp((mode==='service'?(this.moving.size<44?4.6:3.42):3.9)*scale,2.47,6.3)
      if(!train&&this.moving.size>55&&screen>99&&t.id%3&&!alarm)continue
      this.displayed.add(t)
      g.fillStyle=alarm?orange:livery(t).dot
      g.strokeStyle='#173053';g.lineWidth=1.24
      g.beginPath()
      if(train&&t.departed&&r>3){
        // Point down the actual running line, so opposing traffic is
        // distinguishable without adding labels to the whole corridor.
        const angle=Math.atan2(q.dz,q.dx)+rig.yaw,dx=r*Math.cos(angle),dy=r*Math.sin(angle)
        g.moveTo(p.x+1.67*dx,p.y+1.67*dy)
        g.lineTo(p.x-dx-dy,p.y-dy+dx)
        g.lineTo(p.x-.63*dx,p.y-.63*dy)
        g.lineTo(p.x-dx+dy,p.y-dy-dx)
        g.closePath()
      }else g.arc(p.x,p.y,r,0,2*Math.PI)
      g.fill();g.stroke()
    }
    if(train&&!train.hidden&&this.area.shows(train)){
      this.displayed.add(train)
      const q=train.pose(),p=point(q.x,q.y+1,q.z)
      if(p){
        g.translate(p.x,p.y)
        g.rotate(Math.atan2(q.dz,q.dx)+rig.yaw)
        g.fillStyle=livery(train).dot;g.strokeStyle='#102e59';g.lineWidth=2.84
        g.beginPath();g.moveTo(13.4,0);g.lineTo(-8.2,8.8);g.lineTo(-4,0);g.lineTo(-8.2,-8.8);g.closePath();g.fill();g.stroke()
      }
    }
    g.restore()
  }
  // Keep the native picker mounted throughout the map session. Live
  // train counts and limit details update only its sibling container.
  menu(){
    if(!this.mode)return '<button data-action="layers" title="线路图  L" class="map-cue">'+icon('line',20)+'线路图</button>'
    return `<div class="map-menu">
      <div>${icon('line',19)}<select id="line-filter" aria-label="选择线路图">${Object.entries(layers).map(([id,s])=>'<option value="'+id+'">'+s+'</option>').join('')}</select>
      <button class="x" data-action="layers" aria-label="收起线路图">${icon('close',16)}</button></div>
      <section id="map-details"></section></div>`
  }
  menuDetails(){
    const {train:t,mode}=this
    const legend=mode==='track'?key(colors.track,'双线')+key('#138976','单线')+key('#7645b4','复复线')+key(red,'封锁'):
      mode==='speed'?classes.map(([,s,c])=>key(c,s)).join('')+key(red,'封锁'):
      mode==='traffic'?key(colors.traffic,'正常')+key(orange,'晚点或待避')+key(red,'封锁'):
      mode==='electric'?key(colors.electric,'电气化')+key('#b25b28','非电气化')+key(red,'封锁'):
      key(colors[mode],t?'本次行程':'开行范围')+(t?key(livery(t).dot,'大箭头为本车'):key(red,'DB')+key('#00824a','S-Bahn')+key(yellow,'NS'))+key(muted,'其他')
    const heading=t?'<button class="rail-focus" data-action="ride-'+t.id+'">'+badge(t)+'<span>'+t.origin.name+' → '+t.to.name+'</span>'+icon('next',15)+'</button>':''
    const count=t?.hidden?'列车已回库':!this.stations.size?'此区域暂无对应线路':this.stations.size+' 站　'+(t?'沿线 ':'')+this.running.length+' 列在线'
    return `${this.area.menu(t)}${heading}<div class="swatches">${legend}</div>
      ${mode==='speed'?`<div class="speed-tools"><b>km/h</b><button data-action="limitsall">恢复全景</button></div>`+this.speeds.detail():`<small>${count}</small>`}
      ${mode==='track'?`<button class="limits-cue" data-action="limits">查看${this.area.id==='all'?'全网':this.area.label}限速图 <b>↗</b></button>`:''}
      `
  }
}

