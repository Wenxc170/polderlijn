import { Vector3 } from 'three'
import { clamp, smooth, project } from '../core/math.ts'
import type { Train } from '../core/sim.ts'
import { Station } from '../core/network.ts'
import { legLinks, type Journey } from '../core/journey.ts'
import type { World } from './renderer.ts'
import { benelux } from '../data/region.ts'

type Hit={x:number;y:number;w:number;h:number;value:Station|Train}
type Box={x:number;y:number;w:number;h:number}
type Placed={st:Station;dotX:number;dotY:number;a:number;b:number;w:number;h:number;name:string;hub:boolean;slot:number}

const special=['ASD','RTD','UT','GVC','EHV','AH','AMF','LEDN','GN','MT','LW','ZL','ES','MDB','AMR','BD','HDR','NM','HT','APD','HLM','VL','HGL','ASN','EMN','TB','LLS','DV','HRL','VS','ALM','SHL','HVS']
const southern='BFBCL LUX BFN BFL BFGSP BFR BFNR BFCR BFSD BFMS LETT BBLL BFLV BFM BFBMZ BFBN BFBNL LES BLK BFHS LWB BFTY'.split(' ')
const showCities:Record<string,string>={BFN:'Antwerpen',BFBCL:'Bruxelles',BFL:'Liège',BFGSP:'Gent',BFCR:'Charleroi',BFSD:'Oostende'}
const westHubs=new Set(['RTD','GVC','LEDN','HLM','AMR','HDR','LW','MDB'])
const eastHubs=new Set(['AMF','AH','UT','GN','ZL','MT','ES','EHV'])
const majorHubs=new Set(['BFN','BFBCL','BFL','LUX','BFGSP'])

