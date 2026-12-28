import type {Service,Station,Link} from '../core/network.ts'
import type {Train,Simulation} from '../core/sim.ts'
import {clamp} from '../core/math.ts'
import {icon} from './icons.ts'
import type {CameraRig} from './camera.ts'
import {Matrix4} from 'three'

const layers:Record<string,string>={
  track:'线路与车站',traffic:'运行与管制',electric:'牵引供电',
  ic:'城际 · IC / ICD',spr:'通勤 · SPR / S',local:'地方铁路',intl:'国际列车',night:'夜车 · 夜卧 / Nachtnet',freight:'货运',service:'所选车次'
}
const colors:Record<string,string>={
  track:'#245182',traffic:'#127b68',electric:'#205e9e',
  ic:'#154b8b',spr:'#02847e',intl:'#a52d4d',local:'#75498a',freight:'#9b5234',night:'#493ba1',service:'#113d81'
}
const muted='#a2b2ad',yellow='#ffca32',red='#c3363c',orange='#e58a10',blue='#1486ba'
const night:Record<string,string>={
  [red]:'#ff7d78',[orange]:'#ffbf49','#138976':'#58dfbd','#b25b28':'#ffad77',
  [colors.track]:'#a7dcff',[colors.traffic]:'#70e1be',[colors.electric]:'#b1c8ff',[muted]:'#6285a1',
  [colors.ic]:'#94cdff',[colors.spr]:'#5ae8d6',[colors.local]:'#e7aef4',[colors.intl]:'#ff8e9f',
  [colors.freight]:'#ffc09d',[colors.night]:'#cfbaff',[colors.service]:'#a4daff'
}
const intl=['ICE','EST','EC','ECD','TER','TGV','OTC','NJ','ES']
const crosses=(s:Service)=>intl.includes(s.category)||s.operator.includes('DB')||s.model==='FLIRT3'||s.nodes.some(t=>t.country!==s.nodes[0].country)
const test=(mode:string,l:Service)=>{
  if(mode==='ic')return l.category==='IC'||l.category==='ICD'
  if(mode==='spr')return l.category==='SPR'||/^S\d/.test(l.category)
  if(mode==='local')return ['RE','RS','RB','L','P'].includes(l.category)
  if(mode==='intl')return crosses(l)
  if(mode==='night')return l.model==='NACHT'||l.category==='NJ'||l.category==='ES'
  if(mode==='freight')return l.model==='CARGO'
  return true
}
const key=(c:string,name:string)=>'<span><i style="--day:'+c+';--night:'+(night[c]||c)+'"></i>'+name+'</span>'
const neutral=new Set(['track','traffic','electric'])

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
  constructor(sim:Simulation){this.sim=sim}
  open(mode:string,rig:CameraRig,train=rig.train){
    if(mode in layers&&mode){
      this.mode=mode
      if(mode==='service'){
        this.train=train;rig.train=train
        const {nodes}=train.line
        const x=nodes.map(s=>s.x),z=nodes.map(s=>s.z)
        const a=Math.min(...x),b=Math.max(...x),c=Math.min(...z),d=Math.max(...z)
        rig.free()
        const dist=Math.max(5750,(b-a+670)*2.293/rig.camera.aspect,(d-c+670)*(rig.width<690?3.2:2.51))
        rig.dest={x:(a+b)*.5,z:(c+d)*.5+dist*.01,y:0,yaw:0,pitch:1.414,dist}
      }else if(!this.active||this.train){
        this.train=undefined
        rig.toMap()
        rig.dest.pitch=1.374;rig.dest.yaw=0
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
      for(const e of sim.net.links)edges.add(e)
      for(const s of sim.net.stations)stations.add(s)
    }
    for(const l of [...sim.net.services,...[...sim.extras].map(q=>q.line)]){
      if(train?l!==train.line:!test(mode,l))continue
      included.add(l)
      for(const e of l.links)edges.add(e)
      l.nodes.forEach((s,i)=>{
        if(train?train.calls(i):l.calls[i]||[...l.overrides.values()].some(p=>p[i]))stations.add(s)
      })
    }
    this.turn=train?.trips??-1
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
    for(const t of sim.trains)if(!t.hidden&&this.included.has(t.line)){
      running.push(t)
      if(mode==='traffic'||mode==='service'||!neutral.has(mode)||rig.distance<30900)this.moving.add(t)
    }
    const color=colors[mode]
    this.stroke.clear()
    for(const e of this.edges){
      let c=color
      if(mode==='track')c=e.mode==='fast'?red:e.mode==='single'?'#138976':color
      if(mode==='electric')c=e.wired?color:'#b25b28'
      if(mode==='traffic'&&sim.faultFor.has(e))c=red
      if(e.closed)c=red
      this.stroke.set(e,c)
    }
    if(mode==='traffic')for(const t of running){
      if(!t.hold&&t.stalled<12&&t.punctual)continue
      if(!sim.faultFor.has(t.link))this.stroke.set(t.link,orange)
    }
  }
  // Cache the projected polylines until the camera changes.
  project(rig:CameraRig){
    const {width:w,height:h,current:r,camera:c}=rig
    const stamp=[w,h,r.x.toFixed(1),r.z.toFixed(1),r.dist.toFixed(1),r.pitch.toFixed(5),r.yaw.toFixed(5)].join('|')
    if(stamp===this.stamp)return
    this.stamp=stamp;this.shapes.clear();this.paint.clear()
    const m=this.projection.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).elements
    for(const e of this.sim.net.links){
      if(Math.abs(e.a.x-r.x)>r.dist*Math.max(2,2*c.aspect)+e.length||Math.abs(e.a.z-r.z)>r.dist*Math.max(2,2*c.aspect)+e.length)continue
      let hit=false,start=true
      const path=new Path2D(),max=e.pts.length-1,stride=Math.max(2,Math.floor(max/(4+e.length/193)))
      for(let j=0;j<max+stride;j+=stride){
        const {x,y,z}=e.pts[Math.min(j,max)]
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
    this.project(rig)
    const {mode,train,stroke}=this,screen=rig.distance/rig.height
    const scale=clamp(112/screen,.61,1.3),extra=neutral.has(mode)?1:1.63
    g.save();g.lineCap=g.lineJoin='round'
    const paint=this.paint,dark=this.sim.weather.day<.353
    this.displayed.clear()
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
      g.stroke(p)
    }
    g.globalAlpha=1
    const dots=new Path2D(),heads=new Path2D()
    for(const s of this.stations){
      const hub=s.rank===3||train&&(s===train.to||s===train.origin)
      if(screen>108&&!hub&&s.rank<1&&!train)continue
      const p=point(s.x,s.y+1,s.z)
      if(!p)continue
      const r=hub?5.1:train?3.4:(1.59+.548*s.rank)*scale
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
      const r=clamp((mode==='service'?5.11:3.9)*scale,2.47,6.3)
      if(this.moving.size>55&&screen>99&&t.id%3&&!alarm)continue
      this.displayed.add(t)
      g.fillStyle=alarm?orange:mode==='service'?blue:yellow
      g.strokeStyle='#173053';g.lineWidth=1.24
      g.beginPath();g.arc(p.x,p.y,r,0,2*Math.PI);g.fill();g.stroke()
    }
    if(train&&!train.hidden){
      this.displayed.add(train)
      const q=train.pose(),p=point(q.x,q.y+1,q.z)
      if(p){
        g.translate(p.x,p.y)
        g.rotate(Math.atan2(q.dz,q.dx)+rig.yaw)
        g.fillStyle='#ffce26';g.strokeStyle='#102e59';g.lineWidth=2.84
        g.beginPath();g.moveTo(13.4,0);g.lineTo(-8.2,8.8);g.lineTo(-4,0);g.lineTo(-8.2,-8.8);g.closePath();g.fill();g.stroke()
      }
    }
    g.restore()
  }
  menu(){
    const {train:t,mode}=this
    if(!mode)return '<button data-action="layers" title="线路图  L" class="map-cue">'+icon('line',20)+'线路图</button>'
    const legend=mode==='track'?key(colors.track,'双线')+key('#138976','单线')+key(red,'高速或封锁'):
      mode==='traffic'?key(colors.traffic,'正常')+key(orange,'晚点或待避')+key(red,'管制'):
      mode==='electric'?key(colors.electric,'电气化')+key('#b25b28','非电气化')+key(red,'封锁'):
      key(colors[mode],t?'行程':'开行范围')+key(t?blue:yellow,t?'同线列车':'列车')+key(muted,'其他')
    const heading=t?'<button class="rail-focus" data-action="ride-'+t.id+'"><b>'+t.number+'</b><span>'+t.origin.name+' → '+t.to.name+'</span>'+icon('next',15)+'</button>':''
    const count=t?.hidden?'列车已回库':this.stations.size+' 站　'+this.running.length+' 列在线'
    return `<div class="map-menu">
      <div>${icon('line',19)}<select id="line-filter" aria-label="选择线路图">${Object.entries(layers).map(([id,s])=>'<option value="'+id+'"'+(mode===id?' selected':'')+'>'+s+'</option>').join('')}</select>
      <button class="x" data-action="layers" aria-label="收起线路图">${icon('close',16)}</button></div>
      ${heading}<div class="swatches">${legend}</div><small>${count}</small>
      </div>`
  }
}

