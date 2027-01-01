import { StationScreen, labelGuard } from './stationScreen.ts'
import type { Hud } from './hud.ts'
import {sliceContains} from './sections.ts'
import { clamp, smooth, project } from '../core/math.ts'
import type { Train } from '../core/sim.ts'
import {livery,type Livery} from '../core/identity.ts'
import { Station } from '../core/network.ts'
import { legLinks, type Journey } from '../core/journey.ts'
import type { World } from './renderer.ts'
import { benelux,germany } from '../data/region.ts'
import { towerCentre } from '../world/stuttgart.ts'

type Hit={x:number;y:number;w:number;h:number;value:Station|Train}
type Box={x:number;y:number;w:number;h:number}
type Placed={st:Station;dotX:number;dotY:number;a:number;b:number;w:number;h:number;name:string;hub:boolean;slot:number}

const special=['ASD','RTD','UT','GVC','EHV','AH','AMF','LEDN','GN','MT','LW','ZL','ES','MDB','AMR','BD','HDR','NM','HT','APD','HLM','VL','HGL','ASN','EMN','TB','LLS','DV','HRL','VS','ALM','SHL','HVS']
const southern='BFBCL LUX BFN BFL BFGSP BFR BFNR BFCR BFSD BFMS LETT BBLL BFLV BFM BFBMZ BFBN BFBNL LES BLK BFHS LWB BFTY'.split(' ')
const germanHubs='DBHBF DHHB DMH DFF DKK DDH DLL DHH DTS DNN DHB DWR DAK DUE DEDO DKD DRM DAH DRK DSSH DFKW DNRH DLM DKKO DFW DFMZ DHO DEMST DTU DSTR DAA DFFLF DBFBB D02628 DAL DBPD DEE DHBS DKB DLH DMA DNWH DRF DMFHM DEDG DBPAF DBOK'.split(' ')
const showCities:Record<string,string>={DFF:'Frankfurt am Main',DMH:'München',DBHBF:'Berlin',DHHB:'Hamburg',DKK:'Köln',BFN:'Antwerpen',BFBCL:'Bruxelles',BFL:'Liège',BFGSP:'Gent',BFCR:'Charleroi',BFSD:'Oostende',DFFLF:'Frankfurt Flughafen',DMFHM:'München Flughafen',DBFBB:'BER',DAA:'Altona',BFBMZ:'Bruxelles-Midi'}
const westHubs=new Set(['RTD','GVC','LEDN','HLM','AMR','HDR','LW','MDB'])
const eastHubs=new Set(['AMF','AH','UT','GN','ZL','MT','ES','EHV'])
// Blue = principal interchange or major gateway. Label density is
// controlled independently, so adding a hub never crowds out its region.
const majorHubs=new Set([...germanHubs,...'BFN BFBCL BFBMZ BFBN BFL LUX BFGSP BFR BFNR BFCR BFLV BFBNL BFM LES GN MT ZL LW SHL HLM HT BD ES TB NM ALM DT'.split(' ')])

const ORDER_DEFAULT=[0,1,2,3] as const
const ORDER_WEST=[2,0,1,3] as const
const ORDER_EAST=[1,0,2,3] as const

