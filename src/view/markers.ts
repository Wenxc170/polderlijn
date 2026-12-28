import { Vector3 } from 'three'
import {clamp, smooth, project, dist2, type XZ } from '../core/math.ts'
import type { Train } from '../core/sim.ts'
import { Station } from '../core/network.ts'
import { legLinks, type Journey } from '../core/journey.ts'
import type { World } from './renderer.ts'
import {benelux} from '../data/region.ts'

type Hit={x:number;y:number;w:number;h:number;value:Station|Train}
const special=['ASD','RTD','UT','GVC','EHV','AH','AMF','LEDN','GN','MT','LW','ZL','ES','MDB','AMR','BD','HDR','NM','HT','APD','HLM','VL','HGL','ASN','EMN','TB','LLS','DV','HRL','VS','ALM','SHL','HVS']
const southern='BFBCL LUX BFN BFL BFGSP BFR BFNR BFCR BFSD BFMS LETT BBLL BFLV BFM BFBMZ BFBN BFBNL LES BLK BFHS LWB BFTY'.split(' ')
const showCities:Record<string,string>={BFN:'Antwerpen',BFBCL:'Bruxelles',BFL:'Liège',BFGSP:'Gent',BFCR:'Charleroi',BFSD:'Oostende'}
export class Markers {
  canvas=document.querySelector<HTMLCanvasElement>('#markers')!
  g=this.canvas.getContext('2d')!
  world:World
  hits:Hit[]=[]
  cursor={x:-100,y:-100}
  hover:Station|Train|null=null
  screen=new Vector3()
  stations:Station[]
  labels=true
  route?:Journey
  constructor(world:World){
    this.world=world
    this.stations=world.net.stations.slice().sort((a,b)=>this.order(b)-this.order(a))
    this.resize()
  }
  order(s:Station){
    const idx=special.indexOf(s.code)
    if(benelux&&s.country!=='NL'){
      const j=southern.indexOf(s.code)
      if(j>=0)return 122-j*1.85
    }
    return idx>=0?120-idx:s.rank*10
  }
  project(x:number,y:number,z:number){
    const {camera,width,height}=this.world.camera
    const v=this.screen.set(x,y,z).project(camera)
    if(v.z>1||v.z<0||v.x<-1.1||v.x>1.1||v.y<-1.1||v.y>1.1)return null
    return {x:width*(.5+v.x*.5),y:height*(.5-v.y*.5)}
  }
  resize(){
    const dpr=Math.min(devicePixelRatio,2)
    this.canvas.width=innerWidth*dpr
    this.canvas.height=innerHeight*dpr
    this.g.setTransform(dpr,0,0,dpr,0,0)
  }
  pick(x:number,y:number) {
    const {camera:rig,sim}=this.world
    if(rig.inside)return null
    for(const h of this.hits)if(x>h.x&&x<h.x+h.w&&y>h.y&&y<h.y+h.h)return h.value
    const d=rig.distance,cx=rig.center.x,cz=rig.center.z
    let dist=d>941?13:26
    let best:Train|Station|null=null
    const mapActive=this.world.map.active
    for(const t of sim.running){
      if(mapActive&&!this.world.map.displayed.has(t))continue
      if(d<1200){
        const lim=d*3+260+t.link.length
        if(Math.abs(t.from.x-cx)>lim||Math.abs(t.from.z-cz)>lim)continue
      }
      const n=d<500?t.stock.cars*2:0
      for(let j=-n;j<=n;j++){
        const p=t.pose(j*4.12)
        const pt=this.project(p.x,p.y+2.25,p.z)
        if(pt){
          const f=Math.hypot(x-pt.x,y-pt.y)
          if(f<dist){dist=f;best=t}
        }
      }
    }
    if(rig.platform||best&&d<500)return best
    if(!mapActive&&d<2400){
      sim.net.stationGrid.visit(cx,cz,d*2.8+480,s=>{
        const p=this.project(s.x,Math.max(s.y,0)+2,s.z)
        if(!p)return
        const f=Math.hypot(x-p.x,y-p.y)
        if(f<dist+3){dist=f-3;best=s}
      })
      return best
    }
    for(const s of this.stations){
      if(mapActive&&!this.world.map.stations.has(s))continue
      const p=this.project(s.x,Math.max(s.y,0)+2,s.z)
      if(!p)continue
      const f=Math.hypot(x-p.x,y-p.y)
      if(f<dist+3){dist=f-3;best=s}
    }
    return best
  }
  private highlight(route:Journey){
    const g=this.g
    g.save()
    g.lineJoin=g.lineCap='round'
    route.legs.forEach((leg,i)=>{
      const links=legLinks(leg)
      g.beginPath()
      for(const e of links){
        let start=true
        for(let k=0;k<e.pts.length;k+=Math.max(1,Math.floor(e.pts.length/32))){
          const pt=e.pts[k],p=this.project(pt.x,pt.y+1,pt.z)
          if(!p){start=true;continue}
          if(start)g.moveTo(p.x,p.y)
          else g.lineTo(p.x,p.y)
          start=false
        }
        const p=this.project(e.b.x,e.b.y,e.b.z)
        if(p&&!start)g.lineTo(p.x,p.y)
      }
      g.lineWidth=8;g.strokeStyle='#fffefa';g.stroke()
      g.lineWidth=5;g.strokeStyle=['#124388','#cd562d','#75288a','#218070'][i%4];g.stroke()
    })
    for(const {run,from,to} of route.legs){
      for(const {st,index} of run.schedule){
        if((index-from.index)*(index-to.index)>0)continue
        const p=this.project(st.x,st.y,st.z)
        if(!p)continue
        const change=index===from.index||index===to.index
        g.beginPath()
        g.arc(p.x,p.y,change?7:2.4,0,Math.PI*2)
        g.fillStyle=change?'#ffce30':'white';g.fill()
        g.strokeStyle='#102d59';g.lineWidth=change?3:1;g.stroke()
      }
    }
    g.restore()
  }
  render(){
    const g=this.g, {camera:rig,sim}=this.world
    const d=rig.distance
    g.clearRect(0,0,rig.width,rig.height)
    this.hits.length=0
    if(rig.inside)return
    const chart=this.world.map
    if(chart.active)chart.draw(g,rig,this.project.bind(this))
    if(document.body.classList.contains('clean'))return
    const selected=chart.active&&chart.train&&!chart.train.hidden?chart.train.pose():null
    const tr=selected&&this.project(selected.x,selected.y,selected.z)
    const mobile=rig.width<680
    const place=(target:Station|Train,x:number,y:number,name:string,hub:boolean,hover:boolean)=>{
      g.font=(hub?'700 ':'600 ')+(mobile?11:hub?14:12)+'px "Segoe UI", Arial, sans-serif'
      const w=Math.ceil(g.measureText(name).width)+(hub?22:15),h=hub?27:23
      const gap=tr?16:10
      const options=[[x-w/2,y-h-gap],[x+gap,y-h/2],[x-w-gap,y-h/2],[x-w/2,y+gap]]
      if(!hover&&target instanceof Station&&d>34000){
        if(['RTD','GVC','LEDN','HLM','AMR','HDR','LW','MDB'].includes(target.code))options.unshift([x-w-10,y-h/2])
        if(['AMF','AH','UT','GN','ZL','MT','ES','EHV'].includes(target.code))options.unshift([x+10,y-h/2])
      }
      for(let [a,b] of options){
        a=Math.round(a);b=Math.round(b)
        if(a<9||b<12||a+w>rig.width-9||b+h>rig.height-16)continue
        if(!hover&&chart.active&&a<310&&b<(mobile?184:248)&&b+h>64)continue
        if(tr&&!hover&&a<tr.x+11&&a+w>tr.x-11&&b<tr.y+11&&b+h>tr.y-11)continue
        if(!hover&&(b<89&&(a<370||a+w>rig.width-415)||b>rig.height-196&&a<355||b>rig.height-104&&a<rig.width/2+243&&a+w>rig.width/2-243||a+w>rig.width-89||this.hits.some(u=>a<u.x+u.w+7&&a+w+7>u.x&&b<u.y+u.h+5&&b+h+5>u.y)))continue
        this.hits.push({x:a,y:b,w,h,value:target})
        g.beginPath()
        g.strokeStyle=hub?'#123661':'#f0efdf';g.lineWidth=1.5;g.moveTo(x,y);g.lineTo(a+w/2,b+h/2);g.stroke()
        g.shadowColor='#0b1b3942';g.shadowBlur=5;g.shadowOffsetY=2
        g.fillStyle=hover?'#ffcf31':hub?'#153665':'#fffdf0ed'
        g.beginPath();g.roundRect(a,b,w,h,hub?8:6);g.fill()
        g.shadowColor='transparent'
        g.fillStyle=!hover&&hub?'#fffdf5':'#122f56'
        g.textBaseline='middle';g.textAlign='center';g.fillText(name,a+w/2,b+h*.5+.3)
        return
      }
    }
    const route=d>700&&!chart.active?this.route:null
    if(route){
      this.highlight(route)
      for(const {st} of [route.legs[0].from,...route.legs.map(leg=>leg.to)]){
        const p=this.project(st.x,st.y,st.z)
        if(p)place(st,p.x,p.y,st.name,true,false)
      }
    }
    const hover=this.hover
    if(hover){
      const p=hover instanceof Station?hover:hover.pose()
      const pp=this.project(p.x,p.y+3,p.z)
      if(pp)place(hover,pp.x,pp.y,hover instanceof Station?hover.name:hover.number+'  →  '+hover.to.name,true,true)
    }
    if(d>725&&this.labels&&!route){
      if(d>19900&&!chart.active){
        const names:[string,number,number,number,number][]=[
          ['N O O R D Z E E',3.435,52.57,18,-.174],['W A D D E N Z E E',5.077,53.182,10,-.26],['IJsselmeer',5.223,52.804,11,-.63]
        ]
        for(const [name,lon,lat,size,angle] of names){
          const w=project(lon,lat),p=this.project(w.x,this.world.landscape.sea.position.y,w.z)
          if(!p)continue
          if((mobile||d>64300)&&size!==18)continue
          g.save()
          g.translate(p.x,p.y);g.rotate(angle+rig.yaw)
          const font=size*clamp(101000/d,.8,1.42)
          g.font='italic '+font+'px Georgia,serif'
          g.textAlign='center';g.textBaseline='middle'
          g.globalAlpha=smooth(19900,43100,d)*.73
          g.fillStyle='#d2f4f6'
          g.fillText(name,0,0)
          if(size>13){
            for(const y of [18,23]){
              g.beginPath()
              for(let j=-28;j<=28;j++)g.lineTo(j,y+Math.sin(.226*j)*2.73)
              g.strokeStyle='#bbe1e4';g.lineWidth=1.3;g.stroke()
            }
          }
          g.restore()
        }
      }
      const itinerary=chart.active?chart.train:null
      if(itinerary){
        for(const s of new Set([itinerary.origin,itinerary.to,itinerary.next])){
          const p=this.project(s.x,s.y+3,s.z)
          if(p&&hover!==s)place(s,p.x,p.y,s.name,true,false)
        }
      }
      for(const s of this.stations){
        if(s===hover)continue
        if(chart.active&&!chart.stations.has(s))continue
        if(itinerary&&(s===itinerary.to||s===itinerary.origin||s===itinerary.next))continue
        if(!itinerary&&(d>46000&&this.order(s)<99||d>15000&&this.order(s)<18||d>7500&&s.rank===0))continue
        const pt=this.project(s.x,s.y+3,s.z)
        if(!pt)continue
        let name=s.name
        if(d>6900)name=showCities[s.code]||name.replace(' Centraal','').replace(' Centrum','')
        place(s,pt.x,pt.y,name,s.rank===3||['BFN','BFBCL','BFL','LUX','BFGSP'].includes(s.code),false)
      }
    }
  }
}
