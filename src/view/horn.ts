import type { Panels } from './panels.ts'

const selector='.cab-keys [data-action="horn"]'
const button=(target:EventTarget|null)=>target instanceof Element?target.closest<HTMLButtonElement>(selector):null

/** Pointer capture lets a driver slide off the button before releasing.
 * Keep keyboard and pointer lifetimes independent, including multiple fingers. */
export class CabHorn {
  private held=new Set<number|string>()
  private panels:Panels
  private element?:HTMLButtonElement
  constructor(panels:Panels){
    this.panels=panels
    document.addEventListener('pointerdown',e=>{
      const el=button(e.target)
      if(!el||e.button!==0)return
      e.preventDefault()
      el.setPointerCapture(e.pointerId)
      this.begin(e.pointerId,el)
    })
    document.addEventListener('contextmenu',e=>{if(button(e.target))e.preventDefault()})
    window.addEventListener('pointerup',e=>this.end(e.pointerId),true)
    window.addEventListener('pointercancel',e=>this.end(e.pointerId,true),true)
    window.addEventListener('lostpointercapture',e=>this.end(e.pointerId,true),true)
    window.addEventListener('keyup',e=>this.end(e.key.toLowerCase()))
    window.addEventListener('blur',()=>this.cancel())
    window.addEventListener('pagehide',()=>this.cancel())
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.cancel()})
  }
  key(e:KeyboardEvent){
    if(e.altKey||e.ctrlKey||e.metaKey)return false
    const k=e.key.toLowerCase()
    const el=k==='b'?document.querySelector<HTMLButtonElement>(selector):k===' '||k==='enter'?button(e.target):null
    if(!el)return false
    e.preventDefault()
    if(!e.repeat)this.begin(k,el)
    return true
  }
  pointerClick(e:MouseEvent){return !!button(e.target)&&e.detail!==0}
  private begin(source:number|string,el:HTMLButtonElement){
    const {audio,hud}=this.panels
    if(this.held.size===0){
      this.element=el
      el.setAttribute('aria-pressed','true')
      if(!audio.on){
        audio.toggle(false).catch(()=>{this.cancel();hud.muted=true;hud.notice('浏览器未能开启音频')})
        hud.muted=!audio.on
      }
      audio.pressHorn()
    }
    this.held.add(source)
  }
  private end(source:number|string,aborted=false){
    if(this.held.delete(source)&&this.held.size===0)this.cancel(aborted)
  }
  cancel(aborted=true){
    if(!this.element)return
    this.element.setAttribute('aria-pressed','false')
    this.element=undefined
    this.held.clear()
    this.panels.audio.releaseHorn(aborted)
  }
  check(blocked:boolean){
    if(this.element&&(blocked||!this.element.isConnected||!this.panels.audio.on||this.panels.world.camera.mode!=='cab'))this.cancel()
  }
}
