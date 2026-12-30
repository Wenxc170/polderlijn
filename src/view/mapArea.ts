import {germany} from '../data/region.ts'
import type {Network,Station,Link} from '../core/network.ts'
import type {Train} from '../core/sim.ts'
import {district} from '../core/identity.ts'
import type {CameraRig} from './camera.ts'
import {clamp} from '../core/math.ts'

const labels={all:'全部',benelux:'比荷卢',germany:'德国'}
export type Area=keyof typeof labels
const belongs=(a:Area,country:string)=>a==='all'||(a==='germany'?country==='DE':country==='NL'||country==='BE'||country==='LU')
const has=(a:Area,t?:Train)=>!t||a==='all'||t.line.nodes.some((s,i)=>t.calls(i)&&belongs(a,s.country))

// A map area changes the viewport and what can be selected. International
// services continue to run in both directions in the background.
export class MapArea {
  id:Area='all'
  stops:Station[]=[]
  links:Link[]=[]
  // Cross-border block midpoint is also the handoff used by district().
  trim=new Map<Link,1|-1>()
  running=0
  width=0
  height=0
  center?:{x:number,z:number,dist:number}
  private net:Network
  constructor(net:Network){this.net=net;this.set('all')}
  get label(){return labels[this.id]}
  contains(st:Station){return belongs(this.id,st.country)}
  shows(t:Train){return belongs(this.id,district(t))}
  available(t:Train){return has(this.id,t)}
  set(id:string,train?:Train){
    if(!Object.hasOwn(labels,id)||!has(id as Area,train))return false
    this.id=id as Area
    this.trim.clear()
    if(id==='all'){
      this.links=this.net.routes
      this.stops=this.net.stations
    }else{
      this.stops=this.net.stations.filter(s=>this.contains(s))
      this.links=this.net.routes.filter(e=>{
        const first=this.contains(e.a),last=this.contains(e.b)
        if(first!==last)this.trim.set(e,first?1:-1)
        return first||last
      })
    }
    return true
  }
  fit(rig:CameraRig,speed:boolean,train?:Train){
    const {width:w,height:h}=rig
    this.width=w;this.height=h
    const stops=train?train.line.nodes.filter(s=>this.contains(s)):this.stops
    let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
    for(const s of stops){
      x0=Math.min(x0,s.x);x1=Math.max(x1,s.x)
      z0=Math.min(z0,s.z);z1=Math.max(z1,s.z)
    }
    // Fit into the area between the legend, the map buttons and the HUD.
    const stack=w<574||w<h*.94,compact=h<=520
    const left=stack?22:Math.min(w*.32,309)
    const right=stack?28:Math.min(w*.1,86)
    const top=stack?(speed?302:train?271:251):compact?41:89
    const bottom=compact?54:w<730?84:96
    const pad=train?820:1520
    const scale=Math.max((x1-x0+pad)/Math.max(150,w-left-right),(z1-z0+pad)/Math.max(144,h-top-bottom))
    const dist=clamp(1.61*h*scale,5800,rig.countryDistance()*1.34)
    rig.toMap()
    const x=(x0+x1)*.5-(left-right)*.335*dist/h
    const z=(z0+z1)*.5-(top-bottom)*.335*dist/h+dist*.006
    rig.dest={x,z,dist,y:0,pitch:1.463,yaw:0}
    this.center={x,z,dist}
  }
  resized(rig:CameraRig){
    if(this.width===rig.width&&this.height===rig.height)return false
    this.width=rig.width;this.height=rig.height
    // Leave a hand-panned map alone when a mobile toolbar changes height.
    const {x,z,dist}=rig.dest
    return !!this.center&&this.center.x===x&&this.center.z===z&&(this.center.dist===dist||dist===rig.countryDistance())
  }
  menu(train?:Train){
    if(!germany)return ''
    return '<div class="map-area" role="group" aria-label="地图区域">'+
      (Object.keys(labels) as Area[]).map(id=>'<button data-action="area-'+id+'" aria-pressed="'+(this.id===id)+'"'+
        (has(id,train)?'':' disabled title="本车次未在此区域停靠"')+'>'+labels[id]+'</button>').join('')+'</div>'
  }
}