const ORDER_DEFAULT=[0,1,2,3] as const
const ORDER_WEST=[2,0,1,3] as const
const ORDER_EAST=[1,0,2,3] as const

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
  private rankMap=new Map<Station,number>()
  private widthCache=new Map<string,number>()
  private lastMobile=false
  private lastSlot=new Map<Station,number>()
  private alpha=new Map<Station,number>()
  private shortNames=false
  private lastDist=0
  private lastFrameTime=0
  constructor(world:World){
    this.world=world
    for(const s of world.net.stations)this.rankMap.set(s,this.computeOrder(s))
    this.stations=world.net.stations.slice().sort((a,b)=>this.order(b)-this.order(a))
    this.resize()
  }
  private computeOrder(s:Station){
    const idx=special.indexOf(s.code)
    if(benelux&&s.country!=='NL'){
      const j=southern.indexOf(s.code)
      if(j>=0)return 122-j*1.85
    }
    return idx>=0?120-idx:s.rank*10
  }
  order(s:Station){
    return this.rankMap.get(s)??this.computeOrder(s)
  }
  project(x:number,y:number,z:number,bound=1.1){
    const {camera,width,height}=this.world.camera
    const v=this.screen.set(x,y,z).project(camera)
    if(v.z>1||v.z<0||v.x<-bound||v.x>bound||v.y<-bound||v.y>bound)return null
    return {x:width*(.5+v.x*.5),y:height*(.5-v.y*.5)}
  }
  resize(){
    const dpr=Math.min(devicePixelRatio,2)
    this.canvas.width=innerWidth*dpr
    this.canvas.height=innerHeight*dpr
    this.g.setTransform(dpr,0,0,dpr,0,0)
  }
  private measure(name:string,hub:boolean,mobile:boolean){
    if(mobile!==this.lastMobile){this.lastMobile=mobile;this.widthCache.clear()}
    const key=(hub?'1:':'0:')+name
    let w=this.widthCache.get(key)
    if(w===undefined){
      this.g.font=(hub?'700 ':'600 ')+(mobile?11:hub?14:12)+'px "Segoe UI", Arial, sans-serif'
      w=Math.ceil(this.g.measureText(name).width)+(hub?22:15)
      this.widthCache.set(key,w)
    }
    return w
  }
  pick(x:number,y:number) {
    const {camera:rig,sim}=this.world
    if(rig.inside)return null
    for(let i=this.hits.length-1;i>=0;i--){
      const h=this.hits[i]
      if(x>h.x&&x<h.x+h.w&&y>h.y&&y<h.y+h.h)return h.value
    }
    const d=rig.distance,cx=rig.center.x,cz=rig.center.z
    let dist=d>941?13:26
    let best:Train|Station|null=null
    const mapActive=this.world.map.active
    // Only pick trains when 3D rolling stock or RailMap train dots are actually visible.
    if(mapActive||d<=750){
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
  private slotPos(slot:number,x:number,y:number,w:number,h:number,gap:number):[number,number]{
    switch(slot){
      case 1:return [x+gap,y-h*.5]
      case 2:return [x-w-gap,y-h*.5]
      case 3:return [x-w*.5,y+gap]
      default:return [x-w*.5,y-h-gap]
    }
  }
  private drawPill(dotX:number,dotY:number,a:number,b:number,w:number,h:number,name:string,hub:boolean,hover:boolean,mobile:boolean,opacity=1){
    const g=this.g
    if(opacity<.995){g.save();g.globalAlpha=opacity}
    g.font=(hub?'700 ':'600 ')+(mobile?11:hub?14:12)+'px "Segoe UI", Arial, sans-serif'
    g.beginPath()
    g.strokeStyle=hover?'#123661':hub?'#123661':'#f0efdf'
    g.lineWidth=1.5;g.moveTo(dotX,dotY);g.lineTo(a+w*.5,b+h*.5);g.stroke()
    g.shadowColor='#0b1b3942';g.shadowBlur=5;g.shadowOffsetY=2
    g.fillStyle=hover?'#ffcf31':hub?'#153665':'#fffdf0ed'
    g.beginPath();g.roundRect(a,b,w,h,hub?8:6);g.fill()
    g.shadowColor='transparent'
    g.fillStyle=!hover&&hub?'#fffdf5':'#122f56'
    g.textBaseline='middle';g.textAlign='center';g.fillText(name,a+w*.5,b+h*.5+.3)
    if(opacity<.995)g.restore()
  }
  render(){
    const g=this.g, {camera:rig}=this.world
    const d=rig.distance
    g.clearRect(0,0,rig.width,rig.height)
    this.hits.length=0
    if(rig.inside)return
    const now=performance.now()
    const dt=this.lastFrameTime?clamp((now-this.lastFrameTime)/1000,.004,.1):.016
    this.lastFrameTime=now
    const snapAlpha=!this.lastDist||Math.abs(Math.log(d/this.lastDist))>.32
    this.lastDist=d
    if(this.shortNames){if(d<6400)this.shortNames=false}
    else if(d>7200)this.shortNames=true

    const chart=this.world.map
    if(chart.active)chart.draw(g,rig,this.project.bind(this))
    if(document.body.classList.contains('clean'))return
    const selected=chart.active&&chart.train&&!chart.train.hidden?chart.train.pose():null
    const tr=selected&&this.project(selected.x,selected.y,selected.z)
    const mobile=rig.width<680
    const gap=tr?16:10

    const boxes:Box[]=[]
    const placed:Placed[]=[]
    const nextSlots=new Map<Station,number>()
    const nextAlpha=new Map<Station,number>()

    const collides=(a:number,b:number,w:number,h:number,padX:number,padY:number)=>{
      if(tr&&a<tr.x+11&&a+w>tr.x-11&&b<tr.y+11&&b+h>tr.y-11)return true
      for(let i=0;i<boxes.length;i++){
        const u=boxes[i]
        if(a<u.x+u.w+padX&&a+w+padX>u.x&&b<u.y+u.h+padY&&b+h+padY>u.y)return true
      }
      return false
    }

    const placeStation=(s:Station,x:number,y:number,name:string,hub:boolean)=>{
      const w=this.measure(name,hub,mobile),h=hub?27:23
      const prev=this.lastSlot.get(s)
      let chosen=-1,ax=0,by=0
      // Test previous frame's compass slot with relaxed retention hysteresis first,
      // preventing boundary chatter while panning or zooming.
      if(prev!==undefined){
        const [ca,cb]=this.slotPos(prev,x,y,w,h,gap)
        if(!collides(ca,cb,w,h,2.5,1.5)){chosen=prev;ax=ca;by=cb}
      }
      if(chosen<0){
        const pref=this.shortNames?(westHubs.has(s.code)?ORDER_WEST:eastHubs.has(s.code)?ORDER_EAST:ORDER_DEFAULT):ORDER_DEFAULT
        for(let i=0;i<4;i++){
          const slot=pref[i]
          if(slot===prev)continue
          const [ca,cb]=this.slotPos(slot,x,y,w,h,gap)
          if(!collides(ca,cb,w,h,8.5,6.5)){chosen=slot;ax=ca;by=cb;break}
        }
      }
      if(chosen<0)return
      boxes.push({x:ax,y:by,w,h})
      nextSlots.set(s,chosen)
      const prevA=this.alpha.get(s)
      const op=snapAlpha||prevA===undefined&&this.lastSlot.size===0?1:clamp((prevA??.12)+dt*8.5,0,1)
      nextAlpha.set(s,op)
      placed.push({st:s,dotX:x,dotY:y,a:ax,b:by,w,h,name,hub,slot:chosen})
    }

    const yLift=chart.active?1:3
    const route=d>700&&!chart.active?this.route:null
    if(route){
      this.highlight(route)
      const seenRoute=new Set<Station>()
      for(const {st} of [route.legs[0].from,...route.legs.map(leg=>leg.to)]){
        if(seenRoute.has(st))continue
        seenRoute.add(st)
        const p=this.project(st.x,st.y,st.z,1.65)
        if(p)placeStation(st,p.x,p.y,st.name,true)
      }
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
          const p=this.project(s.x,s.y+yLift,s.z,1.65)
          if(p)placeStation(s,p.x,p.y,s.name,true)
        }
      }
      for(const s of this.stations){
        if(chart.active&&!chart.stations.has(s))continue
        if(itinerary&&(s===itinerary.to||s===itinerary.origin||s===itinerary.next))continue
        const wasShown=this.lastSlot.has(s),ord=this.order(s)
        if(!itinerary){
          if(ord<99&&d>(wasShown?48500:44500))continue
          if(ord<18&&d>(wasShown?16000:14500))continue
          if(s.rank===0&&d>(wasShown?8000:7200))continue
        }
        // Project within a guard band around the viewport so off-screen hubs still
        // reserve their slots, preventing edge-crossing cascades during panning.
        const pt=this.project(s.x,s.y+yLift,s.z,1.65)
        if(!pt)continue
        let name=s.name
        if(this.shortNames)name=showCities[s.code]||name.replace(' Centraal','').replace(' Centrum','')
        placeStation(s,pt.x,pt.y,name,s.rank===3||majorHubs.has(s.code))
      }
    }

    this.lastSlot=nextSlots
    this.alpha=nextAlpha

    const hover=this.hover
    let hoverPlaced:Placed|undefined
    for(let i=0;i<placed.length;i++){
      const item=placed[i]
      if(item.a+item.w<0||item.a>rig.width||item.b+item.h<0||item.b>rig.height)continue
      if(item.st===hover){hoverPlaced=item;continue}
      this.hits.push({x:item.a,y:item.b,w:item.w,h:item.h,value:item.st})
      this.drawPill(item.dotX,item.dotY,item.a,item.b,item.w,item.h,item.name,item.hub,false,mobile,nextAlpha.get(item.st)??1)
    }

    // Draw hover strictly as a top-layer overlay so moving the mouse never
    // perturbs any station's placed slot or causes self-unhovering flicker.
    if(hover){
      if(hoverPlaced){
        const full=hoverPlaced.st.name
        const hw=Math.max(hoverPlaced.w,this.measure(full,true,mobile)),hh=27
        const cx=hoverPlaced.a+hoverPlaced.w*.5
        const minA=Math.max(4,hoverPlaced.a+hoverPlaced.w-hw)
        const maxA=Math.min(hoverPlaced.a,rig.width-hw-4)
        const ha=minA<=maxA?clamp(cx-hw*.5,minA,maxA):hoverPlaced.a-(hw-hoverPlaced.w)*.5
        const hb=hoverPlaced.b-(hh-hoverPlaced.h)*.5
        this.hits.push({x:ha,y:hb,w:hw,h:hh,value:hover})
        this.drawPill(hoverPlaced.dotX,hoverPlaced.dotY,ha,hb,hw,hh,full,true,true,mobile,1)
      }else{
        const p=hover instanceof Station?hover:hover.pose()
        const pp=this.project(p.x,p.y+(hover instanceof Station?yLift:3),p.z)
        if(pp){
          const text=hover instanceof Station?hover.name:hover.number+'  →  '+hover.to.name
          const hw=this.measure(text,true,mobile),hh=27
          let bestSlot=0,bestHits=Infinity
          for(let slot=0;slot<4;slot++){
            const [ca,cb]=this.slotPos(slot,pp.x,pp.y,hw,hh,gap)
            if(ca<6||cb<8||ca+hw>rig.width-6||cb+hh>rig.height-8)continue
            let count=0
            for(let j=0;j<boxes.length;j++){
              const u=boxes[j]
              if(ca<u.x+u.w+4&&ca+hw+4>u.x&&cb<u.y+u.h+3&&cb+hh+3>u.y)count++
            }
            if(count<bestHits){bestHits=count;bestSlot=slot;if(count===0)break}
          }
          const [ rawA, rawB ]=this.slotPos(bestSlot,pp.x,pp.y,hw,hh,gap)
          const ha=clamp(rawA,6,Math.max(6,rig.width-hw-6))
          const hb=clamp(rawB,8,Math.max(8,rig.height-hh-8))
          this.hits.push({x:ha,y:hb,w:hw,h:hh,value:hover})
          this.drawPill(pp.x,pp.y,ha,hb,hw,hh,text,true,true,mobile,1)
        }
      }
    }
  }
}