export class Markers {
  canvas=document.querySelector<HTMLCanvasElement>('#markers')!
  g=this.canvas.getContext('2d')!
  world:World
  hits:Hit[]=[]
  hover:Station|Train|null=null
  private screen:StationScreen
  private hud:Hud
  private project:StationScreen['project']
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
  constructor(world:World,hud:Hud){
    this.world=world
    this.hud=hud
    for(const s of world.net.stations)this.rankMap.set(s,this.computeOrder(s))
    this.stations=world.net.stations.slice().sort((a,b)=>this.order(b)-this.order(a))
    this.screen=new StationScreen(this.stations)
    this.project=this.screen.project
    this.resize()
  }
  private computeOrder(s:Station){
    const idx=special.indexOf(s.code)
    if(germany&&s.country==='DE'){
      const at=germanHubs.indexOf(s.code)
      return at<0?s.rank*10:127-at*1.24
    }
    if(benelux&&s.country!=='NL'){
      const j=southern.indexOf(s.code)
      if(j>=0)return 122-j*1.85
    }
    return idx>=0?120-idx:s.rank*10
  }
  order(s:Station){
    return this.rankMap.get(s)??this.computeOrder(s)
  }
  resize(){
    this.hits.length=0
    this.hud.invalidateBounds()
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
  private displayed(value:Station|Train){
    const chart=this.world.map
    return !chart.active||(value instanceof Station?chart.stations.has(value):chart.displayed.has(value))
  }
  pick(x:number,y:number) {
    const {camera:rig,sim}=this.world
    if(rig.inside)return null
    for(let i=this.hits.length-1;i>=0;i--){
      const h=this.hits[i]
      if(x>h.x&&x<h.x+h.w&&y>h.y&&y<h.y+h.h&&this.displayed(h.value))return h.value
    }
    this.screen.prepare(rig)
    const d=rig.distance,cx=rig.center.x,cz=rig.center.z
    let dist=d>941?13:26
    let best:Train|Station|null=null
    const mapActive=this.world.map.active
    // Hit-test the actual surface symbols, including both ends of the
    // projected train. Its physical position can be deep under a ridge.
    if(!mapActive&&d>568&&d<29000){
      const {little,marked}=this.world.atlas,m=little.instanceMatrix.array
      dist=rig.width<680?15:10
      for(let i=0;i<marked.length;i++){
        const k=i*16,a=m[k+12],b=m[k+13],c=m[k+14]
        if(Math.abs(a-cx)>d*5||Math.abs(c-cz)>d*5)continue
        const u=m[k]*.5,v=m[k+2]*.5
        const l=this.project(a-u,b,c-v),r=this.project(a+u,b,c+v)
        if(!l||!r)continue
        const dx=r.x-l.x,dy=r.y-l.y,px=x-l.x,py=y-l.y
        const f=clamp((px*dx+py*dy)/Math.max(.01,dx*dx+dy*dy),0,1)
        const gap=Math.hypot(px-dx*f,py-dy*f)
        if(gap<dist){best=marked[i];dist=gap}
      }
      if(!best)dist=d>941?13:26
    }
    if(mapActive||d<=750){
      // The chart already selected and clipped these trains in draw().
      for(const t of mapActive?this.world.map.displayed:this.world.trains.seen){
        if(!mapActive&&!rig.section&&t.underground!==rig.nightCab)continue
        if(d<1200){
          const lim=Math.max(d*3+260,rig.eyeLevel||rig.mode==='follow'?2140:1550)+t.link.length
          if(Math.abs(t.from.x-cx)>lim||Math.abs(t.from.z-cz)>lim)continue
        }
        const n=d<500?t.stock.cars*2:0
        for(let j=-n;j<=n;j++){
          const p=t.pose(j*4.12)
          if(rig.section&&!sliceContains(rig.section,p.x,p.y,p.z))continue
          const pt=this.project(p.x,p.y+2.25,p.z)
          if(pt){
            const f=Math.hypot(x-pt.x,y-pt.y)
            if(f<dist){dist=f;best=t}
          }
        }
      }
    }
    if(rig.section||rig.platform||best&&d<500)return best
    if(!mapActive&&d<2400){
      sim.net.stationGrid.visit(cx,cz,d*2.8+480,s=>{
        const p=this.project(s.x,Math.max(s.y,0)+2,s.z)
        if(!p)return
        const f=Math.hypot(x-p.x,y-p.y)
        if(f<dist+3){dist=f-3;best=s}
      })
      return best
    }
    const map=mapActive?this.world.map:undefined
    return this.screen.pick(x,y,dist+3,d,map?.stations)??best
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
        for(let k=0,step=Math.max(1,Math.floor(e.pointCount/32));k<e.pointCount;k+=step){
          const pt=e.sample(k),p=this.project(pt.x,pt.y+1,pt.z)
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
  private drawPill(dotX:number,dotY:number,a:number,b:number,w:number,h:number,name:string,hub:boolean,hover:boolean,mobile:boolean,opacity=1,brand?:Livery){
    const g=this.g
    if(opacity<.995){g.save();g.globalAlpha=opacity}
    g.font=(hub?'700 ':'600 ')+(mobile?11:hub?14:12)+'px "Segoe UI", Arial, sans-serif'
    g.beginPath()
    g.strokeStyle=hover?'#123661':hub?'#123661':'#f0efdf'
    g.lineWidth=1.5;g.moveTo(dotX,dotY);g.lineTo(a+w*.5,b+h*.5);g.stroke()
    g.shadowColor='#0b1b3942';g.shadowBlur=5;g.shadowOffsetY=2
    g.fillStyle=brand?brand.bg:hover?'#ffcf31':hub?'#153665':'#fffdf0ed'
    g.beginPath();g.roundRect(a,b,w,h,hub?8:6);g.fill()
    g.shadowColor='transparent'
    g.fillStyle=brand?brand.fg:!hover&&hub?'#fffdf5':'#122f56'
    g.textBaseline='middle';g.textAlign='center'
    if(brand){
      g.save()
      g.beginPath();g.roundRect(a+5,b+h*.5-8,24,16,/^(S|B)$/.test(brand.mark)?8:3);g.fill()
      g.fillStyle=brand.bg;g.font='900 10px Arial';g.fillText(brand.mark,a+17,b+h*.5+.5,21)
      g.restore()
    }
    g.fillText(name,a+w*.5+(brand?13:0),b+h*.5+.3)
    if(opacity<.995)g.restore()
  }
  render(){
    const g=this.g, {camera:rig}=this.world
    const d=rig.distance
    g.clearRect(0,0,rig.width,rig.height)
    this.hits.length=0
    if(rig.inside||rig.section)return
    this.screen.prepare(rig)
    const now=performance.now()
    const dt=this.lastFrameTime?clamp((now-this.lastFrameTime)/1000,.004,.1):.016
    this.lastFrameTime=now
    const snapAlpha=!this.lastDist||Math.abs(Math.log(d/this.lastDist))>.32
    this.lastDist=d
    if(this.shortNames){if(d<6400)this.shortNames=false}
    else if(d>7200)this.shortNames=true

    const chart=this.world.map
    if(chart.active)chart.draw(g,rig,this.project)
    if(document.body.classList.contains('clean'))return
    const selected=chart.active&&chart.train&&!chart.train.hidden&&chart.area.shows(chart.train)?chart.train.pose():null
    const tr=selected&&this.project(selected.x,selected.y,selected.z)
    const mobile=rig.width<680
    const gap=tr?16:10

    const boxes:Box[]=chart.active?this.hud.bounds().slice():[]
    const speedMap=chart.active&&chart.mode==='speed'
    if(speedMap)chart.speeds.labels(g,boxes,rig.width,rig.height,chart.sim.weather.day<.353)
    const placed:Placed[]=[]
    const nextSlots=new Map<Station,number>()
    const nextAlpha=new Map<Station,number>()

    const collides=(a:number,b:number,w:number,h:number,padX:number,padY:number)=>{
      if(chart.active&&(a<4||b<4||a+w>rig.width-4||b+h>rig.height-4))return true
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
        const p=this.project(st.x,st.y,st.z,labelGuard)
        if(p)placeStation(st,p.x,p.y,st.name,true)
      }
    }

    if(d>725&&this.labels&&!route){
      if(d>19900&&!chart.active){
        const names:[string,number,number,number,number][]=[
          ['N O O R D Z E E',3.435,52.57,18,-.174],['W A D D E N Z E E',5.077,53.182,10,-.26],['IJsselmeer',5.223,52.804,11,-.63]
        ]
        if(germany)names.push(['N O R D S E E',6.583,54.55,18,-.14],['O S T S E E',12.152,54.956,18,.1])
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
          if(!chart.stations.has(s))continue
          const p=this.project(s.x,s.y+yLift,s.z,labelGuard)
          if(p)placeStation(s,p.x,p.y,s.name,true)
        }
      }
      for(const s of this.screen.candidates(d)){
        const ord=this.order(s)
        if(!itinerary&&(d>48500&&ord<99||d>16000&&ord<18))break
        if(chart.active&&!chart.stations.has(s))continue
        if(itinerary&&(s===itinerary.to||s===itinerary.origin||s===itinerary.next))continue
        const wasShown=this.lastSlot.has(s)
        if(chart.active&&chart.mode==='speed'&&d>89000&&!majorHubs.has(s.code)&&!['ASD','UT','RTD','EHV','GN'].includes(s.code))continue
        if(!itinerary){
          if(ord<99&&d>(wasShown?48500:44500))continue
          if(ord<18&&d>(wasShown?16000:14500))continue
          if(s.rank===0&&d>(wasShown?8000:7200))continue
          if(s.country==='DE'&&s.urban&&s.rank<2&&ord<20&&s!==rig.station&&d>
            (s.rank?5700:2930)*(wasShown?1.14:1))continue
        }
        // Project within a guard band around the viewport so off-screen hubs still
        // reserve their slots, preventing edge-crossing cascades during panning.
        const pt=this.project(s.x,s.y+yLift,s.z,labelGuard)
        if(!pt)continue
        let name=s.name
        if(this.shortNames)name=showCities[s.code]||name.replace(' Centraal','').replace(' Centrum','').replace(/ Hbf$/,'')
        placeStation(s,pt.x,pt.y,name,s.rank===3||majorHubs.has(s.code))
      }
    }

    this.lastSlot=nextSlots
    this.alpha=nextAlpha

    if(this.hover&&!this.displayed(this.hover))this.hover=null
    const hover=this.hover
    let hoverPlaced:Placed|undefined
    for(let i=0;i<placed.length;i++){
      const item=placed[i]
      if(item.a+item.w<0||item.a>rig.width||item.b+item.h<0||item.b>rig.height)continue
      if(item.st===hover){hoverPlaced=item;continue}
      this.hits.push({x:item.a,y:item.b,w:item.w,h:item.h,value:item.st})
      this.drawPill(item.dotX,item.dotY,item.a,item.b,item.w,item.h,item.name,item.hub,false,mobile,nextAlpha.get(item.st)??1)
    }

    // Keep labels on the visible level. Give the selected train first
    // choice of screen space, then the closest services at the station.
    if(this.labels&&!chart.active&&!route&&rig.mode==='free'&&!rig.platform&&d>68&&d<=750&&rig.current.pitch>.26){
      // Protect the clock and turning star even when a train is behind the
      // terminus. A side offset keeps a visible train's label within reach.
      const dts=this.world.net.byCode.DTS
      let tower:Box|undefined
      if(dts&&Math.abs(dts.x-rig.center.x)<d*3+90&&Math.abs(dts.z-rig.center.z)<d*3+90){
        const {x,z}=towerCentre(dts),base=this.project(x,dts.ground+22,z),top=this.project(x,dts.ground+40,z)
        if(base&&top){
          const r=10.9*rig.height/d
          tower={x:Math.min(base.x,top.x)-r,y:Math.min(top.y,base.y)-r*.3,w:2*r+Math.abs(top.x-base.x),h:Math.abs(base.y-top.y)+r*.7}
          boxes.push(tower)
        }
      }
      let left=mobile?2:4
      const choices=[] as {t:Train,p:ReturnType<Train['pose']>,score:number}[]
      for(const t of this.world.trains.seen){
        if(t.hidden||t.underground)continue
        const p=t.pose(),score=(rig.center.x-p.x)**2+(rig.center.z-p.z)**2
        if(score>(.84*d+55)**2)continue
        choices.push({t,p,score:t===rig.train?-1:score})
      }
      choices.sort((a,b)=>a.score-b.score||a.t.id-b.t.id)
      for(const {t,p} of choices){
        if(!left)break
        const st=t.pos<t.remaining?t.from:t.target
        const u=Math.min(t.pos,t.remaining)
        // Keep the train tag off Berlin's DB sign and public clock. As the
        // train emerges, ease the anchor back down to its actual roof.
        const crown=st.code==='DBHBF'?23*(1-smooth(23,62,u)):0
        const q=this.project(p.x,p.y+(t.stock.deck?4.8:4.2)+crown,p.z)
        if(!q||q.y<106||q.y>rig.height-(mobile?186:96))continue
        const name=t.number,w=this.measure(name,true,mobile)+27,h=mobile?26:27
        const b=q.y-h-16
        let a=q.x-w/2
        if(tower&&b<tower.y+tower.h+4&&b+h>tower.y-4&&a<tower.x+tower.w+6&&a+w>tower.x-6){
          if(q.x>tower.x&&q.x<tower.x+tower.w&&q.y>tower.y&&q.y<tower.y+tower.h)continue
          a=q.x<tower.x+tower.w*.5?tower.x-w-7:tower.x+tower.w+7
        }
        if(a<7||a+w>rig.width-7||collides(a,b,w,h,6,4))continue
        const box={x:a,y:b,w,h}
        boxes.push(box);this.hits.push({...box,value:t})
        this.drawPill(q.x,q.y,a,b,w,h,name,true,hover===t,mobile,t.visibleFraction,livery(t))
        left--
      }
    }
    // Draw hover strictly as a top-layer overlay so moving the mouse never
    // perturbs any station's placed slot or causes self-unhovering flicker.
    if(hover&&!this.hits.some(h=>h.value===hover)){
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
        const i=hover instanceof Station||chart.active?-1:this.world.atlas.marked.indexOf(hover)
        const y=i>=0?this.world.atlas.little.instanceMatrix.array[i*16+13]:p.y+(hover instanceof Station?yLift:3)
        const pp=this.project(p.x,y,p.z)
        if(pp){
          const text=hover instanceof Station?hover.name:hover.number+'  →  '+hover.to.name
          const brand=hover instanceof Station?undefined:livery(hover)
          const hw=this.measure(text,true,mobile)+(brand?27:0),hh=27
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
          this.drawPill(pp.x,pp.y,ha,hb,hw,hh,text,true,true,mobile,1,brand)
        }
      }
    }
  }
}
