import {livery} from '../core/identity.ts'
import type { CameraRig } from './camera.ts'
import type { Simulation } from '../core/sim.ts'
import { KM, HHMMSS } from '../core/math.ts'
import { icon } from './icons.ts'

const seat=`<div class="carriage">
<div class="window-frame"><div class="glazing"></div></div>
<div class="glass-type">2 <i></i> <strong>STILTE</strong> SILENCE</div>
<div class="drapes"><i></i><i></i><b></b><em>☾  CABIN　03</em></div>
<div class="seatback"></div><div class="tabletop"></div>
<div class="oldticket"><b>ENKELE REIS</b><span>UTRECHT · MALIEBAAN</span><time>03:17　SPOOR 0</time><em>№ 0000</em></div>
<div class="cup"><div class="cup-lid"></div><b>P</b></div>
</div>`
const cab=(fast:boolean)=>`<div class="windscreen"><div class="wiper"></div><div class="cab-rim"></div>
  <div class="dash">
    <div class="instruments">
      <div class="dial">${(fast?[0,50,100,150,200,250,300]:[0,40,80,120,160,200]).map(x=>{
        const a=(-121+x*242/(fast?320:220))*Math.PI/180
        return '<i style="left:'+(50+37.6*Math.sin(a))+'%;top:'+(50-37.6*Math.cos(a))+'%">'+x+'</i>'
      }).join('')}<span></span><b></b><small>km/h</small></div>
      <div class="cab-lcd"><small><em>●</em> <span>ATB</span> <time></time></small><strong></strong><i></i><label></label></div>
      <div class="cab-keys"><b></b><button type="button" data-action="horn" title="按住鸣笛 · B" aria-label="按住鸣笛" aria-keyshortcuts="B" aria-pressed="false">${icon('horn',26)}</button></div>
    </div>
  </div></div>`
export class Interior {
  root=document.querySelector<HTMLElement>('#interior')!
  prior=''
  frame=''
  update(rig:CameraRig,sim:Simulation) {
    const t=rig.train,m=rig.mode
    const fast=t.stock.max>220,display=m==='cab'&&fast?'fast':m
    if(this.prior!==display){
      this.frame=''
      this.root.innerHTML=m==='seat'?seat:m==='cab'?cab(fast):''
      this.prior=display
      document.body.dataset.view=m
    }
    if(!rig.inside)return
    const weather=sim.weather
    const lamp=rig.nightCab?(m==='cab'?.32:.71):.59+weather.day*.41
    this.root.style.setProperty('--brightness',String(lamp))
    this.root.style.setProperty('--shade',String(1-lamp))
    if(m==='seat'){
      this.root.className=rig.quiet?'quiet':''
      if(t.sleeper){
        this.root.classList.add('sleeper',t.model==='NIGHTJET'?'nightjet':'european')
        if(rig.lamp)this.root.classList.add('reading')
      }
      this.root.classList.toggle('memory',weather.midnightPass>3)
    }else{
      const f=t.id+'-'+Math.floor(sim.elapsed*5)+'-'+Math.floor(weather.clock)+'-'+weather.mode
      if(this.frame===f)return
      this.frame=f
      const q=(s:string)=>this.root.querySelector<HTMLElement>(s)!
      const limit=sim.speedLimit(t)
      const index=t.departed?Math.ceil((t.pos+t.half+1)/t.link.span):0
      const aspect=!limit ? 0 : index<t.link.blocks?sim.signal(t.link,t.from,index,t.platform):t.calls(t.index+t.dir)||!t.hasEntry?1:2
      const km=Math.max(0,t.distanceToStop/KM)
      q('.dial b').textContent=String(t.kmh)
      q('.dial span').style.transform='rotate('+(-121+Math.min(1,t.kmh/(fast?320:220))*242)+'deg)'
      q('.cab-lcd time').textContent=HHMMSS(weather.odd?weather.clock-2*weather.midnightPass:weather.clock)
      q('.cab-lcd span').textContent=t.from.country==='NL'&&t.link.mode!=='fast'?'ATB':'ETCS'
      q('.cab-lcd em').style.color=['#ff4334','#ffcc23','#82f290'][aspect]
      q('.cab-lcd strong').textContent=t.number
      q('.cab-lcd strong').style.setProperty('border-left','4px solid '+livery(t).dot)
      q('.cab-lcd strong').style.setProperty('padding-left','5px')
      q('.cab-lcd i').textContent=weather.midnightPass>=0&&weather.midnightPass<49?'Perron 0':t.nextName
      q('.cab-lcd label').textContent=(t.crossing?'距图界 ':'')+(km>=1?km.toFixed(1)+' km':Math.round(km*1000)+' m')+'  ·  '+t.motion
      q('.cab-keys b').textContent=String(limit)
      q('.cab-keys b').classList.toggle('danger',t.kmh>limit+1||!limit)
      q('.wiper').classList.toggle('sweep',weather.rain>.2&&!rig.nightCab)
    }
  }
}

